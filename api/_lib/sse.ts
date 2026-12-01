/**
 * Server-sent-events plumbing for the streaming chat endpoint.
 *
 * The wire format is deliberately small so the browser can parse it with a
 * plain `fetch` + `ReadableStream` reader (no EventSource, which cannot POST):
 *
 *   data: {"type":"delta","text":"Hel"}\n\n
 *   data: {"type":"done","model":"...","provider":"..."}\n\n
 *   data: {"type":"error","error":"..."}\n\n
 */

export interface SseWriter {
  delta: (text: string) => void;
  done: (meta: Record<string, unknown>) => void;
  error: (message: string) => void;
  close: () => void;
}

/** Prepare a response for SSE and return a writer. */
export function openSse(res: any): SseWriter {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  // Stops nginx and similar proxies from buffering the stream.
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let closed = false;

  const write = (payload: unknown) => {
    if (closed) return;
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch {
      closed = true;
    }
  };

  return {
    delta: text => write({ type: 'delta', text }),
    done: meta => write({ type: 'done', ...meta }),
    error: message => write({ type: 'error', error: message }),
    close: () => {
      if (closed) return;
      closed = true;
      try {
        res.end();
      } catch {
        /* already closed by the client */
      }
    },
  };
}

/** True when the client asked for a streamed response. */
export function wantsStream(body: any): boolean {
  return body?.stream === true;
}
