import { I18N, PROJECTS, SLO_BARS, ARCH_NOTES, STACK_COLUMNS, PRINCIPLES } from "./data.js";
import { initLab } from "./lab.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const VALID_THEMES = ["brass", "paper", "slate"];

const state = {
  lang: localStorage.getItem("j0zzue_lang") || "en",
  theme: VALID_THEMES.includes(localStorage.getItem("j0zzue_theme")) ? localStorage.getItem("j0zzue_theme") : "brass",
  filter: "all",
  stageProj: "aether",
  stageIdx: 0,
  stagePlaying: !reducedMotion,
  studioMode: "sim",
  inspProj: null,
  inspIdx: 0,
  lastFocus: null,
};

let stageTimer = null;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const THEME_META = { brass: "#0E0F12", paper: "#F6F3EC", slate: "#0B0D14" };

function applyTheme(theme) {
  state.theme = VALID_THEMES.includes(theme) ? theme : "brass";
  document.documentElement.dataset.theme = state.theme;
  localStorage.setItem("j0zzue_theme", state.theme);
  const meta = $("#metaThemeColor");
  if (meta) meta.setAttribute("content", THEME_META[state.theme] || "#0E0F12");
  $$("[data-theme-pick]").forEach((b) => b.classList.toggle("active", b.dataset.themePick === state.theme));
  renderWork();
}

const lab = initLab(() => state.lang);

function applyLang(lang) {
  state.lang = lang;
  document.documentElement.lang = lang;
  localStorage.setItem("j0zzue_lang", lang);
  const dict = I18N[lang];
  $$("[data-i18n]").forEach((el) => { const k = el.dataset.i18n; if (dict[k]) el.textContent = dict[k]; });
  $$("[data-i18n-html]").forEach((el) => { const k = el.dataset.i18nHtml; if (dict[k]) el.innerHTML = dict[k]; });
  const lt = $("#langToggle");
  if (lt) lt.textContent = lang === "en" ? "ES" : "EN";
  const ci = $("#cmdkInput");
  if (ci && dict.cmdkPlaceholder) ci.placeholder = dict.cmdkPlaceholder;
  renderStage(); renderWork(); renderSloLedger(); renderAdrs(); renderStack(); renderPrinciples(); updatePlayBtn(); lab.rerender();
}

