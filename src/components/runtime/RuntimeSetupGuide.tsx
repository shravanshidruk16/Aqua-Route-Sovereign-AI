const commandStyle = 'overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-white';

export function RuntimeSetupGuide() {
  return <details className="space-y-4 rounded-2xl border bg-white p-5">
    <summary className="cursor-pointer font-semibold text-teal-800">Administrator setup</summary>
    <div className="space-y-4 pt-3 text-sm text-slate-700">
      <p>Employees need only a browser after your administrator sets up the company server. These steps are for a trusted Linux administrator using the AquaRoute project folder. Run the commands in the same Bash terminal so the variables remain available. Stop if any command fails.</p>
      <ol className="list-decimal space-y-4 pl-5">
        <li>
          <strong>Prepare the server.</strong> Install Node.js, Python 3, Docker Engine and OpenSSL from your company-approved sources. Use a dedicated non-root service account. Docker access can grant host-level privileges, so restrict it to trusted administrators. Set up company HTTPS, access controls and firewall rules before allowing users in. Disable request and response logging at the proxy.
          <pre className={commandStyle}><code>{'node --version\npython3 --version\ndocker --version\nopenssl version'}</code></pre>
        </li>
        <li>
          <strong>Approve the model and worker image.</strong> Your security team should review the model license and source, independently verify its SHA-256, and approve a compatible llama.cpp image pinned by digest. Use a Hugging Face GGUF URL pinned to a full commit. Downloading requires internet access during provisioning. The worker runs without network access afterward.
          <p className="mt-2">In Bash, enter the approved values when prompted. The image format is ghcr.io/ggml-org/llama.cpp@sha256: followed by its 64-character digest.</p>
          <pre className={commandStyle}><code>{'umask 077\nread -r -p "Approved GGUF URL: " MODEL_URL\nread -r -p "Approved model SHA-256: " MODEL_SHA256\nread -r -p "Approved image digest reference: " APPROVED_IMAGE\nRUNTIME_DIR="$HOME/.local/share/aquaroute"\nmkdir -p "$RUNTIME_DIR"\nchmod 700 "$RUNTIME_DIR"'}</code></pre>
        </li>
        <li>
          <strong>Download and start the isolated worker.</strong> Run from the project folder. The commands verify the model digest. Choose CPU and memory limits appropriate for your server. If verification fails, stop and review the approved artifacts.
          <pre className={commandStyle}><code>{'python3 runtime/private_worker.py download --model "$RUNTIME_DIR/model.gguf" --sha256 "$MODEL_SHA256" --url "$MODEL_URL"\npython3 runtime/private_worker.py start --model "$RUNTIME_DIR/model.gguf" --sha256 "$MODEL_SHA256" --image "$APPROVED_IMAGE" --socket-dir "$RUNTIME_DIR/socket" --memory 8g --cpus 4'}</code></pre>
        </li>
        <li>
          <strong>Inspect the worker.</strong> Wait for the model to finish loading, then run the inspection. If the socket is not ready, wait and retry. Continue only when all checks pass. Repeat after restarts or changes and at least every 24 hours.
          <pre className={commandStyle}><code>{'python3 runtime/private_worker.py evidence --model "$RUNTIME_DIR/model.gguf" --sha256 "$MODEL_SHA256" --image "$APPROVED_IMAGE" --socket-dir "$RUNTIME_DIR/socket" --report "$RUNTIME_DIR/evidence.json"'}</code></pre>
        </li>
        <li>
          <strong>Configure AquaRoute.</strong> Generate a random token using your company secret manager or the command below. Store it securely and share it only through an approved secret channel. Enter it without echoing it to the terminal. Run the app as the same service account. Keep the environment variables in your approved service configuration for future restarts.
          <pre className={commandStyle}><code>{'openssl rand -hex 32'}</code></pre>
          <pre className={commandStyle}><code>{'read -r -s -p "Runtime access token: " AQUAROUTE_PRIVATE_TOKEN\nprintf "\\n"\nexport AQUAROUTE_PRIVATE_TOKEN\nexport AQUAROUTE_PRIVATE_SOCKET="$RUNTIME_DIR/socket/inference.sock"\nexport AQUAROUTE_PRIVATE_EVIDENCE="$RUNTIME_DIR/evidence.json"\nexport AQUAROUTE_DISABLE_CLOUD=true\nnpm ci\nnpm run build\nnpm run start'}</code></pre>
          <p className="mt-2">Package installation can run project scripts. Use a trusted checkout. The start command runs the app in the current terminal. For production, use your company service manager and HTTPS reverse proxy.</p>
        </li>
        <li>
          <strong>Test in the browser.</strong> Open Private Company Runtime on the company-hosted AquaRoute site. Enter the token, select Verify connection &amp; inspection, and review the checks. Run a public test prompt and review elapsed time and tokens. Export evidence for independent review. Never test with real secrets.
        </li>
      </ol>
      <p className="rounded-xl bg-amber-50 p-3 text-amber-900">Inspection records observed host settings and the model digest. It cannot guarantee that the host or model is free of vulnerabilities. Restrict server access, review logs and network controls independently, and keep software updated.</p>
    </div>
  </details>;
}
