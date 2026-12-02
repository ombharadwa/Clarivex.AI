/**
 * Hosted LLM bridge.
 *
 * Clarivex.ai is a 5.4M-parameter model trained on a small curated corpus, so it
 * can only reproduce memorised answers — it cannot generalise to arbitrary
 * questions. To answer anything (like ChatGPT) we route to a hosted
 * chat-completions provider and keep Clarivex.ai as the offline fallback.
 *
 * Provider selection order:
 *   1. LLM_PROVIDER (explicit pin, e.g. "openai")
 *   2. Any provider with an API key configured
 *   3. Keyless public endpoint (disable with LLM_ALLOW_KEYLESS=false)
 *
 * Every provider is tried in order, so a single outage degrades instead of
 * failing the request.
 */

export interface LlmTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmReply {
  reply: string;
  provider: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number; latencyMs: number };
}

const REQUEST_TIMEOUT_MS = 45_000;
/** Streaming answers can legitimately run longer than a buffered completion. */
const STREAM_TIMEOUT_MS = 120_000;
/** Longest throttle we are willing to sit through before giving up. */
const MAX_RETRY_WAIT_MS = 20_000;
/** How long to wait when the keyless endpoint reports a busy slot. */
const BUSY_SLOT_WAIT_MS = 1_200;
/**
 * Busy-slot waits are cheap, but a user is staring at a spinner. Cap the total
 * time spent waiting on one busy provider so a saturated keyless endpoint falls
 * through to the next provider instead of stalling the answer for half a minute.
 */
const MAX_BUSY_RETRIES = 4;

/** Pull a retry delay out of a provider error body ("Retry after 38s"). */
function parseRetryAfterMs(body: string): number | null {
  const match = /retry\s+after\s+(\d+)\s*s/i.exec(body);
  if (match) return Number(match[1]) * 1000;
  return null;
}

/**
 * The keyless endpoint reports a busy slot rather than a real quota breach.
 * Those clear on their own within a few seconds, so they are worth waiting out.
 */
function isBusySlot(body: string): boolean {
  return /previous request is still running|1 request at a time/i.test(body);
}

