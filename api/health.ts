import { getClarivex1 } from './_lib/clarivex1.js';
import { hasHostedProvider } from './_lib/llm.js';

export default function handler(_req: any, res: any) {
  const model = getClarivex1();

  res.status(200).json({
    status: 'ok',
    service: 'Clarivex.AI API',
    model: model ? model.name : 'not-loaded',
    externalProviders: hasHostedProvider(),
    timestamp: new Date().toISOString(),
  });
}
