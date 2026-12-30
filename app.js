// CyberGrid — Modern Learning Engine & Interactive Workspace

const STORAGE_KEY = "cybergrid_os_v5";
const PREV_STORAGE_KEYS = ["cybergrid_os_v4", "cybergrid_os_v3", "cybergrid_terminal_v2"];

let state = loadState();
let currentView = "map";
let activeSectorId = SECTORS[0].id;
let activeTrackId = "all";
let mapLayout = "graph";
let stepFilter = "all";
let reviewTab = "diagnostics";
let activeToolTab = "cidr";
let flashcardSector = "all";
let flashcardOnlyDue = true;
let flashcardFlipped = false;
let currentFlashcard = null;
let openDrawerStep = null;

// Active Exam Session State
let examSession = null;
let examTimerInterval = null;
let examTimerEnabled = false;

// Command Palette State
let paletteItems = [];
let paletteIndex = 0;

// Tool State
let toolCidrInput = "192.168.10.42/26";
let toolCryptoInput = "hello cybergrid";
let toolCryptoMode = "hash";
let toolJwtInput = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJ1c2VyXzQyIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzM1NTAwMDAwfQ.unsigned";
let toolRefTab = "ports";
let toolRefQuery = "";
let toolCvss = { AV: "N", AC: "L", PR: "N", UI: "N", S: "U", C: "H", I: "H", A: "N" };

// --- Helpers ---
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 2400);
}

function copyText(text, label = "Copied") {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(label)).catch(() => fallbackCopy(text, label));
  } else {
    fallbackCopy(text, label);
  }
}

function fallbackCopy(text, label) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); showToast(label); } catch { showToast("Copy unavailable"); }
  document.body.removeChild(ta);
}

function recordActivity(weight = 1) {
  const key = todayKey();
  state.activity[key] = (state.activity[key] || 0) + weight;
}

function mapLegacyTheme(theme) {
  if (theme === "cyan" || theme === "azure" || theme === "cobalt") return "steel";
  if (theme === "amber" || theme === "copper") return "clay";
  if (theme === "deep") return "deep";
  return "teal";
}

function defaultState() {
  return {
    mode: "light",
    accent: "teal",
    unlockMode: "guided", // "guided" | "free"
    passedSteps: {},
    watchedVideos: {},
    weaknessHistory: {},
    notes: {},
    bookmarks: {},
    attempts: [],
    flashcards: {}, // cardId -> { intervalDays, dueAt, reps }
    activity: {}    // YYYY-MM-DD -> count
  };
}

function migratePayload(parsed, isLegacy = false) {
  const base = defaultState();
  if (!parsed || typeof parsed !== "object") return base;
  const merged = Object.assign(base, parsed);
  if (isLegacy || (parsed.theme && !parsed.accent)) {
    merged.mode = "light";
    merged.accent = "teal";
  } else if (!["teal", "steel", "deep", "clay"].includes(merged.accent)) {
    merged.accent = mapLegacyTheme(merged.accent);
  }
  merged.passedSteps = merged.passedSteps || {};
  merged.watchedVideos = merged.watchedVideos || {};
  merged.weaknessHistory = merged.weaknessHistory || {};
  merged.notes = merged.notes || {};
  merged.bookmarks = merged.bookmarks || {};
  merged.attempts = Array.isArray(merged.attempts) ? merged.attempts : [];
  merged.flashcards = merged.flashcards || {};
  merged.activity = merged.activity || {};
  if (!["dark", "light"].includes(merged.mode)) merged.mode = "light";
  if (!["guided", "free"].includes(merged.unlockMode)) merged.unlockMode = "guided";
  return merged;
}

function loadState() {
  try {
    const v5 = localStorage.getItem(STORAGE_KEY);
    if (v5) return migratePayload(JSON.parse(v5), false);
    for (const key of PREV_STORAGE_KEYS) {
      const old = localStorage.getItem(key);
      if (old) return migratePayload(JSON.parse(old), true);
    }
    return defaultState();
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// --- Curriculum Lookup & Stats ---
function getSector(id) {
  return SECTORS.find(s => s.id === id) || SECTORS[0];
}

function getAllSteps() {
  const list = [];
  SECTORS.forEach(sec => {
    sec.steps.forEach((step, idx) => list.push({ sector: sec, step, idx }));
  });
  return list;
}

function isStepUnlocked(sector, idx) {
  if (state.unlockMode === "free") return true;
  if (idx === 0) return true;
  return Boolean(state.passedSteps[sector.steps[idx - 1].id]);
}

function getStepVideoStats(step) {
  const total = step.videos.length;
  const done = step.videos.filter(v => state.watchedVideos[v.id]).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function getSectorStats(sector) {
  const stepsTotal = sector.steps.length;
  const stepsPassed = sector.steps.filter(s => state.passedSteps[s.id]).length;
  let vidsTotal = 0;
  let vidsDone = 0;
  let minutes = 0;
  sector.steps.forEach(s => {
    vidsTotal += s.videos.length;
    vidsDone += s.videos.filter(v => state.watchedVideos[v.id]).length;
    minutes += s.minutes || 30;
  });
  return {
    stepsPassed,
    stepsTotal,
    stepPct: stepsTotal ? Math.round((stepsPassed / stepsTotal) * 100) : 0,
    vidsDone,
    vidsTotal,
    vidPct: vidsTotal ? Math.round((vidsDone / vidsTotal) * 100) : 0,
    minutes
  };
}

function getGlobalStats() {
  let stepsTotal = 0, stepsPassed = 0, vidsTotal = 0, vidsDone = 0;
  SECTORS.forEach(sec => {
    const st = getSectorStats(sec);
    stepsTotal += st.stepsTotal;
    stepsPassed += st.stepsPassed;
    vidsTotal += st.vidsTotal;
    vidsDone += st.vidsDone;
  });
  return {
    stepsPassed,
    stepsTotal,
    stepPct: stepsTotal ? Math.round((stepsPassed / stepsTotal) * 100) : 0,
    vidsDone,
    vidsTotal,
    vidPct: vidsTotal ? Math.round((vidsDone / vidsTotal) * 100) : 0
  };
}

function getStreakDays() {
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 365; i++) {
    const k = d.toISOString().slice(0, 10);
    if (state.activity[k]) {
      streak++;
    } else if (i > 0) {
      break;
    }
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function getNextRecommendedStep() {
  for (const sec of SECTORS) {
    for (let i = 0; i < sec.steps.length; i++) {
      const step = sec.steps[i];
      if (isStepUnlocked(sec, i) && !state.passedSteps[step.id]) {
        return { sector: sec, step, idx: i };
      }
    }
  }
  return { sector: SECTORS[0], step: SECTORS[0].steps[0], idx: 0 };
}

function getSectorPrerequisites(sectorId) {
  return TREE_EDGES.filter(([, to]) => to === sectorId).map(([from]) => getSector(from));
}

// --- Theme & Accent ---
function applyAppearance() {
  document.documentElement.setAttribute("data-mode", state.mode);
  document.documentElement.setAttribute("data-accent", state.accent);
  document.getElementById("btn-theme-mode").textContent = state.mode === "dark" ? "Light" : "Dark";
  document.querySelectorAll(".swatch").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.setAccent === state.accent);
  });
}

// --- View Routing ---
function switchView(viewName) {
  currentView = viewName;
  document.querySelectorAll(".nav-link").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.querySelectorAll(".view").forEach(sec => {
    sec.classList.toggle("active", sec.id === `view-${viewName}`);
  });
  renderCurrentView();
}

function renderSummaryStrip() {
  const g = getGlobalStats();
  document.getElementById("utility-summary").textContent = `${g.stepsPassed}/${g.stepsTotal} steps · ${g.vidPct}% videos`;
  const resumeBtn = document.getElementById("btn-resume");
  resumeBtn.textContent = g.stepsPassed === g.stepsTotal ? "All mastered" : "Resume study";
}

function renderCurrentView() {
  renderSummaryStrip();
  if (currentView === "map") renderSkillMap();
  else if (currentView === "curriculum") renderCurriculum();
  else if (currentView === "review") renderReviewView();
  else if (currentView === "tools") renderToolsView();
  else if (currentView === "progress") renderProgressView();
}

// --- VIEW 1: Interactive Skill Map (Curved Bézier SVG + Matrix + Inspector) ---
function renderSkillMap() {
  const trackWrap = document.getElementById("track-filter");
  trackWrap.innerHTML = CAREER_TRACKS.map(t => `
    <button type="button" class="seg-btn ${t.id === activeTrackId ? "active" : ""}" data-track-id="${t.id}">${escapeHtml(t.label)}</button>
  `).join("");
  trackWrap.querySelectorAll("[data-track-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeTrackId = btn.dataset.trackId;
      renderSkillMap();
    });
  });

  document.querySelectorAll("[data-map-layout]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mapLayout === mapLayout);
  });
  document.getElementById("btn-unlock-mode").textContent =
    state.unlockMode === "guided" ? "Progression: Guided" : "Progression: Open";

  const activeTrack = CAREER_TRACKS.find(t => t.id === activeTrackId) || CAREER_TRACKS[0];
  const inTrack = new Set(activeTrack.sectors);

  const treeScroll = document.getElementById("tree-scroll");
  const matrixGrid = document.getElementById("matrix-grid");
  treeScroll.classList.toggle("hidden", mapLayout !== "graph");
  matrixGrid.classList.toggle("hidden", mapLayout !== "grid");

  if (mapLayout === "graph") {
    const svg = document.getElementById("tree-svg");
    const nodesWrap = document.getElementById("tree-nodes");
    const cs = getComputedStyle(document.documentElement);
    const accent = cs.getPropertyValue("--accent").trim();
    const borderStrong = cs.getPropertyValue("--border-strong").trim() || "#475569";

    const byId = Object.fromEntries(SECTORS.map(s => [s.id, s]));
    svg.innerHTML = TREE_EDGES.map(([fromId, toId]) => {
      const a = byId[fromId];
      const b = byId[toId];
      if (!a || !b) return "";
      const x1 = a.pos.x * 10;
      const y1 = a.pos.y * 4.6;
      const x2 = b.pos.x * 10;
      const y2 = b.pos.y * 4.6;
      const cy = (y1 + y2) / 2;
      const aDone = getSectorStats(a).stepPct === 100;
      const trackMatch = inTrack.has(fromId) && inTrack.has(toId);
      const stroke = aDone ? accent : borderStrong;
      const opacity = trackMatch ? (aDone ? 0.9 : 0.48) : 0.14;
      const width = aDone && trackMatch ? 2.2 : 1.4;
      return `<path d="M ${x1} ${y1} C ${x1} ${cy}, ${x2} ${cy}, ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" />`;
    }).join("");

    nodesWrap.innerHTML = SECTORS.map(sec => {
      const st = getSectorStats(sec);
      const statusText = st.stepPct === 100 ? "Mastered" : (st.stepsPassed > 0 || st.vidsDone > 0) ? "Active" : "Ready";
      const dimmed = !inTrack.has(sec.id);
      return `
        <button type="button"
          class="tree-node ${sec.id === activeSectorId ? "selected" : ""} ${st.stepPct === 100 ? "mastered" : ""} ${dimmed ? "dimmed" : ""}"
          style="left:${sec.pos.x}%; top:${sec.pos.y}%"
          data-sector-id="${sec.id}">
          <div class="node-kicker">
            <span>${sec.code}</span>
            <span>${statusText}</span>
          </div>
          <div class="node-title">${escapeHtml(sec.shortTitle)}</div>
          <div class="node-progress-row">
            <span>${st.stepsPassed}/${st.stepsTotal} steps</span>
            <span>${st.stepPct}%</span>
          </div>
          <div class="node-bar"><span style="width:${st.stepPct}%"></span></div>
        </button>
      `;
    }).join("");

    nodesWrap.querySelectorAll("[data-sector-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeSectorId = btn.dataset.sectorId;
        renderSkillMap();
      });
    });
  } else {
    matrixGrid.innerHTML = SECTORS.map(sec => {
      const st = getSectorStats(sec);
      const dimmed = !inTrack.has(sec.id);
      const statusText = st.stepPct === 100 ? "Mastered" : (st.stepsPassed > 0 || st.vidsDone > 0) ? "In progress" : "Ready";
      return `
        <button type="button" class="matrix-cell ${sec.id === activeSectorId ? "selected" : ""} ${dimmed ? "dimmed" : ""}" data-sector-id="${sec.id}">
          <div class="meta-line mono">${sec.code} · ${statusText} · ${st.stepPct}%</div>
          <div class="matrix-cell-title">${escapeHtml(sec.title)}</div>
          <div class="matrix-cell-desc">${escapeHtml(sec.desc)}</div>
          <div class="node-bar"><span style="width:${st.stepPct}%"></span></div>
        </button>
      `;
    }).join("");

    matrixGrid.querySelectorAll("[data-sector-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeSectorId = btn.dataset.sectorId;
        renderSkillMap();
      });
    });
  }

  renderInspector();
}

