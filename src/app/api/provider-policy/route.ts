import { connection } from 'next/server';

export async function GET() {
  await connection();
  const known = ['groq', 'anthropic-claude', 'google-gemini', 'openai-chatgpt', 'perplexity-ai', 'microsoft-copilot'];
  const configured = (process.env.AQUAROUTE_ALLOWED_PROVIDERS || '').split(',').map(x => x.trim().toLowerCase());
  const allowed = process.env.AQUAROUTE_DISABLE_CLOUD === 'true' ? [] : known.filter(x => configured.includes(x) && (x !== 'groq' || process.env.AQUAROUTE_ENABLE_GROQ === 'true'));
  return Response.json({ allowed }, { headers: { 'Cache-Control': 'no-store' } });
}
