'use client';
import { useState } from 'react';
import { RuntimeSetupGuide } from './RuntimeSetupGuide';

type Evidence = { observedAt: number; modelSha256: string; imageId: string; containerId: string; checks: Record<string, boolean> };
type Run = { answer: string; durationMs: number; inputTokens: number | null; outputTokens: number | null; modelSha256: string };

export function PrivateRuntime() {
  const [token, setToken] = useState('');
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [result, setResult] = useState<Run | null>(null);
  const [maxTokens, setMaxTokens] = useState(256);
  async function run(action: 'status' | 'infer') {
    setBusy(true); setError('');
    if (action === 'infer') setResult(null);
    try {
      const response = await fetch('/api/private-runtime', {
        method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(action === 'status' ? { action } : { action, prompt, maxTokens }),
        signal: AbortSignal.timeout(130000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Request failed');
      if (action === 'status') setEvidence(data.evidence);
      else setResult(data);
    } catch (err) { setEvidence(null); setError(err instanceof Error ? err.message : 'Request failed'); }
    finally { setBusy(false); }
  }
  function exportEvidence() {
    if (!evidence) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(evidence, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'aquaroute-runtime-evidence.json'; link.click(); URL.revokeObjectURL(url);
  }
  const button = 'rounded-xl bg-teal-700 px-4 py-2.5 font-semibold text-sm text-white disabled:opacity-50';
  const field = 'w-full rounded-xl border border-slate-300 bg-white p-3 text-sm';
  return <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
    <section><h1 className="text-2xl font-bold">Private Company Runtime</h1><p className="mt-2 text-sm text-slate-600">Run a centrally hosted GGUF model on company infrastructure. Employees only need a browser.</p></section>
    <RuntimeSetupGuide />
    <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="font-semibold">Connect to your company worker</h2><p className="text-sm text-slate-600">Your administrator must deploy the isolated worker and AquaRoute together on company-owned Linux infrastructure, with HTTPS and restricted access. The cloud-hosted app cannot connect to a company Unix socket. The access token is held in this page&apos;s memory.</p><label className="block text-sm">Runtime access token<input type="password" autoComplete="off" className={field} value={token} onChange={e => { setToken(e.target.value); setEvidence(null); setResult(null); }} /></label><button className={button} disabled={busy || !token} onClick={() => run('status')}>Verify connection & inspection</button> {evidence && <button className={button} onClick={exportEvidence}>Export evidence</button>}
    {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
    {evidence && <div className="space-y-3"><p className="font-semibold text-teal-700">Worker responded and inspection matched the socket.</p><p className="text-xs text-slate-600">Observed {new Date(evidence.observedAt * 1000).toLocaleString()} · valid for 24 hours</p><p className="break-all text-xs">Model SHA-256: {evidence.modelSha256}</p><p className="break-all text-xs">Container image: {evidence.imageId}</p><div className="grid gap-2 sm:grid-cols-2">{Object.entries(evidence.checks).map(([key, passed]) => <div key={key} className="rounded-lg bg-slate-50 p-2 text-xs">{passed ? 'PASS' : 'FAIL'} · {key.replaceAll('_', ' ')}</div>)}</div></div>}
    </section>
    <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="font-semibold">Private inference & measured performance</h2><p className="text-sm text-slate-600">Plain-text requests only, no autonomous tools or cloud fallback. Prompts and answers are held in memory. Results report actual elapsed time and model-reported tokens.</p><label className="block text-sm">Prompt<textarea className={field} rows={5} maxLength={12000} value={prompt} onChange={e => setPrompt(e.target.value)} /></label><label className="block text-sm">Maximum output tokens (1–512)<input type="number" min={1} max={512} className={field} value={maxTokens} onChange={e => setMaxTokens(Number(e.target.value))}/></label><button className={button} disabled={busy || !evidence || !prompt.trim()} onClick={() => run('infer')}>{busy ? 'Working…' : 'Run private inference'}</button> <button className="rounded-xl border px-4 py-2 text-sm" onClick={() => {setPrompt('');setResult(null);}}>Clear</button>{result && <article className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold">{result.durationMs} ms · {result.inputTokens ?? 'Unknown'} input · {result.outputTokens ?? 'Unknown'} output tokens</p><p className="mt-3 whitespace-pre-wrap break-words text-sm">{result.answer}</p></article>}</section>
    <section className="rounded-2xl border bg-white p-5 space-y-3"><h2 className="font-semibold">Security boundaries</h2><p className="text-sm">The worker runs with network isolation, no privileged capabilities, read-only model weights, limited memory and CPU, disabled tools, and no container logs. The inspection checks Docker configuration, actual network interfaces and the approved model digest. The gateway restricts input to text, bounds generation, and rejects common credential patterns.</p><p className="text-sm">Evidence is a time-limited operator inspection, not an independent certification. It cannot establish that model outputs are always safe or that the host, browser, administrator, or application has no vulnerabilities. Treat responses as untrusted text and review them before acting.</p></section>
  </div>;
}