function renderInspector() {
  const sec = getSector(activeSectorId);
  const st = getSectorStats(sec);
  const prereqs = getSectorPrerequisites(sec.id);
  const prereqLine = prereqs.length
    ? prereqs.map(p => `${p.shortTitle} (${getSectorStats(p).stepPct}%)`).join(" · ")
    : "Entry domain — no prerequisites";

  const panel = document.getElementById("sector-inspector");
  panel.innerHTML = `
    <div>
      <div class="meta-line mono">Sector ${sec.code} · ~${st.minutes} min</div>
      <h2 style="margin-top:6px;">${escapeHtml(sec.title)}</h2>
      <p class="page-lead" style="font-size:0.88rem;">${escapeHtml(sec.desc)}</p>
    </div>

    <div class="inspector-stats">
      <div>
        <div class="stat-pair-label">Mastery</div>
        <div class="stat-pair-val">${st.stepsPassed}/${st.stepsTotal}</div>
      </div>
      <div>
        <div class="stat-pair-label">Videos</div>
        <div class="stat-pair-val">${st.vidsDone}/${st.vidsTotal}</div>
      </div>
    </div>

    <div>
      <div class="meta-line" style="margin-bottom:6px;">Prerequisites: ${escapeHtml(prereqLine)}</div>
      <div class="inspector-steps">
        ${sec.steps.map((step, idx) => {
          const passed = state.passedSteps[step.id];
          const unlocked = isStepUnlocked(sec, idx);
          const status = passed ? `${passed.bestScore}%` : unlocked ? "Open" : "Locked";
          return `
            <button type="button" class="inspector-step-row" data-open-step="${step.id}" ${unlocked ? "" : "disabled"}>
              <span class="inspector-step-title">${String(idx + 1).padStart(2, "0")}. ${escapeHtml(step.title)}</span>
              <span class="inspector-step-status ${passed ? "is-done" : ""}">${status}</span>
            </button>
          `;
        }).join("")}
      </div>
    </div>

    <button type="button" class="btn btn-primary" id="btn-open-sector-ws" style="margin-top:auto;">Open sector workspace</button>
  `;

  panel.querySelectorAll("[data-open-step]").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = sec.steps.findIndex(s => s.id === btn.dataset.openStep);
      if (idx >= 0) openStudyDrawer(sec, sec.steps[idx], idx);
    });
  });

  document.getElementById("btn-open-sector-ws").addEventListener("click", () => {
    switchView("curriculum");
  });
}

// --- VIEW 2: Curriculum Workspace ---
function renderCurriculum() {
  const tabs = document.getElementById("sector-tabs");
  tabs.innerHTML = SECTORS.map(sec => {
    const st = getSectorStats(sec);
    return `
      <button type="button" class="sector-tab ${sec.id === activeSectorId ? "active" : ""}" data-tab-sector="${sec.id}">
        ${sec.code}. ${escapeHtml(sec.shortTitle)} (${st.stepsPassed}/${st.stepsTotal})
      </button>
    `;
  }).join("");
  tabs.querySelectorAll("[data-tab-sector]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeSectorId = btn.dataset.tabSector;
      renderCurriculum();
    });
  });

  const sec = getSector(activeSectorId);
  const st = getSectorStats(sec);
  document.getElementById("sector-meta").textContent = `Sector ${sec.code} · ${sec.steps.length} steps · ~${st.minutes} min total`;
  document.getElementById("sector-title").textContent = sec.title;
  document.getElementById("sector-desc").textContent = sec.desc;
  document.getElementById("sector-step-pct").textContent = `${st.stepsPassed}/${st.stepsTotal} (${st.stepPct}%)`;
  document.getElementById("sector-step-bar").style.width = `${st.stepPct}%`;
  document.getElementById("sector-vid-pct").textContent = `${st.vidsDone}/${st.vidsTotal} (${st.vidPct}%)`;
  document.getElementById("sector-vid-bar").style.width = `${st.vidPct}%`;

  document.querySelectorAll("#step-filter-group [data-step-filter]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.stepFilter === stepFilter);
  });

  const list = document.getElementById("steps-container");
  const filtered = sec.steps
    .map((step, idx) => ({ step, idx }))
    .filter(({ step, idx }) => {
      if (stepFilter === "open") return isStepUnlocked(sec, idx) && !state.passedSteps[step.id];
      if (stepFilter === "passed") return Boolean(state.passedSteps[step.id]);
      if (stepFilter === "bookmarked") return Boolean(state.bookmarks[step.id]);
      return true;
    });

  if (!filtered.length) {
    list.innerHTML = `
      <div class="surface empty-state" style="grid-column:1/-1;">
        <p>No steps match the current filter in ${escapeHtml(sec.title)}.</p>
        <button type="button" class="btn btn-subtle" id="btn-clear-step-filter">Show all steps</button>
      </div>
    `;
    document.getElementById("btn-clear-step-filter").addEventListener("click", () => {
      stepFilter = "all";
      renderCurriculum();
    });
    return;
  }

  list.innerHTML = filtered.map(({ step, idx }) => {
    const unlocked = isStepUnlocked(sec, idx);
    const passInfo = state.passedSteps[step.id];
    const vid = getStepVideoStats(step);
    const savedNote = Boolean((state.notes[step.id] || "").trim());
    const bookmarked = Boolean(state.bookmarks[step.id]);
    const stateCls = passInfo ? "state-passed" : unlocked ? "state-open" : "state-locked";
    const stateText = passInfo ? `Mastered ${passInfo.bestScore}%` : unlocked ? "Ready" : `Locked (Step ${idx})`;

    return `
      <article class="step-card ${unlocked ? "unlocked" : "locked"} ${passInfo ? "passed" : ""}" data-step-id="${step.id}">
        <div>
          <div class="step-card-meta">
            <span class="mono">Step ${String(idx + 1).padStart(2, "0")} · ${escapeHtml(step.level)} · ${step.minutes} min${bookmarked ? " · Saved" : ""}</span>
            <span class="state-label ${stateCls}">${stateText}</span>
          </div>
          <h3>${escapeHtml(step.title)}</h3>
          <p class="step-excerpt">${escapeHtml(step.note)}</p>
        </div>

        <div class="step-bottom">
          <div class="step-stats-line mono">
            <span>Videos ${vid.done}/${vid.total} (${vid.pct}%)</span>
            <span>${step.questions.length} Qs${savedNote ? " · Notes" : ""}</span>
          </div>
          <div class="step-card-actions">
            ${unlocked
              ? `<button type="button" class="btn btn-subtle btn-read-step">Study notes</button>
                 <button type="button" class="btn btn-primary btn-exam-step">${passInfo ? "Re-test" : "Take exam"}</button>`
              : `<button type="button" class="btn btn-subtle" disabled>Complete step ${idx} first</button>`
            }
          </div>
        </div>
      </article>
    `;
  }).join("");

  list.querySelectorAll(".step-card.unlocked").forEach(card => {
    const idx = sec.steps.findIndex(s => s.id === card.dataset.stepId);
    const step = sec.steps[idx];
    card.addEventListener("click", () => openStudyDrawer(sec, step, idx));
    card.querySelector(".btn-read-step")?.addEventListener("click", e => {
      e.stopPropagation();
      openStudyDrawer(sec, step, idx);
    });
    card.querySelector(".btn-exam-step")?.addEventListener("click", e => {
      e.stopPropagation();
      startExam(sec, step, idx, "mastery");
    });
  });
}