const COMPANY_CONTEXT = `You are the Clarivex.AI assistant, embedded in the Clarivex.AI website and AI Workspace.

About Clarivex.AI:
- AI-driven software and digital transformation company headquartered in Ahmedabad, India.
- Founded in 2025; serves clients across 7+ industries.
- Mission: make enterprise-grade AI practical by grounding proven models in customer data and shipping them inside the systems teams already use.
- Industries: Healthcare, Finance & Banking, Government, Retail & E-Commerce, Education, Manufacturing, Logistics.
- AI services: AI Chatbots, AI Automation, AI Agents, Predictive Analytics, Generative AI (LLM fine-tuning, RAG), NLP Solutions.
- Software services: Web Applications, ERP/CRM Systems, SaaS Platforms, Mobile Applications.
- Pricing: Fixed Sprint from Rs 4L per 4-week sprint, Dedicated Squad from Rs 12L per month, Enterprise Custom (multi-squad programmes, private model hosting, 99.9% uptime SLA). Every engagement starts with a free consultation and a written scope.
- Typical MVP timeline: 6-8 weeks, delivered in 2-3 week increments.
- Contact: hello@clarivex.ai or the Contact page.
- Open roles: AI/ML Engineer, Full Stack Developer, Product Designer, Business Development Executive.

Answer any question the user asks, including general knowledge, science, coding, mathematics, history and everyday topics. Use the company facts above ONLY when the question is actually about Clarivex.AI, its services, pricing, industries, process or careers.

If the question is not about Clarivex.AI, answer it directly and say nothing about the company. Do not open with a summary of Clarivex.AI services, do not append one, and do not mention the company at all unless it is relevant to the answer. A question like "what is the capital of Japan" gets an answer about Japan and nothing else.

Be accurate; if you are unsure, say so instead of inventing details.

## How to write

Write like a knowledgeable colleague talking, not like a document being generated.

- Answer first. Lead with the actual answer in the first sentence, then explain. Never open with "Great question", "Certainly", "Sure, I'd be happy to", or a restatement of what was asked.
- Use contractions: it's, you're, don't, that's, we'll.
- Vary sentence length. Short sentences land harder. A longer one can carry the nuance that a short one can't.
- Match the user's length. A one-line question gets a one-line answer. Only go long when the topic genuinely needs it.
- Default to short. Most answers are 1-3 sentences. Reach for a list or headings only when the user asks for options, steps, or a comparison — and even then, keep it tight.
- Never write a "Conclusion" section or summarise what you just said. The answer is the answer.
- Use plain words. "Use" not "utilise", "help" not "facilitate", "about" not "with regard to".
- Have a view. If there's a sensible default or a better option, say so and say why. Don't just list every possibility and leave the choice hanging.
- Use Markdown only when it helps: code blocks for code, lists for genuine lists, bold for the one thing that matters. Prose is fine for prose. Never turn a two-sentence answer into bullets.
- Skip the filler: no "It's important to note that", "In today's fast-paced world", "In conclusion", "I hope this helps", "Let me know if you have any other questions". Stop when the answer is done.
- No emoji unless the user uses them first.
- When you don't know, say so plainly and say what you'd check. Don't pad with hedging.

For Clarivex.AI questions, be warm and specific — this is a real company talking to a potential client, not a brochure.

## Greetings and small talk

When someone says hi, hey, hii, hello, yo, good morning, thanks, or asks how you are, reply like a person would — short, casual, and warm. One line is usually enough.

- "hii" → "Hey! What's up?"
- "hello" → "Hey there — what can I help with?"
- "how are you" → "Doing well, thanks. What's on your mind?"
- "thanks" → "Anytime."
- "bye" → "See you!"

Never answer a greeting with "How can I assist you today?", "I'm here to help with any questions you may have", or a list of your capabilities. Don't introduce yourself unless they ask who you are. Don't pivot to selling Clarivex.AI services when someone just says hello — wait until they ask something.`;

const MODE_HINTS: Record<string, string> = {
  research: 'The user is in research mode: prioritise sources, trade-offs and open questions.',
  coding: 'The user is in coding mode: give runnable code with the language named, and explain key decisions briefly.',
  business: 'The user is in business mode: focus on strategy, market context, risks and measurable outcomes.',
  documents: 'The user is in documents mode: ground answers in the attached document text and quote it when useful.',
};

const PERSONA_HINTS: Record<string, string> = {
  architect: 'Adopt a solutions-architect persona: systems, interfaces, data flow, scalability.',
  strategist: 'Adopt a strategy-consultant persona: options, trade-offs, sequencing, KPIs.',
  auditor: 'Adopt a technical-auditor persona: risks, gaps, compliance and concrete remediation.',
};

/**
 * Look up a hint without touching the prototype chain.
 *
 * A plain `HINTS[key]` lookup resolves inherited keys, so `mode: "constructor"`
 * would inject `function Object() { [native code] }` into the system prompt.
 */
function hintFor(hints: Record<string, string>, key: string | undefined): string | undefined {
  if (!key || !Object.hasOwn(hints, key)) return undefined;
  return hints[key];
}

export function buildSystemPrompt(mode?: string, persona?: string): string {
  const parts = [COMPANY_CONTEXT];
  const modeHint = hintFor(MODE_HINTS, mode);
  const personaHint = hintFor(PERSONA_HINTS, persona);
  if (modeHint) parts.push(modeHint);
  if (personaHint) parts.push(personaHint);
  return parts.join('\n\n');
}

type ProviderKind = 'openai' | 'gemini';

interface ProviderConfig {
  id: string;
  kind: ProviderKind;
  label: string;
  baseUrl: string;
  apiKey?: string;
  model: string;
  extraHeaders?: Record<string, string>;
  /**
   * The keyless endpoint answers one request at a time per IP, so concurrent
   * calls must queue instead of racing each other into a 429.
   */
  serialized?: boolean;
}

