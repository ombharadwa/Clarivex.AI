/**
 * Client for the streaming chat endpoint.
 *
 * The server answers with server-sent events, but `EventSource` cannot POST, so
 * this reads the body with a plain `fetch` + `ReadableStream` reader instead.
 */

export interface ChatStreamHandlers {
  /** Called for every text delta as it arrives. */
  onDelta: (text: string) => void;
  /** Called once when the answer is complete. */
  onDone?: (meta: { model?: string; provider?: string }) => void;
  /** Called when the server reports an error mid-stream. */
  onError?: (message: string) => void;
}

export interface ChatStreamRequest {
  messages: Array<{ role: string; content: string }>;
  mode?: string;
  persona?: string;
  /** Speed/depth trade-off chosen in the workspace header. */
  model?: string;
  files?: Array<{ name?: string; mime?: string; data?: string; text?: string }>;
  signal?: AbortSignal;
}

/** Raised when the endpoint answers with a non-2xx status. */
export class ChatApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ChatApiError';
    this.status = status;
  }
}

/**
 * POST to /api/chat and stream the answer.
 *
 * Resolves with the full text once the stream ends. Throws `ChatApiError` for
 * HTTP failures and `AbortError` when the caller cancels.
 */
export async function streamChat(
  request: ChatStreamRequest,
  handlers: ChatStreamHandlers
): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      signal: request.signal,
      body: JSON.stringify({ ...request, stream: true }),
    });
  } catch (err: any) {
    // A caller abort must stay an AbortError so the UI can ignore it.
    if (err?.name === 'AbortError') throw err;
    // fetch only rejects on network-level failures, which in practice means the
    // API route is not being served (dev server down, or a static-only deploy).
    throw new ChatApiError(
      'Could not reach the chat API. Make sure the app is running with "npm run dev" so /api/chat is served.',
      0
    );
  }

  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    let message = `Chat API error (HTTP ${res.status})`;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) message = parsed.error;
    } catch {
      if (!raw && res.status >= 500) {
        message = `Chat API unavailable (HTTP ${res.status}). Start the app with "npm run dev" so /api/chat is served.`;
      }
    }
    throw new ChatApiError(message, res.status);
  }

  if (!res.body) throw new ChatApiError('The chat API returned an empty response.', res.status);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let finished = false;
  let streamError: string | null = null;

  const handleLine = (line: string) => {
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload) return;

    let event: any;
    try {
      event = JSON.parse(payload);
    } catch {
      return;
    }

    if (event.type === 'delta' && typeof event.text === 'string') {
      full += event.text;
      handlers.onDelta(event.text);
    } else if (event.type === 'done') {
      finished = true;
      handlers.onDone?.({ model: event.model, provider: event.provider });
    } else if (event.type === 'error') {
      finished = true;
      const message: string = event.error || 'The answer service is unavailable.';
      streamError = message;
      handlers.onError?.(message);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let index = buffer.indexOf('\n');
      while (index >= 0) {
        handleLine(buffer.slice(0, index).replace(/\r$/, ''));
        buffer = buffer.slice(index + 1);
        index = buffer.indexOf('\n');
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) handleLine(buffer.replace(/\r$/, ''));
  } finally {
    reader.releaseLock();
  }

  if (streamError) {
    // Surface the server's reason instead of returning an empty answer that the
    // caller would render as a blank bubble.
    throw new ChatApiError(streamError, res.status);
  }

  if (!finished && !full) {
    throw new ChatApiError('The chat API closed the connection without an answer.', res.status);
  }

  return full;
}
