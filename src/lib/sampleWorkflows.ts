import type { AppView } from '../components/layout/Sidebar';

type Sample = { title: string; input: string; run: () => string[] };
const budget = (spent: number, limit: number) => [
  'Recorded spend: $' + spent.toFixed(2),
  'Budget: $' + limit.toFixed(2),
  'Budget used: ' + (spent / limit * 100).toFixed(1) + '%',
  spent > limit ? 'Status: over budget' : 'Status: within budget',
];
const policy = (sensitivity: string, localOnly: boolean, blocked: boolean) => [
  'Sensitivity: ' + sensitivity,
  'Cloud allowed by sample policy: ' + (!localOnly && !blocked && ['PUBLIC','INTERNAL'].includes(sensitivity) ? 'Yes' : 'No'),
  'Local runtime availability must be checked separately.',
];
const hardware = (ram: number, required: number) => [
  'Sample RAM: ' + ram + ' GB',
  'Sample model requirement including headroom: ' + required + ' GB',
  ram >= required ? 'Fits the sample memory requirement.' : 'Insufficient sample memory.',
];
const time = (tokens: number, ms: number) => [
  'Sample output tokens: ' + tokens,
  'Sample elapsed time: ' + ms + ' ms',
  'Average output rate: ' + (tokens / ms * 1000).toFixed(1) + ' tokens/s',
];
export const samples: Record<AppView, Sample> = {
  landing: { title: 'Choose an execution location', input: 'Confidential report; cloud prohibited.', run: () => policy('CONFIDENTIAL', false, false) },
  dashboard: { title: 'Review a sample workload', input: 'Public summary; 8 GB RAM; sample model needs 6 GB.', run: () => hardware(8, 6) },
  navigator: { title: 'Evaluate a restricted task', input: 'Highly sensitive task; Groq available.', run: () => policy('HIGHLY_SENSITIVE', false, false) },
  models: { title: 'Compare memory requirements', input: 'Laptop has 8 GB; sample model needs 12 GB.', run: () => hardware(8, 12) },
  'local-ai': { title: 'Check a sample computer', input: '16 GB RAM; sample model needs 10 GB.', run: () => hardware(16, 10) },
  workspace: { title: 'Preview a policy decision', input: 'A public chat with Groq blocked.', run: () => policy('PUBLIC', false, true) },
  agents: { title: 'Review a proposed agent action', input: 'Read a report and send it to an external service.', run: () => ['Read report: requires approved read access.', 'External transfer: requires human approval and an allowed destination.', 'No tools were executed.'] },
  benchmarks: { title: 'Calculate sample throughput', input: '120 output tokens in 2,000 ms.', run: () => time(120, 2000) },
  metrics: { title: 'Calculate a sample energy estimate', input: '1,000 tokens at an assumed 0.4 Wh per 1,000 tokens.', run: () => ['Estimated energy: ' + (1000 / 1000 * 0.4).toFixed(2) + ' Wh', 'This is an assumption-based estimate. No meter was read.'] },
  usage: { title: 'Calculate budget utilization', input: 'Sample spend $72 of a $100 budget.', run: () => budget(72, 100) },
  sovereignty: { title: 'Check a blocked provider', input: 'Internal data; Groq blocked.', run: () => policy('INTERNAL', false, true) },
  developer: { title: 'Preview a gateway policy check', input: 'Request has no sensitivity label.', run: () => ['Policy result: denied', 'A sensitivity label and local-only setting are required.', 'No API request was sent.'] },
  'api-keys': { title: 'Review credential handling', input: 'A sample application needs Groq access.', run: () => ['Groq key: server secret manager only.', 'Gateway token: required for requests when enabled.', 'No real key is created or displayed.'] },
  docs: { title: 'Plan a safe test', input: 'A new user wants to test private inference.', run: () => ['Ask the administrator to configure the company worker.', 'Verify inspection evidence.', 'Use a public test prompt.'] },
  settings: { title: 'Preview privacy settings', input: 'Local-only mode enabled.', run: () => policy('PUBLIC', true, false) },
  'private-runtime': { title: 'Preview inspection checks', input: 'Sample worker has no network and a read-only root.', run: () => ['Network isolation: sample pass', 'Read-only root: sample pass', 'Live inspection still required on your company server.'] },
  operations: { title: 'Calculate sample employee usage', input: 'Sample employee spent $120 of a $200 monthly budget.', run: () => budget(120, 200) },
};
