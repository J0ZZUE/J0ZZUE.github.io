/* Interactive Live Engineering Lab — Deterministic Simulations Grounded in Real Benchmarks */

const AETHER_STREAM_TOKENS = [
  "Based on 2 verified chunks ",
  "(RRF k=60, pgvector HNSW):\n\n",
  "• Sessions use Argon2id + HttpOnly ",
  "cookies with double-submit CSRF tokens.\n",
  "• Streaming runs over SSE with cooperative ",
  "cancellation via Valkey 8 Pub/Sub -> asyncio.Event ",
  "(measured latency: 15.4 ms, SLO < 500 ms).\n",
  "• External provider URLs pass post-DNS ",
  "SSRF blocking and AES-256-GCM KeyVault storage."
];

const DEVVAULT_REPOS = {
  express: { name: "expressjs/express", branch: "master", eco: "Node.js", time: "68.8s", sbom: 20, findings: 1, blocked: false },
  flask:   { name: "pallets/flask",     branch: "main",   eco: "Python",  time: "12.1s", sbom: 39, findings: 6, blocked: false },
  gin:     { name: "gin-gonic/gin",     branch: "master", eco: "Go",      time: "8.1s",  sbom: 47, findings: 3, blocked: false },
  zod:     { name: "colinhacks/zod",    branch: "main",   eco: "TS",      time: "2.0s",  sbom: 0,  findings: 0, blocked: true, reason: "External symlink detected: .codex/skills" },
};

