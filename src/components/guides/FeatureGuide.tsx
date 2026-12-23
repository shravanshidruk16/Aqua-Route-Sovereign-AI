'use client';

import { useState } from 'react';
import { SampleWorkflow } from './SampleWorkflow';
import type { AppView } from '../layout/Sidebar';

type Guide = {
  purpose: string;
  setup: string[];
  steps: string[];
  commands?: { label: string; code: string }[];
  terms: string[];
};

const guides: Record<AppView, Guide> = {
  landing: {
    purpose: 'Explore what AquaRoute does and open the dashboard.',
    setup: ['Open the AquaRoute website in your browser.'],
    steps: ['Read the routing overview.', 'Select Open Executive Dashboard to start.'],
    terms: ['Routing means choosing where an AI request runs.'],
  },
  dashboard: {
    purpose: 'Start here to explore your available AI tools.',
    setup: ['Open the dashboard. Local inference requires a configured runtime.'],
    steps: ['Review the overview and hardware status.', 'Open AI Navigator to describe a task.', 'Use Company AI Operations for measured evaluations and usage records.'],
    commands: [{ label: 'Start a local development copy from the project folder', code: 'npm ci\nnpm run dev' }],
    terms: ['Inference means generating a response with a model.', 'A recommendation does not run the model.'],
  },
  navigator: {
    purpose: 'Recommend a model for a task using privacy and hardware preferences.',
    setup: ['Review your privacy settings in Sovereignty Center.', 'Check the hardware profile in Local AI Studio.'],
    steps: ['Describe your task without including secrets.', 'Select the sensitivity level and priority.', 'Run analysis and review the reason and rejected alternatives.', 'Open a supported model in AI Workspace when ready.'],
    terms: ['Sensitivity controls which destinations are eligible.', 'A score is a recommendation based on model metadata.'],
  },
  models: {
    purpose: 'Browse the model catalogue and inspect compatibility.',
    setup: ['Set your hardware profile in Local AI Studio.'],
    steps: ['Filter by model family or capability.', 'Open a model to review requirements and source links.', 'Use the workspace or installation guidance for supported models.'],
    terms: ['Open weights are downloadable model parameters.', 'Context length is the amount of input a model can consider.'],
  },
  'local-ai': {
    purpose: 'Check your hardware and connect an Ollama runtime.',
    setup: ['Install Ollama from its official website if you use this workflow.', 'Use Private Company Runtime for a centrally hosted alternative.'],
    steps: ['Start Ollama on the machine running the model.', 'Check the endpoint and refresh the connection.', 'Select a compatible model and follow its installation instructions.', 'Open it in AI Workspace after installation.'],
    commands: [{ label: 'Check Ollama is installed', code: 'ollama --version' }, { label: 'List installed models', code: 'ollama list' }, { label: 'Download a small model after reviewing its license and disk needs', code: 'ollama pull llama3.2:3b' }],
    terms: ['RAM is system memory. VRAM is GPU memory.', 'A loopback address such as localhost refers to the current computer.'],
  },
  workspace: {
    purpose: 'Chat with a supported model and review its response.',
    setup: ['For local chat, connect Ollama and install the selected model.', 'For Groq, configure the server API key securely and review cloud permissions.'],
    steps: ['Select a model and check its execution location.', 'Enter a non-sensitive test prompt and send it.', 'Review the response and available telemetry.', 'Use Stop to cancel generation or export the conversation if needed.'],
    terms: ['Tokens are units of text processed by a model.', 'Latency measures elapsed response time. Unknown costs appear as unavailable.'],
  },
  agents: {
    purpose: 'Explore agent workflows and their proposed permissions.',
    setup: ['Review the workflow permissions before trying a demonstration.'],
    steps: ['Select an agent and inspect its listed tools.', 'Review the approval level and execution location.', 'Use the demonstration controls to inspect the example workflow.', 'Record actual governance reviews in Company AI Operations.'],
    terms: ['An agent is a workflow that may use tools.', 'Approval should be required before consequential external actions.'],
  },
  benchmarks: {
    purpose: 'Compare catalogue models across capabilities and efficiency.',
    setup: ['Choose models relevant to the same task.'],
    steps: ['Select up to three models.', 'Switch between capability, efficiency and sustainability charts.', 'Use Company AI Operations for live Groq evaluations and measured timing.', 'Review actual output quality with the same prompt.'],
    terms: ['A benchmark is a repeatable evaluation.', 'Catalogue scores and environmental estimates are reference data.'],
  },
  metrics: {
    purpose: 'Explore the sustainability dashboard and its methodology.',
    setup: ['Review the data labels before interpreting the charts.'],
    steps: ['Inspect energy, carbon and water units.', 'Read the methodology and identify simulated values.', 'Use recorded billing evidence in Company AI Operations for cost comparisons.'],
    terms: ['kWh measures energy.', 'CO₂ equivalent expresses greenhouse gas impact.'],
  },
  usage: {
    purpose: 'Review the usage analytics view.',
    setup: ['Check whether the displayed figures are demonstrations.'],
    steps: ['Review the chart labels and time period.', 'Open Company AI Operations to enter provider reports.', 'Use Export report in the usage register to download recorded entries.'],
    terms: ['Budget utilization is spend divided by the recorded budget.'],
  },
  sovereignty: {
    purpose: 'Configure local privacy preferences and inspect routing records.',
    setup: ['Identify which providers your organization approves.'],
    steps: ['Enable local-only mode for sensitive work.', 'Review provider blocks and the current preferences.', 'Filter and inspect local decision records. Clearing them removes the local history.', 'Use Private Company Runtime for an isolated worker.'],
    terms: ['Data egress means data leaving a system.', 'Browser preferences can be changed by the browser user.'],
  },
  developer: {
    purpose: 'Test the configured Groq gateway with a public prompt.',
    setup: ['Review the actual deployment URL and available endpoints before running examples.'],
    steps: ['Obtain a gateway token from your administrator.', 'Enter an approved model ID and public prompt.', 'Select Send to Groq and review the response.'],
    terms: ['An API is an interface for software requests.', 'A gateway token is separate from the provider API key.'],
  },
  'api-keys': {
    purpose: 'Review access to the configured developer gateway.',
    setup: ['Use your provider console to create real provider API keys.'],
    steps: ['Ask your administrator for the gateway token.', 'Enter it in the gateway form.', 'Configure the Groq key on the server through its secret manager.', 'Use Company AI Operations for measured evaluations.'],
    terms: ['An API key authenticates a request.', 'Never paste keys into prompts or commit them to Git.'],
  },
  docs: {
    purpose: 'Find technical guidance for AquaRoute.',
    setup: ['Open the documentation view in the sidebar.'],
    steps: ['Choose a topic relevant to your task.', 'Check example endpoints against your deployment.', 'Use the private runtime guide for server installation.'],
    commands: [{ label: 'Check the project TypeScript configuration from the repository folder', code: 'npx tsc --noEmit' }],
    terms: ['A deployment is a running copy of the application.'],
  },
  settings: {
    purpose: 'Review system preferences and hardware settings.',
    setup: ['Open settings and review the current values.'],
    steps: ['Check the detected hardware profile.', 'Adjust supported preferences as needed.', 'Review reset options carefully because they may remove local data.'],
    terms: ['Browser storage is local to the browser profile.'],
  },
  'private-runtime': {
    purpose: 'Use a centrally hosted isolated model through the company server.',
    setup: ['Open Administrator setup on this page to see the company server instructions.', 'Obtain the AquaRoute runtime access token through your company secret channel.'],
    steps: ['Enter the runtime access token.', 'Select Verify connection and inspection.', 'Review the observed security checks and export evidence.', 'Enter a public prompt and select Run private inference.', 'Review elapsed time and reported tokens.'],
    commands: [{ label: 'Administrator only, generate a random token on Linux', code: 'openssl rand -hex 32' }],
    terms: ['The runtime token is an AquaRoute secret.', 'A SHA-256 digest identifies the approved model file.', 'Inspection evidence records observed settings and has a 24 hour validity period.'],
  },
  operations: {
    purpose: 'Record usage, evaluate models and review governance evidence.',
    setup: ['Gather provider invoices or usage reports.', 'Ask your administrator for a gateway token and a configured Groq server if permitted.'],
    steps: ['Add employee usage with the billing month and evidence reference.', 'Save records on this device or export a report.', 'Run a public prompt in Live benchmarks and review the output.', 'Enter comparable bills in Cost comparison.', 'Review governance controls and search pasted documents locally.'],
    terms: ['Budget used is calculated from reported spend and budget.', 'A self-assessment records your review of controls.', 'Knowledge search returns matching source paragraphs.'],
  },
};

