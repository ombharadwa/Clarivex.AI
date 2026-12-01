import { getClarivex1 } from '../_lib/clarivex1.js';
import { hasHostedProvider } from '../_lib/llm.js';

export default function handler(_req: any, res: any) {
  const model = getClarivex1();

  res.status(200).json({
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
}
