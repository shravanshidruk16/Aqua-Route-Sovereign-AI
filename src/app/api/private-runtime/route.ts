import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { request } from 'node:http';
import { performance } from 'node:perf_hooks';

const requiredChecks = ['running', 'network_none', 'read_only_root', 'capabilities_dropped', 'no_new_privileges', 'nonroot', 'not_privileged', 'private_namespaces', 'limited_resources', 'no_logs', 'approved_image', 'only_expected_mounts', 'restricted_command', 'loopback_only', 'model_sha256_verified', 'private_socket'];
let active = false;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function authorized(provided: string, expected: string) {
  if (!expected || expected.length < 32) return false;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(provided), hash(expected));
}

async function readBody(req: Request) {
  if (!req.body) throw new Error('Missing request body');
  const reader = req.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32768) throw new Error('Request too large');
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

function callSocket(socketPath: string, path: '/health' | '/v1/chat/completions', payload?: object): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const body = payload ? JSON.stringify(payload) : undefined;
    const req = request({ socketPath, path, method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {} }, res => {
      const chunks: Buffer[] = [];
      let length = 0;
      res.on('data', (chunk: Buffer) => {
        length += chunk.length;
        if (length > 1_000_000) req.destroy(new Error('Response too large'));
        else chunks.push(chunk);
      });
      res.on('error', reject);
      res.on('end', () => {
        if (res.statusCode !== 200) return reject(new Error('Worker unavailable or request rejected'));
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch { reject(new Error('Invalid worker response')); }
      });
    });
    const timer = setTimeout(() => req.destroy(new Error('Worker timed out')), payload ? 120000 : 5000);
    req.on('error', reject);
    req.on('close', () => clearTimeout(timer));
    req.end(body);
  });
}

export async function POST(req: Request) {
  const socket = process.env.AQUAROUTE_PRIVATE_SOCKET;
  const reportPath = process.env.AQUAROUTE_PRIVATE_EVIDENCE;
  const token = process.env.AQUAROUTE_PRIVATE_TOKEN || '';
  if (!socket || !reportPath || token.length < 32) return json({ error: 'Private runtime is not configured on this AquaRoute server.' }, 503);
  if (!authorized(req.headers.get('authorization') || '', `Bearer ${token}`)) return json({ error: 'Invalid private runtime access token.' }, 401);
  let body: unknown;
  try { body = await readBody(req); } catch { return json({ error: 'Invalid or oversized request.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request.' }, 400);
  const input = body as Record<string, unknown>;
  if (input.action !== 'status' && input.action !== 'infer') return json({ error: 'Unknown action.' }, 400);
  try {
    const evidence = JSON.parse(await readFile(reportPath, 'utf8'));
    const age = Date.now() / 1000 - evidence.observedAt;
    const socketInfo = await stat(socket, { bigint: true });
    if (evidence.schema !== 1 || !Number.isFinite(age) || age < -60 || age > 86400 || !requiredChecks.every(check => evidence.checks?.[check] === true) || !socketInfo.isSocket() || String(socketInfo.ino) !== evidence.socketInode || String(socketInfo.dev) !== evidence.socketDevice) {
      return json({ error: 'Runtime inspection is missing, expired or does not match the live socket. Ask the administrator to refresh evidence.' }, 503);
    }
    if (input.action === 'status') {
      await callSocket(socket, '/health');
      return json({ status: 'ready', evidence });
    }
    if (typeof input.prompt !== 'string' || !input.prompt.trim() || input.prompt.length > 12000 || Object.keys(input).some(key => !['action', 'prompt', 'maxTokens'].includes(key))) return json({ error: 'Only a text prompt and bounded generation parameters are accepted.' }, 400);
    if (/\b(?:sk-[\w-]{20,}|gsk_[\w-]{20,}|AIza[\w-]{20,}|AKIA[A-Z0-9]{16})\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(input.prompt)) return json({ error: 'Possible credential detected. Remove secrets before inference.' }, 422);
    const maxTokens = input.maxTokens ?? 256;
    if (typeof maxTokens !== 'number' || !Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 512) return json({ error: 'Maximum output must be between 1 and 512 tokens.' }, 400);
    if (active) return json({ error: 'Private worker is busy. Retry after the current request finishes.' }, 429);
    active = true;
    try {
      const started = performance.now();
      const data = await callSocket(socket, '/v1/chat/completions', { model: 'company-model', messages: [{ role: 'user', content: input.prompt }], stream: false, cache_prompt: false, temperature: 0.2, max_tokens: maxTokens }) as { choices?: { message?: { content?: unknown } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
      const answer = data.choices?.[0]?.message?.content;
      if (typeof answer !== 'string') return json({ error: 'Worker did not return text.' }, 502);
      return json({ answer, durationMs: Math.round(performance.now() - started), inputTokens: data.usage?.prompt_tokens ?? null, outputTokens: data.usage?.completion_tokens ?? null, modelSha256: evidence.modelSha256 });
    } finally { active = false; }
  } catch { return json({ error: 'Private runtime or inspection evidence is unavailable.' }, 503); }
}