export function FeatureGuide({ view }: { view: AppView }) {
  const guide = guides[view];
  const [copyStatus, setCopyStatus] = useState('');
  async function copyCommand(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus('Command copied. Review it before running.');
    } catch {
      setCopyStatus('Copy is unavailable. Select the command text to copy it.');
    }
  }
  return <section className="mx-auto max-w-6xl space-y-3 px-4 pb-6 sm:px-8" aria-label="Feature usage guide">
    <details className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <summary className="cursor-pointer text-base font-semibold text-teal-800">How to use this feature</summary>
      <div className="mt-4 space-y-5 text-sm text-slate-700">
        <p>{guide.purpose}</p>
        <div><h3 className="font-semibold text-slate-900">Before you start</h3><ul className="mt-2 list-disc space-y-1 pl-5">{guide.setup.map(item => <li key={item}>{item}</li>)}</ul></div>
        <div><h3 className="font-semibold text-slate-900">Step by step</h3><ol className="mt-2 list-decimal space-y-1 pl-5">{guide.steps.map(item => <li key={item}>{item}</li>)}</ol></div>
        {guide.commands ? <div className="space-y-4"><h3 className="font-semibold text-slate-900">Terminal commands</h3><p>Run these manually on a trusted computer after reviewing them. Package installation may run project scripts, model downloads use disk space, and generated secrets must stay private.</p>{guide.commands.map(command => <div key={command.label}><h4 className="font-semibold text-slate-900">{command.label}</h4><pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-white"><code>{command.code}</code></pre><button className="mt-2 rounded-lg border border-slate-300 px-3 py-1.5 font-medium" onClick={() => copyCommand(command.code)}>Copy command</button></div>)}</div> : <p>No additional terminal commands are provided for this view. Initial installation may still be required.</p>}
        {copyStatus && <p role="status">{copyStatus}</p>}
        <div><h3 className="font-semibold text-slate-900">Key terms and takeaways</h3><ul className="mt-2 list-disc space-y-1 pl-5">{guide.terms.map(item => <li key={item}>{item}</li>)}</ul></div>
      </div>
    </details>
    <SampleWorkflow key={view} view={view} />
    <p className="text-xs text-slate-600">This evaluation edition does not connect to a shared database. Enterprise storage and identity integrations require separate implementation when AquaRoute is commercialized.</p>
  </section>;
}