// --- Study Reader Drawer ---
function openStudyDrawer(sector, step, idx) {
  openDrawerStep = { sector, step, idx };
  document.getElementById("drawer-step-meta").textContent =
    `${sector.code}. ${sector.shortTitle} · Step ${String(idx + 1).padStart(2, "0")} · ${step.level} · ${step.minutes} min`;
  document.getElementById("drawer-step-title").textContent = step.title;
  updateBookmarkButton();
  renderDrawerBody();

  const pass = state.passedSteps[step.id];
  document.getElementById("drawer-exam-meta").textContent =
    `${step.questions.length} questions · Pass >= ${PASS_THRESHOLD}%${pass ? ` · Best ${pass.bestScore}%` : ""}`;
  document.getElementById("btn-start-exam").textContent = pass ? "Re-take mastery exam" : "Start mastery exam";

  document.getElementById("study-overlay").classList.remove("hidden");
}

function updateBookmarkButton() {
  if (!openDrawerStep) return;
  const saved = Boolean(state.bookmarks[openDrawerStep.step.id]);
  document.getElementById("btn-bookmark-step").textContent = saved ? "Bookmarked" : "Bookmark";
}

function renderDrawerBody() {
  if (!openDrawerStep) return;
  const { step } = openDrawerStep;
  const vidStats = getStepVideoStats(step);
  const topics = [...new Set(step.questions.map(q => q.topic))];
  const weak = state.weaknessHistory[step.id];
  const noteVal = state.notes[step.id] || "";

  const body = document.getElementById("drawer-body");
  body.innerHTML = `
    ${weak && weak.length && !state.passedSteps[step.id] ? `
      <div class="alert-line">
        <strong>Focus areas from last attempt:</strong> ${weak.map(w => `${escapeHtml(w.topic)} (${w.pct}%)`).join(" · ")}
      </div>
    ` : ""}

    <div class="reader-section">
      <h3>Field brief</h3>
      <p class="reader-prose">${escapeHtml(step.note)}</p>
    </div>

    <div class="reader-section">
      <h3>Real-world scenario</h3>
      <p class="reader-prose">${escapeHtml(step.example)}</p>
    </div>

    ${step.takeaways && step.takeaways.length ? `
      <div class="reader-section">
        <h3>Key takeaways</h3>
        <ul class="takeaway-list">
          ${step.takeaways.map(t => `<li>${escapeHtml(t)}</li>`).join("")}
        </ul>
      </div>
    ` : ""}

    ${step.commands && step.commands.length ? `
      <div class="reader-section">
        <h3>Commands &amp; snippets</h3>
        <div class="command-list">
          ${step.commands.map((c, i) => `
            <div class="command-item">
              <div class="command-head">
                <span>${escapeHtml(c.label)}</span>
                <button type="button" class="copy-btn" data-copy-cmd="${i}">Copy</button>
              </div>
              <pre>${escapeHtml(c.cmd)}</pre>
            </div>
          `).join("")}
        </div>
      </div>
    ` : ""}

    <div class="reader-section">
      <div class="panel-head" style="margin-bottom:8px;">
        <h3 style="margin:0;">Curated videos &amp; lab</h3>
        <span class="meta-line mono">${vidStats.done}/${vidStats.total} (${vidStats.pct}%)</span>
      </div>
      <div class="resource-list">
        ${step.videos.map(v => `
          <div class="resource-row">
            <div class="resource-left">
              <input type="checkbox" id="chk-${v.id}" data-vid-id="${v.id}" ${state.watchedVideos[v.id] ? "checked" : ""} />
              <div>
                <label class="resource-title" for="chk-${v.id}">${escapeHtml(v.title)}</label>
                <div class="resource-sub">${escapeHtml(v.creator)}${v.duration ? ` · ${escapeHtml(v.duration)}` : ""}${v.published ? ` · ${escapeHtml(v.published)}` : ""}</div>
              </div>
            </div>
            <a class="ext-link" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">Open</a>
          </div>
        `).join("")}
        ${step.lab ? `
          <div class="resource-row">
            <div class="resource-left">
              <div>
                <div class="resource-title">Hands-on lab: ${escapeHtml(step.lab.name)}</div>
                <div class="resource-sub">External interactive practice</div>
              </div>
            </div>
            <a class="ext-link" href="${escapeHtml(step.lab.url)}" target="_blank" rel="noopener noreferrer">Launch</a>
          </div>
        ` : ""}
      </div>
    </div>

    <div class="reader-section">
      <h3>Assessed topics</h3>
      <p class="meta-line">${topics.map(escapeHtml).join(" · ")}</p>
    </div>

    <div class="reader-section">
      <div class="panel-head" style="margin-bottom:8px;">
        <h3 style="margin:0;">Personal study notes</h3>
        <span class="meta-line" id="note-save-status">Saved locally</span>
      </div>
      <textarea class="notes-textarea" id="step-personal-note" placeholder="Record commands, payloads, observations, or lab write-ups for this step...">${escapeHtml(noteVal)}</textarea>
    </div>
  `;

  body.querySelectorAll("[data-copy-cmd]").forEach(btn => {
    btn.addEventListener("click", () => {
      const cmd = step.commands[Number(btn.dataset.copyCmd)].cmd;
      copyText(cmd, "Command copied");
    });
  });

  body.querySelectorAll("[data-vid-id]").forEach(chk => {
    chk.addEventListener("change", () => {
      if (chk.checked) {
        state.watchedVideos[chk.dataset.vidId] = true;
        recordActivity(1);
      } else {
        delete state.watchedVideos[chk.dataset.vidId];
      }
      saveState();
      renderDrawerBody();
      renderCurrentView();
    });
  });

  const textarea = document.getElementById("step-personal-note");
  let noteTimer = null;
  textarea.addEventListener("input", () => {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      state.notes[step.id] = textarea.value;
      recordActivity(1);
      saveState();
      const s = document.getElementById("note-save-status");
      if (s) s.textContent = "Saved just now";
    }, 350);
  });
}

// --- Exam Engine (Shuffled Mastery Exam, Practice Drill, Adaptive Drill, Timer, Keyboard) ---
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prepareQuestions(rawQuestions) {
  return shuffleArray(rawQuestions).map(q => {
    const indexedOpts = q.opts.map((text, origIdx) => ({ text, isCorrect: origIdx === q.ans }));
    const shuffledOpts = shuffleArray(indexedOpts);
    return {
      topic: q.topic,
      q: q.q,
      opts: shuffledOpts.map(o => o.text),
      ans: shuffledOpts.findIndex(o => o.isCorrect),
      exp: q.exp,
      stepId: q.stepId || null,
      sectorId: q.sectorId || null
    };
  });
}

