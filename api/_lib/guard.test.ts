import test from 'node:test';
import assert from 'node:assert/strict';
import { isOnDomain, isThrottleError, OUT_OF_DOMAIN_REPLY, BUSY_REPLY } from './guard.js';

test('isOnDomain accepts Clarivex company questions', () => {
  assert.equal(isOnDomain('What are your pricing tiers?'), true);
  assert.equal(isOnDomain('Which industries do you serve?'), true);
  assert.equal(isOnDomain('Are you hiring?'), true);
  assert.equal(isOnDomain('Tell me about Clarivex'), true);
  assert.equal(isOnDomain('Do you build SaaS platforms?'), true);
});

test('isOnDomain rejects general-knowledge questions', () => {
  assert.equal(isOnDomain('What is the capital of France?'), false);
  assert.equal(isOnDomain('Explain quantum entanglement'), false);
  assert.equal(isOnDomain('Who won the 2018 FIFA World Cup?'), false);
});

test('isOnDomain rejects off-domain questions that share a generic word', () => {
  // These used to pass because "help me", "project" and "plan" were domain terms.
  assert.equal(isOnDomain('help me understand photosynthesis'), false);
  assert.equal(isOnDomain('What is a good project management book?'), false);
  assert.equal(isOnDomain('Explain the plan for the Apollo mission'), false);
  assert.equal(isOnDomain('How do I write a cover letter for a job?'), false);
});

test('out-of-domain reply points the user at a real contact', () => {
  assert.match(OUT_OF_DOMAIN_REPLY, /hello@clarivex\.ai/);
  assert.match(OUT_OF_DOMAIN_REPLY, /Clarivex\.AI/);
});

test('isThrottleError separates capacity limits from real outages', () => {
  assert.equal(isThrottleError(new Error('Pollinations HTTP 429: RATE_LIMITED')), true);
  assert.equal(isThrottleError(new Error('Your previous request is still running')), true);
  assert.equal(isThrottleError(new Error('All LLM providers failed (pollinations: rate limited)')), true);
  assert.equal(isThrottleError(new Error('Pollinations HTTP 500: internal error')), false);
  assert.equal(isThrottleError(new Error('fetch failed')), false);
  assert.equal(isThrottleError(null), false);
  assert.equal(isThrottleError(undefined), false);
});

test('busy reply tells the user how to remove the limit', () => {
  assert.match(BUSY_REPLY, /rate limit/i);
  assert.match(BUSY_REPLY, /\.env\.example/);
});
