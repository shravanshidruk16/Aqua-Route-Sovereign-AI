# Release work plan — no database edition

Status: implementation in progress; not a customer release certification.

## Accepted constraints
Preserve the existing UI and architecture. No database or identity service. Keep credentials only in memory; never include keys in browser persistence, reports, URLs, logs, or Git. Device-local records are not shared employee accounts or enforced organization policy.

## Requirements from both supplied notes
- Employee/provider inventory, known budgets, usage percentages, supervisor exports.
- Actual benchmark runs: prompt/output token counts, elapsed duration, errors, quality criteria and task-specific comparisons.
- Savings based on paired, comparable measured runs and documented billing evidence. Unknown cost is unavailable, never zero.
- User guides, local inference explanation, customer demo and pitch.
- Retrieval with source attribution, explicit network boundaries, and safe handling of untrusted documents.
- Agent tool permissions, human approval, configuration review, compliance evidence and audit exports.

## Initial confirmed defects
- src/app/api/groq/chat/route.ts: server-funded inference endpoint lacks authentication; stream parser drops JSON split between network chunks.
- src/lib/groqClient.ts and src/lib/ollamaClient.ts: incomplete network chunks are discarded.
- src/lib/storage.ts: empty audit histories populated with demo execution records.
- src/components/navigator/AiNavigator.tsx: recommendations logged as executions; allowCloudProviders hardcoded true.
- src/lib/routingEngine.ts: open weights conflated with local execution for costs, hardware checks, paths and explanations; no-candidate fallback claims compatibility without validation.
- src/components/workspace/AiWorkspace.tsx: placeholder/offline messages receive token and performance metrics; Groq tokens estimated from text; cost forced to zero.
- src/components/developer/DeveloperCenter.tsx: generated keys are UI mock values; health and completion responses are fabricated examples.
- backend/main.py: completion endpoint returns a fixed response and token counts; routing ignores allow_cloud and can recommend insufficient hardware.
- Governance claims of immutable/cryptographic audit and guaranteed air gaps exceed browser-local controls.
- Existing lint baseline: 15 errors and 159 warnings from earlier verification. Build previously blocked by Google Fonts network access.

## Evidence requirements
Provider model keys do not universally expose subscription utilization. Ordinary consumer subscriptions and API billing are distinct products. Only supported organization administration APIs or explicit provider exports should populate organization usage. Local manual records must be labeled as user-reported.

Measured runtime latency is not a guarantee of output quality. Local inference avoids cloud prompt transmission only when all selected endpoints/tools are local, and local hardware, logs and browser storage still need protection. Internet search sends queries outside the device and is incompatible with an air-gapped execution mode.

## Implementation order
1. Repair streaming, policy propagation and audit semantics; add regression checks.
2. Add device-local employee/provider inventory and session-only credential verification; export reports.
3. Add repeatable live benchmarks and evidence-aware comparison metrics.
4. Add agent configuration review, approval records and evidence exports without claiming certification or deployed enforcement.
5. Add onboarding, product, local privacy, demo and pitch guides.
6. Validate responsive UI, type checks, lint, unit tests, build and integration behavior; disclose unavailable external integration tests.
7. Push verified implementation to existing origin/main. No deployment/account settings changes.

## Research sources
- https://docs.litellm.ai/ — gateway virtual keys, budgets, team administration.
- https://portkey.ai/ — gateway governance and observability.
- https://openrouter.ai/docs/ — provider routing and usage accounting.
- https://docs.helicone.ai/ — request observability and evaluations.
- https://platform.claude.com/cookbook/observability-usage-cost-api — organization admin usage and cost access.
- https://ai.google.dev/gemini-api/docs/get-started — project API usage and billing.
- https://console.groq.com/docs/rate-limits — organization quotas and rate limit dimensions.
- https://console.groq.com/docs/production-readiness/security-onboarding — secret handling and production controls.

Potential differentiation: evidence-backed local/cloud task comparisons, explicit privacy boundaries, provider spend attribution and documented approval workflows. Competitive superiority requires validated customer results, not feature-count claims.

## Implemented in this change
- Company AI Operations sidebar/mobile entry with device-local employee/provider usage register, per-record budget utilization and JSON exports.
- Session-only Groq benchmark key; other providers explicitly show tracking-only availability.
- Actual Groq non-streaming evaluation calls with provider token counts, measured elapsed time and response review/export.
- Governance self-assessment export and local redacted-configuration pattern review (not certification or comprehensive vulnerability scanning).
- Customer guide, local inference boundaries, demo workflow, pitch and competitor evaluation guidance.
- Buffered Groq/Ollama streaming clients and Groq proxy to preserve split network records; one-byte Unicode fragmentation regression tests.
- Audit defaults no longer inject demo logs; recommendations are labeled RECOMMENDED and omit prompt excerpts.
- Navigator reads saved privacy preferences and blocks unsupported recommendations.
- Hosted open-weight routing candidates are treated as remote for execution paths, hardware filters and estimated costs.

## Still not implemented / release limitations
This is not completion of every release requirement. Automatic provider billing ingestion, employee identity, enforced shared budgets, full security testing, live retrieval, real autonomous-agent execution, comprehensive compliance automation, complete elimination of legacy demo outputs and full browser acceptance testing remain outstanding. No live paid-provider verification was performed. Existing public server-funded Groq access needs a deployment access-control decision before commercial release. Do not claim customer readiness from this change.

## Verification for this change
- Next.js upgraded to 16.5.3; dependency audit fixes installed; npm reported zero vulnerabilities after remediation.
- Production build completed successfully on the patched dependencies (network access required for existing Google Fonts downloads).
- TypeScript compilation passed.
- Focused ESLint check for OperationsCenter passed.
- Streaming regression checks passed for single-byte network fragments including Unicode.
- Python gateway syntax compilation passed.
- Local production server started, but HTTP smoke checks timed out from this tool environment; browser acceptance and live provider checks are not verified.
- Added local extractive document retrieval with paragraph references; no inference or external network request.
- Python mock completions now return 501 rather than fabricated responses; local-only routing rejects insufficient RAM.

## Follow-up: Private company runtime
See `docs/PRIVATE-RUNTIME.md` for the Linux installation procedure. The central llama.cpp worker removes the need for employee-side model downloads and Ollama installs. The optional worker uses network isolation and an inspected Unix socket; the web API requires a session token, validates evidence freshness and socket identity, restricts input and output, and never invokes external tools. The new sidebar page displays observed checks and exports evidence. Docker Engine is unavailable on the development PC, so actual isolation and model inference must be validated on the target host. Tests use simulated Docker inspection and worker responses, and exercise request rejection and successful response measurement. Existing workspace offline simulation was removed, actual token counts are used when providers return them, and unavailable cost/water data are shown as such. A billing comparison tool calculates differences from recorded comparable expenses. Legacy shared account, automated billing, enterprise-wide enforcement, internet retrieval, full vulnerability scanning, and compliance automation gaps remain under the no-database constraint and require additional integrations. No release certification or universal no-leak guarantee is implied.
Verification: production Next.js build and TypeScript passed; focused ESLint passed for the new runtime and operations page; streaming and private gateway tests passed; three Python artifact/inspection tests passed; a production HTTP smoke test confirmed the homepage renders the new navigation and unconfigured private inference is rejected. Real Docker inspection and GGUF inference remain unverified because Docker Desktop's Linux daemon was unavailable.