function stopExamTimer() {
  if (examTimerInterval) {
    clearInterval(examTimerInterval);
    examTimerInterval = null;
  }
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function updateTimerUi() {
  const el = document.getElementById("exam-timer");
  const toggleBtn = document.getElementById("btn-toggle-timer");
  toggleBtn.textContent = examTimerEnabled ? "Timer on" : "Timer off";
  if (!examSession || examSession.submitted || !examTimerEnabled) {
    el.classList.add("hidden");
    return;
  }
  el.classList.remove("hidden");
  el.textContent = formatTime(Math.max(0, examSession.remainingSec));
  el.classList.toggle("urgent", examSession.remainingSec <= 60);
}

function startExam(sector, step, idx, mode = "mastery", customQuestions = null, customTitle = null) {
  stopExamTimer();
  const raw = customQuestions || step.questions.map(q => ({ ...q, stepId: step.id, sectorId: sector.id }));
  const questions = prepareQuestions(raw);

  examSession = {
    sector,
    step,
    idx,
    mode, // "mastery" | "practice" | "adaptive"
    title: customTitle || step.title,
    questions,
    answers: new Array(questions.length).fill(null),
    flagged: new Set(),
    revealed: new Set(),
    currentIdx: 0,
    submitted: false,
    remainingSec: Math.max(180, questions.length * 45)
  };

  if (examTimerEnabled) {
    examTimerInterval = setInterval(() => {
      if (!examSession || examSession.submitted) return stopExamTimer();
      examSession.remainingSec--;
      updateTimerUi();
      if (examSession.remainingSec <= 0) {
        submitExam(true);
      }
    }, 1000);
  }

  document.getElementById("study-overlay").classList.add("hidden");
  document.getElementById("exam-overlay").classList.remove("hidden");
  renderExam();
}

function renderExam() {
  if (!examSession) return;
  const s = examSession;
  const modeLabel = s.mode === "mastery"
    ? `Mastery exam · Pass >= ${PASS_THRESHOLD}%`
    : s.mode === "adaptive"
      ? "Adaptive weak-spot drill"
      : "Practice drill · Instant feedback";

  document.getElementById("exam-meta").textContent =
    s.sector ? `${s.sector.code}. ${s.sector.shortTitle} · ${modeLabel}` : modeLabel;
  document.getElementById("exam-title").textContent = s.title;
  updateTimerUi();

  const body = document.getElementById("exam-body");
  const secondaryBtn = document.getElementById("btn-exam-secondary");
  const primaryBtn = document.getElementById("btn-submit-exam");

  if (s.submitted) {
    renderExamResults(body, secondaryBtn, primaryBtn);
    return;
  }

  const q = s.questions[s.currentIdx];
  const selected = s.answers[s.currentIdx];
  const showFeedback = (s.mode === "practice" || s.mode === "adaptive") && s.revealed.has(s.currentIdx);
  const answeredCount = s.answers.filter(a => a !== null).length;

  body.innerHTML = `
    <div class="exam-nav-strip" role="navigation" aria-label="Question navigator">
      ${s.questions.map((_, i) => {
        const cls = [
          "exam-num-btn",
          s.answers[i] !== null ? "answered" : "",
          s.flagged.has(i) ? "flagged" : "",
          i === s.currentIdx ? "current" : ""
        ].filter(Boolean).join(" ");
        return `<button type="button" class="${cls}" data-q-jump="${i}">${i + 1}</button>`;
      }).join("")}
    </div>

    <div class="q-block">
      <div class="q-meta">
        <span class="mono">Question ${s.currentIdx + 1} of ${s.questions.length} · ${escapeHtml(q.topic)}</span>
        <button type="button" class="link-btn" id="btn-flag-q">${s.flagged.has(s.currentIdx) ? "Unflag" : "Flag for review"}</button>
      </div>
      <div class="q-prompt">${escapeHtml(q.q)}</div>

      <div class="q-options">
        ${q.opts.map((opt, oIdx) => {
          let cls = "q-opt";
          if (selected === oIdx) cls += " selected";
          if (showFeedback) {
            if (oIdx === q.ans) cls += " correct";
            else if (selected === oIdx && oIdx !== q.ans) cls += " wrong";
          }
          return `
            <button type="button" class="${cls}" data-opt-idx="${oIdx}">
              <span class="q-key">${oIdx + 1}</span>
              <span>${escapeHtml(opt)}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${showFeedback ? `
        <div class="q-feedback">
          <strong>${selected === q.ans ? "Correct." : "Incorrect."}</strong> ${escapeHtml(q.exp)}
        </div>
      ` : ""}

      <div class="q-pager">
        <button type="button" class="btn btn-subtle" id="btn-prev-q" ${s.currentIdx === 0 ? "disabled" : ""}>Previous</button>
        <span class="meta-line">Keys: 1–4 select · Arrows navigate</span>
        <button type="button" class="btn btn-subtle" id="btn-next-q" ${s.currentIdx === s.questions.length - 1 ? "disabled" : ""}>Next</button>
      </div>
    </div>
  `;

  body.querySelectorAll("[data-q-jump]").forEach(btn => {
    btn.addEventListener("click", () => {
      s.currentIdx = Number(btn.dataset.qJump);
      renderExam();
    });
  });

  document.getElementById("btn-flag-q").addEventListener("click", () => {
    if (s.flagged.has(s.currentIdx)) s.flagged.delete(s.currentIdx);
    else s.flagged.add(s.currentIdx);
    renderExam();
  });

  body.querySelectorAll("[data-opt-idx]").forEach(btn => {
    btn.addEventListener("click", () => {
      const oIdx = Number(btn.dataset.optIdx);
      s.answers[s.currentIdx] = oIdx;
      if (s.mode === "practice" || s.mode === "adaptive") {
        s.revealed.add(s.currentIdx);
      }
      renderExam();
    });
  });

  document.getElementById("btn-prev-q").addEventListener("click", () => {
    if (s.currentIdx > 0) { s.currentIdx--; renderExam(); }
  });
  document.getElementById("btn-next-q").addEventListener("click", () => {
    if (s.currentIdx < s.questions.length - 1) { s.currentIdx++; renderExam(); }
  });

  document.getElementById("exam-progress-text").textContent =
    `${answeredCount}/${s.questions.length} answered${s.flagged.size ? ` · ${s.flagged.size} flagged` : ""}`;
  secondaryBtn.classList.add("hidden");
  primaryBtn.textContent = s.mode === "mastery" ? "Submit exam" : "Finish drill";
  primaryBtn.onclick = () => submitExam(false);
}

function submitExam(timedOut = false) {
  if (!examSession) return;
  const s = examSession;
  if (!timedOut) {
    const firstMissing = s.answers.findIndex(a => a === null);
    if (firstMissing !== -1) {
      s.currentIdx = firstMissing;
      renderExam();
      showToast(`Answer question ${firstMissing + 1} before submitting`);
      return;
    }
  }

  stopExamTimer();
  let correct = 0;
  const topicMap = {};
  const missed = [];

  s.questions.forEach((q, i) => {
    if (!topicMap[q.topic]) topicMap[q.topic] = { correct: 0, total: 0 };
    topicMap[q.topic].total++;
    const userAns = s.answers[i];
    if (userAns === q.ans) {
      correct++;
      topicMap[q.topic].correct++;
    } else {
      missed.push({
        num: i + 1,
        topic: q.topic,
        q: q.q,
        yours: userAns !== null ? q.opts[userAns] : "Unanswered",
        right: q.opts[q.ans],
        exp: q.exp
      });
    }
  });

  const scorePct = Math.round((correct / s.questions.length) * 100);
  const passed = scorePct >= PASS_THRESHOLD;
  const breakdown = Object.entries(topicMap).map(([topic, d]) => ({
    topic,
    correct: d.correct,
    total: d.total,
    pct: Math.round((d.correct / d.total) * 100)
  }));
  const weak = breakdown.filter(t => t.pct < PASS_THRESHOLD);

  if (s.mode === "mastery" && s.step) {
    if (passed) {
      const prev = state.passedSteps[s.step.id];
      state.passedSteps[s.step.id] = {
        bestScore: prev ? Math.max(prev.bestScore, scorePct) : scorePct,
        attempts: prev ? prev.attempts + 1 : 1,
        lastPassedAt: new Date().toISOString()
      };
      delete state.weaknessHistory[s.step.id];
    } else {
      state.weaknessHistory[s.step.id] = weak;
    }
  } else if (s.mode === "adaptive" && passed) {
    // Reward clearing adaptive drill without overriding mastery
    showToast("Strong remediation run!");
  }

  state.attempts.unshift({
    id: `att-${Date.now()}`,
    at: new Date().toISOString(),
    title: s.title,
    sectorId: s.sector ? s.sector.id : null,
    stepId: s.step ? s.step.id : null,
    mode: s.mode,
    scorePct,
    correct,
    total: s.questions.length,
    passed
  });
  state.attempts = state.attempts.slice(0, 60);
  recordActivity(2);
  saveState();

  s.submitted = true;
  s.result = { scorePct, correct, total: s.questions.length, passed, breakdown, missed };
  renderExam();
  renderCurrentView();
}

function renderExamResults(body, secondaryBtn, primaryBtn) {
  const s = examSession;
  const r = s.result;
  body.innerHTML = `
    <div class="result-summary ${r.passed ? "passed" : "failed"}">
      <div>
        <div class="meta-line">${s.mode === "mastery" ? "Mastery gate (90%)" : "Drill complete"}</div>
        <h2 style="margin-top:4px;">${r.passed ? "Passed" : "Below mastery threshold"}</h2>
      </div>
      <div class="result-score">${r.scorePct}% <span class="meta-line">(${r.correct}/${r.total})</span></div>
    </div>

    <div>
      <h3 style="margin-bottom:10px;">Topic breakdown</h3>
      <table class="data-table">
        <thead>
          <tr><th>Topic</th><th class="num">Correct</th><th class="num">Accuracy</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${r.breakdown.map(t => `
            <tr>
              <td>${escapeHtml(t.topic)}</td>
              <td class="num mono">${t.correct}/${t.total}</td>
              <td class="num mono">${t.pct}%</td>
              <td style="color:${t.pct < PASS_THRESHOLD ? "var(--status-err)" : "var(--accent)"}; font-weight:600;">
                ${t.pct < PASS_THRESHOLD ? "Needs review" : "Solid"}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    ${r.missed.length ? `
      <div>
        <h3 style="margin-bottom:10px;">Missed questions (${r.missed.length})</h3>
        <div class="resource-list">
          ${r.missed.map(m => `
            <div style="padding:14px 0; border-bottom:1px solid var(--border);">
              <div class="meta-line mono">Q${m.num} · ${escapeHtml(m.topic)}</div>
              <div style="font-weight:600; margin:4px 0 6px;">${escapeHtml(m.q)}</div>
              <div style="font-size:0.87rem; color:var(--status-err);">Your answer: ${escapeHtml(m.yours)}</div>
              <div style="font-size:0.87rem; color:var(--accent);">Correct answer: ${escapeHtml(m.right)}</div>
              <div style="font-size:0.86rem; color:var(--text-secondary); margin-top:4px;">${escapeHtml(m.exp)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    ` : ""}
  `;

  document.getElementById("exam-progress-text").textContent =
    s.mode === "mastery"
      ? (r.passed ? "Progress saved. Next step unlocked." : "Review weak topics and retry when ready.")
      : "Drill logged to attempt history.";

  secondaryBtn.classList.remove("hidden");
  secondaryBtn.textContent = "Close";
  secondaryBtn.onclick = () => closeOverlay("exam-overlay");

  primaryBtn.textContent = "Retry";
  primaryBtn.onclick = () => startExam(s.sector, s.step, s.idx, s.mode, s.mode === "adaptive" ? s.questions : null, s.title);
}

// --- VIEW 3: Weak Spots & Spaced-Repetition Flashcards ---
function buildFlashcardPool() {
  const pool = [];
  SECTORS.forEach(sec => {
    if (flashcardSector !== "all" && sec.id !== flashcardSector) return;
    sec.steps.forEach(step => {
      step.questions.forEach((q, qi) => {
        pool.push({
          id: `${step.id}-q${qi}`,
          sectorTitle: sec.shortTitle,
          stepTitle: step.title,
          topic: q.topic,
          front: q.q,
          answer: q.opts[q.ans],
          exp: q.exp
        });
      });
    });
  });
  return pool;
}

function getDueCards(pool) {
  const now = Date.now();
  return pool.filter(c => {
    const rec = state.flashcards[c.id];
    if (!rec) return true;
    return rec.dueAt <= now;
  });
}

function renderReviewView() {
  document.querySelectorAll("[data-review-tab]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.reviewTab === reviewTab);
  });

  const diagPanel = document.getElementById("review-diagnostics-panel");
  const fcPanel = document.getElementById("review-flashcards-panel");
  diagPanel.classList.toggle("hidden", reviewTab !== "diagnostics");
  fcPanel.classList.toggle("hidden", reviewTab !== "flashcards");

  if (reviewTab === "diagnostics") {
    const weakEntries = [];
    SECTORS.forEach(sec => {
      sec.steps.forEach((step, idx) => {
        const list = state.weaknessHistory[step.id];
        if (list && list.length && !state.passedSteps[step.id]) {
          list.forEach(w => weakEntries.push({ sector: sec, step, idx, topic: w.topic, pct: w.pct }));
        }
      });
    });

    const adaptiveQuestions = [];
    weakEntries.forEach(w => {
      w.step.questions.filter(q => q.topic === w.topic).forEach(q => {
        adaptiveQuestions.push({ ...q, stepId: w.step.id, sectorId: w.sector.id });
      });
    });

    const dueCount = getDueCards(buildFlashcardPool()).length;
    const bookmarked = getAllSteps().filter(({ step }) => state.bookmarks[step.id]);

    diagPanel.innerHTML = `
      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Weak topics flagged</div>
          <div class="kpi-value">${weakEntries.length}</div>
          <div class="kpi-note">From unpassed mastery exams</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Flashcards due</div>
          <div class="kpi-value">${dueCount}</div>
          <div class="kpi-note">Ready for spaced recall</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Bookmarked steps</div>
          <div class="kpi-value">${bookmarked.length}</div>
          <div class="kpi-note">Saved for rapid review</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Adaptive drill queue</div>
          <div class="kpi-value">${adaptiveQuestions.length}</div>
          <div class="kpi-note">Targeted questions ready</div>
        </div>
      </div>

      <div class="two-col">
        <div class="surface panel-pad">
          <div class="panel-head">
            <h3>Flagged weak spots</h3>
            ${adaptiveQuestions.length ? `<button type="button" class="btn btn-primary" id="btn-run-adaptive">Start targeted drill</button>` : ""}
          </div>
          ${weakEntries.length ? `
            <table class="data-table">
              <thead>
                <tr><th>Topic</th><th>Step</th><th class="num">Last score</th></tr>
              </thead>
              <tbody>
                ${weakEntries.map(w => `
                  <tr>
                    <td style="color:var(--text); font-weight:500;">${escapeHtml(w.topic)}</td>
                    <td>${escapeHtml(w.step.title)}</td>
                    <td class="num mono" style="color:var(--status-err);">${w.pct}%</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          ` : `
            <div class="empty-state">
              <p>No weak topics flagged right now. Take a mastery exam or practice flashcards to surface knowledge gaps.</p>
              <button type="button" class="btn btn-subtle" id="btn-go-fc">Open flashcards</button>
            </div>
          `}
        </div>

        <div class="surface panel-pad">
          <div class="panel-head">
            <h3>Bookmarked steps</h3>
          </div>
          ${bookmarked.length ? `
            <div class="inspector-steps">
              ${bookmarked.map(({ sector, step, idx }) => `
                <button type="button" class="inspector-step-row" data-bm-open="${step.id}">
                  <span class="inspector-step-title">${escapeHtml(step.title)}</span>
                  <span class="inspector-step-status">${escapeHtml(sector.shortTitle)}</span>
                </button>
              `).join("")}
            </div>
          ` : `
            <div class="empty-state">
              <p>Bookmark any step inside the Study Reader to pin it here for exam prep.</p>
            </div>
          `}
        </div>
      </div>
    `;

    document.getElementById("btn-run-adaptive")?.addEventListener("click", () => {
      startExam(null, null, 0, "adaptive", adaptiveQuestions.slice(0, 15), "Targeted Weak-Spot Drill");
    });
    document.getElementById("btn-go-fc")?.addEventListener("click", () => {
      reviewTab = "flashcards";
      renderReviewView();
    });
    diagPanel.querySelectorAll("[data-bm-open]").forEach(btn => {
      btn.addEventListener("click", () => {
        const match = getAllSteps().find(x => x.step.id === btn.dataset.bmOpen);
        if (match) openStudyDrawer(match.sector, match.step, match.idx);
      });
    });
  } else {
    renderFlashcardsPanel(fcPanel);
  }
}

function renderFlashcardsPanel(container) {
  const fullPool = buildFlashcardPool();
  const duePool = getDueCards(fullPool);
  const activePool = flashcardOnlyDue ? duePool : fullPool;

  if (!currentFlashcard || !activePool.some(c => c.id === currentFlashcard.id)) {
    currentFlashcard = activePool[0] || null;
    flashcardFlipped = false;
  }

  container.innerHTML = `
    <div class="flashcard-wrap">
      <div class="flashcard-controls">
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <select id="fc-sector-select" class="field-select" style="width:auto;">
            <option value="all" ${flashcardSector === "all" ? "selected" : ""}>All sectors</option>
            ${SECTORS.map(s => `<option value="${s.id}" ${flashcardSector === s.id ? "selected" : ""}>${s.code}. ${escapeHtml(s.shortTitle)}</option>`).join("")}
          </select>
          <button type="button" class="btn btn-subtle" id="fc-due-toggle">${flashcardOnlyDue ? "Showing due only" : "Showing all cards"}</button>
        </div>
        <div class="meta-line mono">${duePool.length} due · ${fullPool.length} total</div>
      </div>

      ${currentFlashcard ? `
        <div class="flashcard" id="fc-card" tabindex="0" role="button" aria-label="Flip flashcard">
          <div class="meta-line mono">${escapeHtml(currentFlashcard.sectorTitle)} · ${escapeHtml(currentFlashcard.topic)}</div>
          <div>
            <div class="flashcard-prompt">${escapeHtml(currentFlashcard.front)}</div>
            ${flashcardFlipped ? `
              <div style="padding-top:16px; border-top:1px solid var(--border);">
                <div class="flashcard-answer">${escapeHtml(currentFlashcard.answer)}</div>
                <div class="flashcard-exp">${escapeHtml(currentFlashcard.exp)}</div>
              </div>
            ` : ""}
          </div>
          <div class="meta-line">${flashcardFlipped ? "Rate how well you recalled this (keys 1–4)" : "Click card or press Space to reveal answer"}</div>
        </div>

        ${flashcardFlipped ? `
          <div class="rate-row">
            <button type="button" class="btn btn-danger-outline" data-rate="0">Again (Today)</button>
            <button type="button" class="btn btn-subtle" data-rate="1">Hard (1d)</button>
            <button type="button" class="btn btn-subtle" data-rate="3">Good (3d)</button>
            <button type="button" class="btn btn-primary" data-rate="7">Easy (7d)</button>
          </div>
        ` : ""}
      ` : `
        <div class="surface empty-state">
          <h3>You are caught up</h3>
          <p>All flashcards in this scope are scheduled for future review.</p>
          <button type="button" class="btn btn-subtle" id="fc-practice-all">Practice all cards anyway</button>
        </div>
      `}
    </div>
  `;

  document.getElementById("fc-sector-select").addEventListener("change", e => {
    flashcardSector = e.target.value;
    currentFlashcard = null;
    renderFlashcardsPanel(container);
  });
  document.getElementById("fc-due-toggle").addEventListener("click", () => {
    flashcardOnlyDue = !flashcardOnlyDue;
    currentFlashcard = null;
    renderFlashcardsPanel(container);
  });
  document.getElementById("fc-practice-all")?.addEventListener("click", () => {
    flashcardOnlyDue = false;
    currentFlashcard = null;
    renderFlashcardsPanel(container);
  });

  const cardEl = document.getElementById("fc-card");
  if (cardEl) {
    cardEl.addEventListener("click", () => {
      flashcardFlipped = !flashcardFlipped;
      renderFlashcardsPanel(container);
    });
  }

  container.querySelectorAll("[data-rate]").forEach(btn => {
    btn.addEventListener("click", () => rateCurrentFlashcard(Number(btn.dataset.rate)));
  });
}

function rateCurrentFlashcard(days) {
  if (!currentFlashcard) return;
  const ms = days === 0 ? 10 * 60 * 1000 : days * 86400 * 1000;
  const prev = state.flashcards[currentFlashcard.id];
  state.flashcards[currentFlashcard.id] = {
    intervalDays: days,
    dueAt: Date.now() + ms,
    reps: prev ? prev.reps + 1 : 1
  };
  recordActivity(1);
  saveState();

  const pool = buildFlashcardPool();
  const nextPool = (flashcardOnlyDue ? getDueCards(pool) : pool).filter(c => c.id !== currentFlashcard.id);
  currentFlashcard = nextPool[0] || null;
  flashcardFlipped = false;
  renderFlashcardsPanel(document.getElementById("review-flashcards-panel"));
  renderSummaryStrip();
}

// --- VIEW 4: Security Workbench Tools ---
function renderToolsView() {
  document.querySelectorAll("#tools-tabs [data-tool-tab]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.toolTab === activeToolTab);
  });
  const container = document.getElementById("tools-content");

  if (activeToolTab === "cidr") renderCidrTool(container);
  else if (activeToolTab === "crypto") renderCryptoJwtTool(container);
  else if (activeToolTab === "cvss") renderCvssTool(container);
  else renderReferenceTool(container);
}

function renderCidrTool(container) {
  const res = computeCidr(toolCidrInput);
  const presets = ["10.0.0.0/8", "172.16.4.0/22", "192.168.10.42/26", "169.254.169.254/32"];
  let binHtml = "";
  if (res) {
    const netBits = res.bin.slice(0, res.prefix);
    const hostBits = res.bin.slice(res.prefix);
    const formatOctets = (str) => str.match(/.{1,8}/g).map((oct, i) => {
      const start = i * 8;
      let out = "";
      for (let j = 0; j < 8; j++) {
        const cls = (start + j) < res.prefix ? "bit-net" : "bit-host";
        out += `<span class="${cls}">${oct[j]}</span>`;
      }
      return out;
    }).join(" . ");
    binHtml = formatOctets(netBits + hostBits);
  }

  container.innerHTML = `
    <div class="tools-grid">
      <div class="surface panel-pad">
        <h3 style="margin-bottom:6px;">IPv4 CIDR input</h3>
        <p class="meta-line" style="margin-bottom:14px;">Enter an address and prefix length (0–32) to compute subnet boundaries and bit allocation.</p>
        <div class="field-group">
          <label class="field-label" for="cidr-input">Address / Prefix</label>
          <input id="cidr-input" class="field-input mono" value="${escapeHtml(toolCidrInput)}" placeholder="192.168.10.42/26" />
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${presets.map(p => `<button type="button" class="btn btn-subtle" data-cidr-preset="${p}">${p}</button>`).join("")}
        </div>
      </div>

      <div class="surface panel-pad">
        <h3 style="margin-bottom:14px;">Calculated subnet</h3>
        ${res ? `
          <div class="result-kv">
            <div class="kv-cell"><div class="kv-label">Normalized CIDR</div><div class="kv-value">${res.cidr}</div></div>
            <div class="kv-cell"><div class="kv-label">Scope</div><div class="kv-value">${res.scope}</div></div>
            <div class="kv-cell"><div class="kv-label">Network address</div><div class="kv-value">${res.network}</div></div>
            <div class="kv-cell"><div class="kv-label">Broadcast</div><div class="kv-value">${res.broadcast}</div></div>
            <div class="kv-cell"><div class="kv-label">Usable range</div><div class="kv-value">${res.first} – ${res.last}</div></div>
            <div class="kv-cell"><div class="kv-label">Usable hosts</div><div class="kv-value">${res.usable.toLocaleString()}</div></div>
            <div class="kv-cell"><div class="kv-label">Subnet mask</div><div class="kv-value">${res.netmask}</div></div>
            <div class="kv-cell"><div class="kv-label">Wildcard mask</div><div class="kv-value">${res.wildcard}</div></div>
          </div>
          <div class="binary-box">${binHtml}</div>
          <div class="meta-line" style="margin-top:8px;">Highlighted bits = network prefix (/${res.prefix}) · Muted bits = host portion (${32 - res.prefix} bits)</div>
        ` : `<div class="alert-line">Enter a valid IPv4 CIDR block such as 10.10.20.5/24.</div>`}
      </div>
    </div>
  `;

  const input = document.getElementById("cidr-input");
  input.addEventListener("input", () => {
    toolCidrInput = input.value;
    const cursor = input.selectionStart;
    renderCidrTool(container);
    const next = document.getElementById("cidr-input");
    next.focus();
    try { next.setSelectionRange(cursor, cursor); } catch {}
  });
  container.querySelectorAll("[data-cidr-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      toolCidrInput = btn.dataset.cidrPreset;
      renderCidrTool(container);
    });
  });
}