export function initLab(getLang) {
  let activeTool = "aether";
  let aetherScenario = "rag";
  let streamTimer = null;
  let elapsedTimer = null;
  let startTs = 0;

  let luaCount = 0;
  const luaMax = 5;
  let keyActive = true;

  let dvRepo = "express";
  let dvTimer = null;

  let folioScenario = "docx";
  let folioTimer = null;

  const root = document.getElementById("labStage");
  if (!root) return { runCommand: () => {} };

  function setStatus(text, tone = "neutral") {
    const el = document.getElementById("labStatus");
    if (!el) return;
    el.textContent = text;
    el.className = `lab-status mono tone-${tone}`;
  }

  function stopAetherTimers() {
    clearInterval(streamTimer);
    clearInterval(elapsedTimer);
    streamTimer = null;
    elapsedTimer = null;
  }

  function render() {
    stopAetherTimers();
    clearInterval(dvTimer);
    clearInterval(folioTimer);
    const isEs = getLang() === "es";

    document.querySelectorAll("[data-lab-tab]").forEach((b) => {
      const active = b.dataset.labTab === activeTool;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });

    if (activeTool === "aether") {
      root.innerHTML = `
        <div class="lab-toolbar">
          <div class="lab-chips">
            <button class="lab-chip ${aetherScenario === "rag" ? "active" : ""}" data-ae-sc="rag">Hybrid RAG (Ollama)</button>
            <button class="lab-chip ${aetherScenario === "zip" ? "active" : ""}" data-ae-sc="zip">DOCX Zip-Bomb (422)</button>
            <button class="lab-chip ${aetherScenario === "agent" ? "active" : ""}" data-ae-sc="agent">Default-Deny Agent (403)</button>
          </div>
          <div class="lab-btns">
            <button id="aeRun" class="btn btn-primary btn-sm" type="button">${isEs ? "Ejecutar escenario" : "Run Scenario"}</button>
            <button id="aeAbort" class="btn btn-line btn-sm" type="button" disabled>${isEs ? "Cancelar Stream (Valkey)" : "Abort Stream (Valkey)"}</button>
            <button class="btn btn-quiet btn-sm mono" type="button" data-open-webp="assets/demos/aether.webp">▶ ${isEs ? "Demo 24-bit" : "24-bit Demo"}</button>
          </div>
        </div>
        <div class="lab-pipeline mono" id="labPipeline">
          <div class="pipe-step" data-step="0"><span class="pipe-dot"></span>01 · Request</div>
          <div class="pipe-step" data-step="1"><span class="pipe-dot"></span>02 · Policy Guard</div>
          <div class="pipe-step" data-step="2"><span class="pipe-dot"></span>03 · RAG / Valkey</div>
          <div class="pipe-step" data-step="3"><span class="pipe-dot"></span>04 · Verdict</div>
        </div>
        <div class="lab-console">
          <div class="lab-console-head mono">
            <span>POST /api/v1/${aetherScenario === "zip" ? "documents/upload" : "chat/stream"}</span>
            <span id="labStatus" class="lab-status mono tone-neutral">READY</span>
          </div>
          <pre id="labOut" class="lab-out mono">${isEs ? "// Pulsa «Ejecutar escenario» para simular la respuesta en vivo." : "// Click 'Run Scenario' to execute the live simulation."}</pre>
          <div id="labMeta" class="lab-meta mono"></div>
        </div>`;
      bindAether();
    } else if (activeTool === "apiforge") {
      const dots = Array.from({ length: luaMax }, (_, i) => `<span class="lua-seg ${i < luaCount ? "used" : ""}"></span>`).join("");
      root.innerHTML = `
        <div class="lab-toolbar">
          <div class="lua-meter mono">
            <span>LUA WINDOW: <strong>${luaCount}/${luaMax}</strong></span>
            <div class="lua-segs">${dots}</div>
            <span class="key-pill ${keyActive ? "tone-ok" : "tone-err"}">KEY: ${keyActive ? "ACTIVE" : "REVOKED"}</span>
          </div>
          <div class="lab-btns">
            <button id="afSend" class="btn btn-primary btn-sm" type="button">GET /gw/acme/orders</button>
            <button id="afBurst" class="btn btn-line btn-sm" type="button">Burst ×6 (Lua 429)</button>
            <button id="afSsrf" class="btn btn-line btn-sm" type="button">Probe SSRF</button>
            <button id="afRevoke" class="btn btn-line btn-sm" type="button">${keyActive ? "Revoke Key" : "Restore Key"}</button>
            <button id="afReset" class="btn btn-quiet btn-sm" type="button">${isEs ? "Reiniciar" : "Reset"}</button>
            <button class="btn btn-quiet btn-sm mono" type="button" data-open-webp="assets/demos/apiforge.webp">▶ ${isEs ? "Demo 24-bit" : "24-bit Demo"}</button>
          </div>
        </div>
        <div class="lab-pipeline mono" id="labPipeline">
          <div class="pipe-step" data-step="0"><span class="pipe-dot"></span>01 · Request</div>
          <div class="pipe-step" data-step="1"><span class="pipe-dot"></span>02 · Valkey Lua</div>
          <div class="pipe-step" data-step="2"><span class="pipe-dot"></span>03 · PG18 RLS</div>
          <div class="pipe-step" data-step="3"><span class="pipe-dot"></span>04 · Verdict</div>
        </div>
        <div class="lab-console">
          <div class="lab-console-head mono">
            <span>APIForge Reactive Netty Gateway · PG18 FORCE RLS</span>
            <span id="labStatus" class="lab-status mono tone-neutral">READY</span>
          </div>
          <pre id="labOut" class="lab-out mono">${isEs ? "// Dispara peticiones para probar el rate limit atómico en Lua, SsrfGuard y revocación Pub/Sub." : "// Fire requests to test atomic Lua rate limiting, SsrfGuard, and Pub/Sub key revocation."}</pre>
        </div>`;
      bindApiforge();
    } else if (activeTool === "devvault") {
      const r = DEVVAULT_REPOS[dvRepo];
      root.innerHTML = `
        <div class="lab-toolbar">
          <div class="lab-chips">
            ${Object.entries(DEVVAULT_REPOS).map(([k, v]) => `<button class="lab-chip ${dvRepo === k ? "active" : ""}" data-dv-repo="${k}">${v.name}</button>`).join("")}
          </div>
          <div class="lab-btns">
            <button id="dvRun" class="btn btn-primary btn-sm" type="button">${isEs ? "Ejecutar auditoría air-gapped" : "Run Air-Gapped Audit"}</button>
            <button class="btn btn-quiet btn-sm mono" type="button" data-open-webp="assets/demos/devvault.webp">▶ ${isEs ? "Demo 24-bit" : "24-bit Demo"}</button>
          </div>
        </div>
        <div class="lab-pipeline mono" id="labPipeline">
          <div class="pipe-step" data-step="0"><span class="pipe-dot"></span>01 · Fetcher</div>
          <div class="pipe-step" data-step="1"><span class="pipe-dot"></span>02 · Syft / SAST</div>
          <div class="pipe-step" data-step="2"><span class="pipe-dot"></span>03 · Redact / OSV</div>
          <div class="pipe-step" data-step="3"><span class="pipe-dot"></span>04 · Verdict</div>
        </div>
        <div class="lab-console">
          <div class="lab-console-head mono">
            <span>--network=none · --read-only · SHA-256 pinned (${r.eco})</span>
            <span id="labStatus" class="lab-status mono tone-neutral">READY</span>
          </div>
          <pre id="labOut" class="lab-out mono">${isEs ? "// Selecciona un repositorio real del benchmark y ejecuta el pipeline de 4 contenedores." : "// Select a real benchmarked repository and run the 4-container isolated pipeline."}</pre>
        </div>`;
      bindDevvault();
    } else {
      root.innerHTML = `
        <div class="lab-toolbar">
          <div class="lab-chips">
            <button class="lab-chip ${folioScenario === "docx" ? "active" : ""}" data-fl-sc="docx">PDF → DOCX (&lt;w:tbl&gt;)</button>
            <button class="lab-chip ${folioScenario === "ocr" ? "active" : ""}" data-fl-sc="ocr">Offline OCR + Deskew</button>
            <button class="lab-chip ${folioScenario === "aes" ? "active" : ""}" data-fl-sc="aes">AES-256 + Bates Stamp</button>
          </div>
          <div class="lab-btns">
            <button id="flRun" class="btn btn-primary btn-sm" type="button">${isEs ? "Ejecutar motor local" : "Run Local Engine"}</button>
            <button class="btn btn-quiet btn-sm mono" type="button" data-open-webp="assets/demos/folio.webp">▶ ${isEs ? "Demo 24-bit" : "24-bit Demo"}</button>
          </div>
        </div>
        <div class="lab-pipeline mono" id="labPipeline">
          <div class="pipe-step" data-step="0"><span class="pipe-dot"></span>01 · OPFS Read</div>
          <div class="pipe-step" data-step="1"><span class="pipe-dot"></span>02 · Web Worker / WASM</div>
          <div class="pipe-step" data-step="2"><span class="pipe-dot"></span>03 · OOXML / AES-256</div>
          <div class="pipe-step" data-step="3"><span class="pipe-dot"></span>04 · 0 B Uploaded</div>
        </div>
        <div class="lab-console">
          <div class="lab-console-head mono">
            <span>OPFS · Web Worker · fetch/sendBeacon = 0 bytes (Private · Proprietary)</span>
            <span id="labStatus" class="lab-status mono tone-neutral">READY</span>
          </div>
          <pre id="labOut" class="lab-out mono">${isEs ? "// Selecciona un flujo documental local-first y ejecútalo sin subir ningún archivo a la red." : "// Select a local-first document workflow and run it with zero network uploads."}</pre>
        </div>`;
      bindFolio();
    }
  }

  function setPipe(states) {
    root.querySelectorAll(".pipe-step").forEach((el, i) => {
      el.className = `pipe-step${states[i] ? " " + states[i] : ""}`;
    });
  }

  function runAether() {
    const out = document.getElementById("labOut");
    const meta = document.getElementById("labMeta");
    const abortBtn = document.getElementById("aeAbort");
    if (!out || !meta) return;
    stopAetherTimers();

    if (aetherScenario === "zip") {
      setPipe(["pass", "block", "", "block"]);
      setStatus("422 RFC 9457", "err");
      out.textContent = JSON.stringify({
        type: "https://aether.local/errors/unsafe-archive",
        title: "Archive limit exceeded",
        status: 422,
        detail: "DOCX archive rejected: 505 zip entries exceed safe ingestion limit.",
        guard: "magic_bytes + anti_zip_bomb"
      }, null, 2);
      meta.textContent = "INGESTION BLOCKED · 0 bytes written to pgvector";
      return;
    }

    if (aetherScenario === "agent") {
      setPipe(["pass", "block", "", "warn"]);
      setStatus("403 DENIED", "warn");
      out.textContent = JSON.stringify({
        type: "https://aether.local/errors/tool-denied",
        title: "Tool execution denied by policy",
        status: 403,
        detail: "Agent policy is default-deny; tool 'http_fetch' is not granted for role 'member'.",
        audit_log: "evt_agent_deny_recorded"
      }, null, 2);
      meta.textContent = "OWASP LLM TOP 10 · DOUBLE-BARRIER POLICY";
      return;
    }

    let idx = 0;
    out.textContent = "";
    meta.innerHTML = `<span>&lt;retrieved_context untrusted="true"&gt;</span><span>arquitectura-seguridad.pdf · p.3 · rrf=0.0328</span>`;
    setPipe(["pass", "pass", "warn", ""]);
    setStatus("200 STREAMING", "ok");
    if (abortBtn) abortBtn.disabled = false;
    startTs = performance.now();

    elapsedTimer = setInterval(() => {
      const ms = Math.round(performance.now() - startTs);
      setStatus(`200 SSE · ${ms} ms`, "ok");
    }, 90);

    streamTimer = setInterval(() => {
      if (idx >= AETHER_STREAM_TOKENS.length) {
        stopAetherTimers();
        setPipe(["pass", "pass", "pass", "pass"]);
        setStatus("200 DONE · 1.9 s", "ok");
        if (abortBtn) abortBtn.disabled = true;
        return;
      }
      out.textContent += AETHER_STREAM_TOKENS[idx++];
    }, 240);
  }

  function bindAether() {
    root.querySelectorAll("[data-ae-sc]").forEach((b) => {
      b.addEventListener("click", () => { aetherScenario = b.dataset.aeSc; render(); });
    });
    document.getElementById("aeRun")?.addEventListener("click", runAether);
    document.getElementById("aeAbort")?.addEventListener("click", () => {
      stopAetherTimers();
      const out = document.getElementById("labOut");
      const abortBtn = document.getElementById("aeAbort");
      if (abortBtn) abortBtn.disabled = true;
      setPipe(["pass", "pass", "warn", "warn"]);
      setStatus("202 CANCELLED · 15.4 ms", "warn");
      if (out) {
        out.textContent += `\n\n[valkey_pubsub] cancel_signal propagated -> asyncio.Event.set()\n[latency]       15.4 ms  (SLO < 500 ms)\n[postgres]      run.status = "cancelled"`;
      }
    });
  }

  function fireGateway(out) {
    if (!keyActive) {
      setPipe(["pass", "block", "", "block"]);
      setStatus("401 REVOKED", "err");
      out.textContent = JSON.stringify({
        status: 401,
        title: "API Key Revoked",
        detail: "Key invalidated across gateway replicas via Valkey Pub/Sub (< 2 s).",
        headers_logged: { Authorization: "[REDACTED]", "X-API-Key": "[REDACTED]" }
      }, null, 2);
      return false;
    }
    if (luaCount >= luaMax) {
      setPipe(["pass", "block", "", "warn"]);
      setStatus("429 LUA LIMIT", "err");
      out.textContent = JSON.stringify({
        type: "https://apiforge.local/errors/rate-limit-exceeded",
        title: "Rate limit exceeded",
        status: 429,
        remaining: 0,
        detail: "Atomic Valkey Lua sliding window quota exhausted for tenant 'acme'."
      }, null, 2);
      return false;
    }
    luaCount += 1;
    setPipe(["pass", "pass", "pass", "pass"]);
    setStatus(`200 OK · 8.4 ms`, "ok");
    out.textContent = `GET /gw/acme/orders  ->  200 OK  (8.4 ms p95)\nX-RateLimit-Remaining: ${luaMax - luaCount}\nX-Tenant-RLS: org_acme_demo (NOBYPASSRLS)\nAuthorization: [REDACTED]`;
    return true;
  }

  function updateLuaUi() {
    const segs = root.querySelectorAll(".lua-seg");
    segs.forEach((s, i) => s.classList.toggle("used", i < luaCount));
    const lbl = root.querySelector(".lua-meter strong");
    if (lbl) lbl.textContent = `${luaCount}/${luaMax}`;
  }

  function bindApiforge() {
    const out = document.getElementById("labOut");
    document.getElementById("afSend")?.addEventListener("click", () => { fireGateway(out); updateLuaUi(); });
    document.getElementById("afBurst")?.addEventListener("click", () => {
      const log = [];
      for (let i = 1; i <= 6; i++) {
        if (!keyActive) { log.push(`req #${i} -> 401 Unauthorized (key revoked)`); continue; }
        if (luaCount < luaMax) {
          luaCount += 1;
          log.push(`req #${i} -> 200 OK  (8.4 ms · remaining=${luaMax - luaCount})`);
        } else {
          log.push(`req #${i} -> 429 Too Many Requests  (Valkey Lua atomic block · RFC 9457)`);
        }
      }
      updateLuaUi();
      setStatus(keyActive ? "BURST 5×200 · 1×429" : "401 REVOKED", keyActive ? "warn" : "err");
      out.textContent = log.join("\n");
    });
    document.getElementById("afSsrf")?.addEventListener("click", () => {
      setPipe(["pass", "block", "", "block"]);
      setStatus("400 SSRF BLOCKED", "err");
      out.textContent = JSON.stringify({
        type: "https://apiforge.local/errors/ssrf-blocked",
        title: "Upstream URL rejected by SsrfGuard",
        status: 400,
        target: "http://169.254.169.254/latest/meta-data/",
        detail: "Link-local metadata address is prohibited."
      }, null, 2);
    });
    document.getElementById("afRevoke")?.addEventListener("click", () => {
      keyActive = !keyActive;
      render();
      const o = document.getElementById("labOut");
      if (o) o.textContent = keyActive
        ? "[control-api] key_restored org=acme key_id=ak_91f4"
        : "[control-api] key_revoked org=acme key_id=ak_91f4 pubsub=published (< 2 s)";
      setStatus(keyActive ? "KEY ACTIVE" : "KEY REVOKED", keyActive ? "ok" : "warn");
    });
    document.getElementById("afReset")?.addEventListener("click", () => {
      luaCount = 0;
      keyActive = true;
      render();
    });
  }

  function runDevvault() {
    const out = document.getElementById("labOut");
    const r = DEVVAULT_REPOS[dvRepo];
    if (!out) return;
    clearInterval(dvTimer);
    out.textContent = "";
    const steps = r.blocked
      ? [
          `[fetcher] fetching snapshot ${r.name}@${r.branch}...`,
          `[guard]   BLOCKED (Symlink) in ${r.time} — ${r.reason}`,
          `[docker]  container mount ABORTED before scanner execution.`
        ]
      : [
          `[fetcher] snapshot verified ${r.name}@${r.branch} (0 symlinks)`,
          `[syft]    sha256:b8c170b8...f6e  --network=none -> ${r.sbom} SPDX components`,
          `[semgrep] sha256:7acf76ea...c25  --read-only    -> custom DevVault rules`,
          `[leaks]   sha256:71cbc4c4...cf3  --redact       -> secrets masked offline`,
          `[osv]     sha256:ceea4d7c...61f  --no-ignore    -> ${r.findings} finding(s) logged`,
          `[done]    COMPLETED in ${r.time} · PDF 1.4 editorial report ready.`
        ];
    let i = 0;
    setStatus(r.blocked ? "CHECKING..." : "SCANNING...", "neutral");
    dvTimer = setInterval(() => {
      out.textContent += (i === 0 ? "" : "\n") + steps[i];
      i += 1;
      if (i >= steps.length) {
        clearInterval(dvTimer);
        setPipe(r.blocked ? ["block", "", "", "block"] : ["pass", "pass", "pass", "pass"]);
        setStatus(r.blocked ? "BLOCKED (SYMLINK)" : `COMPLETED · ${r.time}`, r.blocked ? "warn" : "ok");
      }
    }, 360);
  }

  function bindDevvault() {
    root.querySelectorAll("[data-dv-repo]").forEach((b) => {
      b.addEventListener("click", () => { dvRepo = b.dataset.dvRepo; render(); });
    });
    document.getElementById("dvRun")?.addEventListener("click", runDevvault);
  }

  function runFolio() {
    const out = document.getElementById("labOut");
    if (!out) return;
    clearInterval(folioTimer);
    out.textContent = "";
    const scenarios = {
      docx: [
        "[opfs]   opened invoice-q4.pdf locally (0 bytes uploaded)",
        "[worker] detecting vector lines & tabular cell geometry...",
        "[ooxml]  reconstructed <w:tbl> with borders & cell spans",
        "[done]   invoice-q4.docx ready · 100% browser-native (53/53 Vitest)",
      ],
      ocr: [
        "[opfs]   loaded scan-batch.pdf into isolated Web Worker",
        "[canvas] preprocessing contrast enhancement & deskew alignment",
        "[wasm]   tesseract.js (spa+eng) embedded invisible text layer",
        "[done]   searchable PDF ready offline · PWA Service Worker cached",
      ],
      aes: [
        "[opfs]   loaded confidential-docket.pdf (48 pages, 0 network calls)",
        "[bates]  stamped FOLIO-0001 .. FOLIO-0048 across footer margins",
        "[crypto] applied AES-256 encryption + SHA-256 integrity hash",
        "[done]   encrypted PDF written directly to disk · 0 B uploaded",
      ],
    };
    const steps = scenarios[folioScenario] || scenarios.docx;
    let i = 0;
    setStatus("RUNNING LOCALLY...", "neutral");
    folioTimer = setInterval(() => {
      out.textContent += (i === 0 ? "" : "\n") + steps[i];
      setPipe(steps.map((_, idx) => (idx <= i ? "pass" : "")));
      i += 1;
      if (i >= steps.length) {
        clearInterval(folioTimer);
        setStatus("DONE · 0 B UPLOADED", "ok");
      }
    }, 340);
  }

  function bindFolio() {
    root.querySelectorAll("[data-fl-sc]").forEach((b) => {
      b.addEventListener("click", () => { folioScenario = b.dataset.flSc; render(); });
    });
    document.getElementById("flRun")?.addEventListener("click", runFolio);
  }

  document.querySelectorAll("[data-lab-tab]").forEach((b) => {
    b.addEventListener("click", () => { activeTool = b.dataset.labTab; render(); });
  });

  render();

  return {
    rerender: render,
    setTool(tool) {
      activeTool = tool;
      render();
    },
    launch(tool, opts = {}) {
      activeTool = tool;
      if (tool === "aether" && opts.scenario) aetherScenario = opts.scenario;
      if (tool === "devvault" && opts.repo) dvRepo = opts.repo;
      if (tool === "folio" && opts.scenario) folioScenario = opts.scenario;
      render();
      document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
      if (tool === "aether" && opts.autorun) setTimeout(runAether, 250);
      if (tool === "devvault" && opts.autorun) setTimeout(runDevvault, 250);
      if (tool === "folio" && opts.autorun) setTimeout(runFolio, 250);
      if (tool === "apiforge" && opts.burst) setTimeout(() => document.getElementById("afBurst")?.click(), 250);
    }
  };
}
