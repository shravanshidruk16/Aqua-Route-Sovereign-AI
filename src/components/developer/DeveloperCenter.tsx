'use client';

import { useState } from 'react';
import { getUserPreferences } from '@/lib/storage';
import { GatewayTokenField, getGatewayToken } from '@/components/common/GatewayTokenField';

export function DeveloperCenter() {
  const [model, setModel] = useState('openai/gpt-oss-20b');
  const [prompt, setPrompt] = useState('Explain local AI in one sentence.');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  async function run() {
    const policy = getUserPreferences();
    if (policy.localOnlyMode || !policy.allowCloudProviders || policy.blockedProviders.includes('groq') ||
      ['CONFIDENTIAL', 'HIGHLY_SENSITIVE'].includes(policy.defaultSensitivity)) {
      setResult('Cloud execution is prohibited by your saved preferences.'); return;
    }
    setBusy(true); setResult('');
    try {
      const response = await fetch('/api/groq/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getGatewayToken() },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], stream: false,
          policy: { sensitivity: policy.defaultSensitivity, localOnly: false, blockedProviders: policy.blockedProviders } }),
        signal: AbortSignal.timeout(120000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Request failed');
      setResult(data.choices?.[0]?.message?.content || 'No text returned.');
    } catch (error) { setResult(error instanceof Error ? error.message : 'Request failed.'); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
    <h1 className="text-2xl font-bold">Developer gateway</h1>
    <p className="text-sm text-slate-700">The available cloud endpoint is POST /api/groq/chat. It requires a server-configured Groq key, an enabled provider policy and a gateway access token. Other API endpoints and generated API keys are not available in this edition.</p>
    <details className="rounded-2xl border bg-white p-5">
      <summary className="cursor-pointer font-semibold">Administrator gateway setup</summary>
      <div className="mt-3 space-y-3 text-sm text-slate-700">
        <p>Cloud access is disabled by default. In your server secret manager, set GROQ_API_KEY and a random AQUAROUTE_GATEWAY_TOKEN of at least 32 characters. Set AQUAROUTE_ENABLE_GROQ=true and AQUAROUTE_ALLOWED_PROVIDERS=groq only if cloud use is approved. Keep these values out of source control.</p>
        <p>Share the gateway token through an approved secret channel. Use HTTPS and restrict access to the company network. The shared token does not identify individual users. Rotate it by changing the server secret and restarting the service.</p>
        <p>Optional server settings are AQUAROUTE_REQUESTS_PER_MINUTE and AQUAROUTE_REQUESTS_PER_DAY. Limits apply to each server process and reset on restart. Use a company gateway for distributed limits and individual authentication.</p>
      </div>
    </details>
    <section className="space-y-3 rounded-2xl border bg-white p-5">
      <h2 className="font-semibold">Run a real gateway request</h2>
      <p className="text-sm text-amber-800">This sends your prompt to Groq and consumes provider quota. Use public test text only.</p>
      <GatewayTokenField />
      <label className="block text-sm">Model ID<input className="mt-1 w-full rounded-lg border p-2" value={model} onChange={e => setModel(e.target.value)} /></label>
      <label className="block text-sm">Public prompt<textarea className="mt-1 w-full rounded-lg border p-2" maxLength={24000} value={prompt} onChange={e => setPrompt(e.target.value)} /></label>
      <button className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50" disabled={busy || !prompt.trim()} onClick={run}>{busy ? 'Running…' : 'Send to Groq'}</button>
      {result && <p role="status" className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{result}</p>}
    </section>
  </div>;
}
