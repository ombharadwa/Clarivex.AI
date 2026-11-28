// Vercel routes known API paths to their own functions (chat, health, ai/status).
// Anything else that reaches this catch-all must answer with JSON so the SPA
// never receives an HTML error page in place of an API response.
export default function handler(req: any, res: any) {
  const path = String(req.url || '').split('?')[0];
  res.setHeader('Cache-Control', 'no-store');
  res.status(404).json({ error: 'API route not found', path });
}