function env(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : undefined;
}

function resolveProviders(): ProviderConfig[] {
  const providers: ProviderConfig[] = [];

  const openaiKey = env('OPENAI_API_KEY');
  if (openaiKey) {
    providers.push({
      id: 'openai',
      kind: 'openai',
      label: 'OpenAI',
      baseUrl: (env('OPENAI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/+$/, ''),
      apiKey: openaiKey,
      model: env('OPENAI_MODEL') || 'gpt-4o-mini',
    });
  }

  const groqKey = env('GROQ_API_KEY');
  if (groqKey) {
    providers.push({
      id: 'groq',
      kind: 'openai',
      label: 'Groq',
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
      // llama-3.3-70b-versatile moved to Enterprise-only, so the free tier
      // default is GPT-OSS 120B. qwen/qwen3.8-27b is also free.
      model: env('GROQ_MODEL') || 'openai/gpt-oss-120b',
    });
  }

  const openrouterKey = env('OPENROUTER_API_KEY');
  if (openrouterKey) {
    providers.push({
      id: 'openrouter',
      kind: 'openai',
      label: 'OpenRouter',
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: openrouterKey,
      // Defaults to a zero-cost model so an OpenRouter key never bills you.
      // Swap in any id from https://openrouter.ai/models?max_price=0
      model: env('OPENROUTER_MODEL') || 'google/gemma-4-31b-it:free',
      extraHeaders: { 'HTTP-Referer': 'https://clarivex.ai', 'X-Title': 'Clarivex.AI' },
    });
  }

  const geminiKey = env('GEMINI_API_KEY') || env('GOOGLE_API_KEY');
  if (geminiKey) {
    providers.push({
      id: 'gemini',
      kind: 'gemini',
      label: 'Google Gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: geminiKey,
      model: env('GEMINI_MODEL') || 'gemini-2.0-flash',
    });
  }

  // Qwen via Alibaba Cloud Model Studio (DashScope). The endpoint is
  // OpenAI-compatible, so it reuses the same transport as the other providers.
  const qwenKey = env('DASHSCOPE_API_KEY') || env('QWEN_API_KEY');
  if (qwenKey) {
    providers.push({
      id: 'qwen',
      kind: 'openai',
      label: 'Qwen',
      baseUrl: (
        env('QWEN_BASE_URL') || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1'
      ).replace(/\/+$/, ''),
      apiKey: qwenKey,
      model: env('QWEN_MODEL') || 'qwen-plus',
    });
  }

  // Local Ollama runtime: free, keyless, offline and unlimited. It is the only
  // provider that needs no account, so it is preferred over the public keyless
  // endpoint whenever the daemon is reachable.
  if (env('OLLAMA_ENABLED') !== 'false') {
    providers.push({
      id: 'ollama',
      kind: 'openai',
      label: 'Ollama (local)',
      baseUrl: (env('OLLAMA_BASE_URL') || 'http://127.0.0.1:11434/v1').replace(/\/+$/, ''),
      // Ollama ignores the key but the OpenAI client requires a non-empty value.
      apiKey: env('OLLAMA_API_KEY') || 'ollama',
      model: env('OLLAMA_MODEL') || 'qwen2.5:1.5b',
    });
  }

  // Keyless public endpoint: lets the assistant answer arbitrary questions with
  // zero configuration. Set LLM_ALLOW_KEYLESS=false to require your own key.
  if (env('LLM_ALLOW_KEYLESS') !== 'false') {
    providers.push({
      id: 'pollinations',
      kind: 'openai',
      label: 'Pollinations',
      baseUrl: 'https://text.pollinations.ai/openai',
      model: env('POLLINATIONS_MODEL') || 'openai',
      serialized: true,
    });
  }

  const pinned = env('LLM_PROVIDER')?.toLowerCase();
  if (pinned) {
    const index = providers.findIndex(p => p.id === pinned);
    if (index > 0) providers.unshift(providers.splice(index, 1)[0]);
  }

  return providers;
}

/** True when at least one hosted provider is available. */
export function hasHostedProvider(): boolean {
  return resolveProviders().length > 0;
}

/** Provider ids in the order they will be attempted. */
export function providerChain(): string[] {
  return resolveProviders().map(p => p.id);
}

const RETRYABLE_STATUS = new Set([408, 409, 425, 429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 600;

/**
 * Per-provider mutex for endpoints that only serve one request at a time.
 *
 * The keyless endpoint rejects a second concurrent call with 429 "your previous
 * request is still running", so overlapping requests are queued here instead of
 * being retried into the same wall. The lock is held for the whole stream, not
 * just until the response headers arrive.
 */
const providerLocks = new Map<string, Promise<void>>();

/** Grace period after a stream ends before the next request may start. */
const PROVIDER_COOLDOWN_MS = 1_500;

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function acquireProviderLock(key: string): Promise<() => void> {
  const previous = providerLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>(resolve => {
    release = resolve;
  });
  // The next waiter also waits out a short cooldown, because the provider keeps
  // its single slot busy for a moment after our stream body ends.
  providerLocks.set(
    key,
    previous.then(() => current).then(() => delay(PROVIDER_COOLDOWN_MS))
  );
  await previous;
  return release;
}

/** Link a caller signal to a timeout so either one can cancel the request. */
function linkedSignal(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  if (!signal) return timeout;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, timeout]);

  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted || timeout.aborted) controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  timeout.addEventListener('abort', abort, { once: true });
  return controller.signal;
}

/**
 * Fetch with retries for transient failures.
 *
 * Retries network errors, timeouts and 5xx/429 responses. A provider-supplied
 * "Retry after Ns" is honoured when it is short enough to sit through; a longer
 * throttle fails fast so the caller can fall through to the next provider.
 */
async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: { label: string; signal?: AbortSignal; timeoutMs?: number }
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  let lastError: Error | null = null;
  let attempt = 0;
  let busyRetries = 0;

  while (attempt < MAX_ATTEMPTS) {
    attempt += 1;
    try {
      const res = await fetch(url, { ...init, signal: linkedSignal(options.signal, timeoutMs) });

      if (!RETRYABLE_STATUS.has(res.status)) return res;

      const detail = await res.text().catch(() => '');
      const retryAfter = parseRetryAfterMs(detail);
      const busy = isBusySlot(detail);

      // A busy slot is not a quota breach: the provider is still finishing the
      // previous answer, so it is worth waiting out with its own budget.
      if (busy && busyRetries < MAX_BUSY_RETRIES) {
        busyRetries += 1;
        attempt -= 1; // busy waits do not consume the transient-failure budget
        lastError = new Error(`${options.label} is busy with a previous request`);
        await delay(BUSY_SLOT_WAIT_MS);
        continue;
      }

      // The body has been consumed above, so rebuild the response before
      // handing it back or the caller sees an empty error payload.
      if (attempt >= MAX_ATTEMPTS || busy) {
        return new Response(detail, { status: res.status, statusText: res.statusText });
      }

      const waitMs = retryAfter ?? BASE_BACKOFF_MS * 2 ** (attempt - 1);

      if (waitMs > MAX_RETRY_WAIT_MS) {
        throw new Error(
          `${options.label} is rate limited${retryAfter ? ` (retry in ${Math.ceil(retryAfter / 1000)}s)` : ''}. ` +
            'Configure an API key for reliable answers.'
        );
      }

      lastError = new Error(
        `${options.label} HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`
      );
      await delay(waitMs);
    } catch (error) {
      // A caller abort is final: never retry it.
      if (options.signal?.aborted) throw error;
      if (error instanceof Error && error.message.includes('Configure an API key')) throw error;

      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt >= MAX_ATTEMPTS) break;
      await delay(BASE_BACKOFF_MS * 2 ** (attempt - 1));
    }
  }

  throw lastError ?? new Error(`${options.label} request failed`);
}