function renderCryptoJwtTool(container) {
  container.innerHTML = `
    <div class="tools-grid">
      <div class="surface panel-pad">
        <div class="panel-head">
          <h3>Hash &amp; encoding</h3>
          <div class="segmented">
            <button type="button" class="seg-btn ${toolCryptoMode === "hash" ? "active" : ""}" data-cmode="hash">SHA Hash</button>
            <button type="button" class="seg-btn ${toolCryptoMode === "b64" ? "active" : ""}" data-cmode="b64">Base64</button>
            <button type="button" class="seg-btn ${toolCryptoMode === "url" ? "active" : ""}" data-cmode="url">URL</button>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="crypto-input">Input text</label>
          <textarea id="crypto-input" class="field-textarea">${escapeHtml(toolCryptoInput)}</textarea>
        </div>
        <div id="crypto-output"></div>
      </div>

      <div class="surface panel-pad">
        <div class="panel-head">
          <h3>JWT Inspector</h3>
          <span class="meta-line">Offline decode + static checks</span>
        </div>
        <div class="field-group">
          <label class="field-label" for="jwt-input">Token</label>
          <textarea id="jwt-input" class="field-textarea">${escapeHtml(toolJwtInput)}</textarea>
        </div>
        <div id="jwt-output"></div>
      </div>
    </div>
  `;

  const updateCryptoOut = async () => {
    const out = document.getElementById("crypto-output");
    if (!out) return;
    if (toolCryptoMode === "hash") {
      try {
        const [sha256, sha512, sha1] = await Promise.all([
          computeWebHash("SHA-256", toolCryptoInput),
          computeWebHash("SHA-512", toolCryptoInput),
          computeWebHash("SHA-1", toolCryptoInput)
        ]);
        out.innerHTML = `
          <div class="command-list">
            ${[["SHA-256 (recommended)", sha256], ["SHA-512", sha512], ["SHA-1 (legacy / avoid for signing)", sha1]].map(([lbl, val]) => `
              <div class="command-item">
                <div class="command-head"><span>${lbl}</span><button type="button" class="copy-btn" data-copy-val="${val}">Copy</button></div>
                <pre>${val}</pre>
              </div>
            `).join("")}
          </div>
        `;
      } catch {
        out.innerHTML = `<div class="alert-line">Web Crypto API unavailable in this browser context.</div>`;
      }
    } else if (toolCryptoMode === "b64") {
      let enc = "", dec = "Invalid Base64 input";
      try { enc = encodeBase64(toolCryptoInput); } catch { enc = "Encoding failed"; }
      try { dec = decodeBase64(toolCryptoInput); } catch {}
      out.innerHTML = `
        <div class="command-list">
          <div class="command-item"><div class="command-head"><span>Base64 encoded</span><button type="button" class="copy-btn" data-copy-val="${escapeHtml(enc)}">Copy</button></div><pre>${escapeHtml(enc)}</pre></div>
          <div class="command-item"><div class="command-head"><span>Base64 decoded</span></div><pre>${escapeHtml(dec)}</pre></div>
        </div>
      `;
    } else {
      let dec = "Invalid URL encoding";
      try { dec = decodeURIComponent(toolCryptoInput); } catch {}
      const enc = encodeURIComponent(toolCryptoInput);
      out.innerHTML = `
        <div class="command-list">
          <div class="command-item"><div class="command-head"><span>URL encoded</span><button type="button" class="copy-btn" data-copy-val="${escapeHtml(enc)}">Copy</button></div><pre>${escapeHtml(enc)}</pre></div>
          <div class="command-item"><div class="command-head"><span>URL decoded</span></div><pre>${escapeHtml(dec)}</pre></div>
        </div>
      `;
    }
    out.querySelectorAll("[data-copy-val]").forEach(btn => {
      btn.addEventListener("click", () => copyText(btn.dataset.copyVal, "Value copied"));
    });
  };

  const updateJwtOut = () => {
    const out = document.getElementById("jwt-output");
    if (!out) return;
    const info = inspectJwt(toolJwtInput);
    if (info.error) {
      out.innerHTML = `<div class="alert-line">${escapeHtml(info.error)}</div>`;
      return;
    }
    out.innerHTML = `
      ${info.warnings.map(w => `<div class="jwt-warning">${escapeHtml(w)}</div>`).join("")}
      <div class="meta-line" style="margin-bottom:4px;">Header</div>
      <pre class="jwt-pre" style="margin-bottom:10px;">${escapeHtml(JSON.stringify(info.header, null, 2))}</pre>
      <div class="meta-line" style="margin-bottom:4px;">Payload</div>
      <pre class="jwt-pre">${escapeHtml(JSON.stringify(info.payload, null, 2))}</pre>
    `;
  };

  container.querySelectorAll("[data-cmode]").forEach(btn => {
    btn.addEventListener("click", () => {
      toolCryptoMode = btn.dataset.cmode;
      renderCryptoJwtTool(container);
    });
  });
  document.getElementById("crypto-input").addEventListener("input", e => {
    toolCryptoInput = e.target.value;
    updateCryptoOut();
  });
  document.getElementById("jwt-input").addEventListener("input", e => {
    toolJwtInput = e.target.value;
    updateJwtOut();
  });

  updateCryptoOut();
  updateJwtOut();
}

