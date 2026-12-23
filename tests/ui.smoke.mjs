import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { samples } from '../src/lib/sampleWorkflows.ts';

const browserPath = process.env.BROWSER_PATH;
if (!browserPath) throw new Error('Set BROWSER_PATH to a Chromium or Edge executable.');
const freePort = () => new Promise((resolve, reject) => {
  const s = createServer(); s.on('error', reject);
  s.listen(0, '127.0.0.1', () => { const port = s.address().port; s.close(() => resolve(port)); });
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = await freePort(), debugPort = await freePort();
const profile = await mkdtemp(path.join(os.tmpdir(), 'aquaroute-ui-'));
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { stdio: 'ignore' });
let browser, socket;
try {
  const base = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base)).ok) break; } catch {}
    if (i === 99) throw new Error('Server did not start');
    await sleep(200);
  }
  browser = spawn(browserPath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore', windowsHide: true });
  let target;
  for (let i = 0; i < 100; i++) {
    try { target = (await (await fetch('http://127.0.0.1:' + debugPort + '/json/list')).json()).find(t => t.type === 'page'); } catch {}
    if (target) break;
    await sleep(200);
  }
  assert.ok(target, 'Browser debugging endpoint ready');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id); pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message)); else resolve(data.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id; pending.set(key, { resolve, reject }); socket.send(JSON.stringify({ id: key, method, params }));
  });
  const evaluate = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
  for (const [view, sample] of Object.entries(samples)) {
    await send('Page.navigate', { url: base + '/?view=' + view });
    const ready = 'document.readyState === "complete" && document.body?.textContent.includes(' + JSON.stringify(sample.title) + ')';
    let found = false;
    for (let i = 0; i < 100; i++) {
      try { if (await evaluate(ready)) { found = true; break; } } catch {}
      await sleep(100);
    }
    assert.ok(found, view + ' sample is visible');
    await sleep(500);
    const clicked = await evaluate('(() => { const s = [...document.querySelectorAll("summary")].find(x => x.textContent === "Try a sample workflow"); if (!s) return false; s.parentElement.open = true; const b = [...s.parentElement.querySelectorAll("button")].find(x => x.textContent === "Run sample"); b?.click(); return !!b; })()');
    assert.ok(clicked, view + ' sample button');
    let output = false;
    for (let i = 0; i < 30; i++) {
      if (await evaluate('document.body.innerText.includes("Sample output")')) { output = true; break; }
      await sleep(100);
    }
    assert.ok(output, view + ' sample output');
  }
  console.log('Browser sample workflow checks passed for ' + Object.keys(samples).length + ' views.');
} finally {
  socket?.close(); browser?.kill(); server.kill();
  if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith('aquaroute-ui-')) {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  }
}