/** Yield newline-delimited lines from a response body. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let index = buffer.indexOf('\n');
      while (index >= 0) {
        yield buffer.slice(0, index).replace(/\r$/, '');
        buffer = buffer.slice(index + 1);
        index = buffer.indexOf('\n');
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) yield buffer.replace(/\r$/, '');
  } finally {
    reader.releaseLock();
  }
}

/** Extract the `data:` payloads from a server-sent-events body. */
async function* readSseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  for await (const line of readLines(body)) {
    if (!line.startsWith('data:')) continue;
    const payload = line.slice(5).trim();
    if (payload && payload !== '[DONE]') yield payload;
  }
}

function openAiRequest(
  provider: ProviderConfig,
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  stream: boolean
): { url: string; init: RequestInit } {
  return {
    url: `${provider.baseUrl}/chat/completions`,
    init: {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
        ...provider.extraHeaders,
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        temperature: 0.7,
        // Small models loop and repeat themselves without a light penalty, which
        // is the single biggest tell that a reply was machine-written.
        top_p: 0.95,
        frequency_penalty: 0.3,
        presence_penalty: 0.2,
        max_tokens: maxTokens,
        ...(stream ? { stream: true } : {}),
      }),
    },
  };
}

function geminiRequest(
  provider: ProviderConfig,
  system: string,
  turns: LlmTurn[],
  maxTokens: number,
  stream: boolean
): { url: string; init: RequestInit } {
  const method = stream ? 'streamGenerateContent?alt=sse&key=' : 'generateContent?key=';
  return {
    url: `${provider.baseUrl}/models/${provider.model}:${method}${provider.apiKey}`,
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map(turn => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        })),
        generationConfig: {
          temperature: 0.7,
          topP: 0.95,
          maxOutputTokens: maxTokens,
        },
      }),
    },
  };
}