function renderCvssTool(container) {
  const res = computeCvssScore(toolCvss);
  const metrics = [
    { key: "AV", label: "Attack Vector", opts: [["N", "Network"], ["A", "Adjacent"], ["L", "Local"], ["P", "Physical"]] },
    { key: "AC", label: "Attack Complexity", opts: [["L", "Low"], ["H", "High"]] },
    { key: "PR", label: "Privileges Required", opts: [["N", "None"], ["L", "Low"], ["H", "High"]] },
    { key: "UI", label: "User Interaction", opts: [["N", "None"], ["R", "Required"]] },
    { key: "S", label: "Scope", opts: [["U", "Unchanged"], ["C", "Changed"]] },
    { key: "C", label: "Confidentiality Impact", opts: [["N", "None"], ["L", "Low"], ["H", "High"]] },
    { key: "I", label: "Integrity Impact", opts: [["N", "None"], ["L", "Low"], ["H", "High"]] },
    { key: "A", label: "Availability Impact", opts: [["N", "None"], ["L", "Low"], ["H", "High"]] }
  ];

  const color = res.rating === "Critical" || res.rating === "High"
    ? "var(--status-err)"
    : res.rating === "Medium" ? "var(--status-warn)" : "var(--accent)";

  container.innerHTML = `
    <div class="tools-grid">
      <div class="surface panel-pad">
        ${metrics.map(m => `
          <div class="cvss-metric">
            <div class="cvss-metric-head">${m.label}</div>
            <div class="segmented">
              ${m.opts.map(([val, lbl]) => `
                <button type="button" class="seg-btn ${toolCvss[m.key] === val ? "active" : ""}" data-cvss-key="${m.key}" data-cvss-val="${val}">${lbl}</button>
              `).join("")}
            </div>
          </div>
        `).join("")}
      </div>

      <div class="surface panel-pad" style="display:flex; flex-direction:column; gap:18px;">
        <div>
          <div class="meta-line">CVSS v3.1 Base Score</div>
          <div style="font-family:var(--font-mono); font-size:3rem; font-weight:700; color:${color}; line-height:1.1; margin-top:6px;">
            ${res.score}
          </div>
          <div style="font-weight:600; color:${color}; margin-top:4px;">${res.rating} severity</div>
        </div>
        <div class="command-item">
          <div class="command-head">
            <span>Vector string</span>
            <button type="button" class="copy-btn" id="btn-copy-cvss">Copy</button>
          </div>
          <pre>${res.vector}</pre>
        </div>
        <p class="meta-line">Educational estimator implementing the standard FIRST CVSS v3.1 base equation for triage practice.</p>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-cvss-key]").forEach(btn => {
    btn.addEventListener("click", () => {
      toolCvss[btn.dataset.cvssKey] = btn.dataset.cvssVal;
      renderCvssTool(container);
    });
  });
  document.getElementById("btn-copy-cvss").addEventListener("click", () => copyText(res.vector, "CVSS vector copied"));
}

function renderReferenceTool(container) {
  const q = toolRefQuery.trim().toLowerCase();
  let rowsHtml = "";
  let headHtml = "";

  if (toolRefTab === "ports") {
    headHtml = `<tr><th>Port</th><th>Protocol</th><th>Service</th><th>Security note</th></tr>`;
    rowsHtml = REF_PORTS
      .filter(r => !q || `${r.port} ${r.proto} ${r.service} ${r.note}`.toLowerCase().includes(q))
      .map(r => `<tr><td class="mono" style="color:var(--text);">${r.port}</td><td class="mono">${r.proto}</td><td style="color:var(--text); font-weight:500;">${r.service}</td><td>${escapeHtml(r.note)}</td></tr>`)
      .join("");
  } else if (toolRefTab === "events") {
    headHtml = `<tr><th>Event ID</th><th>Channel</th><th>Name</th><th>Analyst note</th></tr>`;
    rowsHtml = REF_EVENTS
      .filter(r => !q || `${r.id} ${r.source} ${r.name} ${r.note}`.toLowerCase().includes(q))
      .map(r => `<tr><td class="mono" style="color:var(--text);">${r.id}</td><td>${r.source}</td><td style="color:var(--text); font-weight:500;">${escapeHtml(r.name)}</td><td>${escapeHtml(r.note)}</td></tr>`)
      .join("");
  } else {
    headHtml = `<tr><th>ID</th><th>Tactic</th><th>Common techniques &amp; focus</th></tr>`;
    rowsHtml = REF_MITRE
      .filter(r => !q || `${r.id} ${r.tactic} ${r.focus}`.toLowerCase().includes(q))
      .map(r => `<tr><td class="mono" style="color:var(--text);">${r.id}</td><td style="color:var(--text); font-weight:500;">${escapeHtml(r.tactic)}</td><td>${escapeHtml(r.focus)}</td></tr>`)
      .join("");
  }

  container.innerHTML = `
    <div class="surface panel-pad">
      <div class="panel-head">
        <div class="segmented">
          <button type="button" class="seg-btn ${toolRefTab === "ports" ? "active" : ""}" data-reftab="ports">Ports</button>
          <button type="button" class="seg-btn ${toolRefTab === "events" ? "active" : ""}" data-reftab="events">Event IDs</button>
          <button type="button" class="seg-btn ${toolRefTab === "mitre" ? "active" : ""}" data-reftab="mitre">MITRE ATT&amp;CK</button>
        </div>
        <input id="ref-search-input" class="field-input" style="max-width:300px;" placeholder="Filter table..." value="${escapeHtml(toolRefQuery)}" />
      </div>
      <div style="overflow-x:auto;">
        <table class="data-table">
          <thead>${headHtml}</thead>
          <tbody>${rowsHtml || `<tr><td colspan="4" style="text-align:center; padding:24px;">No matching entries.</td></tr>`}</tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-reftab]").forEach(btn => {
    btn.addEventListener("click", () => {
      toolRefTab = btn.dataset.reftab;
      renderReferenceTool(container);
    });
  });
  const search = document.getElementById("ref-search-input");
  search.addEventListener("input", () => {
    toolRefQuery = search.value;
    const pos = search.selectionStart;
    renderReferenceTool(container);
    const next = document.getElementById("ref-search-input");
    next.focus();
    try { next.setSelectionRange(pos, pos); } catch {}
  });
}

