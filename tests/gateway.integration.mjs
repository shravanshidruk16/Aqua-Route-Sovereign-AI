import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';

const port = await new Promise((resolve, reject) => {
  const server = createServer();
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    server.close(() => resolve(address.port));
  });
});
const token = 'integration-test-token-not-a-real-secret-12345';
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
  env: { ...process.env, AQUAROUTE_GATEWAY_TOKEN: token, AQUAROUTE_ENABLE_GROQ: 'true',
    AQUAROUTE_ALLOWED_PROVIDERS: 'groq', AQUAROUTE_DISABLE_CLOUD: 'false',
    AQUAROUTE_REQUESTS_PER_MINUTE: '4', AQUAROUTE_REQUESTS_PER_DAY: '100',
    GROQ_API_KEY: 'dummy-never-sent' },
  stdio: 'ignore',
});
const base = 'http://127.0.0.1:' + port;
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error('Server exited before startup');
    try { if ((await fetch(base + '/api/provider-policy')).ok) { ready = true; break; } } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  assert.ok(ready, 'server started');
  assert.deepEqual(await (await fetch(base + '/api/provider-policy')).json(), { allowed: ['groq'] });
  const post = (body, auth = token) => fetch(base + '/api/groq/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) },
    body: JSON.stringify(body),
  });
  const chat = { model: 'openai/gpt-oss-20b', messages: [{ role: 'user', content: 'Public test' }], stream: false };
  const policy = { sensitivity: 'PUBLIC', localOnly: false, blockedProviders: [] };
  assert.equal((await post(chat, '')).status, 401);
  assert.equal((await post(chat)).status, 403);
  assert.equal((await post({ ...chat, policy: { ...policy, sensitivity: 'CONFIDENTIAL' } })).status, 403);
  assert.equal((await post({ ...chat, policy: { ...policy, blockedProviders: ['groq'] } })).status, 403);
  assert.equal((await post({ ...chat, policy, model: 'unapproved' })).status, 400);
  assert.equal((await post({ ...chat, policy, model: 'unapproved' })).status, 429);
  console.log('Production gateway rejection, runtime policy and rate-limit checks passed. No provider call was made.');
} finally { child.kill(); }
