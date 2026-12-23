'use client';

// Intentionally held only in memory for the current page session.
let gatewayToken = '';
export function getGatewayToken() { return gatewayToken; }
export function GatewayTokenField() {
  return <label className="block space-y-1 text-sm text-slate-700">
    <span className="font-semibold">Gateway access token</span>
    <input type="password" autoComplete="off" defaultValue={gatewayToken}
      onChange={event => { gatewayToken = event.target.value; }}
      className="w-full rounded-lg border border-slate-300 bg-white p-2" />
    <span className="block text-xs">Ask your administrator for the shared gateway token. It stays in this page session. Never enter a Groq API key here.</span>
  </label>;
}
