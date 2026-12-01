import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { getClarivex1, ChatTurn } from './server/clarivex1.js';
import { chatWithLlm, hasHostedProvider, streamLlm, LlmTurn } from './api/_lib/llm.js';
import { isOnDomain, OUT_OF_DOMAIN_REPLY, BUSY_REPLY, isThrottleError } from './api/_lib/guard.js';
import { openSse, wantsStream } from './api/_lib/sse.js';
import {
  checkRateLimitAsync,
  getClientId,
  isSameOriginRequest,
  resolveAllowedOrigin,
  validateChatInput,
} from './api/_lib/limits.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Body parsers. Attachment text is capped by validateChatInput, so the raw body
// limit only needs to cover the JSON envelope.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

const MAX_ATTACHMENT_CHARS = 6000;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface IncomingFile {
  name?: string;
  mime?: string;
  text?: string;
}

/** Fold readable attachment text into the final user turn. */
function withAttachments(messages: IncomingMessage[], files: IncomingFile[]): ChatTurn[] {
  const turns: ChatTurn[] = messages.map(m => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content ?? ''),
  }));

  const readable = files.filter(f => typeof f?.text === 'string' && f.text.trim());
  if (readable.length === 0) return turns;

  const lastUser = [...turns].reverse().find(t => t.role === 'user');
  if (!lastUser) return turns;

  const context = readable
    .map(f => `[Attached file: ${f.name || 'document'}]\n${f.text!.slice(0, MAX_ATTACHMENT_CHARS)}`)
    .join('\n\n');

  lastUser.content = `${context}\n\n${lastUser.content}`;
  return turns;
}

// ── AI STATUS & CAPABILITIES ──
app.get('/api/ai/status', (_req: Request, res: Response) => {
  const model = getClarivex1();

  res.json({
    activeProvider: hasHostedProvider() ? 'hosted-llm' : 'Clarivex.ai (local)',
    externalProviders: hasHostedProvider(),
    ready: Boolean(model) || hasHostedProvider(),
    model: model
      ? {
          name: model.name,
          parameters: model.totalParams,
          layers: model.config.n_layer,
          heads: model.config.n_head,
          embedding: model.config.n_embd,
          contextWindow: model.config.block_size,
          vocabSize: model.config.vocab_size,
        }
      : null,
    features: {
      localInference: true,
      hostedLlm: hasHostedProvider(),
      documentIntelligence: true,
      personas: ['general', 'architect', 'strategist', 'auditor'],
    },
  });
});

// ── CHAT ENDPOINT (hosted LLM, Clarivex.ai fallback) ──
/**
 * Stream a hosted answer over SSE.
 *
 * If the stream fails before any text is emitted we can still fall back to the
 * local model, so the client gets a real answer instead of an error.
 */
async function streamHostedAnswer(
  req: Request,
  res: Response,
  turns: ChatTurn[],
  options: { mode?: string; persona?: string }
) {
  const controller = new AbortController();
  // Stop the upstream request when the browser disconnects mid-answer.
  req.on('close', () => controller.abort());

  const sse = openSse(res);
  let emitted = false;

  try {
    for await (const delta of streamLlm(turns as LlmTurn[], { ...options, signal: controller.signal })) {
      emitted = true;
      sse.delta(delta);
    }
    sse.done({ model: 'hosted-llm', provider: 'hosted-llm', grounded: false });
  } catch (error: any) {
    if (controller.signal.aborted) {
      sse.close();
      return;
    }

    if (!emitted) {
      const fallback = localAnswer(turns);
      if (fallback) {
        sse.delta(fallback.reply);
        sse.done({ model: fallback.model, provider: fallback.provider, grounded: false });
      } else if (isThrottleError(error)) {
        // A throttled provider is a capacity limit, not a broken deployment, so
        // answer with guidance instead of a raw HTTP 429.
        sse.delta(BUSY_REPLY);
        sse.done({ model: 'clarivex.ai', provider: 'clarivex.ai', grounded: false });
      } else {
        sse.error(error?.message || 'The answer service is unavailable.');
      }
    } else {
      sse.error('The answer was cut short. Please try again.');
    }
  } finally {
    sse.close();
  }
}

/** Answer from Clarivex.ai when the question is on-brand, else null. */
function localAnswer(turns: ChatTurn[]) {
  const lastUser = [...turns].reverse().find(t => t.role === 'user');
  if (!lastUser || !isOnDomain(lastUser.content)) return null;

  const model = getClarivex1();
  if (!model) return null;

  const result = model.generate(turns, {
    maxNewTokens: 260,
    temperature: 0.4,
    topK: 12,
    repetitionPenalty: 1.1,
  });

  return {
    reply: result.text || 'I could not produce an answer for that. Please rephrase the question.',
    model: 'clarivex.ai',
    provider: 'clarivex.ai',
  };
}

