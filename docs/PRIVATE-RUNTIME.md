
# Private company runtime (optional, Linux server)
AquaRoute's new Private Company Runtime page uses an isolated shared llama.cpp worker. Each employee uses a browser; no Ollama installation is needed on employee PCs. The existing Ollama workflow also remains available.

## Provisioning
1. On a company-owned Linux server, install Docker Engine, Node.js and Python. Run AquaRoute and the provisioning commands under a dedicated unprivileged service account. Docker access is privileged; restrict it to trusted administrators. Protect the service with company HTTPS, access controls and firewall rules. Do not host confidential workloads in the public Netlify deployment.
2. Approve a text GGUF artifact, including its origin, license, full repository revision and independently obtained SHA-256. Approve and scan an immutable llama.cpp image digest that supports Unix sockets and the listed security flags. Pinning establishes artifact identity, not trustworthiness. Download in a staging environment; no download is performed inside the worker.

```bash
python3 runtime/private_worker.py download --model /srv/aquaroute/model.gguf --sha256 "$MODEL_SHA256" --url "$PINNED_HUGGINGFACE_URL"
python3 runtime/private_worker.py start --model /srv/aquaroute/model.gguf --sha256 "$MODEL_SHA256" --image "$APPROVED_IMAGE" --memory 8g --cpus 4
python3 runtime/private_worker.py evidence --model /srv/aquaroute/model.gguf --sha256 "$MODEL_SHA256" --image "$APPROVED_IMAGE"
```

Set these variables in the company server's environment (the token must be randomly generated, 32+ characters, and distributed through an approved channel):

```bash
AQUAROUTE_PRIVATE_SOCKET=/tmp/aquaroute-private/inference.sock
AQUAROUTE_PRIVATE_EVIDENCE=/tmp/aquaroute-evidence.json
AQUAROUTE_PRIVATE_TOKEN=REPLACE_WITH_RANDOM_SECRET
```

Run `npm ci`, `npm run build`, then `npm run start` under the same service account. Set up HTTPS on a company reverse proxy. Turn off request/response body logging. In the Private Company Runtime page, enter the access token, verify the connection, and run a public test prompt. Refresh the evidence every 24 hours, after each restart, and after any runtime change. Stop the worker using `docker stop aquaroute-private-model`; administrators must remove the stopped container and stale socket before provisioning another worker.

## Security evidence and limitations
The worker has no network, a read-only root, dropped capabilities, no new privileges, a nonroot identity, no persistent cache mounts, a read-only model and bounded CPU/memory/PIDs. A private directory carries the Unix socket. The inspection reads Docker's effective configuration, enumerates actual network interfaces in the worker namespace and hashes the GGUF. The API rejects absent, invalid, stale or socket-mismatched inspection reports, authenticates a session token, accepts only plain text and bounded output, blocks common secret patterns, disables prompt cache and dispatches no tools or external network calls. Evidence is a host operator observation, not remote attestation. Docker administrators can change the system. The same service account can edit its evidence, so independent customer review and host controls are necessary. The model can still generate misleading or sensitive output from its input or training; outputs require review. A model hash alone cannot prove absence of vulnerabilities or malicious behavior. This runtime does not access customer files unless a user supplies their contents in text. It provides no guarantee against host compromise or an authorized user copying the output.

For acceptance, inspect the exported checks, independently review the Docker configuration, run network and mount tests on company infrastructure, confirm no prompt logging at the proxy, scan the pinned worker image and test with synthetic data. Never use real secrets in tests. References: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md and https://docs.docker.com/engine/network/ and https://genai.owasp.org/llm2026/llm012026-prompt-injection/.
For a dedicated private company deployment, set `AQUAROUTE_DISABLE_CLOUD=true` on the server to disable its Groq proxy. Restrict the company browser and server network separately for legacy external navigation and direct Ollama settings. The private runtime API never calls Groq or any other cloud provider.
