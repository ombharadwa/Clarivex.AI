import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  checkRateLimitAsync,
  getClientId,
  hasSharedRateLimit,
  INPUT_LIMITS,
  isSameOriginRequest,
  resetRateLimits,
  resolveAllowedOrigin,
  validateChatInput,
} from './limits.js';

const FAST = { capacity: 3, refillPerSecond: 1 };

test('rate limit allows a burst then throttles', () => {
  resetRateLimits();
  const client = 'burst-client';

  for (let i = 0; i < FAST.capacity; i += 1) {
    assert.equal(checkRateLimit(client, FAST).allowed, true, `request ${i + 1} should pass`);
  }

  const blocked = checkRateLimit(client, FAST);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds >= 1);
});

test('rate limit refills over time', async () => {
  resetRateLimits();
  const client = 'refill-client';
  const options = { capacity: 1, refillPerSecond: 20 };

  assert.equal(checkRateLimit(client, options).allowed, true);
  assert.equal(checkRateLimit(client, options).allowed, false);

  await new Promise(resolve => setTimeout(resolve, 120));

  assert.equal(checkRateLimit(client, options).allowed, true);
});

test('rate limit tracks clients independently and resets', () => {
  resetRateLimits();
  assert.equal(checkRateLimit('a', FAST).allowed, true);
  assert.equal(checkRateLimit('b', FAST).allowed, true);

  resetRateLimits();
  for (let i = 0; i < FAST.capacity; i += 1) {
    assert.equal(checkRateLimit('a', FAST).allowed, true);
  }
});

test('getClientId prefers the first forwarded address', () => {
  assert.equal(getClientId({ headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' } }), '1.2.3.4');
  assert.equal(getClientId({ headers: {}, socket: { remoteAddress: '9.9.9.9' } }), '9.9.9.9');
  assert.equal(getClientId({ headers: {} }), 'unknown');
});

test('validateChatInput accepts a normal conversation', () => {
  assert.deepEqual(
    validateChatInput([{ role: 'user', content: 'What is your pricing?' }], []),
    { ok: true }
  );
});

test('validateChatInput rejects malformed and oversized payloads', () => {
  assert.equal(validateChatInput(undefined, []).ok, false);
  assert.equal(validateChatInput([], []).ok, false);
  assert.equal(validateChatInput([{ role: 'user', content: 42 }], []).ok, false);

  const tooMany = Array.from({ length: INPUT_LIMITS.maxMessages + 1 }, () => ({
    role: 'user',
    content: 'hi',
  }));
  assert.equal(validateChatInput(tooMany, []).ok, false);

  const tooLong = [{ role: 'user', content: 'x'.repeat(INPUT_LIMITS.maxTotalChars + 1) }];
  assert.equal(validateChatInput(tooLong, []).ok, false);

  const tooManyFiles = Array.from({ length: INPUT_LIMITS.maxAttachments + 1 }, () => ({
    name: 'a.txt',
    text: 'hi',
  }));
  assert.equal(validateChatInput([{ role: 'user', content: 'hi' }], tooManyFiles).ok, false);

  const bigFile = [{ name: 'a.txt', text: 'x'.repeat(INPUT_LIMITS.maxAttachmentChars + 1) }];
  assert.equal(validateChatInput([{ role: 'user', content: 'hi' }], bigFile).ok, false);

  assert.equal(validateChatInput([{ role: 'user', content: 'hi' }], 'nope').ok, false);
});

test('resolveAllowedOrigin honours the allowlist and localhost', () => {
  const previous = process.env.ALLOWED_ORIGINS;
  process.env.ALLOWED_ORIGINS = 'https://clarivex.ai, https://www.clarivex.ai';

  try {
    assert.equal(resolveAllowedOrigin('https://clarivex.ai'), 'https://clarivex.ai');
    assert.equal(resolveAllowedOrigin('https://www.clarivex.ai'), 'https://www.clarivex.ai');
    assert.equal(resolveAllowedOrigin('http://localhost:5173'), 'http://localhost:5173');
    assert.equal(resolveAllowedOrigin('http://127.0.0.1:3000'), 'http://127.0.0.1:3000');
    assert.equal(resolveAllowedOrigin('https://evil.example'), null);
    assert.equal(resolveAllowedOrigin(undefined), null);
  } finally {
    if (previous === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = previous;
  }
});

test('isSameOriginRequest compares the origin host to the request host', () => {
  assert.equal(isSameOriginRequest(undefined), true);
  const req = { headers: { host: 'clarivex.ai' } };
  assert.equal(isSameOriginRequest('https://clarivex.ai', req), true);
  assert.equal(isSameOriginRequest('https://evil.example', req), false);

  const proxied = { headers: { host: 'internal:3000', 'x-forwarded-host': 'www.clarivex.ai' } };
  assert.equal(isSameOriginRequest('https://www.clarivex.ai', proxied), true);

  // No host to compare against: treat as cross-origin so the allowlist decides.
  assert.equal(isSameOriginRequest('https://clarivex.ai', { headers: {} }), false);
});

test('checkRateLimitAsync falls back to the in-process bucket without Redis', async () => {
  const savedUrl = process.env.UPSTASH_REDIS_REST_URL;
  const savedToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  try {
    assert.equal(hasSharedRateLimit(), false);
    resetRateLimits();

    const options = { capacity: 2, refillPerSecond: 1 };
    assert.equal((await checkRateLimitAsync('async-client', options)).allowed, true);
    assert.equal((await checkRateLimitAsync('async-client', options)).allowed, true);
    assert.equal((await checkRateLimitAsync('async-client', options)).allowed, false);
  } finally {
    if (savedUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = savedUrl;
    if (savedToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = savedToken;
  }
});
