/**
 * Request limits for /api/chat.
 *
 * The chat endpoint proxies to a hosted LLM, so an unthrottled endpoint is a
 * direct billing and quota risk. This module provides a per-client token bucket
 * plus input caps.
 *
 * The default bucket is in-process: exact on a single Express server, but on
 * Vercel each instance keeps its own bucket, so the effective limit is
 * (limit x warm instances). Set UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN to use a shared counter instead.
 */

export interface RateLimitOptions {
  /** Burst size: how many requests can arrive back-to-back. */
  capacity: number;
  /** Sustained refill rate, in requests per second. */
  refillPerSecond: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function positiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const DEFAULT_RATE_LIMIT: RateLimitOptions = {
  capacity: positiveNumber(process.env.CHAT_RATE_CAPACITY, 20),
  // 0.2/s = 12 requests per minute sustained, with a burst of 20.
  refillPerSecond: positiveNumber(process.env.CHAT_RATE_REFILL, 0.2),
};

/** Hard caps on what a single request may contain. */
export const INPUT_LIMITS = {
  maxMessages: 40,
  maxTotalChars: 24_000,
  maxAttachments: 5,
  maxAttachmentChars: 6_000,
  maxAttachmentTotalChars: 20_000,
} as const;

const MAX_TRACKED_CLIENTS = 10_000;

const buckets = new Map<string, { tokens: number; updatedAt: number }>();

function evictOldest(): void {
  let oldestKey: string | null = null;
  let oldestAt = Infinity;
  for (const [key, bucket] of buckets) {
    if (bucket.updatedAt < oldestAt) {
      oldestAt = bucket.updatedAt;
      oldestKey = key;
    }
  }
  if (oldestKey !== null) buckets.delete(oldestKey);
}

/** Consume one token for `clientId`. */
export function checkRateLimit(
  clientId: string,
  options: RateLimitOptions = DEFAULT_RATE_LIMIT
): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(clientId);

  if (!bucket) {
    if (buckets.size >= MAX_TRACKED_CLIENTS) evictOldest();
    buckets.set(clientId, { tokens: options.capacity - 1, updatedAt: now });
    return { allowed: true, remaining: options.capacity - 1, retryAfterSeconds: 0 };
  }

  const elapsedSeconds = (now - bucket.updatedAt) / 1000;
  bucket.tokens = Math.min(
    options.capacity,
    bucket.tokens + elapsedSeconds * options.refillPerSecond
  );
  bucket.updatedAt = now;

  if (bucket.tokens < 1) {
    const deficit = 1 - bucket.tokens;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(deficit / options.refillPerSecond)),
    };
  }

  bucket.tokens -= 1;
  return { allowed: true, remaining: Math.floor(bucket.tokens), retryAfterSeconds: 0 };
}

/** Test helper: drop all buckets. */
export function resetRateLimits(): void {
  buckets.clear();
}

/**
 * Shared limiter backed by Upstash Redis.
 *
 * Uses a fixed-window counter, which is coarser than the token bucket but is
 * consistent across every serverless instance. Enabled only when both
 * UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set.
 */
export function hasSharedRateLimit(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function checkSharedRateLimit(
  clientId: string,
  options: RateLimitOptions
): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  // Window length chosen so the sustained rate matches the token bucket.
  const windowSeconds = Math.max(1, Math.ceil(options.capacity / options.refillPerSecond));
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const key = `clarivex:chat:${clientId}:${window}`;

  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, String(windowSeconds)],
      ]),
      signal: AbortSignal.timeout(2000),
    });

    if (!res.ok) return null;

    const data: any = await res.json();
    const count = Number(data?.[0]?.result);
    if (!Number.isFinite(count)) return null;

    if (count > options.capacity) {
      const secondsIntoWindow = Math.floor(Date.now() / 1000) % windowSeconds;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, windowSeconds - secondsIntoWindow),
      };
    }

    return { allowed: true, remaining: Math.max(0, options.capacity - count), retryAfterSeconds: 0 };
  } catch {
    // Redis unreachable: fall back to the in-process bucket rather than
    // failing the request.
    return null;
  }
}