app.options('/api/chat', (req: Request, res: Response) => {
  const origin = req.headers.origin;
  const sameOrigin = isSameOriginRequest(origin, req);
  const allowedOrigin = resolveAllowedOrigin(origin);

  if (!sameOrigin && !allowedOrigin) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  const corsOrigin = allowedOrigin ?? (sameOrigin ? origin : undefined);
  if (corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return res.status(204).end();
});

app.post('/api/chat', async (req: Request, res: Response) => {
  const origin = req.headers.origin;
  const sameOrigin = isSameOriginRequest(origin, req);
  const allowedOrigin = resolveAllowedOrigin(origin);

  // Reject cross-origin callers that are not on the allowlist. Same-origin
  // requests (including the app's own frontend) are always permitted.
  if (!sameOrigin && !allowedOrigin) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  const corsOrigin = allowedOrigin ?? (sameOrigin ? origin : undefined);
  if (corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Vary', 'Origin');
  }

  const limit = await checkRateLimitAsync(getClientId(req));
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    return res.status(429).json({
      error: `Too many requests. Please wait ${limit.retryAfterSeconds}s and try again.`,
    });
  }

  try {
    const { messages, files = [], mode, persona } = req.body ?? {};

    const validation = validateChatInput(messages, files);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const turns = withAttachments(messages as IncomingMessage[], files as IncomingFile[]);

    // Hosted LLM first: it is the only path that can answer arbitrary questions.
    let hostedError: unknown = null;
    if (hasHostedProvider()) {
      if (wantsStream(req.body)) {
        return streamHostedAnswer(req, res, turns, { mode, persona });
      }

      try {
        const result = await chatWithLlm(turns as LlmTurn[], { mode, persona });
        return res.json({
          reply: result.reply,
          model: result.model,
          provider: result.provider,
          grounded: false,
          sources: [],
          usage: result.usage,
        });
      } catch (error: any) {
        hostedError = error;
        console.warn('[api/chat] hosted LLM unavailable, falling back to Clarivex.ai:', error?.message);
      }
    }

    // Offline fallback: Clarivex.ai answers on-brand questions from its corpus.
    const lastUser = [...turns].reverse().find(t => t.role === 'user');
    if (!lastUser || !isOnDomain(lastUser.content)) {
      // A throttled provider is a capacity limit, not a broken deployment, so
      // answer with guidance instead of a raw HTTP 429.
      const reply = isThrottleError(hostedError) ? BUSY_REPLY : OUT_OF_DOMAIN_REPLY;
      if (wantsStream(req.body)) {
        const sse = openSse(res);
        sse.delta(reply);
        sse.done({ model: 'clarivex.ai', provider: 'clarivex.ai', grounded: false });
        sse.close();
        return;
      }
      return res.json({
        reply,
        model: 'clarivex.ai',
        provider: 'clarivex.ai',
        grounded: false,
        sources: [],
        usage: { promptTokens: 0, completionTokens: 0, latencyMs: 0 },
      });
    }

    const model = getClarivex1();
    if (!model) {
      return res.status(503).json({
        error:
          'No answer backend is available. Set OPENAI_API_KEY (or GEMINI_API_KEY) for general answers, or run "python ml/train.py" to build the local Clarivex.ai weights.',
      });
    }

    const result = model.generate(turns, {
      maxNewTokens: 260,
      temperature: 0.4,
      topK: 12,
      repetitionPenalty: 1.1,
    });

    const reply =
      result.text || 'I could not produce an answer for that. Please rephrase the question.';

    if (wantsStream(req.body)) {
      const sse = openSse(res);
      sse.delta(reply);
      sse.done({ model: 'clarivex.ai', provider: 'clarivex.ai', grounded: false });
      sse.close();
      return;
    }

    return res.json({
      reply,
      model: 'clarivex.ai',
      provider: 'clarivex.ai',
      grounded: false,
      sources: [],
      usage: {
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        latencyMs: result.ms,
      },
    });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
});

// ── HEALTH ──
app.get('/api/health', (_req, res) => {
  const model = getClarivex1();
  res.json({
    status: 'ok',
    service: 'Clarivex.AI API',
    model: model ? model.name : 'not-loaded',
    externalProviders: hasHostedProvider(),
    timestamp: new Date().toISOString(),
  });
});

// ── SPA FALLBACK ──
// Any unmatched /api/* path must return JSON, never index.html. Without this a
// typo'd or missing route surfaces in the UI as an HTML parse error.
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const model = getClarivex1();
    console.log(`Clarivex.AI server listening on http://0.0.0.0:${PORT}`);
    console.log(
      model
        ? `Clarivex.ai loaded: ${model.totalParams.toLocaleString()} parameters`
        : 'Clarivex.ai not loaded — run "python ml/train.py" to build the weights.'
    );
  });
}

startServer();