// --- VIEW 5: Progress, Activity Heatmap & Attempt History ---
function renderProgressView() {
  const g = getGlobalStats();
  const streak = getStreakDays();
  const masteredScores = Object.values(state.passedSteps).map(p => p.bestScore);
  const avgScore = masteredScores.length
    ? Math.round(masteredScores.reduce((a, b) => a + b, 0) / masteredScores.length)
    : 0;
  const notesCount = Object.values(state.notes).filter(n => n && n.trim()).length;

  // Build 12-week (84-day) activity grid
  const cells = [];
  const d = new Date();
  d.setDate(d.getDate() - 83);
  for (let i = 0; i < 84; i++) {
    const k = d.toISOString().slice(0, 10);
    const count = state.activity[k] || 0;
    const lvl = count === 0 ? "" : count === 1 ? "hm-1" : count <= 3 ? "hm-2" : count <= 6 ? "hm-3" : "hm-4";
    cells.push(`<div class="hm-cell ${lvl}" title="${k}: ${count} study action${count === 1 ? "" : "s"}"></div>`);
    d.setDate(d.getDate() + 1);
  }

  document.getElementById("progress-content").innerHTML = `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Steps mastered</div>
        <div class="kpi-value">${g.stepsPassed}/${g.stepsTotal}</div>
        <div class="kpi-note">${g.stepPct}% complete</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Videos completed</div>
        <div class="kpi-value">${g.vidsDone}/${g.vidsTotal}</div>
        <div class="kpi-note">${g.vidPct}% watched</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Average pass score</div>
        <div class="kpi-value">${avgScore ? `${avgScore}%` : "—"}</div>
        <div class="kpi-note">Across mastered exams</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Active streak</div>
        <div class="kpi-value">${streak}d</div>
        <div class="kpi-note">${notesCount} step notes saved</div>
      </div>
    </div>

    <div class="two-col" style="margin-bottom:20px;">
      <div class="surface panel-pad">
        <div class="panel-head"><h3>Sector readiness</h3></div>
        ${SECTORS.map(sec => {
          const st = getSectorStats(sec);
          return `
            <div class="sector-readiness-row">
              <div style="font-weight:500;">${sec.code}. ${escapeHtml(sec.shortTitle)}</div>
              <div class="bar-track"><div class="bar-fill" style="width:${st.stepPct}%"></div></div>
              <div class="mono meta-line" style="text-align:right;">${st.stepsPassed}/${st.stepsTotal} (${st.stepPct}%)</div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="surface panel-pad">
        <div class="panel-head">
          <h3>Study activity (last 12 weeks)</h3>
          <span class="meta-line">Auto-logged locally</span>
        </div>
        <div class="heatmap-wrap">
          <div class="heatmap-grid">${cells.join("")}</div>
        </div>
        <p class="meta-line" style="margin-top:14px;">Counts videos checked, exam attempts, flashcard reviews, and saved notes. Use Export JSON for cross-device backup.</p>
      </div>
    </div>

    <div class="surface panel-pad">
      <div class="panel-head"><h3>Recent exam &amp; drill history</h3></div>
      ${state.attempts.length ? `
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr><th>Date</th><th>Assessment</th><th>Mode</th><th class="num">Score</th><th>Result</th></tr>
            </thead>
            <tbody>
              ${state.attempts.slice(0, 15).map(a => `
                <tr>
                  <td class="mono">${escapeHtml(a.at.slice(0, 10))}</td>
                  <td style="color:var(--text); font-weight:500;">${escapeHtml(a.title)}</td>
                  <td>${a.mode === "mastery" ? "Mastery" : a.mode === "adaptive" ? "Adaptive" : "Practice"}</td>
                  <td class="num mono">${a.scorePct}% (${a.correct}/${a.total})</td>
                  <td style="color:${a.passed ? "var(--accent)" : "var(--status-err)"}; font-weight:600;">${a.passed ? "Pass" : "Review"}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <p>No exams or drills logged yet.</p>
          <button type="button" class="btn btn-primary" id="btn-progress-start">Start first step</button>
        </div>
      `}
    </div>
  `;

  document.getElementById("btn-progress-start")?.addEventListener("click", () => {
    const rec = getNextRecommendedStep();
    openStudyDrawer(rec.sector, rec.step, rec.idx);
  });
}

// --- Command Palette (Ctrl/Cmd + K) ---
function buildPaletteItems(query) {
  const q = query.trim().toLowerCase();
  const items = [
    { type: "View", title: "Skill Map", sub: "Interactive dependency graph", action: () => switchView("map") },
    { type: "View", title: "Curriculum", sub: "Sector steps & exams", action: () => switchView("curriculum") },
    { type: "View", title: "Weak Spots & Flashcards", sub: "Adaptive drills & spaced recall", action: () => switchView("review") },
    { type: "Tool", title: "CIDR & Subnet Calculator", sub: "IPv4 ranges & binary mask", action: () => { activeToolTab = "cidr"; switchView("tools"); } },
    { type: "Tool", title: "Hash, Base64 & JWT Inspector", sub: "Web Crypto & token checks", action: () => { activeToolTab = "crypto"; switchView("tools"); } },
    { type: "Tool", title: "CVSS v3.1 Severity Estimator", sub: "Base score & vector builder", action: () => { activeToolTab = "cvss"; switchView("tools"); } },
    { type: "View", title: "Progress & Settings", sub: "Heatmap, history & backup", action: () => switchView("progress") }
  ];

  SECTORS.forEach(sec => {
    items.push({
      type: "Sector",
      title: `${sec.code}. ${sec.title}`,
      sub: sec.desc,
      action: () => { activeSectorId = sec.id; switchView("curriculum"); }
    });
    sec.steps.forEach((step, idx) => {
      items.push({
        type: "Step",
        title: step.title,
        sub: `${sec.shortTitle} · ${step.level}`,
        action: () => {
          activeSectorId = sec.id;
          switchView("curriculum");
          if (isStepUnlocked(sec, idx)) openStudyDrawer(sec, step, idx);
          else showToast(`Complete step ${idx} first or switch to Open progression`);
        }
      });
    });
  });

  REF_PORTS.forEach(p => {
    items.push({
      type: "Port",
      title: `Port ${p.port} — ${p.service}`,
      sub: p.note,
      action: () => { activeToolTab = "reference"; toolRefTab = "ports"; toolRefQuery = p.port; switchView("tools"); }
    });
  });

  REF_EVENTS.forEach(e => {
    items.push({
      type: "Event ID",
      title: `Event ${e.id} — ${e.name}`,
      sub: e.note,
      action: () => { activeToolTab = "reference"; toolRefTab = "events"; toolRefQuery = e.id; switchView("tools"); }
    });
  });

  if (!q) return items.slice(0, 12);
  return items.filter(it => `${it.type} ${it.title} ${it.sub}`.toLowerCase().includes(q)).slice(0, 16);
}

function openPalette() {
  document.getElementById("palette-overlay").classList.remove("hidden");
  const input = document.getElementById("palette-input");
  input.value = "";
  paletteIndex = 0;
  renderPaletteResults();
  setTimeout(() => input.focus(), 10);
}

function renderPaletteResults() {
  const input = document.getElementById("palette-input");
  paletteItems = buildPaletteItems(input.value);
  if (paletteIndex >= paletteItems.length) paletteIndex = 0;
  const wrap = document.getElementById("palette-results");
  if (!paletteItems.length) {
    wrap.innerHTML = `<div class="empty-state" style="padding:24px;">No matches found.</div>`;
    return;
  }
  wrap.innerHTML = paletteItems.map((it, i) => `
    <button type="button" class="palette-item ${i === paletteIndex ? "active" : ""}" data-pi="${i}" role="option">
      <div>
        <div class="palette-item-title">${escapeHtml(it.title)}</div>
        <div class="palette-item-sub">${escapeHtml(it.sub)}</div>
      </div>
      <span class="meta-line mono">${it.type}</span>
    </button>
  `).join("");
  wrap.querySelectorAll("[data-pi]").forEach(btn => {
    btn.addEventListener("click", () => {
      const it = paletteItems[Number(btn.dataset.pi)];
      closeOverlay("palette-overlay");
      it?.action();
    });
  });
}

// --- Overlays ---
function closeOverlay(id) {
  if (id === "exam-overlay") stopExamTimer();
  document.getElementById(id)?.classList.add("hidden");
}

function closeAllOverlays() {
  stopExamTimer();
  document.querySelectorAll(".overlay").forEach(o => o.classList.add("hidden"));
}

// --- Event Wiring ---
document.getElementById("brand-link").addEventListener("click", e => {
  e.preventDefault();
  switchView("map");
});

document.querySelectorAll(".nav-link").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.getElementById("btn-resume").addEventListener("click", () => {
  const rec = getNextRecommendedStep();
  activeSectorId = rec.sector.id;
  switchView("curriculum");
  openStudyDrawer(rec.sector, rec.step, rec.idx);
});

document.getElementById("btn-theme-mode").addEventListener("click", () => {
  state.mode = state.mode === "dark" ? "light" : "dark";
  saveState();
  applyAppearance();
  renderCurrentView();
});

document.querySelectorAll(".swatch").forEach(btn => {
  btn.addEventListener("click", () => {
    state.accent = btn.dataset.setAccent;
    saveState();
    applyAppearance();
    renderCurrentView();
  });
});

document.querySelectorAll("[data-map-layout]").forEach(btn => {
  btn.addEventListener("click", () => {
    mapLayout = btn.dataset.mapLayout;
    renderSkillMap();
  });
});

document.getElementById("btn-unlock-mode").addEventListener("click", () => {
  state.unlockMode = state.unlockMode === "guided" ? "free" : "guided";
  saveState();
  showToast(state.unlockMode === "guided" ? "Guided progression enabled" : "All steps unlocked");
  renderCurrentView();
});

document.querySelectorAll("#step-filter-group [data-step-filter]").forEach(btn => {
  btn.addEventListener("click", () => {
    stepFilter = btn.dataset.stepFilter;
    renderCurriculum();
  });
});

document.getElementById("btn-sector-flashcards").addEventListener("click", () => {
  flashcardSector = activeSectorId;
  flashcardOnlyDue = false;
  reviewTab = "flashcards";
  currentFlashcard = null;
  switchView("review");
});

document.querySelectorAll("[data-review-tab]").forEach(btn => {
  btn.addEventListener("click", () => {
    reviewTab = btn.dataset.reviewTab;
    renderReviewView();
  });
});

document.querySelectorAll("#tools-tabs [data-tool-tab]").forEach(btn => {
  btn.addEventListener("click", () => {
    activeToolTab = btn.dataset.toolTab;
    renderToolsView();
  });
});

document.getElementById("btn-bookmark-step").addEventListener("click", () => {
  if (!openDrawerStep) return;
  const id = openDrawerStep.step.id;
  if (state.bookmarks[id]) {
    delete state.bookmarks[id];
    showToast("Bookmark removed");
  } else {
    state.bookmarks[id] = true;
    showToast("Step bookmarked");
  }
  saveState();
  updateBookmarkButton();
  renderCurrentView();
});

document.getElementById("btn-start-practice").addEventListener("click", () => {
  if (!openDrawerStep) return;
  startExam(openDrawerStep.sector, openDrawerStep.step, openDrawerStep.idx, "practice");
});

document.getElementById("btn-start-exam").addEventListener("click", () => {
  if (!openDrawerStep) return;
  startExam(openDrawerStep.sector, openDrawerStep.step, openDrawerStep.idx, "mastery");
});

document.getElementById("btn-toggle-timer").addEventListener("click", () => {
  examTimerEnabled = !examTimerEnabled;
  if (examTimerEnabled && examSession && !examSession.submitted) {
    stopExamTimer();
    examTimerInterval = setInterval(() => {
      if (!examSession || examSession.submitted) return stopExamTimer();
      examSession.remainingSec--;
      updateTimerUi();
      if (examSession.remainingSec <= 0) submitExam(true);
    }, 1000);
  } else {
    stopExamTimer();
  }
  updateTimerUi();
});

document.querySelectorAll("[data-close-overlay]").forEach(btn => {
  btn.addEventListener("click", () => closeOverlay(btn.dataset.closeOverlay));
});

document.querySelectorAll(".overlay").forEach(ov => {
  ov.addEventListener("click", e => {
    if (e.target === ov) closeOverlay(ov.id);
  });
});

document.getElementById("btn-open-palette").addEventListener("click", openPalette);
document.getElementById("palette-input").addEventListener("input", () => {
  paletteIndex = 0;
  renderPaletteResults();
});

// Backup / Export / Import / Safe Two-Click Reset
document.getElementById("btn-export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cybergrid-backup-${todayKey()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("JSON backup exported");
});

