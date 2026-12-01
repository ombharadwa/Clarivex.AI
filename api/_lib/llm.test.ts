import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSystemPrompt, hasHostedProvider, providerChain } from './llm.js';

const PROVIDER_ENV = [
  'OPENAI_API_KEY',
  'GROQ_API_KEY',
  'OPENROUTER_API_KEY',
  'GEMINI_API_KEY',
  'GOOGLE_API_KEY',
  'DASHSCOPE_API_KEY',
  'QWEN_API_KEY',
  'QWEN_MODEL',
  'QWEN_BASE_URL',
  'OLLAMA_ENABLED',
  'OLLAMA_BASE_URL',
  'OLLAMA_MODEL',
  'OLLAMA_API_KEY',
  'LLM_PROVIDER',
  'LLM_ALLOW_KEYLESS',
];

function withEnv(overrides: Record<string, string | undefined>, fn: () => void) {
  const saved = new Map<string, string | undefined>();
  for (const key of PROVIDER_ENV) {
    saved.set(key, process.env[key]);
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    fn();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('buildSystemPrompt carries the company facts', () => {
  const prompt = buildSystemPrompt();
  assert.match(prompt, /Ahmedabad/);
  assert.match(prompt, /Rs 4L/);
  assert.match(prompt, /hello@clarivex\.ai/);
  assert.match(prompt, /Answer any question/);
});

test('buildSystemPrompt keeps off-topic answers free of company promotion', () => {
  const prompt = buildSystemPrompt();
  assert.match(prompt, /ONLY when the question is actually about Clarivex\.AI/);
  assert.match(prompt, /say nothing about the company/);
});

test('buildSystemPrompt adds mode and persona hints', () => {
  const prompt = buildSystemPrompt('coding', 'auditor');
  assert.match(prompt, /coding mode/);
  assert.match(prompt, /technical-auditor persona/);
});

test('buildSystemPrompt ignores inherited object keys', () => {
  const prompt = buildSystemPrompt('constructor', 'toString');
  assert.doesNotMatch(prompt, /native code/);
  assert.doesNotMatch(prompt, /function Object/);
  assert.equal(prompt, buildSystemPrompt());
});

test('buildSystemPrompt asks for a natural human voice', () => {
  const prompt = buildSystemPrompt();
  assert.match(prompt, /Answer first/);
  assert.match(prompt, /contractions/i);
  assert.match(prompt, /Match the user's length/);
  // The banned openers and filler are what make a reply read as machine-written.
  assert.match(prompt, /Great question/);
  assert.match(prompt, /I hope this helps/);
  assert.match(prompt, /No emoji/);
});

test('a configured API key enables the hosted provider', () => {
  withEnv({ OPENAI_API_KEY: 'sk-test', LLM_ALLOW_KEYLESS: 'false', OLLAMA_ENABLED: 'false' }, () => {
    assert.equal(hasHostedProvider(), true);
    assert.deepEqual(providerChain(), ['openai']);
  });
});

test('LLM_PROVIDER pins the provider order', () => {
  withEnv(
    {
      OPENAI_API_KEY: 'sk-test',
      GROQ_API_KEY: 'gsk-test',
      LLM_PROVIDER: 'groq',
      LLM_ALLOW_KEYLESS: 'false',
      OLLAMA_ENABLED: 'false',
    },
    () => {
      assert.deepEqual(providerChain(), ['groq', 'openai']);
    }
  );
});

test('keyless endpoint is used when no key is configured', () => {
  withEnv({ OLLAMA_ENABLED: 'false' }, () => {
    assert.deepEqual(providerChain(), ['pollinations']);
  });
});

test('a DashScope key enables Qwen', () => {
  withEnv(
    { DASHSCOPE_API_KEY: 'sk-qwen', LLM_ALLOW_KEYLESS: 'false', OLLAMA_ENABLED: 'false' },
    () => {
      assert.equal(hasHostedProvider(), true);
      assert.deepEqual(providerChain(), ['qwen']);
    }
  );
});

test('QWEN_API_KEY is accepted as an alias for DASHSCOPE_API_KEY', () => {
  withEnv({ QWEN_API_KEY: 'sk-qwen', LLM_ALLOW_KEYLESS: 'false', OLLAMA_ENABLED: 'false' }, () => {
    assert.deepEqual(providerChain(), ['qwen']);
  });
});

test('Qwen can be pinned ahead of other providers', () => {
  withEnv(
    {
      OPENAI_API_KEY: 'sk-test',
      DASHSCOPE_API_KEY: 'sk-qwen',
      LLM_PROVIDER: 'qwen',
      LLM_ALLOW_KEYLESS: 'false',
      OLLAMA_ENABLED: 'false',
    },
    () => {
      assert.deepEqual(providerChain(), ['qwen', 'openai']);
    }
  );
});

test('LLM_ALLOW_KEYLESS=false disables the keyless fallback', () => {
  withEnv({ LLM_ALLOW_KEYLESS: 'false', OLLAMA_ENABLED: 'false' }, () => {
    assert.equal(hasHostedProvider(), false);
    assert.deepEqual(providerChain(), []);
  });
});

test('the local Ollama runtime is used with no key and no signup', () => {
  withEnv({ LLM_ALLOW_KEYLESS: 'false' }, () => {
    assert.equal(hasHostedProvider(), true);
    assert.deepEqual(providerChain(), ['ollama']);
  });
});

test('Ollama is preferred over the public keyless endpoint', () => {
  withEnv({}, () => {
    assert.deepEqual(providerChain(), ['ollama', 'pollinations']);
  });
});

test('OLLAMA_ENABLED=false removes the local provider', () => {
  withEnv({ OLLAMA_ENABLED: 'false' }, () => {
    assert.deepEqual(providerChain(), ['pollinations']);
  });
});

test('a hosted key still outranks the local runtime', () => {
  withEnv({ OPENAI_API_KEY: 'sk-test' }, () => {
    assert.deepEqual(providerChain(), ['openai', 'ollama', 'pollinations']);
  });
});

test('Groq defaults to a model that is actually on the free tier', () => {
  withEnv({ GROQ_API_KEY: 'gsk-test', LLM_ALLOW_KEYLESS: 'false', OLLAMA_ENABLED: 'false' }, () => {
    assert.deepEqual(providerChain(), ['groq']);
  });
  // llama-3.3-70b-versatile is Enterprise-only, so it must not be the default.
  const source = readFileSync(new URL('./llm.ts', import.meta.url), 'utf8');
  assert.match(source, /GROQ_MODEL'\) \|\| 'openai\/gpt-oss-120b'/);
  assert.doesNotMatch(source, /GROQ_MODEL'\) \|\| 'llama-3\.3-70b-versatile'/);
});