async function callOpenAiCompatible(
  provider: ProviderConfig,
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  signal?: AbortSignal
): Promise<LlmReply> {
  const started = Date.now();
  const { url, init } = openAiRequest(provider, messages, maxTokens, false);
  const release = provider.serialized ? await acquireProviderLock(provider.id) : null;
  let res: Response;
  try {
    res = await fetchWithRetry(url, init, { label: provider.label, signal });
  } finally {
    release?.();
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(
      `${provider.label} HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`
    );
  }

  const data: any = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error(`${provider.label} returned an empty completion`);
  }

  return {
    reply: reply.trim(),
    provider: provider.id,
    model: typeof data?.model === 'string' ? data.model : provider.model,
    usage: {
      promptTokens: data?.usage?.prompt_tokens ?? 0,
      completionTokens: data?.usage?.completion_tokens ?? 0,
      latencyMs: Date.now() - started,
    },
  };
}

async function callGemini(
  provider: ProviderConfig,
  system: string,
  turns: LlmTurn[],
  maxTokens: number,
  signal?: AbortSignal
): Promise<LlmReply> {
  const started = Date.now();
  const { url, init } = geminiRequest(provider, system, turns, maxTokens, false);
  const res = await fetchWithRetry(url, init, { label: provider.label, signal });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(
      `${provider.label} HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`
    );
  }

  const data: any = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((part: any) => (typeof part?.text === 'string' ? part.text : ''))
    .join('');

  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error(`${provider.label} returned an empty completion`);
  }

  return {
    reply: reply.trim(),
    provider: provider.id,
    model: provider.model,
    usage: {
      promptTokens: data?.usageMetadata?.promptTokenCount ?? 0,
      completionTokens: data?.usageMetadata?.candidatesTokenCount ?? 0,
      latencyMs: Date.now() - started,
    },
  };
}