document.getElementById("btn-export-md").addEventListener("click", () => {
  const g = getGlobalStats();
  const lines = [
    `# CyberGrid Mastery Summary (${todayKey()})`,
    "",
    `- Steps mastered: ${g.stepsPassed}/${g.stepsTotal} (${g.stepPct}%)`,
    `- Videos completed: ${g.vidsDone}/${g.vidsTotal} (${g.vidPct}%)`,
    `- Active streak: ${getStreakDays()} day(s)`,
    "",
    "## Sectors"
  ];
  SECTORS.forEach(sec => {
    const st = getSectorStats(sec);
    lines.push(`\n### ${sec.code}. ${sec.title} — ${st.stepsPassed}/${st.stepsTotal} (${st.stepPct}%)`);
    sec.steps.forEach(step => {
      const p = state.passedSteps[step.id];
      lines.push(`- [${p ? "x" : " "}] ${step.title}${p ? ` (Best: ${p.bestScore}%)` : ""}`);
    });
  });
  const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cybergrid-summary-${todayKey()}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Summary exported");
});

document.getElementById("input-import").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state = migratePayload(JSON.parse(reader.result));
      saveState();
      applyAppearance();
      renderCurrentView();
      showToast("Backup restored successfully");
    } catch {
      showToast("Invalid JSON backup file");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

let resetConfirmTimer = null;
const resetBtn = document.getElementById("btn-reset");
resetBtn.addEventListener("click", () => {
  if (resetConfirmTimer) {
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
    resetBtn.textContent = "Reset data";
    state = defaultState();
    saveState();
    applyAppearance();
    renderCurrentView();
    showToast("Workspace reset");
    return;
  }
  resetBtn.textContent = "Confirm reset";
  resetConfirmTimer = setTimeout(() => {
    resetConfirmTimer = null;
    resetBtn.textContent = "Reset data";
  }, 4000);
});

// Global Keyboard Shortcuts
window.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    const pal = document.getElementById("palette-overlay");
    if (pal.classList.contains("hidden")) openPalette();
    else closeOverlay("palette-overlay");
    return;
  }

  if (e.key === "Escape") {
    closeAllOverlays();
    return;
  }

  const paletteOpen = !document.getElementById("palette-overlay").classList.contains("hidden");
  if (paletteOpen) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      paletteIndex = Math.min(paletteItems.length - 1, paletteIndex + 1);
      renderPaletteResults();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      paletteIndex = Math.max(0, paletteIndex - 1);
      renderPaletteResults();
    } else if (e.key === "Enter" && paletteItems[paletteIndex]) {
      e.preventDefault();
      const it = paletteItems[paletteIndex];
      closeOverlay("palette-overlay");
      it.action();
    }
    return;
  }

  const examOpen = !document.getElementById("exam-overlay").classList.contains("hidden");
  if (examOpen && examSession && !examSession.submitted) {
    if (["1", "2", "3", "4"].includes(e.key)) {
      const idx = Number(e.key) - 1;
      const q = examSession.questions[examSession.currentIdx];
      if (idx < q.opts.length) {
        examSession.answers[examSession.currentIdx] = idx;
        if (examSession.mode === "practice" || examSession.mode === "adaptive") {
          examSession.revealed.add(examSession.currentIdx);
        }
        renderExam();
      }
    } else if (e.key === "ArrowRight" && examSession.currentIdx < examSession.questions.length - 1) {
      examSession.currentIdx++;
      renderExam();
    } else if (e.key === "ArrowLeft" && examSession.currentIdx > 0) {
      examSession.currentIdx--;
      renderExam();
    }
    return;
  }

  const tag = (document.activeElement?.tagName || "").toLowerCase();
  if (currentView === "review" && reviewTab === "flashcards" && currentFlashcard && !["input", "textarea", "select"].includes(tag)) {
    if (e.code === "Space") {
      e.preventDefault();
      flashcardFlipped = !flashcardFlipped;
      renderFlashcardsPanel(document.getElementById("review-flashcards-panel"));
    } else if (flashcardFlipped && ["1", "2", "3", "4"].includes(e.key)) {
      const map = { "1": 0, "2": 1, "3": 3, "4": 7 };
      rateCurrentFlashcard(map[e.key]);
    }
  }
});

// Boot
applyAppearance();
renderCurrentView();