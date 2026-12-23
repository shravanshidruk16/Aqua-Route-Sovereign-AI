# Evaluation release and engineering gaps

This release does not connect a database. Browser storage is editable and can be cleared. Shared enterprise storage and identity require separate implementation before commercialization.

## Implemented in this edition

- Groq is disabled by default. The server requires a shared bearer token, an explicit provider allowlist and server-side key. Requests require policy metadata, approved models and bounded messages. The browser keeps the highest conversation sensitivity and local-only history.
- Process-local request caps default to 20 per minute and 200 per UTC day. Configure AQUAROUTE_REQUESTS_PER_MINUTE and AQUAROUTE_REQUESTS_PER_DAY. A trusted proxy can set AQUAROUTE_TRUSTED_IP_HEADER only if it strips incoming copies and sets the header itself. The global cap also applies.
- Routing filters blocked providers and estimated budget limits before ranking. Latency has a separate weighting profile. Catalogue estimates remain advisory.
- Dashboard overview uses catalogue and browser-local decision counts. Agent workflows and environmental charts remain labeled examples. Each view has a separate browser-only sample runner.
- Decision history omits prompts. Chat history remains in browser storage by design. Gateway tokens are held in memory. Gateway errors omit upstream response bodies.
- Developer gateway and private runtime setup are available in the app. No generated API keys are issued. Automated tests cover policy, validation, limits, routing and sample outputs.

## Release blockers and planned work

- IAM-01 and SEC-02 require individual SSO, role and tenant authorization, revocation, distributed rate limits, trusted proxy deployment and security review. The shared token is not individual sign-in. Do not expose this edition as a public multi-tenant service.
- SEC-01 and GW-01 require a unified server policy and adapter contract for every execution target. Groq checks supplied labels and server enablement. A caller can mislabel data. Local Ollama runs directly from the browser. Enforce organization policy and network egress independently. Streaming retry and fallback are not implemented.
- DATA-01, AUD-01, FIN-01 and OBS-01 require tenant-aware durable storage, integrity-protected audit, billing ingestion, reconciliation, retention, backups, alerts and measured telemetry. Browser records are not central or tamper-proof. Budget estimates do not enforce actual provider spending.
- MODEL-01 requires verified, dated provider metadata and scheduled refresh. Current catalogue entries are reference data. External provider links are checked against configured allowlists in the app.
- EVAL-01 needs versioned datasets and quality rubrics. Current real Groq evaluations require a configured gateway and manual quality review.
- DOC-01 is pasted-text keyword search. File ingestion, access-aware retrieval and embeddings remain planned.
- AGENT-01 is simulated. Tool sandboxing, approvals and execution traces require implementation.
- SUST-01 uses illustrative data. It does not measure energy or water.
- QA-01 includes local automated checks and CI configuration. Production security testing, distributed load tests, recovery drills and deployment acceptance remain necessary.
- IP-01 requires ownership, contributor and dependency license review before commercial distribution. No license changes were made.

## Deployment handover

Rotate any previously exposed Groq key and review provider usage. Remove the old shared key from public hosting until an approved gateway deployment is ready. Configure gateway secrets in the hosting secret manager. Set AQUAROUTE_ENABLE_GROQ=true and AQUAROUTE_ALLOWED_PROVIDERS=groq only after review. A shared bearer token must be at least 32 characters. Restrict the site behind company authentication and HTTPS. Do not expose secrets in URLs, logs or source control. Verify actual provider model availability and account spending controls separately.

A separate staging deployment and independent security sign-off are still required. No production hosting settings were changed by this code update.
