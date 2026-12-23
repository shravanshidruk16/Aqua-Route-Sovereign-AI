'use client';
import { useState } from 'react';
import { samples } from '@/lib/sampleWorkflows';
import type { AppView } from '../layout/Sidebar';

export function SampleWorkflow({ view }: { view: AppView }) {
  const [result, setResult] = useState<string[] | null>(null);
  const sample = samples[view];
  return <details className="rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-6">
    <summary className="cursor-pointer font-semibold text-sky-900">Try a sample workflow</summary>
    <div className="mt-3 space-y-3 text-sm text-slate-700">
      <p>Illustrative data only. This runs in your browser without a database, model call or saved records.</p>
      <p className="font-semibold">{sample.title}</p>
      <p>Sample input: {sample.input}</p>
      <button className="rounded-lg bg-sky-800 px-4 py-2 font-semibold text-white" onClick={() => setResult(sample.run())}>Run sample</button>
      {result && <div role="status" className="rounded-lg bg-white p-3"><p className="font-semibold">Sample output</p><ul className="list-disc pl-5">{result.map(line => <li key={line}>{line}</li>)}</ul></div>}
      {result && <button className="rounded-lg border border-sky-300 px-3 py-1.5" onClick={() => setResult(null)}>Clear sample</button>}
    </div>
  </details>;
}