function setStudioSystem(sysId) {
  state.stageProj = sysId;
  state.stageIdx = 0;
  lab.setTool(sysId);
  $$("[data-studio-sys]").forEach((b) => {
    const active = b.dataset.studioSys === sysId;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  const p = PROJECTS.find((x) => x.id === sysId) || PROJECTS[0];
  const vi = $("#videoImg");
  const vt = $("#videoChromeTitle");
  if (vi) { vi.src = `assets/demos/${p.id}.webp`; vi.alt = `${p.name} — Lossless 1440×900 Recording`; }
  if (vt) vt.textContent = `${p.name} — Lossless 1440×900 Recording`;
  renderStage();
  restartStageTimer();
}

function setStudioMode(mode) {
  state.studioMode = mode;
  $$("[data-studio-mode]").forEach((b) => {
    const active = b.dataset.studioMode === mode;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  const sp = $("#simPane");
  const pp = $("#platesPane");
  const vp = $("#videoPane");
  if (sp) sp.hidden = mode !== "sim";
  if (pp) pp.hidden = mode !== "plates";
  if (vp) vp.hidden = mode !== "video";
  restartStageTimer();
}

function renderSloLedger() {
  const el = $("#sloLedger"); if (!el) return;
  el.innerHTML = SLO_BARS.map((s) => `<div class="slo-card">
    <div class="slo-head"><span class="slo-sys">${esc(s.sys)}</span><span class="slo-val mono">${esc(s.metric)}</span></div>
    <div class="slo-track"><div class="slo-fill tone-${s.tone}" style="width:${s.pct}%"></div></div>
    <span class="slo-target mono">${esc(s.target)}</span>
  </div>`).join("");
}

function updatePlayBtn() {
  const btn = $("#stagePlay");
  if (!btn) return;
  btn.textContent = state.stagePlaying ? I18N[state.lang].btnPause : I18N[state.lang].btnPlay;
  btn.setAttribute("aria-pressed", String(state.stagePlaying));
}

function restartStageTimer() {
  clearInterval(stageTimer);
  const bar = $("#stageTimerBar");
  if (bar) {
    bar.classList.remove("running");
    void bar.offsetWidth;
  }
  if (state.stagePlaying && state.studioMode === "plates") {
    if (bar && !reducedMotion) bar.classList.add("running");
    stageTimer = setInterval(() => {
      const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0];
      state.stageIdx = (state.stageIdx + 1) % p.tour.length;
      renderStage();
      restartStageTimer();
    }, 3400);
  }
}

function renderStage() {
  const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0];
  if (state.stageIdx >= p.tour.length) state.stageIdx = 0;
  const slide = p.tour[state.stageIdx];
  const img = $("#stageImg");
  const targetSrc = slide.src;
  if (img && img.getAttribute("src") !== targetSrc) {
    const loader = new Image();
    loader.src = targetSrc;
    loader.decode?.().catch(() => {}).finally(() => {
      img.style.opacity = "0.28";
      img.src = targetSrc;
      img.alt = `${p.name} — ${slide.title[state.lang]}`;
      requestAnimationFrame(() => { img.style.opacity = "1"; });
    });
  }
  const ct = $("#stageChromeTitle");
  if (ct) ct.textContent = `${p.name} — ${slide.title[state.lang]}`;
  const cs = $("#stageChromeStep");
  if (cs) cs.textContent = `${String(state.stageIdx + 1).padStart(2, "0")} / ${String(p.tour.length).padStart(2, "0")}`;
  const st = $("#storyTitle"); if (st) st.textContent = slide.title[state.lang];
  const sd = $("#storyDesc"); if (sd) sd.textContent = slide.desc[state.lang];
  const si = $("#stageInspect"); if (si) si.dataset.inspect = p.id;
  const ch = $("#stageChapters");
  if (ch) {
    ch.innerHTML = p.tour.map((_, i) => `<button class="chapter-pill mono ${i === state.stageIdx ? "active" : ""}" type="button" data-stage-idx="${i}" role="tab" aria-selected="${i === state.stageIdx}">${String(i + 1).padStart(2, "0")}</button>`).join("");
  }
  $$("[data-stage-proj]").forEach((t) => {
    const active = t.dataset.stageProj === p.id;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", String(active));
  });
}

function renderWork() {
  const list = $("#workList");
  if (!list) return;
  const dict = I18N[state.lang];
  const isLight = state.theme === "paper";
  const items = PROJECTS.filter((p) => state.filter === "all" || p.category === state.filter);
  list.innerHTML = items.map((p) => {
    const shot = isLight ? p.shotLight : p.shotDark;
    const repoAction = p.visibility === "public" && p.repo
      ? `<a class="text-link" href="https://github.com/${p.repo}" target="_blank" rel="noopener noreferrer">${esc(dict.btnRepo)} ↗</a>`
      : `<span class="priv-tag mono">${esc(dict.lblPrivate)}</span>`;
    return `<article class="work-row">
      <div class="work-media" role="button" tabindex="0" data-inspect="${p.id}" aria-label="${esc(dict.btnInspect)} — ${esc(p.name)}">
        <img src="${shot}" alt="${esc(p.name)} — ${esc(p.domain[state.lang])}" loading="lazy" />
      </div>
      <div class="work-info">
        <div class="work-meta mono"><span class="work-index">${p.index} / 04</span><span class="work-domain" style="color:var(--accent)">${esc(p.domain[state.lang])}</span></div>
        <div class="work-title-line"><h3 class="work-title">${esc(p.name)}</h3><span class="work-ver mono">${esc(p.version)}</span></div>
        <p class="work-summary">${esc(p.summary[state.lang])}</p>
        <p class="work-metric mono" style="color:var(--sage)">◆ ${esc(p.metric[state.lang])}</p>
        <p class="work-stack mono">${p.stack.map(esc).join(" · ")}</p>
        <div class="work-actions"><button class="text-link" type="button" data-inspect="${p.id}">${esc(dict.btnInspect)} →</button><button class="text-link" type="button" data-open-studio="${p.id}">⌘ ${esc(dict.btnOpenStudio)}</button>${repoAction}</div>
      </div>
    </article>`;
  }).join("");
}

function renderAdrs() {
  const el = $("#adrLedger"); if (!el) return;
  el.innerHTML = ARCH_NOTES.map((n) => {
    const url = (state.lang === "es" ? n.urlEs || n.url : n.urlEn || n.url) || "#";
    return `<a class="adr-row" href="${url}" target="_blank" rel="noopener noreferrer">
      <span class="adr-tag mono">${esc(n.tag)}</span><span class="adr-metric mono">${esc(n.metric)}</span>
      <span class="adr-title">${esc(n.title[state.lang])}</span><span class="adr-arrow mono">↗</span>
    </a>`;
  }).join("");
}

function renderStack() {
  const el = $("#stackGrid"); if (!el) return;
  el.innerHTML = STACK_COLUMNS.map((c) => `<div class="stack-col"><p class="stack-col-num mono">${c.num}</p><h3>${esc(c.title[state.lang])}</h3><ul>${c.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("");
}

function renderPrinciples() {
  const el = $("#principlesGrid"); if (!el) return;
  el.innerHTML = PRINCIPLES.map((pr) => `<div class="principle-item"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pr.icon}</svg><div><h4>${esc(pr.title[state.lang])}</h4><p>${esc(pr.body[state.lang])}</p></div></div>`).join("");
}

function renderInspectorBody() {
  const p = state.inspProj; const body = $("#inspectorBody"); if (!p || !body) return;
  const dict = I18N[state.lang];
  const slide = p.tour[state.inspIdx] || p.tour[0];
  const actions = p.visibility === "public" && p.repo
    ? `<a class="btn btn-primary btn-sm" href="https://github.com/${p.repo}" target="_blank" rel="noopener noreferrer">${esc(dict.btnRepo)} ↗</a>
       <a class="btn btn-line btn-sm" href="https://github.com/${p.repo}/releases/tag/${p.version}" target="_blank" rel="noopener noreferrer">${esc(dict.modalRelease)} ${esc(p.version)}</a>
       <a class="btn btn-quiet btn-sm" href="https://github.com/${p.repo}/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">${esc(dict.modalSecurity)}</a>`
    : `<span class="priv-tag mono">${esc(dict.lblPrivate)}</span> <span style="font-size:13px;color:var(--ink-2)">${esc(dict.modalPrivateNote)}</span>`;
  body.innerHTML = `
    <div class="insp-head"><div><span class="work-domain mono" style="color:var(--accent)">${esc(p.domain[state.lang])} · ${esc(p.version)}</span><h3 id="inspectorTitle" class="insp-title">${esc(p.name)}</h3></div><button id="closeInspector" class="ctrl-btn icon-btn" type="button" aria-label="${esc(dict.modalClose)}">✕</button></div>
    <div class="insp-media"><img src="${slide.src}" alt="${esc(p.name)}" /></div>
    <div class="insp-stepper"><span style="font-size:13px;color:var(--ink-2)"><strong style="color:var(--ink)">${esc(slide.title[state.lang])}</strong> — ${esc(slide.desc[state.lang])}</span><div class="chapter-pills">${p.tour.map((_, i) => `<button class="chapter-pill mono ${i === state.inspIdx ? "active" : ""}" type="button" data-insp-idx="${i}">${String(i + 1).padStart(2, "0")}</button>`).join("")}</div></div>
    <div class="insp-grid"><div class="insp-box"><h4 class="mono">${esc(dict.modalChallenge)}</h4><p>${esc(p.challenge[state.lang])}</p></div><div class="insp-box"><h4 class="mono">${esc(dict.modalArch)}</h4><p>${esc(p.architecture[state.lang])}</p></div></div>
    <div class="insp-box"><h4 class="mono">${esc(dict.modalHighlights)}</h4><ul>${p.highlights[state.lang].map((h) => `<li>${esc(h)}</li>`).join("")}</ul></div>
    <div class="insp-box"><h4 class="mono">${esc(dict.modalTradeoff)}</h4><p>${esc(p.tradeoff[state.lang])}</p></div>
    <div class="insp-actions">${actions}</div>`;
  $("#closeInspector")?.addEventListener("click", () => $("#inspector")?.close());
}

function openInspector(id, triggerEl) {
  const p = PROJECTS.find((x) => x.id === id); const dialog = $("#inspector"); if (!p || !dialog) return;
  state.lastFocus = triggerEl || document.activeElement; state.inspProj = p; state.inspIdx = 0; renderInspectorBody(); dialog.showModal();
}

function showToast(msg) {
  const el = $("#toast"); if (!el) return;
  el.textContent = msg; el.classList.add("show");
  clearTimeout(showToast._t); showToast._t = setTimeout(() => el.classList.remove("show"), 1800);
}

/* Command Palette (Cmd+K / Ctrl+K) */
const COMMANDS = [
  { label: { en: "Lab: Run Aether Hybrid RAG Stream", es: "Lab: Ejecutar stream RAG híbrido de Aether" }, hint: "LAB", run: () => lab.launch("aether", { scenario: "rag", autorun: true }) },
  { label: { en: "Lab: Trigger APIForge Lua 429 Burst", es: "Lab: Disparar ráfaga Lua 429 en APIForge" }, hint: "LAB", run: () => lab.launch("apiforge", { burst: true }) },
  { label: { en: "Lab: Audit colinhacks/zod (Symlink Block)", es: "Lab: Auditar colinhacks/zod (bloqueo symlink)" }, hint: "LAB", run: () => lab.launch("devvault", { repo: "zod", autorun: true }) },
  { label: { en: "Lab: Run Folio Local PDF → DOCX (<w:tbl>)", es: "Lab: Ejecutar Folio local PDF → DOCX (<w:tbl>)" }, hint: "LAB", run: () => lab.launch("folio", { scenario: "docx", autorun: true }) },
  { label: { en: "Watch 24-bit Demo: Aether", es: "Ver Demo 24-bit: Aether" }, hint: "DEMO", run: () => openLightbox("assets/demos/aether.webp", "Aether — 24-bit Demo") },
  { label: { en: "Watch 24-bit Demo: APIForge", es: "Ver Demo 24-bit: APIForge" }, hint: "DEMO", run: () => openLightbox("assets/demos/apiforge.webp", "APIForge — 24-bit Demo") },
  { label: { en: "Watch 24-bit Demo: DevVault", es: "Ver Demo 24-bit: DevVault" }, hint: "DEMO", run: () => openLightbox("assets/demos/devvault.webp", "DevVault — 24-bit Demo") },
  { label: { en: "Watch 24-bit Demo: Folio (Private)", es: "Ver Demo 24-bit: Folio (Privado)" }, hint: "DEMO", run: () => openLightbox("assets/demos/folio.webp", "Folio — 24-bit Demo") },
  { label: { en: "Theme: Obsidian Brass (Dark Warm)", es: "Tema: Obsidian Brass (Oscuro cálido)" }, hint: "THEME", run: () => applyTheme("brass") },
  { label: { en: "Theme: Atelier Paper (Archival Light)", es: "Tema: Atelier Paper (Claro editorial)" }, hint: "THEME", run: () => applyTheme("paper") },
  { label: { en: "Theme: Midnight Slate (Dark Cool)", es: "Tema: Midnight Slate (Oscuro frío)" }, hint: "THEME", run: () => applyTheme("slate") },
  { label: { en: "Language: Toggle EN / ES", es: "Idioma: Cambiar EN / ES" }, hint: "LANG", run: () => applyLang(state.lang === "en" ? "es" : "en") },
  { label: { en: "Jump to Selected Work", es: "Ir a Trabajo Seleccionado" }, hint: "NAV", run: () => $("#systems")?.scrollIntoView({ behavior: "smooth" }) },
  { label: { en: "Jump to Architecture & ADRs", es: "Ir a Arquitectura y ADRs" }, hint: "NAV", run: () => $("#architecture")?.scrollIntoView({ behavior: "smooth" }) },
  { label: { en: "Copy Email: kpojos2@gmail.com", es: "Copiar correo: kpojos2@gmail.com" }, hint: "COPY", run: () => navigator.clipboard?.writeText("kpojos2@gmail.com").then(() => showToast(state.lang === "es" ? "Copiado · kpojos2@gmail.com" : "Copied · kpojos2@gmail.com")) },
];

function renderCmdkList(q = "") {
  const list = $("#cmdkList"); if (!list) return;
  const term = q.trim().toLowerCase();
  const hits = COMMANDS.filter((c) => c.label[state.lang].toLowerCase().includes(term) || c.hint.toLowerCase().includes(term));
  list.innerHTML = hits.map((c, i) => `<button class="cmdk-item ${i === 0 ? "active" : ""}" type="button" data-cmdk-idx="${COMMANDS.indexOf(c)}"><span>${esc(c.label[state.lang])}</span><span class="cmdk-hint mono">${c.hint}</span></button>`).join("") || `<div style="padding:14px;color:var(--ink-3);font-size:13px">${esc(I18N[state.lang].cmdkEmpty || "No matching commands")}</div>`;
}

function openCmdk() {
  const d = $("#cmdk"); const inp = $("#cmdkInput"); if (!d || !inp) return;
  inp.value = ""; renderCmdkList(""); d.showModal(); inp.focus();
}

$("#cmdkOpen")?.addEventListener("click", openCmdk);
$("#cmdkInput")?.addEventListener("input", (e) => renderCmdkList(e.target.value));
$("#cmdkInput")?.addEventListener("keydown", (e) => {
  const items = Array.from($("#cmdkList")?.querySelectorAll(".cmdk-item") || []);
  if (!items.length) return;
  let idx = items.findIndex((el) => el.classList.contains("active"));
  if (e.key === "ArrowDown") { e.preventDefault(); idx = (idx + 1) % items.length; items.forEach((el, i) => el.classList.toggle("active", i === idx)); items[idx].scrollIntoView({ block: "nearest" }); }
  else if (e.key === "ArrowUp") { e.preventDefault(); idx = (idx - 1 + items.length) % items.length; items.forEach((el, i) => el.classList.toggle("active", i === idx)); items[idx].scrollIntoView({ block: "nearest" }); }
  else if (e.key === "Enter" && idx >= 0) { e.preventDefault(); items[idx].click(); }
});
$("#cmdkList")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cmdk-idx]"); if (!btn) return;
  $("#cmdk")?.close(); COMMANDS[Number(btn.dataset.cmdkIdx)]?.run();
});
$("#cmdk")?.addEventListener("click", (e) => { if (e.target.id === "cmdk") e.target.close(); });

/* Lightbox Zoom & 24-bit Animated WebP Demos */
function openLightbox(src, caption) {
  const lb = $("#lightbox"); const img = $("#lightboxImg"); const cap = $("#lightboxCaption");
  if (!lb || !img) return;
  img.src = src;
  if (cap) cap.textContent = caption || "Preview";
  lb.showModal();
}
$("#stageViewport")?.addEventListener("click", () => {
  const src = $("#stageImg")?.getAttribute("src"); if (!src) return;
  openLightbox(src, $("#stageChromeTitle")?.textContent || "Preview");
});
document.addEventListener("click", (ev) => {
  const webp = ev.target.closest("[data-open-webp]"); if (!webp) return;
  openLightbox(webp.dataset.openWebp, webp.dataset.openWebp.split("/").pop());
});
$("#lightboxClose")?.addEventListener("click", () => $("#lightbox")?.close());
$("#lightbox")?.addEventListener("click", (e) => { if (e.target.id === "lightbox") e.target.close(); });

/* Reading Progress Bar */
window.addEventListener("scroll", () => {
  const bar = $("#readProgress"); if (!bar) return;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = max > 0 ? `${Math.min(100, (window.scrollY / max) * 100)}%` : "0%";
}, { passive: true });

/* Subtle Pointer Sheen on Key Surfaces */
if (!reducedMotion) {
  $$(".lab-shell, .stage-frame, .blueprint-wrap").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  });

  /* Spring Scroll Reveal & Active Nav Scroll-Spy */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) en.target.classList.add("is-visible"); });
  }, { threshold: 0.08 });
  $$(".section").forEach((sec) => { sec.classList.add("reveal"); io.observe(sec); });

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = `#${en.target.id}`;
      $$(".nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  $$("main section[id]").forEach((s) => spy.observe(s));
}

document.addEventListener("keydown", (ev) => {
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") { ev.preventDefault(); openCmdk(); return; }
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.closest?.("[data-inspect]")) { ev.preventDefault(); const el = ev.target.closest("[data-inspect]"); openInspector(el.dataset.inspect, el); }
  if ($("#inspector")?.open && state.inspProj) {
    if (ev.key === "ArrowRight") { state.inspIdx = (state.inspIdx + 1) % state.inspProj.tour.length; renderInspectorBody(); }
    if (ev.key === "ArrowLeft") { state.inspIdx = (state.inspIdx - 1 + state.inspProj.tour.length) % state.inspProj.tour.length; renderInspectorBody(); }
  }
});

document.addEventListener("click", (ev) => {
  const sysBtn = ev.target.closest("[data-studio-sys]"); if (sysBtn) { setStudioSystem(sysBtn.dataset.studioSys); return; }
  const modeBtn = ev.target.closest("[data-studio-mode]"); if (modeBtn) { setStudioMode(modeBtn.dataset.studioMode); return; }
  const openSt = ev.target.closest("[data-open-studio]"); if (openSt) { setStudioSystem(openSt.dataset.openStudio); setStudioMode("sim"); $("#studio")?.scrollIntoView({ behavior: "smooth" }); return; }
  const tp = ev.target.closest("[data-theme-pick]"); if (tp) { applyTheme(tp.dataset.themePick); return; }
  const sp = ev.target.closest("[data-stage-proj]"); if (sp) { setStudioSystem(sp.dataset.stageProj); return; }
  const si = ev.target.closest("[data-stage-idx]"); if (si) { state.stageIdx = Number(si.dataset.stageIdx); renderStage(); restartStageTimer(); return; }
  const ii = ev.target.closest("[data-insp-idx]"); if (ii) { state.inspIdx = Number(ii.dataset.inspIdx); renderInspectorBody(); return; }
  const insp = ev.target.closest("[data-inspect]"); if (insp) { openInspector(insp.dataset.inspect, insp); return; }
  const fb = ev.target.closest("[data-filter]");
  if (fb) {
    state.filter = fb.dataset.filter;
    $$("[data-filter]").forEach((b) => { const a = b === fb; b.classList.toggle("active", a); b.setAttribute("aria-selected", String(a)); });
    renderWork(); return;
  }
  const cb = ev.target.closest("[data-copy]");
  if (cb) { const val = cb.dataset.copy; navigator.clipboard?.writeText(val).then(() => showToast(`${I18N[state.lang].btnCopied} · ${val}`), () => showToast(val)); }
});

$("#stagePrev")?.addEventListener("click", () => { const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0]; state.stageIdx = (state.stageIdx - 1 + p.tour.length) % p.tour.length; renderStage(); restartStageTimer(); });
$("#stageNext")?.addEventListener("click", () => { const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0]; state.stageIdx = (state.stageIdx + 1) % p.tour.length; renderStage(); restartStageTimer(); });
$("#stagePlay")?.addEventListener("click", () => { state.stagePlaying = !state.stagePlaying; updatePlayBtn(); restartStageTimer(); });
$("#videoViewport")?.addEventListener("click", () => {
  const src = $("#videoImg")?.getAttribute("src"); if (!src) return;
  openLightbox(src, $("#videoChromeTitle")?.textContent || "Lossless Recording");
});
$("#langToggle")?.addEventListener("click", () => applyLang(state.lang === "en" ? "es" : "en"));
$("#inspector")?.addEventListener("click", (ev) => { if (ev.target.id === "inspector") ev.target.close(); });
$("#inspector")?.addEventListener("close", () => { state.lastFocus?.focus?.(); });

async function hydrateGitHubStats() {
  try {
    const res = await fetch("https://api.github.com/users/J0ZZUE");
    if (!res.ok) return;
    const data = await res.json();
    const el = $("#liveRepos");
    if (el && typeof data.public_repos === "number") el.textContent = String(data.public_repos).padStart(2, "0");
  } catch {}
}

applyTheme(state.theme);
applyLang(state.lang);
restartStageTimer();
hydrateGitHubStats();
