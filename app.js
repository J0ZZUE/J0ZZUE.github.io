import { I18N, PROJECTS, ARCH_NOTES, STACK_COLUMNS, PRINCIPLES } from "./data.js";

const state = {
  lang: localStorage.getItem("j0zzue_lang") || "en",
  theme:
    localStorage.getItem("j0zzue_theme") ||
    (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"),
  filter: "all",
  spotlight: "aether",
  lastFocus: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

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
  const btn = $("#themeToggle");
  if (btn) btn.setAttribute("aria-pressed", String(theme === "dark"));
  const icon = $("#themeIcon");
  if (icon) {
    icon.innerHTML =
      theme === "dark"
        ? `<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"></path>`
        : `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
  }
  renderProjects();
  renderSpotlight();
}

function applyLang(lang) {
  state.lang = lang;
  document.documentElement.lang = lang;
  localStorage.setItem("j0zzue_lang", lang);
  const dict = I18N[lang];
  $$("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  const toggle = $("#langToggle");
  if (toggle) toggle.textContent = lang === "en" ? "ES" : "EN";
  renderProjects();
  renderSpotlight();
  renderArch();
  renderStack();
  renderPrinciples();
}

function renderSpotlight() {
  const p = PROJECTS.find((x) => x.id === state.spotlight) || PROJECTS[0];
  if (!p) return;
  const isDark = state.theme === "dark";
  const img = $("#spotImg");
  const ver = $("#spotVer");
  const metric = $("#spotMetric");
  const media = $("#spotMedia");
  const btn = $("#spotInspectBtn");
  if (img) {
    img.src = isDark ? p.shotDark : p.shotLight;
    img.alt = `${p.name} — ${p.domain[state.lang]}`;
  }
  if (ver) ver.textContent = p.version;
  if (metric) metric.textContent = `◆ ${p.metric[state.lang]}`;
  if (media) media.dataset.inspect = p.id;
  if (btn) btn.dataset.inspect = p.id;
  $$("[data-spot]").forEach((t) => {
    const active = t.dataset.spot === p.id;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", String(active));
  });
}

function renderProjects() {
  const grid = $("#projectsGrid");
  if (!grid) return;
  const dict = I18N[state.lang];
  const isDark = state.theme === "dark";
  const items = PROJECTS.filter((p) => state.filter === "all" || p.category === state.filter);

  grid.innerHTML = items
    .map((p) => {
      const accent = isDark ? p.accentDark : p.accentLight;
      const shot = isDark ? p.shotDark : p.shotLight;
      const visClass = p.visibility === "public" ? "pill-public" : "pill-private";
      const visLabel = p.visibility === "public" ? "PUBLIC" : "PRIVATE";
      const repoBtn =
        p.visibility === "public" && p.repo
          ? `<a class="btn btn-secondary btn-sm" href="https://github.com/${p.repo}" target="_blank" rel="noopener noreferrer">${esc(dict.btnRepo)} ↗</a>`
          : `<span class="pill pill-private mono">${esc(dict.badgePrivate)}</span>`;

      return `<article class="project-card">
        <div class="card-media" data-inspect="${p.id}" role="button" tabindex="0" aria-label="${esc(dict.btnInspect)} — ${esc(p.name)}">
          <img src="${shot}" alt="${esc(p.name)} — ${esc(p.domain[state.lang])}" loading="lazy" />
          <div class="card-fade"></div>
          <div class="card-badges">
            <span class="pill mono">${esc(p.version)}</span>
            <span class="pill mono ${visClass}">${visLabel}</span>
          </div>
        </div>
        <div class="card-body">
          <span class="card-domain mono" style="color:${accent}">${esc(p.domain[state.lang])}</span>
          <h3 class="card-title">${esc(p.name)}</h3>
          <p class="card-summary">${esc(p.summary[state.lang])}</p>
          <p class="card-metric mono" style="color:${accent}">◆ ${esc(p.metric[state.lang])}</p>
          <div class="tag-row">${p.stack.map((t) => `<span class="tag mono">${esc(t)}</span>`).join("")}</div>
          <div class="card-actions">
            <button class="btn btn-primary btn-sm" type="button" data-inspect="${p.id}">${esc(dict.btnInspect)}</button>
            ${repoBtn}
          </div>
        </div>
      </article>`;
    })
    .join("");
}

function renderArch() {
  const grid = $("#archGrid");
  if (!grid) return;
  grid.innerHTML = ARCH_NOTES.map((n) => {
    const url = (state.lang === "es" ? n.urlEs || n.url : n.urlEn || n.url) || "#";
    return `<a class="arch-card" href="${url}" target="_blank" rel="noopener noreferrer">
      <div class="arch-top">
        <span class="arch-tag mono">${esc(n.tag)}</span>
        <span class="arch-metric mono">${esc(n.metric)}</span>
      </div>
      <div class="arch-title">${esc(n.title[state.lang])} ↗</div>
    </a>`;
  }).join("");
}

function renderStack() {
  const grid = $("#stackGrid");
  if (!grid) return;
  grid.innerHTML = STACK_COLUMNS.map(
    (col) => `<div class="stack-card">
      <div class="stack-bar" style="background:${col.accent}"></div>
      <p class="stack-eyebrow mono" style="color:${col.accent}">${esc(col.eyebrow)}</p>
      <h3 class="stack-title">${esc(col.title[state.lang])}</h3>
      <ul class="stack-list">${col.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </div>`
  ).join("");
}

function renderPrinciples() {
  const grid = $("#principlesGrid");
  if (!grid) return;
  grid.innerHTML = PRINCIPLES.map(
    (pr) => `<div class="principle-card">
      <div class="principle-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${pr.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${pr.icon}</svg>
      </div>
      <div>
        <h3>${esc(pr.title[state.lang])}</h3>
        <p>${esc(pr.body[state.lang])}</p>
      </div>
    </div>`
  ).join("");
}

function openInspector(id, triggerEl) {
  const p = PROJECTS.find((x) => x.id === id);
  const dialog = $("#inspector");
  const body = $("#inspectorBody");
  if (!p || !dialog || !body) return;

  state.lastFocus = triggerEl || document.activeElement;
  const dict = I18N[state.lang];
  const isDark = state.theme === "dark";
  const accent = isDark ? p.accentDark : p.accentLight;
  const shot = isDark ? p.shotDark : p.shotLight;

  const actions =
    p.visibility === "public" && p.repo
      ? `<a class="btn btn-primary btn-sm" href="https://github.com/${p.repo}" target="_blank" rel="noopener noreferrer">${esc(dict.btnRepo)} ↗</a>
         <a class="btn btn-secondary btn-sm" href="https://github.com/${p.repo}/releases/tag/${p.version}" target="_blank" rel="noopener noreferrer">${esc(dict.modalRelease)} ${esc(p.version)}</a>
         <a class="btn btn-ghost btn-sm" href="https://github.com/${p.repo}/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">${esc(dict.modalSecurity)}</a>`
      : `<span class="pill pill-private mono">${esc(dict.badgePrivate)}</span> <span style="font-size:13px;color:var(--muted)">${esc(dict.modalPrivateNote)}</span>`;

  const mediaTabs = p.demoGif
    ? `<div class="insp-tabs" role="tablist" aria-label="Media view">
         <button class="insp-tab active" type="button" data-insp-media="shot" role="tab" aria-selected="true">${esc(dict.tabScreenshot)}</button>
         <button class="insp-tab" type="button" data-insp-media="demo" role="tab" aria-selected="false">${esc(dict.tabDemo)}</button>
       </div>`
    : "";

  body.innerHTML = `
    <div class="insp-head">
      <div>
        <span class="card-domain mono" style="color:${accent}">${esc(p.domain[state.lang])} · ${esc(p.version)}</span>
        <h3 id="inspectorTitle" style="font-size:28px;font-weight:800;margin-top:4px">${esc(p.name)}</h3>
      </div>
      <button id="closeInspector" class="ctrl-btn icon-btn" type="button" aria-label="${esc(dict.modalClose)}">✕</button>
    </div>
    ${mediaTabs}
    <img id="inspMediaImg" class="insp-shot" src="${shot}" data-shot="${shot}" data-demo="${p.demoGif || ""}" alt="${esc(p.name)}" />
    <div class="insp-grid">
      <div class="insp-box">
        <h4 class="mono">${esc(dict.modalChallenge)}</h4>
        <p>${esc(p.challenge[state.lang])}</p>
      </div>
      <div class="insp-box">
        <h4 class="mono">${esc(dict.modalArch)}</h4>
        <p>${esc(p.architecture[state.lang])}</p>
      </div>
    </div>
    <div class="insp-box">
      <h4 class="mono">${esc(dict.modalHighlights)}</h4>
      <ul>${p.highlights[state.lang].map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
    </div>
    <div class="insp-box">
      <h4 class="mono">${esc(dict.modalTradeoff)}</h4>
      <p>${esc(p.tradeoff[state.lang])}</p>
    </div>
    <div class="insp-actions">${actions}</div>
  `;

  dialog.showModal();
  $("#closeInspector")?.addEventListener("click", () => dialog.close());
}

function showToast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2000);
}

async function hydrateGitHubStats() {
  try {
    const res = await fetch("https://api.github.com/users/J0ZZUE");
    if (!res.ok) return;
    const data = await res.json();
    const el = $("#liveRepos");
    if (el && typeof data.public_repos === "number") {
      el.textContent = String(data.public_repos).padStart(2, "0");
    }
  } catch {
    // Silent graceful fallback to baseline values
  }
}

document.addEventListener("click", (ev) => {
  const spotTab = ev.target.closest("[data-spot]");
  if (spotTab) {
    state.spotlight = spotTab.dataset.spot;
    renderSpotlight();
    return;
  }
  const inspMediaTab = ev.target.closest("[data-insp-media]");
  if (inspMediaTab) {
    const img = $("#inspMediaImg");
    if (img) {
      const isDemo = inspMediaTab.dataset.inspMedia === "demo";
      img.src = isDemo && img.dataset.demo ? img.dataset.demo : img.dataset.shot;
      $$("[data-insp-media]").forEach((t) => {
        const active = t === inspMediaTab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
    }
    return;
  }
  const inspectEl = ev.target.closest("[data-inspect]");
  if (inspectEl) {
    openInspector(inspectEl.dataset.inspect, inspectEl);
    return;
  }
  const filterBtn = ev.target.closest("[data-filter]");
  if (filterBtn) {
    state.filter = filterBtn.dataset.filter;
    $$("[data-filter]").forEach((b) => {
      const active = b === filterBtn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderProjects();
    return;
  }
  const copyBtn = ev.target.closest("[data-copy]");
  if (copyBtn) {
    const val = copyBtn.dataset.copy;
    navigator.clipboard?.writeText(val).then(
      () => showToast(`${I18N[state.lang].btnCopied} (${val})`),
      () => showToast(val)
    );
  }
});

document.addEventListener("keydown", (ev) => {
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches?.(".card-media[data-inspect]")) {
    ev.preventDefault();
    openInspector(ev.target.dataset.inspect, ev.target);
  }
});

$("#themeToggle")?.addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
$("#langToggle")?.addEventListener("click", () => applyLang(state.lang === "en" ? "es" : "en"));

const dialog = $("#inspector");
dialog?.addEventListener("click", (ev) => {
  if (ev.target === dialog) dialog.close();
});
dialog?.addEventListener("close", () => {
  if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
});

applyTheme(state.theme);
applyLang(state.lang);
hydrateGitHubStats();
