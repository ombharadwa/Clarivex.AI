# Clarivex.AI

Clarivex.AI is an AI-driven software and digital transformation platform built as a modern full-stack React SPA with Express and Vite.

## Features

- **Enterprise Landing & Multi-View Navigation**:
  - **Home**: Interactive hero with particles, animated KPI counters, live Clarivex Intelligence Dashboard, trust ticker, services cards, live AI experience chat preview, real-time analytics graphs, 7-step development process, and enterprise value propositions.
  - **About Us**: Company mission, geometric branding visual, key milestones (2025 Founded, Ahmedabad HQ, 7+ industries), core values, and Founder & CEO leadership profile.
  - **Services**: Detailed catalog of Artificial Intelligence Services (Chatbots, Automation, Agents, Predictive Analytics, Generative AI, NLP) and Software Development Solutions (Web apps, ERP/CRM, SaaS, Mobile).
  - **Industries**: Dedicated solutions for Healthcare, Finance & Banking, Government, Retail & E-Commerce, Education, Manufacturing, and Logistics.
  - **Careers**: Active job listings (AI/ML Engineer, Full Stack Developer, Product Designer, Business Development Executive) with direct application links.
  - **Contact**: Interactive consultation booking form with validation and confirmation.

- **AI Workspace**:
  - Specialized AI Modes: *Ask Anything (General)*, *Research*, *Code & Debug*, *Business Strategy*, and *Document Intelligence*.
  - Multi-conversation history with persistent browser storage.
  - Multi-format file attachment analyzer (PDF, Word, Excel, source code, images).
  - Model selection (Balanced, Fast, Deep), token counter, regenerate and copy responses.

- **Floating AI Assistant**:
  - Global floating chat widget with speech synthesis (Text-to-Speech) and on-device voice input.
  - Connected to backend `/api/chat`, answered by a hosted LLM with Clarivex.ai as the offline fallback.

- **Answer backend**:
  - `/api/chat` routes to a hosted chat-completions provider so the assistant can answer arbitrary questions (general knowledge, science, coding, maths, history) as well as Clarivex.AI questions.
  - Supported providers: Groq, Google Gemini, OpenRouter (all with free tiers) and OpenAI (paid). The first configured key wins; failures fall through to the next provider.
  - With no key configured, a keyless public endpoint is used so the assistant still works out of the box. Set `LLM_ALLOW_KEYLESS=false` to require your own key.
  - Clarivex.ai remains the final offline fallback, guarded so it only answers on-brand questions instead of returning unrelated text.

- **Abuse protection**:
  - `/api/chat` is rate limited per client with a token bucket (burst 20, sustained ~12 req/min). Over-limit requests get `429` with a `Retry-After` header.
  - Set `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` to share the limit across every serverless instance; otherwise it is per-process.
  - Payloads are capped before they reach the LLM: 40 messages, 24,000 conversation characters, 5 attachments of 6,000 characters each.
  - CORS is an allowlist. Set `ALLOWED_ORIGINS` to the origins that may call the API; same-origin and `localhost` requests are always allowed.

- **Streaming**:
  - Answers stream token by token over server-sent events, so text appears as it is generated instead of after a long pause.
  - Send `stream: true` to `/api/chat` to opt in; the response is `text/event-stream` with `delta` / `done` / `error` events. Omitting it returns the original JSON shape.
  - Client disconnects abort the upstream provider request, so a cancelled answer stops costing tokens.

- **Clarivex.ai (local model)**:
  - A 5.4M-parameter decoder-only transformer trained from scratch on Clarivex.AI domain knowledge.
  - Pure-TypeScript inference runtime — no native dependencies, no network calls.
  - Full training pipeline in [`ml/`](./ml): corpus builder, BPE tokenizer, PyTorch trainer, weight exporter.

- **Design & Theme**:
  - Dark mode by default with seamless Light mode toggle.
  - Responsive layout for desktop, tablet, and mobile.
  - Interactive mouse cursor follower.

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Typecheck
npm run lint

# Run tests
npm test

# Build for production
npm run build
```

No environment variables are required to run the app. Clarivex.ai loads its weights from `ml/artifacts/` at startup, and the keyless LLM endpoint answers general questions.

For reliable, production-grade answers, copy `.env.example` to `.env.local` and set one **free** provider key:

```bash
GROQ_API_KEY=gsk_...          # free tier, fastest
GEMINI_API_KEY=...            # free tier, no credit card
OPENROUTER_API_KEY=sk-or-...  # defaults to a $0 model
```

See [`.env.example`](./.env.example) for every supported variable.

## Project layout

- `src/` — React SPA (views, components, contexts, SEO helpers).
- `server.ts` — Express server used by `npm run dev` / `npm start`; serves the SPA and the `/api/*` routes.
- `api/` — Vercel serverless handlers (`chat`, `health`, `ai/status`) plus the shared runtime in `api/_lib/`: `clarivex1.ts` (local inference), `llm.ts` (hosted provider bridge + streaming), `guard.ts` (out-of-domain guard), `limits.ts` (rate limiting, input caps, CORS allowlist), `sse.ts` (server-sent-events writer).
- `src/utils/chatStream.ts` — browser client for the streaming endpoint, shared by the workspace, the home demo and the floating widget.
- `public/` — static files copied verbatim into `dist/` by Vite. This includes the standalone `ai-workspace.html` page and the `chatbot.js` widget client.
- `ml/` — training pipeline and exported weights.

## Training Clarivex.ai

All model knowledge lives in [`ml/knowledge.py`](./ml/knowledge.py). To change what the model knows, edit that file and re-run the pipeline:

```bash
python ml/build_corpus.py        # expand knowledge into a JSONL corpus
python ml/train_tokenizer.py     # train the BPE tokenizer
python ml/train.py --steps 2500  # train and export weights to ml/artifacts/
```

The exported `model.json` + `model.bin` are consumed directly by [`api/_lib/clarivex1.ts`](./api/_lib/clarivex1.ts).