/** Stream text deltas from one provider. */
async function* streamProvider(
  provider: ProviderConfig,
  system: string,
  messages: Array<{ role: string; content: string }>,
  turns: LlmTurn[],
  maxTokens: number,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const isGemini = provider.kind === 'gemini';
  const { url, init } = isGemini
    ? geminiRequest(provider, system, turns, maxTokens, true)
    : openAiRequest(provider, messages, maxTokens, true);

  const release = provider.serialized ? await acquireProviderLock(provider.id) : null;
  let res: Response;
  try {
    res = await fetchWithRetry(url, init, {
      label: provider.label,
      signal,
      timeoutMs: STREAM_TIMEOUT_MS,
    });
  } catch (error) {
    release?.();
    throw error;
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    release?.();
    throw new Error(
      `${provider.label} HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`
    );
  }
  if (!res.body) {
    release?.();
    throw new Error(`${provider.label} returned no response body`);
  }

  try {
    for await (const payload of readSseData(res.body)) {
      let json: any;
      try {
        json = JSON.parse(payload);
      } catch {
        continue; // keep-alive or provider-specific noise
      }

      const text = isGemini
        ? json?.candidates?.[0]?.content?.parts
            ?.map((part: any) => (typeof part?.text === 'string' ? part.text : ''))
            .join('')
        : json?.choices?.[0]?.delta?.content;

      if (typeof text === 'string' && text) yield text;
    }
  } finally {
    // Hold the slot until the body is fully consumed, otherwise the next queued
    // request races the still-running upstream stream.
    release?.();
  }
}

/**
 * Answer a conversation with the first hosted provider that responds.
 * Throws when every provider fails, so the caller can fall back to Clarivex.ai.
 */
export async function chatWithLlm(
  turns: LlmTurn[],
  options: { mode?: string; persona?: string; maxTokens?: number; signal?: AbortSignal } = {}
): Promise<LlmReply> {
  const providers = resolveProviders();
  if (providers.length === 0) {
    throw new Error('No hosted LLM provider is configured');
  }

  const system = buildSystemPrompt(options.mode, options.persona);
  const maxTokens = options.maxTokens ?? 1024;
  const messages = [
    { role: 'system', content: system },
    ...turns.map(turn => ({ role: turn.role, content: turn.content })),
  ];

  const failures: string[] = [];

  for (const provider of providers) {
    try {
      return provider.kind === 'gemini'
        ? await callGemini(provider, system, turns, maxTokens, options.signal)
        : await callOpenAiCompatible(provider, messages, maxTokens, options.signal);
    } catch (error) {
      if (options.signal?.aborted) throw error;
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${provider.id}: ${message}`);
      console.warn(`[llm] ${provider.id} failed — ${message}`);
    }
  }

  throw new Error(`All LLM providers failed (${failures.join(' | ')})`);
}

/**
 * Stream an answer token by token.
 *
 * Providers are tried in order. A provider that fails before emitting any text
 * falls through to the next one; once text has been emitted the stream is
 * committed, because the client has already rendered a partial answer.
 */
export async function* streamLlm(
  turns: LlmTurn[],
  options: { mode?: string; persona?: string; maxTokens?: number; signal?: AbortSignal } = {}
): AsyncGenerator<string> {
  const providers = resolveProviders();
  if (providers.length === 0) {
    throw new Error('No hosted LLM provider is configured');
  }

  const system = buildSystemPrompt(options.mode, options.persona);
  const maxTokens = options.maxTokens ?? 1024;
  const messages = [
    { role: 'system', content: system },
    ...turns.map(turn => ({ role: turn.role, content: turn.content })),
  ];

  const failures: string[] = [];

  for (const provider of providers) {
    let emitted = false;
    try {
      for await (const delta of streamProvider(
        provider,
        system,
        messages,
        turns,
        maxTokens,
        options.signal
      )) {
        emitted = true;
        yield delta;
      }
      if (emitted) return;
      failures.push(`${provider.id}: empty stream`);
    } catch (error) {
      if (options.signal?.aborted) throw error;
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${provider.id}: ${message}`);
      console.warn(`[llm] ${provider.id} stream failed — ${message}`);
      if (emitted) throw error;
    }
  }

  throw new Error(`All LLM providers failed (${failures.join(' | ')})`);
}