/**
 * Consume one token for `clientId`.
 *
 * Uses the shared Redis counter when configured, otherwise the in-process
 * token bucket.
 */
export async function checkRateLimitAsync(
  clientId: string,
  options: RateLimitOptions = DEFAULT_RATE_LIMIT
): Promise<RateLimitResult> {
  const shared = await checkSharedRateLimit(clientId, options);
  return shared ?? checkRateLimit(clientId, options);
}

/** Best-effort client identity behind a proxy. */
export function getClientId(req: any): string {
  const forwarded = req?.headers?.['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const first = typeof raw === 'string' ? raw.split(',')[0].trim() : '';
  if (first) return first;
  return req?.socket?.remoteAddress || req?.ip || 'unknown';
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

/** Reject oversized or malformed chat payloads before they reach the LLM. */
export function validateChatInput(messages: unknown, files: unknown): ValidationResult {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, error: 'Messages array is required' };
  }
  if (messages.length > INPUT_LIMITS.maxMessages) {
    return { ok: false, error: `Too many messages (max ${INPUT_LIMITS.maxMessages})` };
  }

  let totalChars = 0;
  for (const message of messages) {
    const content = (message as any)?.content;
    if (typeof content !== 'string') {
      return { ok: false, error: 'Each message needs a string content field' };
    }
    totalChars += content.length;
  }
  if (totalChars > INPUT_LIMITS.maxTotalChars) {
    return {
      ok: false,
      error: `Conversation too long (max ${INPUT_LIMITS.maxTotalChars} characters)`,
    };
  }

  if (files !== undefined && files !== null) {
    if (!Array.isArray(files)) {
      return { ok: false, error: 'files must be an array' };
    }
    if (files.length > INPUT_LIMITS.maxAttachments) {
      return { ok: false, error: `Too many attachments (max ${INPUT_LIMITS.maxAttachments})` };
    }

    let attachmentChars = 0;
    for (const file of files) {
      const text = (file as any)?.text;
      if (typeof text !== 'string') continue;
      if (text.length > INPUT_LIMITS.maxAttachmentChars) {
        return {
          ok: false,
          error: `Attachment text too long (max ${INPUT_LIMITS.maxAttachmentChars} characters each)`,
        };
      }
      attachmentChars += text.length;
    }
    if (attachmentChars > INPUT_LIMITS.maxAttachmentTotalChars) {
      return {
        ok: false,
        error: `Attachments too large in total (max ${INPUT_LIMITS.maxAttachmentTotalChars} characters)`,
      };
    }
  }

  return { ok: true };
}

/**
 * Resolve the CORS origin for a request.
 *
 * Returns the origin to echo back, or null when the request must be rejected.
 * A missing Origin header (same-origin fetch, curl, server-to-server) is allowed.
 */
export function resolveAllowedOrigin(origin: string | undefined): string | null {
  if (!origin) return null;

  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);

  if (configured.includes(origin)) return origin;

  // Local development origins are always allowed.
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;

  return null;
}

/** The host the request was addressed to, honouring proxy headers. */
export function requestHost(req: any): string {
  const forwarded = req?.headers?.['x-forwarded-host'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const host = typeof raw === 'string' && raw.trim() ? raw.split(',')[0].trim() : req?.headers?.host;
  return typeof host === 'string' ? host.trim().toLowerCase() : '';
}

/**
 * True when the request is not cross-origin.
 *
 * Browsers attach an `Origin` header to same-origin POST requests too, so a
 * missing header is not the only same-origin case: the origin's host must also
 * be compared against the host the request was addressed to.
 */
export function isSameOriginRequest(origin: string | undefined, req?: any): boolean {
  if (!origin) return true;

  const host = requestHost(req);
  if (!host) return false;

  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}
