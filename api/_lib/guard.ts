/**
 * Out-of-domain guard for the Clarivex.ai fallback.
 *
 * Clarivex.ai is a 5.4M-parameter model trained on a small curated corpus. It
 * reproduces memorised answers and produces unrelated text for anything else,
 * so the fallback must only run when the question is plausibly on-brand.
 * Otherwise we return an honest message instead of confident nonsense.
 */

/**
 * Terms that indicate a Clarivex.AI question.
 *
 * Deliberately narrow: generic words like "help me" or "project" used to be in
 * this list, which let off-domain questions ("help me understand photosynthesis")
 * through to the memorisation model and produce unrelated text. When in doubt,
 * leave a term out — the fallback then answers honestly instead of guessing.
 */
const DOMAIN_TERMS = [
  'clarivex',
  'your service',
  'your services',
  'your pricing',
  'your price',
  'your cost',
  'pricing tier',
  'pricing plan',
  'engagement tier',
  'which industries',
  'industries do you',
  'healthcare',
  'finance',
  'banking',
  'government',
  'retail',
  'e-commerce',
  'ecommerce',
  'education',
  'manufacturing',
  'logistics',
  'ai chatbot',
  'chatbot',
  'ai automation',
  'ai agent',
  'ai agents',
  'predictive analytics',
  'generative ai',
  'llm fine-tuning',
  'rag',
  'nlp',
  'erp',
  'crm',
  'saas',
  'web application',
  'web app',
  'mobile app',
  'mvp',
  'consultation',
  'contact you',
  'contact page',
  'careers',
  'career',
  'hiring',
  'open roles',
  'job opening',
  'internship',
  'founder',
  'ceo',
  'your mission',
  'your values',
  'headquarters',
  'where are you',
  'ahmedabad',
  'your company',
  'your team',
  'your process',
  'your proposal',
  'get a quote',
  'book a demo',
  'who are you',
  'what can you do',
  'what do you do',
];

/** True when the question is plausibly answerable from the Clarivex corpus. */
export function isOnDomain(question: string): boolean {
  const text = question.toLowerCase();
  return DOMAIN_TERMS.some(term => text.includes(term));
}

export const OUT_OF_DOMAIN_REPLY =
  "I can't answer that one reliably right now. My built-in model only covers Clarivex.AI topics — our services, industries, pricing, process and careers — and the general-knowledge service is temporarily unavailable.\n\n" +
  'You can ask me about Clarivex.AI, or reach the team directly at hello@clarivex.ai.';

/**
 * Shown when the hosted provider is reachable but throttled.
 *
 * The keyless endpoint allows one answer at a time per IP, so a burst of
 * questions queues up and the later ones are rejected. That is a capacity
 * limit, not a broken deployment, so the message says so instead of surfacing
 * a raw HTTP 429.
 */
export const BUSY_REPLY =
  "I'm handling a lot of questions right now and hit a rate limit on the answer service. Please try again in a few seconds.\n\n" +
  'For unlimited, instant answers, add a free API key (Qwen, Groq or Gemini) — see `.env.example` for the one-line setup.';

/** True when a provider failure was a throttle rather than a real outage. */
export function isThrottleError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /rate limited|HTTP 429|RATE_LIMITED|previous request is still running|too many requests/i.test(
    message,
  );
}
