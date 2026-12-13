(() => {
  const data = window.IELTS_SPEAKING_ROADMAP;
  if (!data?.phases) return;

  const storageKey = "ielts-speaking-roadmap-done";
  const loadDone = () => {
    try {
      return new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
    } catch (_) {
      return new Set();
    }
  };
  const saveDone = (set) => localStorage.setItem(storageKey, JSON.stringify([...set]));

  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const shortLabel = (label, max = 42) => {
    const t = String(label || "").trim();
    if (t.length <= max) return t;
    return `${t.slice(0, max - 1)}…`;
  };

  const ICON = {
    check: `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    play: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`,
    book: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  };

  const root = document.getElementById("ieltsRoadmapRoot");
  const progressEl = document.getElementById("ieltsRoadmapProgress");
  if (!root) return;

  const done = loadDone();
  const phase1 = data.phases.find((p) => p.id === "phase-1") || data.phases[0];
  const total = phase1?.nodes?.length || 0;
  const nodes = phase1?.nodes || [];

  const refreshProgress = () => {
    const doneCount = nodes.filter((n) => done.has(`p1-${n.n}`)).length;
    if (!progressEl) return;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    progressEl.innerHTML = `<strong>${doneCount}/${total}</strong> mốc GĐ1 · ${pct}%`;
    progressEl.style.setProperty("--pct", `${pct}%`);
  };
  refreshProgress();

  const firstTodoN = nodes.find((n) => !done.has(`p1-${n.n}`))?.n;

  const phaseNav = data.phases
    .map((p, i) => {
      const locked = p.status === "locked";
      const active = p.status === "active";
      const cls = [
        "ielts-phase-pill",
        active ? "is-active" : "",
        locked ? "is-locked" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<button type="button" class="${cls}" data-phase="${esc(p.id)}" ${locked ? "disabled" : ""}>
        <span class="ielts-phase-pill__num">GĐ${i + 1}</span>
        <span class="ielts-phase-pill__band">${esc(p.band)}</span>
      </button>`;
    })
    .join("");

  const renderNode = (node, side) => {
    const key = `p1-${node.n}`;
    const isDone = done.has(key);
    const isCurrent = !isDone && node.n === firstTodoN;
    const kindClass = node.kind === "pronunciation" ? "is-pron" : "is-topic";
    const stateClass = isDone ? "is-done" : isCurrent ? "is-current" : "is-todo";
    const icon = isDone ? ICON.check : node.kind === "pronunciation" ? ICON.play : ICON.book;
    const rel = node.external ? ' target="_blank" rel="noopener noreferrer"' : "";
    const tip = esc(node.title || node.label);

    return `<div class="ielts-path-row ielts-path-row--${side}">
      <a class="ielts-path-node ${kindClass} ${stateClass}" href="${esc(node.href)}"${rel}
         data-node-key="${esc(key)}" title="${tip}">
        <span class="ielts-path-node__icon">${icon}</span>
        <span class="ielts-path-node__meta">
          <span class="ielts-path-node__n">Lesson ${node.n}</span>
          <span class="ielts-path-node__label">${esc(shortLabel(node.label))}</span>
        </span>
      </a>
    </div>`;
  };

  const chunks = [];
  chunks.push(`<div class="ielts-path-start">START</div>`);
  chunks.push(`<div class="ielts-path-section">
    <span>Phát âm cơ bản</span>
    <small>Lesson 1–27 · playlist Thắng Phạm</small>
  </div>`);

  nodes.forEach((node, i) => {
    if (node.n === 28) {
      chunks.push(`<div class="ielts-path-section">
        <span>Part 1 topics</span>
        <small>Lesson 28–29 trên site · các mốc sau → DOL</small>
      </div>`);
    }
    const side = i % 2 === 0 ? "left" : "right";
    chunks.push(renderNode(node, side));
  });

  const lockedPhases = data.phases
    .filter((p) => p.status === "locked")
    .map((p, idx) => {
      const num = data.phases.findIndex((x) => x.id === p.id) + 1;
      return `<div class="ielts-path-row ielts-path-row--${idx % 2 === 0 ? "left" : "right"}">
        <div class="ielts-path-node is-locked" title="Sẽ mở sau khi hoàn thiện Giai đoạn 1">
          <span class="ielts-path-node__icon">${ICON.lock}</span>
          <span class="ielts-path-node__meta">
            <span class="ielts-path-node__n">Giai đoạn ${num}</span>
            <span class="ielts-path-node__label">${esc(p.band)} · sắp mở</span>
          </span>
        </div>
      </div>`;
    })
    .join("");

  root.innerHTML = `
    <div class="ielts-phase-nav">${phaseNav}</div>
    <div class="ielts-phase-card is-active" id="phase-1">
      <h2>${esc(phase1.title)}</h2>
      <p class="ielts-phase-card__desc">
        Tập trung GĐ1 trước: 27 bài phát âm (YouTube) → các topic Part 1.
        Đã soạn trên blog: Lesson 28 <strong>Accommodation</strong>, Lesson 29 <strong>Books &amp; Reading Habits</strong>
        (kéo xuống dưới phần Part 1 topics). Các mốc khác mở sample DOL.
        Click mốc để đánh dấu xong (lưu trên máy).
      </p>
      <p class="ielts-muted" style="margin:0 0 1rem;font-size:0.85rem;">
        Playlist phát âm:
        <a href="${esc(data.playlist)}" target="_blank" rel="noopener noreferrer">mở trên YouTube</a>
      </p>
      <div class="ielts-path">
        <div class="ielts-path__line" aria-hidden="true"></div>
        ${chunks.join("")}
        ${lockedPhases}
      </div>
    </div>
  `;

  root.addEventListener("click", (e) => {
    const node = e.target.closest("a.ielts-path-node[data-node-key]");
    if (!node) return;
    const key = node.dataset.nodeKey;
    // mark done when opening (don't block navigation)
    done.add(key);
    saveDone(done);
    node.classList.remove("is-todo", "is-current");
    node.classList.add("is-done");
    node.querySelector(".ielts-path-node__icon").innerHTML = ICON.check;
    refreshProgress();
    const m = String(key).match(/^p1-(\d+)$/);
    if (m && window.IeltsAuth?.isLoggedIn?.()) {
      window.IeltsAuth.saveProgress(Number(m[1]), "Done").catch(() => {});
    }
  });

  window.addEventListener("ielts-auth-synced", () => {
    const next = loadDone();
    done.clear();
    next.forEach((k) => done.add(k));
    refreshProgress();
    root.querySelectorAll("a.ielts-path-node[data-node-key]").forEach((el) => {
      const key = el.dataset.nodeKey;
      if (!done.has(key)) return;
      el.classList.remove("is-todo", "is-current");
      el.classList.add("is-done");
      const icon = el.querySelector(".ielts-path-node__icon");
      if (icon) icon.innerHTML = ICON.check;
    });
  });
})();
