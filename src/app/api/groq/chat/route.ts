import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { cloudPolicyAllows, RequestLimiter, validateChat } from '@/lib/gatewayPolicy';

const limiter = new RequestLimiter();
const approvedModels = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];
const hash = (s: string) => createHash('sha256').update(s).digest();
function limit(name: string, fallback: number) {
  const n = Number(process.env[name]);
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, 100000) : fallback;
}
export async function POST(req: Request) {
  const id = randomUUID();
  const reply = (error: string, status: number) => Response.json({ error, requestId: id }, { status, headers: { 'Cache-Control': 'no-store' } });
  const token = process.env.AQUAROUTE_GATEWAY_TOKEN || '';
  if (token.length < 32 || !timingSafeEqual(hash(req.headers.get('authorization') || ''), hash('Bearer ' + token))) return reply('Gateway authentication required.', 401);
  if (process.env.AQUAROUTE_DISABLE_CLOUD === 'true' || process.env.AQUAROUTE_ENABLE_GROQ !== 'true' ||
      !(process.env.AQUAROUTE_ALLOWED_PROVIDERS || '').split(',').map(x => x.trim().toLowerCase()).includes('groq')) return reply('Groq is not enabled by server policy.', 403);
  // Only trust a header if the deployment proxy removes incoming copies and sets it itself.
  const header = process.env.AQUAROUTE_TRUSTED_IP_HEADER;
  const client = header ? (req.headers.get(header) || 'unknown') : 'shared';
  if (!limiter.take(client, Date.now(), limit('AQUAROUTE_REQUESTS_PER_MINUTE', 20), limit('AQUAROUTE_REQUESTS_PER_DAY', 200))) return reply('Gateway request limit reached.', 429);
  let body: unknown;
  try {
    const reader = req.body?.getReader();
    if (!reader) return reply('Missing request body.', 400);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0, content = '';
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > 65536) return reply('Request too large.', 413);
        content += decoder.decode(chunk.value, { stream: true });
      }
      body = JSON.parse(content + decoder.decode());
    } finally { await reader.cancel().catch(() => undefined); }
  } catch { return reply('Invalid JSON.', 400); }
  const b = body as Record<string, unknown> | null;
  if (!cloudPolicyAllows(b?.policy)) return reply('Cloud execution is prohibited by the supplied policy.', 403);
  const models = process.env.AQUAROUTE_GROQ_MODELS
    ? approvedModels.filter(m => process.env.AQUAROUTE_GROQ_MODELS!.split(',').map(x => x.trim()).includes(m))
    : approvedModels;
  const invalid = validateChat(body, models);
  if (invalid || !b) return reply(invalid || 'Invalid request.', 400);
  const key = process.env.GROQ_API_KEY;
  if (!key) return reply('Groq is not configured on the server.', 503);
  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: b.model, messages: (b.messages as { role: string; content: string }[]).map(({ role, content }) => ({ role, content })), stream: b.stream, max_completion_tokens: 2048, temperature: 0.7 }),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(120000)]),
    });
    if (!upstream.ok) return reply('Groq request failed.', upstream.status === 429 ? 429 : 502);
    if (!b.stream) return Response.json(await upstream.json(), { headers: { 'Cache-Control': 'no-store', 'X-Request-ID': id } });
    const decoder = new TextDecoder(), encoder = new TextEncoder();
    let pending = '';
    const transform = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        pending += decoder.decode(chunk, { stream: true });
        const end = pending.lastIndexOf('\n');
        if (end < 0) return;
        const lines = pending.slice(0, end).split('\n'); pending = pending.slice(end + 1);
        for (const line of lines) {
          if (!line.startsWith('data: ') || line.includes('[DONE]')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            const text = data.choices?.[0]?.delta?.content;
            const tokens = data.usage?.completion_tokens ?? data.x_groq?.usage?.completion_tokens;
            if (typeof text === 'string') controller.enqueue(encoder.encode('data: ' + JSON.stringify({ text }) + '\n\n'));
            if (typeof tokens === 'number') controller.enqueue(encoder.encode('data: ' + JSON.stringify({ completionTokens: tokens }) + '\n\n'));
          } catch { /* Ignore non-JSON event fragments. */ }
        }
      }
    });
    return new Response(upstream.body?.pipeThrough(transform), { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Request-ID': id } });
  } catch { return reply('Groq is unavailable or timed out.', 502); }
}
