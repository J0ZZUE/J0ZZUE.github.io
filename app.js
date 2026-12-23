import { I18N, PROJECTS, ARCH_NOTES, STACK_COLUMNS, PRINCIPLES } from "./data.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  lang: localStorage.getItem("j0zzue_lang") || "en",
  theme:
    localStorage.getItem("j0zzue_theme") ||
    (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"),
  filter: "all",
  stageProj: "aether",
  stageIdx: 0,
  stagePlaying: !reducedMotion,
  inspProj: null,
  inspIdx: 0,
  lastFocus: null,
};

let stageTimer = null;

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("j0zzue_theme", theme);
  $("#themeToggle")?.setAttribute("aria-pressed", String(theme === "dark"));
  const icon = $("#themeIcon");
  if (icon) {
    icon.innerHTML =
      theme === "dark"
        ? `<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"></path>`
        : `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
  }
  renderWork();
}

function applyLang(lang) {
  state.lang = lang;
  document.documentElement.lang = lang;
  localStorage.setItem("j0zzue_lang", lang);
  const dict = I18N[lang];
  $$("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (dict[k]) el.textContent = dict[k];
  });
  $$("[data-i18n-html]").forEach((el) => {
    const k = el.dataset.i18nHtml;
    if (dict[k]) el.innerHTML = dict[k];
  });
  const lt = $("#langToggle");
  if (lt) lt.textContent = lang === "en" ? "ES" : "EN";
  renderStage();
  renderWork();
  renderAdrs();
  renderStack();
  renderPrinciples();
  updatePlayBtn();
}

function updatePlayBtn() {
  const btn = $("#stagePlay");
  if (!btn) return;
  const dict = I18N[state.lang];
  btn.textContent = state.stagePlaying ? dict.btnPause : dict.btnPlay;
  btn.setAttribute("aria-pressed", String(state.stagePlaying));
}

function restartStageTimer() {
  clearInterval(stageTimer);
  if (state.stagePlaying) {
    stageTimer = setInterval(() => {
      const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0];
      state.stageIdx = (state.stageIdx + 1) % p.tour.length;
      renderStage();
    }, 3400);
  }
}

function renderStage() {
  const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0];
  if (state.stageIdx >= p.tour.length) state.stageIdx = 0;
  const slide = p.tour[state.stageIdx];

  const img = $("#stageImg");
  if (img && img.getAttribute("src") !== slide.src) {
    img.style.opacity = "0.2";
    img.src = slide.src;
    img.alt = `${p.name} — ${slide.title[state.lang]}`;
    img.onload = () => { img.style.opacity = "1"; };
  }
  const ct = $("#stageChromeTitle");
  if (ct) ct.textContent = `${p.name} — ${slide.title[state.lang]}`;
  const cs = $("#stageChromeStep");
  if (cs) cs.textContent = `${String(state.stageIdx + 1).padStart(2, "0")} / ${String(p.tour.length).padStart(2, "0")}`;
  const st = $("#storyTitle");
  if (st) st.textContent = slide.title[state.lang];
  const sd = $("#storyDesc");
  if (sd) sd.textContent = slide.desc[state.lang];
  const si = $("#stageInspect");
  if (si) si.dataset.inspect = p.id;

  const ch = $("#stageChapters");
  if (ch) {
    ch.innerHTML = p.tour
      .map(
        (_, i) =>
          `<button class="chapter-pill mono ${i === state.stageIdx ? "active" : ""}" type="button" data-stage-idx="${i}" role="tab" aria-selected="${i === state.stageIdx}">${String(i + 1).padStart(2, "0")}</button>`
      )
      .join("");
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
  const isDark = state.theme === "dark";
  const items = PROJECTS.filter((p) => state.filter === "all" || p.category === state.filter);

  list.innerHTML = items
    .map((p) => {
      const accent = isDark ? p.accentDark : p.accentLight;
      const shot = isDark ? p.shotDark : p.shotLight;
      const repoAction =
        p.visibility === "public" && p.repo
          ? `<a class="text-link" href="https://github.com/${p.repo}" target="_blank" rel="noopener noreferrer">${esc(dict.btnRepo)} ↗</a>`
          : `<span class="priv-tag mono">${esc(dict.lblPrivate)}</span>`;

      return `<article class="work-row">
        <div class="work-media" role="button" tabindex="0" data-inspect="${p.id}" aria-label="${esc(dict.btnInspect)} — ${esc(p.name)}">
          <img src="${shot}" alt="${esc(p.name)} — ${esc(p.domain[state.lang])}" loading="lazy" />
        </div>
        <div class="work-info">
          <div class="work-meta mono">
            <span class="work-index">${p.index} / 04</span>
            <span class="work-domain" style="color:${accent}">${esc(p.domain[state.lang])}</span>
          </div>
          <div class="work-title-line">
            <h3 class="work-title">${esc(p.name)}</h3>
            <span class="work-ver mono">${esc(p.version)}</span>
          </div>
          <p class="work-summary">${esc(p.summary[state.lang])}</p>
          <p class="work-metric mono" style="color:${accent}">◆ ${esc(p.metric[state.lang])}</p>
          <p class="work-stack mono">${p.stack.map(esc).join(" · ")}</p>
          <div class="work-actions">
            <button class="text-link" type="button" data-inspect="${p.id}">${esc(dict.btnInspect)} →</button>
            ${repoAction}
          </div>
        </div>
      </article>`;
    })
    .join("");
}

function renderAdrs() {
  const el = $("#adrLedger");
  if (!el) return;
  el.innerHTML = ARCH_NOTES.map((n) => {
    const url = (state.lang === "es" ? n.urlEs || n.url : n.urlEn || n.url) || "#";
    return `<a class="adr-row" href="${url}" target="_blank" rel="noopener noreferrer">
      <span class="adr-tag mono">${esc(n.tag)}</span>
      <span class="adr-metric mono">${esc(n.metric)}</span>
      <span class="adr-title">${esc(n.title[state.lang])}</span>
      <span class="adr-arrow mono">↗</span>
    </a>`;
  }).join("");
}

function renderStack() {
  const el = $("#stackGrid");
  if (!el) return;
  el.innerHTML = STACK_COLUMNS.map(
    (c) => `<div class="stack-col">
      <p class="stack-col-num mono">${c.num}</p>
      <h3>${esc(c.title[state.lang])}</h3>
      <ul>${c.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </div>`
  ).join("");
}

function renderPrinciples() {
  const el = $("#principlesGrid");
  if (!el) return;
  el.innerHTML = PRINCIPLES.map(
    (pr) => `<div class="principle-item">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pr.icon}</svg>
      <div>
        <h4>${esc(pr.title[state.lang])}</h4>
        <p>${esc(pr.body[state.lang])}</p>
      </div>
    </div>`
  ).join("");
}

function renderInspectorBody() {
  const p = state.inspProj;
  const body = $("#inspectorBody");
  if (!p || !body) return;
  const dict = I18N[state.lang];
  const isDark = state.theme === "dark";
  const accent = isDark ? p.accentDark : p.accentLight;
  const slide = p.tour[state.inspIdx] || p.tour[0];

  const actions =
    p.visibility === "public" && p.repo
      ? `<a class="btn btn-primary btn-sm" href="https://github.com/${p.repo}" target="_blank" rel="noopener noreferrer">${esc(dict.btnRepo)} ↗</a>
         <a class="btn btn-line btn-sm" href="https://github.com/${p.repo}/releases/tag/${p.version}" target="_blank" rel="noopener noreferrer">${esc(dict.modalRelease)} ${esc(p.version)}</a>
         <a class="btn btn-quiet btn-sm" href="https://github.com/${p.repo}/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">${esc(dict.modalSecurity)}</a>`
      : `<span class="priv-tag mono">${esc(dict.lblPrivate)}</span> <span style="font-size:13px;color:var(--ink-2)">${esc(dict.modalPrivateNote)}</span>`;

  body.innerHTML = `
    <div class="insp-head">
      <div>
        <span class="work-domain mono" style="color:${accent}">${esc(p.domain[state.lang])} · ${esc(p.version)}</span>
        <h3 id="inspectorTitle" class="insp-title">${esc(p.name)}</h3>
      </div>
      <button id="closeInspector" class="ctrl-btn icon-btn" type="button" aria-label="${esc(dict.modalClose)}">✕</button>
    </div>
    <div class="insp-media"><img src="${slide.src}" alt="${esc(p.name)} — ${esc(slide.title[state.lang])}" /></div>
    <div class="insp-stepper">
      <span style="font-size:13px;color:var(--ink-2)"><strong style="color:var(--ink)">${esc(slide.title[state.lang])}</strong> — ${esc(slide.desc[state.lang])}</span>
      <div class="chapter-pills">
        ${p.tour.map((_, i) => `<button class="chapter-pill mono ${i === state.inspIdx ? "active" : ""}" type="button" data-insp-idx="${i}">${String(i + 1).padStart(2, "0")}</button>`).join("")}
      </div>
    </div>
    <div class="insp-grid">
      <div class="insp-box"><h4 class="mono">${esc(dict.modalChallenge)}</h4><p>${esc(p.challenge[state.lang])}</p></div>
      <div class="insp-box"><h4 class="mono">${esc(dict.modalArch)}</h4><p>${esc(p.architecture[state.lang])}</p></div>
    </div>
    <div class="insp-box"><h4 class="mono">${esc(dict.modalHighlights)}</h4><ul>${p.highlights[state.lang].map((h) => `<li>${esc(h)}</li>`).join("")}</ul></div>
    <div class="insp-box"><h4 class="mono">${esc(dict.modalTradeoff)}</h4><p>${esc(p.tradeoff[state.lang])}</p></div>
    <div class="insp-actions">${actions}</div>
  `;
  $("#closeInspector")?.addEventListener("click", () => $("#inspector")?.close());
}

function openInspector(id, triggerEl) {
  const p = PROJECTS.find((x) => x.id === id);
  const dialog = $("#inspector");
  if (!p || !dialog) return;
  state.lastFocus = triggerEl || document.activeElement;
  state.inspProj = p;
  state.inspIdx = 0;
  renderInspectorBody();
  dialog.showModal();
}

function showToast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 1800);
}

async function hydrateGitHubStats() {
  try {
    const res = await fetch("https://api.github.com/users/J0ZZUE");
    if (!res.ok) return;
    const data = await res.json();
    const el = $("#liveRepos");
    if (el && typeof data.public_repos === "number") el.textContent = String(data.public_repos).padStart(2, "0");
  } catch {}
}

document.addEventListener("click", (ev) => {
  const sp = ev.target.closest("[data-stage-proj]");
  if (sp) {
    state.stageProj = sp.dataset.stageProj;
    state.stageIdx = 0;
    renderStage();
    restartStageTimer();
    return;
  }
  const si = ev.target.closest("[data-stage-idx]");
  if (si) {
    state.stageIdx = Number(si.dataset.stageIdx);
    renderStage();
    restartStageTimer();
    return;
  }
  const ii = ev.target.closest("[data-insp-idx]");
  if (ii) {
    state.inspIdx = Number(ii.dataset.inspIdx);
    renderInspectorBody();
    return;
  }
  const insp = ev.target.closest("[data-inspect]");
  if (insp) {
    openInspector(insp.dataset.inspect, insp);
    return;
  }
  const fb = ev.target.closest("[data-filter]");
  if (fb) {
    state.filter = fb.dataset.filter;
    $$("[data-filter]").forEach((b) => {
      const active = b === fb;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderWork();
    return;
  }
  const cb = ev.target.closest("[data-copy]");
  if (cb) {
    const val = cb.dataset.copy;
    navigator.clipboard?.writeText(val).then(
      () => showToast(`${I18N[state.lang].btnCopied} · ${val}`),
      () => showToast(val)
    );
  }
});

document.addEventListener("keydown", (ev) => {
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches?.(".work-media[data-inspect]")) {
    ev.preventDefault();
    openInspector(ev.target.dataset.inspect, ev.target);
  }
});

$("#stagePrev")?.addEventListener("click", () => {
  const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0];
  state.stageIdx = (state.stageIdx - 1 + p.tour.length) % p.tour.length;
  renderStage();
  restartStageTimer();
});
$("#stageNext")?.addEventListener("click", () => {
  const p = PROJECTS.find((x) => x.id === state.stageProj) || PROJECTS[0];
  state.stageIdx = (state.stageIdx + 1) % p.tour.length;
  renderStage();
  restartStageTimer();
});
$("#stagePlay")?.addEventListener("click", () => {
  state.stagePlaying = !state.stagePlaying;
  updatePlayBtn();
  restartStageTimer();
});
$("#themeToggle")?.addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
$("#langToggle")?.addEventListener("click", () => applyLang(state.lang === "en" ? "es" : "en"));

const dialog = $("#inspector");
dialog?.addEventListener("click", (ev) => { if (ev.target === dialog) dialog.close(); });
dialog?.addEventListener("close", () => { state.lastFocus?.focus?.(); });

applyTheme(state.theme);
applyLang(state.lang);
restartStageTimer();
hydrateGitHubStats();
