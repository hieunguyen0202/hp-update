(() => {
  const lesson = window.IELTS_LESSON;
  if (!lesson) return;

  const storageKey = (part, id) => `ielts:${lesson.meta.slug}:${part}:${id}`;
  const TAKE_LIMIT = 3;
  const UK_VOICE = "en-GB-SoniaNeural";
  const US_VOICE = "en-US-AriaNeural";
  const takesCache = new Map(); // qid -> [{ id, at, mime, blob, url }]
  let takesDbPromise = null;
  let ukAudio = null;
  let ukAudioUrl = "";
  let ukGuideOn = false;
  let usGuideOn = false;
  const ukTtsCache = new Map();
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mediaRecSupported = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  const webSpeechSupported = Boolean(SpeechRecognition);

  let sttMode = "unknown"; // whisper | webspeech | none
  let sttProvider = null;
  let activeSession = null; // { kind, btn, field, ... }

  /** Same-origin locally; optional Cloudflare Worker URL; TEMP browser Groq key */
  const sttBase = () => String(window.IELTS_STT_BASE || "").replace(/\/$/, "");
  const sttUrl = (path) => `${sttBase()}${path}`;
  const browserGroqKey = () => {
    if (window.IELTS_STT_INSECURE_BROWSER_KEY === false) return "";
    return String(window.IELTS_GROQ_API_KEY || "").trim();
  };

  const copyText = async (text, btn) => {
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const old = btn.textContent;
        btn.textContent = "Đã copy ✓";
        setTimeout(() => {
          btn.textContent = old;
        }, 1400);
      }
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      if (btn) btn.textContent = "Đã copy ✓";
    }
  };

  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const TYPE_LABEL = {
    grammar: "Ngữ pháp",
    syntax: "Cú pháp",
    structure: "Cấu trúc",
    vocab: "Từ vựng",
  };

  const annotateWithFixes = (transcript, fixes) => {
    let html = esc(transcript);
    const list = (fixes || [])
      .filter((f) => f?.wrong && f?.correct)
      .slice()
      .sort((a, b) => String(b.wrong).length - String(a.wrong).length);
    for (const f of list) {
      const needle = esc(f.wrong);
      const idx = html.indexOf(needle);
      if (idx < 0) continue;
      const type = TYPE_LABEL[f.type] ? f.type : "grammar";
      const repl =
        `<mark class="ielts-fix-wrong ielts-fix--${type}" title="${esc(TYPE_LABEL[type] || type)}">${needle}</mark>` +
        `<span class="ielts-fix-arrow" aria-hidden="true"> → </span>` +
        `<span class="ielts-fix-ok">${esc(f.correct)}</span>`;
      html = html.slice(0, idx) + repl + html.slice(idx + needle.length);
    }
    return html;
  };

  const renderScorePanel = (panel, data, transcript) => {
    if (!panel) return;
    const fixes = data?.fixes || [];
    const scores = data?.scores || {};
    const scoreBits = ["fluency", "vocab", "grammar", "structure"]
      .filter((k) => scores[k] != null)
      .map((k) => `${k}: ${esc(scores[k])}/5`)
      .join(" · ");
    const fixList = fixes
      .map((f) => {
        const label = TYPE_LABEL[f.type] || f.type || "Lỗi";
        return `<li>
          <span class="ielts-fix-tag ielts-fix--${esc(f.type || "grammar")}">${esc(label)}</span>
          <mark class="ielts-fix-wrong">${esc(f.wrong)}</mark>
          <span class="ielts-fix-arrow">→</span>
          <span class="ielts-fix-ok">${esc(f.correct)}</span>
          ${f.noteVi ? `<div class="ielts-fix-note">${esc(f.noteVi)}</div>` : ""}
        </li>`;
      })
      .join("");

    panel.hidden = false;
    panel.innerHTML = `
      <div class="ielts-score-head">
        <strong>Kết quả chấm${data?.bandEstimate ? ` · ~band ${esc(data.bandEstimate)}` : ""}</strong>
        ${data?.model ? `<span class="ielts-muted"> · ${esc(data.model)}</span>` : ""}
      </div>
      ${data?.summaryVi ? `<p class="ielts-score-summary">${esc(data.summaryVi)}</p>` : ""}
      ${scoreBits ? `<p class="ielts-score-metrics ielts-muted">${scoreBits}</p>` : ""}
      <div class="ielts-score-annotated">
        <div class="ielts-score-label">Transcript (highlight lỗi → sửa)</div>
        <div class="ielts-score-body">${annotateWithFixes(transcript, fixes) || esc(transcript)}</div>
      </div>
      ${
        fixList
          ? `<ol class="ielts-fix-list">${fixList}</ol>`
          : `<p class="ielts-muted">Không thấy lỗi lớn — ổn để luyện tiếp.</p>`
      }
      ${
        data?.improvedEn
          ? `<div class="ielts-score-improved"><div class="ielts-score-label">Bản cải thiện (giữ ý bạn)</div><p>${esc(data.improvedEn)}</p></div>`
          : ""
      }
      ${
        (data?.strengthsVi || []).length
          ? `<div class="ielts-score-label">Điểm mạnh</div><ul>${data.strengthsVi.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
          : ""
      }
      ${
        (data?.improvementsVi || []).length
          ? `<div class="ielts-score-label">Cải thiện</div><ul>${data.improvementsVi.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
          : ""
      }
    `;
  };

  const callScoreApi = async (payload) => {
    const res = await fetch(sttUrl("/api/score"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      const err = new Error(data?.error || `Score failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  };

  const persistScoreIfLoggedIn = async (scope, transcript, data) => {
    if (!window.IeltsAuth?.isLoggedIn?.()) return;
    const slug = lesson?.meta?.slug;
    if (!slug) return;
    try {
      await window.IeltsAuth.saveScore({
        lesson_slug: slug,
        scope,
        band: data.bandEstimate || "",
        transcript,
        result: {
          bandEstimate: data.bandEstimate,
          summaryVi: data.summaryVi,
          scores: data.scores,
          fixes: data.fixes,
          strengthsVi: data.strengthsVi,
          improvementsVi: data.improvementsVi,
          improvedEn: data.improvedEn,
          model: data.model,
          provider: data.provider,
        },
      });
    } catch (err) {
      console.warn("[ielts-persist-score]", err);
    }
  };

  const persistRecordingIfLoggedIn = async (field, blob) => {
    if (!window.IeltsAuth?.isLoggedIn?.() || !blob) return;
    const slug = lesson?.meta?.slug || "roadmap";
    const fieldKey =
      field?.id ||
      field?.dataset?.field ||
      field?.getAttribute?.("data-quiz") ||
      `mic-${Math.random().toString(36).slice(2, 8)}`;
    try {
      const audioBase64 = await blobToBase64(blob);
      await window.IeltsAuth.saveRecording({
        lesson_slug: slug,
        field_key: String(fieldKey),
        mime: blob.type || "audio/webm",
        audioBase64,
      });
    } catch (err) {
      console.warn("[ielts-persist-audio]", err?.message || err);
    }
  };

  const withScoreBusy = async (btn, work) => {
    const old = btn.textContent;
    btn.disabled = true;
    btn.classList.add("is-busy");
    btn.textContent = "Đang chấm…";
    try {
      await work();
    } finally {
      btn.disabled = false;
      btn.classList.remove("is-busy");
      btn.textContent = old;
    }
  };

  const MIC_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;
  const PLAY_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;

  const revokeWrapAudio = (wrap) => {
    if (!wrap) return;
    try {
      wrap._ieltsAudioEl?.pause?.();
    } catch (_) {}
    wrap._ieltsAudioEl = null;
    if (wrap._ieltsAudioUrl) {
      try {
        URL.revokeObjectURL(wrap._ieltsAudioUrl);
      } catch (_) {}
      wrap._ieltsAudioUrl = "";
    }
    const playBtn = wrap.querySelector(".ielts-play-btn");
    if (playBtn) {
      playBtn.disabled = true;
      playBtn.classList.remove("is-playing");
      playBtn.classList.add("is-empty");
      playBtn.title = "Chưa có bản ghi — thu mic trước rồi nghe lại";
    }
  };

  const openTakesDb = () => {
    if (takesDbPromise) return takesDbPromise;
    takesDbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open("ielts-speaking-takes", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("takes")) db.createObjectStore("takes");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return takesDbPromise;
  };

  const idbGetTakes = async (qid) => {
    try {
      const db = await openTakesDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("takes", "readonly");
        const req = tx.objectStore("takes").get(`${lesson.meta.slug}:${qid}`);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return [];
    }
  };

  const idbPutTakes = async (qid, rows) => {
    try {
      const db = await openTakesDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction("takes", "readwrite");
        tx.objectStore("takes").put(
          rows.map((r) => ({ id: r.id, at: r.at, mime: r.mime, blob: r.blob })),
          `${lesson.meta.slug}:${qid}`
        );
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn("[ielts-takes]", err);
    }
  };

  const revokeTakeUrls = (rows) => {
    (rows || []).forEach((r) => {
      if (!r?.url) return;
      try {
        URL.revokeObjectURL(r.url);
      } catch (_) {}
    });
  };

  const hydrateTakeRows = (rows) =>
    (rows || [])
      .filter((r) => r?.blob)
      .slice(-TAKE_LIMIT)
      .map((r) => ({
        id: r.id || `t-${r.at || Date.now()}`,
        at: r.at || Date.now(),
        mime: r.mime || r.blob.type || "audio/webm",
        blob: r.blob,
        url: URL.createObjectURL(r.blob),
      }));

  const playUrlOnWrap = async (wrap, url, playBtn) => {
    if (!wrap || !url) return;
    if (wrap._ieltsAudioEl && !wrap._ieltsAudioEl.paused && wrap._ieltsAudioUrl === url) {
      wrap._ieltsAudioEl.pause();
      wrap._ieltsAudioEl.currentTime = 0;
      playBtn?.classList.remove("is-playing");
      return;
    }
    try {
      wrap._ieltsAudioEl?.pause?.();
    } catch (_) {}
    wrap._ieltsAudioUrl = url;
    const audio = new Audio(url);
    wrap._ieltsAudioEl = audio;
    playBtn?.classList.add("is-playing");
    audio.onended = () => playBtn?.classList.remove("is-playing");
    audio.onerror = () => playBtn?.classList.remove("is-playing");
    try {
      await audio.play();
    } catch (_) {
      playBtn?.classList.remove("is-playing");
    }
  };

  const renderTakeList = (qid) => {
    const box = document.querySelector(`[data-ex-takes="${qid}"]`);
    if (!box) return;
    const takes = takesCache.get(qid) || [];
    const slots = Array.from({ length: TAKE_LIMIT }, (_, i) => {
      const take = takes[i];
      if (!take) {
        return `<button type="button" class="ielts-take-btn is-empty" disabled>Lần ${i + 1}</button>`;
      }
      return `<span class="ielts-take-chip">
        <button type="button" class="ielts-take-btn" data-take-play="${esc(qid)}" data-take-idx="${i}">Lần ${i + 1} ▶</button>
        <button type="button" class="ielts-take-del" data-take-del="${esc(qid)}" data-take-idx="${i}" aria-label="Xóa lần ${i + 1}">×</button>
      </span>`;
    }).join("");
    const note =
      takes.length >= TAKE_LIMIT
        ? "Đã đủ 3 bản — lần thu tiếp theo sẽ thay bản cũ nhất."
        : `Đã lưu ${takes.length}/3 bản. Thu thêm để so sánh.`;
    box.innerHTML = `<div class="ielts-take-row">${slots}</div><p class="ielts-muted ielts-take-note">${note}</p>`;
  };

  const loadExampleTakes = async (qid) => {
    const rows = hydrateTakeRows(await idbGetTakes(qid));
    revokeTakeUrls(takesCache.get(qid));
    takesCache.set(qid, rows);
    renderTakeList(qid);
    const field = document.querySelector(`textarea[data-ex-practice="${qid}"]`);
    const wrap = field?.closest?.(".ielts-mic-wrap");
    const latest = rows[rows.length - 1];
    if (wrap && latest) {
      wrap._ieltsAudioUrl = latest.url;
      const playBtn = wrap.querySelector(".ielts-play-btn");
      if (playBtn) {
        playBtn.disabled = false;
        playBtn.classList.remove("is-empty");
        playBtn.title = "Nghe lại bản ghi mới nhất";
      }
    }
  };

  const appendExampleTake = async (field, blob) => {
    const qid = field?.dataset?.exPractice;
    if (!qid || !blob) return;
    const prev = takesCache.get(qid) || [];
    let next = prev.slice();
    if (next.length >= TAKE_LIMIT) {
      const dropped = next.shift();
      if (dropped?.url) {
        try {
          URL.revokeObjectURL(dropped.url);
        } catch (_) {}
      }
    }
    next.push({
      id: `t-${Date.now()}`,
      at: Date.now(),
      mime: blob.type || "audio/webm",
      blob,
      url: URL.createObjectURL(blob),
    });
    takesCache.set(qid, next);
    await idbPutTakes(qid, next);
    renderTakeList(qid);
    const wrap = field.closest?.(".ielts-mic-wrap");
    if (wrap) {
      wrap._ieltsAudioUrl = next[next.length - 1].url;
      const playBtn = wrap.querySelector(".ielts-play-btn");
      if (playBtn) {
        playBtn.disabled = false;
        playBtn.classList.remove("is-empty");
        playBtn.title = "Nghe lại bản ghi mới nhất";
      }
    }
  };

  const deleteExampleTake = async (qid, idx) => {
    const takes = (takesCache.get(qid) || []).slice();
    const gone = takes.splice(idx, 1)[0];
    if (gone?.url) {
      try {
        URL.revokeObjectURL(gone.url);
      } catch (_) {}
    }
    takesCache.set(qid, takes);
    await idbPutTakes(qid, takes);
    renderTakeList(qid);
    const field = document.querySelector(`textarea[data-ex-practice="${qid}"]`);
    const wrap = field?.closest?.(".ielts-mic-wrap");
    const latest = takes[takes.length - 1];
    if (wrap) {
      wrap._ieltsAudioUrl = latest?.url || "";
      const playBtn = wrap.querySelector(".ielts-play-btn");
      if (playBtn) {
        playBtn.disabled = !latest;
        playBtn.classList.toggle("is-empty", !latest);
      }
    }
  };

  const stopUkAudio = () => {
    try {
      ukAudio?.pause?.();
    } catch (_) {}
    ukAudio = null;
    try {
      window.speechSynthesis?.cancel?.();
    } catch (_) {}
  };

  const speakAccentBrowser = (text, slow, accent) =>
    new Promise((resolve) => {
      if (!window.speechSynthesis) {
        resolve(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      const isUs = accent === "us";
      u.lang = isUs ? "en-US" : "en-GB";
      u.rate = slow ? 0.78 : 0.95;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const match = voices.find((v) =>
        isUs
          ? /en-US|en_US|US English|American/i.test(`${v.lang} ${v.name}`)
          : /en-GB|en_GB|UK English|British/i.test(`${v.lang} ${v.name}`)
      );
      if (match) u.voice = match;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      window.speechSynthesis.speak(u);
    });

  const speakAccent = async (text, { slow, accent } = {}) => {
    const clean = String(text || "").trim();
    if (!clean) return;
    const isUs = accent === "us";
    stopUkAudio();
    const rate = slow ? "-25%" : "+0%";
    const voice = isUs ? US_VOICE : UK_VOICE;
    const cacheKey = `${voice}|${rate}|${clean}`;
    try {
      let url = ukTtsCache.get(cacheKey);
      if (!url) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, voice, rate }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok || !data.audio) throw new Error(data?.error || "TTS failed");
        const bin = Uint8Array.from(atob(data.audio), (c) => c.charCodeAt(0));
        url = URL.createObjectURL(new Blob([bin], { type: data.mime || "audio/mpeg" }));
        ukTtsCache.set(cacheKey, url);
      }
      ukAudioUrl = url;
      ukAudio = new Audio(url);
      await ukAudio.play();
    } catch (err) {
      console.warn(isUs ? "[ielts-us-tts]" : "[ielts-uk-tts]", err);
      await speakAccentBrowser(clean, slow, isUs ? "us" : "uk");
    }
  };

  const speakUk = (text, opts) => speakAccent(text, { ...opts, accent: "uk" });
  const speakUs = (text, opts) => speakAccent(text, { ...opts, accent: "us" });

  const wordAroundMark = (el) => {
    let before = "";
    let after = "";
    let n = el.previousSibling;
    while (n && n.nodeType === 3) {
      const m = String(n.textContent || "").match(/[A-Za-z']+$/);
      if (!m) break;
      before = m[0] + before;
      if (m[0].length < String(n.textContent || "").length) break;
      n = n.previousSibling;
    }
    n = el.nextSibling;
    while (n && n.nodeType === 3) {
      const m = String(n.textContent || "").match(/^[A-Za-z']+/);
      if (!m) break;
      after += m[0];
      if (m[0].length < String(n.textContent || "").length) break;
      n = n.nextSibling;
    }
    return `${before}${el.textContent || ""}${after}`.trim();
  };

  const setUkGuide = (on) => {
    ukGuideOn = Boolean(on);
    document.getElementById("ieltsStep1Body")?.classList.toggle("is-uk-guide", ukGuideOn);
    const btn = document.getElementById("btnUkGuide");
    if (btn) {
      btn.classList.toggle("primary", ukGuideOn);
      btn.setAttribute("aria-pressed", ukGuideOn ? "true" : "false");
      btn.textContent = ukGuideOn ? "Đang bật hướng dẫn UK" : "Hướng dẫn phát âm UK";
    }
  };

  const findSample = (qid) => (lesson.sampleAnswers || []).find((s) => s.qid === qid);

  const renderTips = (tips) =>
    (tips || []).map((t) => `<li>${esc(t)}</li>`).join("");

  const refreshExampleGuides = () => {
    const samples = lesson.sampleAnswers || [];
    document.querySelectorAll(".ielts-ex-card").forEach((card, i) => {
      const qid = card.dataset.qid;
      const sample = samples.find((s) => s.qid === qid) || samples[i] || {};
      const marked = card.querySelector(".ielts-ex-marked");
      const tips = card.querySelector(".ielts-ex-tips");
      const src = usGuideOn ? sample.markedUs || sample.marked || sample.plain || "" : sample.marked || sample.plain || "";
      if (marked) marked.innerHTML = renderAnnotatedAnswer(src);
      if (tips) tips.innerHTML = renderTips(usGuideOn ? sample.tipsUs || sample.tipsVi : sample.tipsVi);
    });
    const panel = document.getElementById("ieltsUsPanel");
    if (panel) panel.hidden = !usGuideOn;
  };

  const setUsGuide = (on) => {
    usGuideOn = Boolean(on);
    document.getElementById("ieltsStep1Body")?.classList.toggle("is-us-guide", usGuideOn);
    const btn = document.getElementById("btnUsGuide");
    if (btn) {
      btn.classList.toggle("primary", usGuideOn);
      btn.setAttribute("aria-pressed", usGuideOn ? "true" : "false");
      btn.textContent = usGuideOn ? "Đang bật hướng dẫn US" : "Hướng dẫn phát âm US";
    }
    refreshExampleGuides();
  };

  const saveWrapRecording = (field, blob) => {
    const wrap = field?.closest?.(".ielts-mic-wrap");
    if (!wrap || !blob) return;
    if (field?.dataset?.keepTakes === "1") {
      appendExampleTake(field, blob);
      return;
    }
    revokeWrapAudio(wrap);
    wrap._ieltsAudioUrl = URL.createObjectURL(blob);
    const playBtn = wrap.querySelector(".ielts-play-btn");
    if (playBtn) {
      playBtn.disabled = false;
      playBtn.classList.remove("is-empty");
      playBtn.title = "Nghe lại bản ghi vừa thu (tạm trên máy, không lưu server)";
    }
  };

  const pickMime = () => {
    const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    for (const t of types) {
      if (window.MediaRecorder?.isTypeSupported?.(t)) return t;
    }
    return "";
  };

  const blobToBase64 = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const s = String(reader.result || "");
        resolve(s.includes(",") ? s.split(",")[1] : s);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const appendSpeech = (field, spoken) => {
    const chunk = String(spoken || "").trim();
    if (!chunk) return;
    const cur = field.value.trim();
    field.value = cur ? `${cur} ${chunk}` : chunk;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const setBtnIdle = (btn) => {
    if (!btn) return;
    btn.classList.remove("is-listening", "is-busy");
    btn.setAttribute("aria-pressed", "false");
    btn.disabled = false;
    const modeLabel =
      sttMode === "whisper"
        ? `Whisper (${sttProvider || "api"}) — dễ chịu với accent`
        : "Web Speech fallback — Chrome/Edge";
    btn.title = `Nhấn để thu âm → chuyển chữ (${modeLabel}). Nhấn lại để dừng.`;
  };

  const clearSessionUi = () => {
    if (activeSession?.btn) setBtnIdle(activeSession.btn);
    activeSession = null;
  };

  const stopActive = async () => {
    const session = activeSession;
    if (!session) return;
    if (session.kind === "whisper") {
      session.stopping = true;
      try {
        session.recorder?.state !== "inactive" && session.recorder.stop();
      } catch (_) {}
      try {
        session.stream?.getTracks?.().forEach((t) => t.stop());
      } catch (_) {}
      // onstop handles transcribe
      return;
    }
    if (session.kind === "webspeech") {
      try {
        session.rec.onend = null;
        session.rec.stop();
      } catch (_) {}
      clearSessionUi();
    }
  };

  /** TEMP: call Groq Whisper from the browser (key visible in DevTools). */
  const transcribeBrowserGroq = async (blob) => {
    const key = browserGroqKey();
    if (!key) throw new Error("Missing IELTS_GROQ_API_KEY");
    const form = new FormData();
    const mime = blob.type || "audio/webm";
    const ext = mime.includes("mp4") || mime.includes("m4a")
      ? "m4a"
      : mime.includes("ogg")
        ? "ogg"
        : mime.includes("wav")
          ? "wav"
          : "webm";
    form.append("file", blob, `speech.${ext}`);
    form.append("model", "whisper-large-v3-turbo");
    form.append("language", "en");
    form.append("response_format", "json");

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `Groq STT ${res.status}`;
      throw new Error(msg);
    }
    return String(data?.text || "").trim();
  };

  const transcribeWhisper = async (blob) => {
    // 1) TEMP insecure: browser → Groq (Pages quick test)
    if (browserGroqKey()) return transcribeBrowserGroq(blob);

    // 2) Proxy: Cloudflare Worker or local Node /api/stt
    const b64 = await blobToBase64(blob);
    const res = await fetch(sttUrl("/api/stt"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        audio: b64,
        mime: blob.type || "audio/webm",
        language: "en",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) throw new Error(data?.error || "STT failed");
    return String(data.text || "").trim();
  };

  const startWhisperRecord = async (field, btn) => {
    await stopActive();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = pickMime();
    const recorder = mime
      ? new MediaRecorder(stream, { mimeType: mime })
      : new MediaRecorder(stream);
    const chunks = [];
    const session = { kind: "whisper", field, btn, recorder, stream, chunks, stopping: false };
    activeSession = session;

    recorder.ondataavailable = (e) => {
      if (e.data?.size) chunks.push(e.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      btn.classList.remove("is-listening");
      btn.classList.add("is-busy");
      btn.title = "Đang chuyển chữ (Whisper)…";
      btn.disabled = true;
      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 800) throw new Error("Audio quá ngắn — nói lâu hơn một chút");
        // Local preview + optional Sheets/R2 persist when logged in
        saveWrapRecording(field, blob);
        persistRecordingIfLoggedIn(field, blob);
        try {
          const text = await transcribeWhisper(blob);
          if (text) appendSpeech(field, text);
          else btn.title = "Đã lưu bản ghi — chưa nhận được chữ, bấm ▶ để nghe lại";
        } catch (sttErr) {
          console.warn("[ielts-stt]", sttErr);
          btn.title = "Đã lưu bản ghi — chuyển chữ thất bại, bấm ▶ để nghe lại";
        }
      } catch (err) {
        console.warn("[ielts-stt]", err);
        btn.title = err?.message || "Thu âm thất bại";
        setTimeout(() => setBtnIdle(btn), 2200);
        activeSession = null;
        return;
      }
      clearSessionUi();
    };

    btn.classList.add("is-listening");
    btn.setAttribute("aria-pressed", "true");
    btn.title = "Đang thu âm… nhấn lại để dừng (kiểu DOL)";
    recorder.start(250);
  };

  const startWebSpeech = (field, btn) => {
    stopActive();
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 3;

    const session = { kind: "webspeech", field, btn, rec };
    activeSession = session;

    rec.onresult = (ev) => {
      let piece = "";
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const alt = ev.results[i][0]?.transcript || "";
        if (ev.results[i].isFinal) piece += alt;
      }
      if (piece) appendSpeech(field, piece);
    };
    rec.onerror = () => clearSessionUi();
    rec.onend = () => {
      if (activeSession === session) clearSessionUi();
    };

    btn.classList.add("is-listening");
    btn.setAttribute("aria-pressed", "true");
    btn.title = "Đang nghe (Web Speech)… nhấn lại để dừng";
    try {
      rec.start();
    } catch (_) {
      clearSessionUi();
    }
  };

  const attachMic = (field, { tall, preferRecord, keepTakes } = {}) => {
    if (!field || field.dataset.micBound === "1") return field;
    field.dataset.micBound = "1";
    if (keepTakes) field.dataset.keepTakes = "1";
    const wrap = document.createElement("div");
    wrap.className = tall ? "ielts-mic-wrap ielts-mic-wrap--tall" : "ielts-mic-wrap";
    field.parentNode.insertBefore(wrap, field);
    wrap.appendChild(field);

    const actions = document.createElement("div");
    actions.className = "ielts-mic-actions";

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "ielts-play-btn is-empty";
    playBtn.innerHTML = PLAY_SVG;
    playBtn.disabled = true;
    playBtn.setAttribute("aria-label", "Nghe lại bản ghi");
    playBtn.title = "Chưa có bản ghi — thu mic trước rồi nghe lại";
    playBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      const url = wrap._ieltsAudioUrl;
      if (!url) return;
      // Toggle stop if already playing this clip
      if (wrap._ieltsAudioEl && !wrap._ieltsAudioEl.paused) {
        wrap._ieltsAudioEl.pause();
        wrap._ieltsAudioEl.currentTime = 0;
        playBtn.classList.remove("is-playing");
        return;
      }
      try {
        wrap._ieltsAudioEl?.pause?.();
      } catch (_) {}
      const audio = new Audio(url);
      wrap._ieltsAudioEl = audio;
      playBtn.classList.add("is-playing");
      audio.onended = () => playBtn.classList.remove("is-playing");
      audio.onerror = () => playBtn.classList.remove("is-playing");
      try {
        await audio.play();
      } catch (_) {
        playBtn.classList.remove("is-playing");
      }
    });

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ielts-mic-btn";
    btn.innerHTML = MIC_SVG;
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Thu âm");

    const canUse = mediaRecSupported || webSpeechSupported;
    if (!canUse) {
      btn.disabled = true;
      btn.title = "Trình duyệt không hỗ trợ thu âm / Speech-to-Text";
      btn.classList.add("is-unsupported");
    } else {
      setBtnIdle(btn);
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        if (activeSession?.btn === btn) {
          await stopActive();
          return;
        }
        try {
          // New take replaces previous local preview, except example multi-take slots
          if (
            !keepTakes &&
            mediaRecSupported &&
            (preferRecord || sttMode === "whisper" || !webSpeechSupported)
          ) {
            revokeWrapAudio(wrap);
          }
          if ((preferRecord || sttMode === "whisper") && mediaRecSupported) await startWhisperRecord(field, btn);
          else if (webSpeechSupported) startWebSpeech(field, btn);
          else if (mediaRecSupported) await startWhisperRecord(field, btn);
          else throw new Error("Không hỗ trợ mic");
        } catch (err) {
          console.warn("[ielts-mic]", err);
          btn.title = err?.message || "Không bật được mic";
          clearSessionUi();
        }
      });
    }
    actions.appendChild(playBtn);
    actions.appendChild(btn);
    wrap.appendChild(actions);
    return field;
  };

  const micHintHtml = () => {
    if (sttMode === "whisper" && sttProvider === "groq-browser") {
      return `<p class="ielts-mic-hint ielts-muted">Mic kiểu DOL: thu âm → <strong>Groq Whisper (TEMP key trong browser)</strong>. Key đang lộ trên site — chỉ để test; sau chuyển Cloudflare Worker. Bấm mic → nói → bấm lại để dừng.</p>`;
    }
    if (sttMode === "whisper") {
      return `<p class="ielts-mic-hint ielts-muted">Mic kiểu DOL: <strong>thu âm → Whisper</strong>. Bấm mic → nói → bấm lại để dừng. Provider: <code>${esc(sttProvider || "whisper")}</code></p>`;
    }
    if (webSpeechSupported) {
      return `<p class="ielts-mic-hint ielts-muted">Đang dùng <strong>Web Speech</strong> (hay kén accent). Pages: cần Secret <code>GROQ_API_KEY</code> + redeploy. Local: <code>GROQ_API_KEY=... npm start</code> hoặc dán key vào <code>ielts-stt-config.js</code>.</p>`;
    }
    return `<p class="ielts-mic-hint ielts-muted">Trình duyệt không hỗ trợ mic STT. Dùng Chrome/Edge.</p>`;
  };

  const refreshMicHints = () => {
    document.querySelectorAll(".ielts-mic-hint").forEach((el) => {
      el.outerHTML = micHintHtml();
    });
    document.querySelectorAll(".ielts-mic-btn:not(.is-unsupported)").forEach((btn) => {
      if (!btn.classList.contains("is-listening") && !btn.classList.contains("is-busy")) setBtnIdle(btn);
    });
  };

  // Probe: TEMP browser Groq key → else Worker/Node /api/stt/status → else Web Speech
  const probeStt = async () => {
    if (browserGroqKey()) {
      sttMode = "whisper";
      sttProvider = "groq-browser";
      refreshMicHints();
      return;
    }
    try {
      const r = await fetch(sttUrl("/api/stt/status"));
      const data = await r.json();
      if (data?.available) {
        sttMode = "whisper";
        sttProvider = data.provider || "whisper";
      } else if (webSpeechSupported) sttMode = "webspeech";
      else sttMode = "none";
    } catch (_) {
      sttMode = webSpeechSupported ? "webspeech" : "none";
    }
    refreshMicHints();
  };
  probeStt();

  /* —— Step 1 —— */
  const step1 = document.getElementById("ieltsStep1Body");
  const useExampleAnswers =
    lesson.meta?.step1 === "examples" ||
    (Array.isArray(lesson.sampleAnswers) && lesson.sampleAnswers.length > 0);

  const renderAnnotatedAnswer = (src) => {
    let html = esc(src);
    html = html.replace(
      /\{\{p:([^|}]+)\|([^|}]+)(?:\|([^}]+))?\}\}/g,
      (_, word, ipa, tip) => {
        const title = tip ? `${ipa} — ${tip}` : ipa;
        return `<span class="ielts-ann-pron" title="${esc(title)}"><span class="ielts-ann-pron__word">${word}</span><span class="ielts-ann-pron__ipa">${ipa}</span></span>`;
      }
    );
    html = html.replace(
      /\{\{k:([^}]+)\}\}/g,
      '<span class="ielts-ann-link" title="Linking — nối âm">$1</span>'
    );
    html = html.replace(
      /\{\{s:([^}]+)\}\}/g,
      '<mark class="ielts-ann-stress" title="Nhấn âm / stress">$1</mark>'
    );
    html = html.replace(
      /\{\{r\}\}/g,
      '<span class="ielts-ann-rise" title="Ngữ điệu lên ↗">↗</span>'
    );
    html = html.replace(
      /\{\{f\}\}/g,
      '<span class="ielts-ann-fall" title="Ngữ điệu xuống ↘">↘</span>'
    );
    return html.replace(/\n/g, "<br>");
  };

  const setExampleOpen = (card, open) => {
    const body = card.querySelector(".ielts-ex-body");
    const btn = card.querySelector("[data-ex-toggle]");
    if (!body || !btn) return;
    body.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "Ẩn câu trả lời" : "Hiện câu trả lời";
  };

  if (step1 && useExampleAnswers) {
    const samples = lesson.sampleAnswers || [];
    step1.innerHTML = `
      <div class="ielts-ann-legend" aria-label="Chú thích highlight">
        <span><mark class="ielts-ann-stress">STRESS</mark> nhấn âm</span>
        <span><span class="ielts-ann-pron"><span class="ielts-ann-pron__word">word</span><span class="ielts-ann-pron__ipa">/ipa/</span></span> phát âm</span>
        <span><span class="ielts-ann-rise">↗</span> ngữ điệu lên · <span class="ielts-ann-fall">↘</span> xuống</span>
      </div>
      ${micHintHtml()}
      <p class="ielts-muted ielts-uk-hint">Bật <strong>Hướng dẫn phát âm UK</strong> hoặc <strong>US</strong> rồi click từ được highlight để nghe. Mỗi câu giữ tối đa 3 bản ghi.</p>
      <div class="ielts-actions">
        <button type="button" class="ielts-btn" id="btnExShowAll">Hiện tất cả câu trả lời</button>
        <button type="button" class="ielts-btn" id="btnExHideAll">Ẩn tất cả</button>
        <button type="button" class="ielts-btn" id="btnUkGuide" aria-pressed="false">Hướng dẫn phát âm UK</button>
        <button type="button" class="ielts-btn" id="btnUsGuide" aria-pressed="false">Hướng dẫn phát âm US</button>
      </div>
      <div class="ielts-us-panel" id="ieltsUsPanel" hidden>
        <p class="ielts-score-label">Mẹo American accent</p>
        <p class="ielts-muted ielts-us-source">Theo <a href="${esc(lesson.usAccent?.sourceUrl || lesson.meta?.usAccentUrl || "https://www.youtube.com/watch?v=hssDaafb2wM")}" target="_blank" rel="noopener">${esc(lesson.usAccent?.sourceName || "Copy My American Accent")}</a> — reductions, flap T, American R, stress-timing, linking, intonation.</p>
        <ul class="ielts-ex-tips">
          ${(lesson.usAccent?.tipsVi || [])
            .map((t) => `<li>${esc(t)}</li>`)
            .join("")}
        </ul>
      </div>
      <div class="ielts-ex-list" id="ieltsExList">
        ${lesson.questions
          .map((q, i) => {
            const sample = samples.find((s) => s.qid === q.id) || samples[i] || {};
            const bodyId = `ieltsEx-${esc(q.id)}`;
            const saved = localStorage.getItem(storageKey("ex", q.id)) || "";
            const tips = (sample.tipsVi || [])
              .map((t) => `<li>${esc(t)}</li>`)
              .join("");
            return `
            <article class="ielts-ex-card" data-qid="${esc(q.id)}">
              <div class="ielts-ex-q">
                <strong>${i + 1}. ${esc(q.text)}</strong>
                <button type="button" class="ielts-btn" data-ex-toggle aria-expanded="false" aria-controls="${bodyId}">Hiện câu trả lời</button>
              </div>
              <div class="ielts-ex-body" id="${bodyId}" hidden>
                <p class="ielts-ex-marked">${renderAnnotatedAnswer(sample.marked || sample.plain || "")}</p>
                ${
                  sample.plain
                    ? `<p class="ielts-ex-plain"><span class="ielts-score-label">Bản thường</span>${esc(sample.plain)}</p>`
                    : ""
                }
                ${tips ? `<ul class="ielts-ex-tips">${tips}</ul>` : ""}
                <div class="ielts-ex-uk ielts-actions">
                  <button type="button" class="ielts-btn" data-uk-play="${esc(q.id)}">Nghe mẫu giọng UK</button>
                  <button type="button" class="ielts-btn" data-uk-slow="${esc(q.id)}">Nghe chậm UK</button>
                  <button type="button" class="ielts-btn" data-us-play="${esc(q.id)}">Nghe mẫu giọng US</button>
                  <button type="button" class="ielts-btn" data-us-slow="${esc(q.id)}">Nghe chậm US</button>
                </div>
                <div class="ielts-ex-practice ielts-fields">
                  <label>Luyện nói — lưu tối đa 3 bản ghi</label>
                  <textarea data-ex-practice="${esc(q.id)}" placeholder="Bấm mic → đọc theo highlight → bấm lại để dừng. Mỗi câu giữ 3 lần thu.">${esc(saved)}</textarea>
                  <div class="ielts-ex-takes" data-ex-takes="${esc(q.id)}"></div>
                </div>
              </div>
            </article>`;
          })
          .join("")}
      </div>`;

    const cards = () => step1.querySelectorAll(".ielts-ex-card");
    step1.querySelectorAll("textarea[data-ex-practice]").forEach((el) => {
      attachMic(el, { tall: true, preferRecord: true, keepTakes: true });
    });
    lesson.questions.forEach((q) => {
      renderTakeList(q.id);
      loadExampleTakes(q.id);
    });
    step1.addEventListener("input", (e) => {
      const field = e.target.closest("textarea[data-ex-practice]");
      if (!field) return;
      localStorage.setItem(storageKey("ex", field.dataset.exPractice), field.value);
    });
    step1.addEventListener("click", (e) => {
      const toggle = e.target.closest("[data-ex-toggle]");
      if (toggle) {
        const card = toggle.closest(".ielts-ex-card");
        const body = card?.querySelector(".ielts-ex-body");
        setExampleOpen(card, Boolean(body?.hidden));
        return;
      }
      if (e.target.closest("#btnExShowAll")) {
        cards().forEach((card) => setExampleOpen(card, true));
        return;
      }
      if (e.target.closest("#btnExHideAll")) {
        cards().forEach((card) => setExampleOpen(card, false));
        return;
      }
      if (e.target.closest("#btnUkGuide")) {
        const next = !ukGuideOn;
        if (next) setUsGuide(false);
        setUkGuide(next);
        refreshExampleGuides();
        return;
      }
      if (e.target.closest("#btnUsGuide")) {
        const next = !usGuideOn;
        if (next) setUkGuide(false);
        setUsGuide(next);
        return;
      }
      const ukPlay = e.target.closest("[data-uk-play], [data-uk-slow]");
      if (ukPlay) {
        const qid = ukPlay.dataset.ukPlay || ukPlay.dataset.ukSlow;
        const sample = findSample(qid);
        speakUk(sample?.plain || "", { slow: Boolean(ukPlay.dataset.ukSlow) });
        return;
      }
      const usPlay = e.target.closest("[data-us-play], [data-us-slow]");
      if (usPlay) {
        const qid = usPlay.dataset.usPlay || usPlay.dataset.usSlow;
        const sample = findSample(qid);
        speakUs(sample?.plain || "", { slow: Boolean(usPlay.dataset.usSlow) });
        return;
      }
      const takePlay = e.target.closest("[data-take-play]");
      if (takePlay) {
        const qid = takePlay.dataset.takePlay;
        const idx = Number(takePlay.dataset.takeIdx);
        const take = (takesCache.get(qid) || [])[idx];
        const field = document.querySelector(`textarea[data-ex-practice="${qid}"]`);
        const wrap = field?.closest?.(".ielts-mic-wrap");
        playUrlOnWrap(wrap, take?.url, takePlay);
        return;
      }
      const takeDel = e.target.closest("[data-take-del]");
      if (takeDel) {
        deleteExampleTake(takeDel.dataset.takeDel, Number(takeDel.dataset.takeIdx));
        return;
      }
      if (!ukGuideOn && !usGuideOn) return;
      const speakGuide = usGuideOn ? speakUs : speakUk;
      const pron = e.target.closest(".ielts-ann-pron");
      if (pron) {
        speakGuide(pron.querySelector(".ielts-ann-pron__word")?.textContent || pron.textContent);
        return;
      }
      const link = e.target.closest(".ielts-ann-link");
      if (link) {
        speakGuide(String(link.textContent || "").replace(/‿/g, " "));
        return;
      }
      const stress = e.target.closest(".ielts-ann-stress");
      if (stress) {
        speakGuide(wordAroundMark(stress));
        return;
      }
      const marked = e.target.closest(".ielts-ex-marked");
      if (marked) {
        const qid = marked.closest(".ielts-ex-card")?.dataset?.qid;
        const sample = findSample(qid);
        speakGuide(sample?.plain || "");
      }
    });
  } else if (step1) {
    step1.innerHTML = `
      <div style="overflow-x:auto">
        <table class="ielts-fw-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Câu hỏi</th>
              <th>Framework</th>
              <th>Sườn (overview)</th>
            </tr>
          </thead>
          <tbody>
            ${lesson.questions
              .map(
                (q, i) => `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${esc(q.text)}</strong><div class="meta ielts-muted" style="font-size:0.8rem;margin-top:4px">${esc(q.tipVi)}</div></td>
                <td><span class="ielts-badge">${esc(q.frameworkId)}</span><div class="ielts-muted" style="font-size:0.75rem;margin-top:6px">${esc(q.lesson)}</div></td>
                <td><pre class="ielts-skel">${esc(q.skeleton)}</pre></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  /* —— Step 2 —— */
  const step2List = document.getElementById("ieltsVocabList");
  if (step2List) {
    step2List.innerHTML = lesson.vocab
      .map(
        (v) => `
      <article class="ielts-vocab-card">
        <div>
          <strong>${esc(v.phrase)}</strong>
          <div class="ipa">${esc(v.ipa)} · (${esc(v.pos)})</div>
        </div>
        <div class="meta">${esc(v.meaningVi)}<div class="ex">${esc(v.example)}</div></div>
      </article>`
      )
      .join("");
  }

  const quizRoot = document.getElementById("ieltsQuiz");
  if (quizRoot) {
    quizRoot.insertAdjacentHTML("beforebegin", micHintHtml());
    quizRoot.innerHTML = lesson.quizzes
      .map(
        (qz, i) => `
      <div class="ielts-quiz-item" data-answer="${esc(qz.answer)}">
        <label>${i + 1}. ${esc(qz.promptVi)}</label>
        <input type="text" autocomplete="off" placeholder="Gõ hoặc bấm mic…" data-quiz="${i}" />
        <div class="quiz-msg" hidden></div>
      </div>`
      )
      .join("");

    quizRoot.querySelectorAll("input[data-quiz]").forEach((el) => attachMic(el));

    quizRoot.addEventListener("change", (e) => {
      const input = e.target.closest("input[data-quiz], input");
      if (!input || !input.closest(".ielts-quiz-item")) return;
      const item = input.closest(".ielts-quiz-item");
      const msg = item.querySelector(".quiz-msg");
      const expect = (item.dataset.answer || "").trim().toLowerCase();
      const got = input.value.trim().toLowerCase();
      msg.hidden = false;
      if (!got) {
        msg.hidden = true;
        return;
      }
      const ok = expect.includes(got) || got.includes(expect);
      msg.className = ok ? "ok" : "bad";
      msg.textContent = ok ? "Ổn ✓" : `Gợi ý: ${item.dataset.answer}`;
    });

    document.getElementById("btnQuizReveal")?.addEventListener("click", () => {
      quizRoot.querySelectorAll(".ielts-quiz-item").forEach((item) => {
        const input = item.querySelector("input");
        const msg = item.querySelector(".quiz-msg");
        input.value = item.dataset.answer || "";
        msg.hidden = false;
        msg.className = "ok";
        msg.textContent = "Đáp án mẫu";
      });
    });

    document.getElementById("btnQuizletTsv")?.addEventListener("click", (e) => {
      const tsv = lesson.vocab
        .map((v) => `${v.phrase}\t${v.meaningVi} | ${v.example}`)
        .join("\n");
      copyText(tsv, e.currentTarget);
    });
  }

  /* —— Step 3 —— */
  const step3Root = document.getElementById("ieltsStep3Body");
  if (step3Root) {
    step3Root.insertAdjacentHTML("beforebegin", micHintHtml());
    step3Root.innerHTML = lesson.questions
      .map((q, i) => {
        const saved = JSON.parse(localStorage.getItem(storageKey("q", q.id)) || "{}");
        return `
        <section class="ielts-q-block" data-qid="${esc(q.id)}">
          <h3>${i + 1}. ${esc(q.text)}</h3>
          <div class="ielts-muted" style="font-size:0.82rem">
            <span class="ielts-badge">${esc(q.frameworkId)}</span>
            · Gợi ý dùng: <em>${esc((q.mustUse || []).join(", "))}</em>
          </div>
          <div class="ielts-fields">
            <label>Trả lời (Answer / Choose)</label>
            <textarea data-field="answer" placeholder="${esc(q.placeholders?.answer || "")}">${esc(saved.answer || "")}</textarea>
            <label>Lý do (Reason)</label>
            <textarea data-field="reason" placeholder="${esc(q.placeholders?.reason || "")}">${esc(saved.reason || "")}</textarea>
            <label>Ví dụ (Example)</label>
            <textarea data-field="example" placeholder="${esc(q.placeholders?.example || "")}">${esc(saved.example || "")}</textarea>
          </div>
          <div class="ielts-actions">
            <button type="button" class="ielts-btn" data-act="build">Ghép câu</button>
            <button type="button" class="ielts-btn primary" data-act="score">Chấm trên trang</button>
            <button type="button" class="ielts-btn" data-act="prompt">Tạo + copy prompt chấm</button>
          </div>
          <div class="ielts-score-panel" data-score-panel hidden></div>
          <div class="ielts-preview" data-preview hidden></div>
        </section>`;
      })
      .join("");

    step3Root.querySelectorAll("textarea[data-field]").forEach((el) => attachMic(el, { tall: true }));

    const buildAnswer = (block) => {
      const a = block.querySelector('[data-field="answer"]').value.trim();
      const r = block.querySelector('[data-field="reason"]').value.trim();
      const ex = block.querySelector('[data-field="example"]').value.trim();
      return [a, r, ex].filter(Boolean).join(" ");
    };

    const saveBlock = (block) => {
      const id = block.dataset.qid;
      const payload = {
        answer: block.querySelector('[data-field="answer"]').value,
        reason: block.querySelector('[data-field="reason"]').value,
        example: block.querySelector('[data-field="example"]').value,
      };
      localStorage.setItem(storageKey("q", id), JSON.stringify(payload));
      return payload;
    };

    const makeStep3Prompt = (q, fullAnswer) => `You are a supportive IELTS Speaking Part 1 coach (not a harsh examiner).

Question: ${q.text}
Framework: ${q.frameworkId} — expect Answer → Reason → Example (or Choose → Reason → Example).
Target vocab (use if natural): ${(q.mustUse || []).join("; ")}

Learner's answer:
"""
${fullAnswer}
"""

Tasks:
1. Score 1–5 for: framework coverage, vocabulary use, clarity.
2. Point out only IMPORTANT grammar issues (max 3). Soft recommendations only.
3. Suggest a clearer idea development (keep learner's meaning).
4. Give one improved version (~2–4 short sentences) without changing personal facts they stated.
Reply in Vietnamese explanations + English rewrite.`;

    step3Root.addEventListener("input", (e) => {
      const block = e.target.closest(".ielts-q-block");
      if (block) saveBlock(block);
    });

    step3Root.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const block = btn.closest(".ielts-q-block");
      const q = lesson.questions.find((x) => x.id === block.dataset.qid);
      saveBlock(block);
      const full = buildAnswer(block);
      const preview = block.querySelector("[data-preview]");
      const scorePanel = block.querySelector("[data-score-panel]");
      if (btn.dataset.act === "build") {
        preview.hidden = false;
        preview.textContent = full || "(Chưa nhập gì)";
      } else if (btn.dataset.act === "prompt") {
        if (!full) {
          preview.hidden = false;
          preview.textContent = "Hãy điền ít nhất một phần trước khi tạo prompt.";
          return;
        }
        const prompt = makeStep3Prompt(q, full);
        preview.hidden = false;
        preview.textContent = prompt;
        copyText(prompt, btn);
      } else if (btn.dataset.act === "score") {
        if (!full) {
          scorePanel.hidden = false;
          scorePanel.innerHTML = `<p class="ielts-score-error">Hãy điền ít nhất một phần trước khi chấm.</p>`;
          return;
        }
        await withScoreBusy(btn, async () => {
          try {
            const data = await callScoreApi({
              mode: "step3",
              topic: `${lesson.meta.title} (${lesson.meta.titleVi || ""})`,
              question: q.text,
              frameworkId: q.frameworkId,
              mustUse: q.mustUse || [],
              transcript: full,
            });
            renderScorePanel(scorePanel, data, full);
            await persistScoreIfLoggedIn(`step3:${q.id}`, full, data);
          } catch (err) {
            const rate = err?.status === 429;
            scorePanel.hidden = false;
            scorePanel.innerHTML = `<p class="ielts-score-error">${esc(
              err?.message || "Chấm thất bại"
            )}${
              rate
                ? " — hãy dùng nút <strong>Tạo + copy prompt chấm</strong> bên cạnh."
                : " Nếu Worker chưa deploy / hết quota, dùng <strong>Tạo + copy prompt</strong>."
            }</p>`;
          }
        });
      }
    });
  }

  /* —— Step 4 —— */
  const pronRoot = document.getElementById("ieltsPronList");
  if (pronRoot) {
    pronRoot.innerHTML = lesson.pronunciation
      .map(
        (p) => `
      <article class="ielts-pron-card">
        <strong>${esc(p.word)}</strong>
        <span class="ipa"> ${esc(p.ipa)}</span>
        <div class="focus">Focus: ${esc(p.focus)}</div>
        <div class="meta ielts-muted" style="margin-top:4px;font-size:0.86rem">${esc(p.tipVi)}</div>
        <div class="ex" style="margin-top:4px;font-style:italic">${esc(p.exampleSentence)}</div>
      </article>`
      )
      .join("");
  }

  document.getElementById("btnPronPrompt")?.addEventListener("click", (e) => {
    const notes = document.getElementById("ieltsPronNotes")?.value.trim() || "(chưa ghi chú)";
    const wordList = lesson.pronunciation
      .map((p) => `- ${p.word} ${p.ipa} | focus: ${p.focus} | tip: ${p.tipVi}`)
      .join("\n");
    const prompt = `You are an English pronunciation coach for Vietnamese IELTS learners.

Focus words:
${wordList}

My attempt (phonetic guess or notes after I listened to myself):
"""
${notes}
"""

Help me:
1. Confirm correct IPA and syllable stress.
2. Explain the ending sound for each word in simple Vietnamese.
3. Give a minimal pair or short drill sentence per word.
4. One 10-minute practice plan.
Do not over-correct accent; focus on clarity and endings.`;
    const box = document.getElementById("ieltsPronPromptBox");
    if (box) {
      box.hidden = false;
      box.textContent = prompt;
    }
    copyText(prompt, e.currentTarget);
  });

  /* —— Step 5 —— */
  const mockList = document.getElementById("ieltsMockList");
  if (mockList) {
    mockList.innerHTML = lesson.questions
      .map((q, i) => {
        const done = localStorage.getItem(storageKey("mock", q.id)) === "1";
        return `<li>
          <input type="checkbox" data-mock="${esc(q.id)}" ${done ? "checked" : ""} />
          <span><strong>${i + 1}.</strong> ${esc(q.text)} <span class="ielts-badge">${esc(q.frameworkId)}</span></span>
        </li>`;
      })
      .join("");

    mockList.addEventListener("change", (e) => {
      const cb = e.target.closest("input[data-mock]");
      if (!cb) return;
      localStorage.setItem(storageKey("mock", cb.dataset.mock), cb.checked ? "1" : "0");
    });
  }

  document.getElementById("btnMockPrompt")?.addEventListener("click", (e) => {
    const transcript =
      document.getElementById("ieltsMockTranscript")?.value.trim() || "(chưa dán transcript)";
    const questions = lesson.questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n");
    const frameworks = lesson.questions
      .map((q) => `- ${q.text} → ${q.frameworkId}`)
      .join("\n");
    const vocab = lesson.vocab
      .slice(0, 16)
      .map((v) => `- ${v.phrase}: ${v.meaningVi}`)
      .join("\n");
    const prompt = `You are a friendly IELTS Speaking examiner assistant for Part 1 only.

Topic: ${lesson.meta.title} (${lesson.meta.titleVi})
Questions:
${questions}

Candidate transcript (typed after speaking):
"""
${transcript}
"""

Expected frameworks (for your reference):
${frameworks}
Useful topic vocab:
${vocab}

Score holistically (approximate band 4.0–7.0) with brief comments on:
- Fluency & coherence (idea development / framework)
- Lexical resource (topic vocab)
- Grammatical range & accuracy (only major issues)
- Pronunciation (only if transcript hints; else skip)

Then:
1. Top 3 strengths
2. Top 3 improvements (actionable)
3. One rewritten model answer for the weakest question (keep candidate's facts)
For each major error, show: wrong phrase → corrected phrase.
Reply in Vietnamese for feedback; keep rewritten answers in English.`;
    const box = document.getElementById("ieltsMockPromptBox");
    if (box) {
      box.hidden = false;
      box.textContent = prompt;
    }
    copyText(prompt, e.currentTarget);
  });

  document.getElementById("btnMockScore")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const transcript = document.getElementById("ieltsMockTranscript")?.value.trim() || "";
    const panel = document.getElementById("ieltsMockScorePanel");
    if (!transcript) {
      if (panel) {
        panel.hidden = false;
        panel.innerHTML = `<p class="ielts-score-error">Hãy nhập / mic transcript trước khi chấm.</p>`;
      }
      return;
    }
    await withScoreBusy(btn, async () => {
      try {
        const data = await callScoreApi({
          mode: "mock",
          topic: `${lesson.meta.title} (${lesson.meta.titleVi || ""})`,
          questions: lesson.questions.map((q) => q.text),
          transcript,
        });
        renderScorePanel(panel, data, transcript);
        await persistScoreIfLoggedIn("mock", transcript, data);
      } catch (err) {
        const rate = err?.status === 429;
        if (panel) {
          panel.hidden = false;
          panel.innerHTML = `<p class="ielts-score-error">${esc(err?.message || "Chấm thất bại")}${
            rate
              ? " — hãy dùng <strong>Tạo + copy prompt mock</strong>."
              : " Nếu chưa deploy Worker / hết quota, dùng <strong>Tạo + copy prompt mock</strong>."
          }</p>`;
        }
      }
    });
  });

  // Restore persisted scores / last mock when logged in
  const hydratePersistedScores = async () => {
    if (!window.IeltsAuth?.isLoggedIn?.() || !lesson?.meta?.slug) return;
    try {
      const data = await window.IeltsAuth.fetchScores(lesson.meta.slug);
      const items = data.items || [];
      const mock = items.find((i) => i.scope === "mock");
      if (mock?.result) {
        const panel = document.getElementById("ieltsMockScorePanel");
        const ta = document.getElementById("ieltsMockTranscript");
        if (ta && mock.transcript && !ta.value.trim()) ta.value = mock.transcript;
        if (panel) renderScorePanel(panel, { ...mock.result, model: mock.result.model }, mock.transcript || "");
      }
      items
        .filter((i) => String(i.scope || "").startsWith("step3:"))
        .forEach((i) => {
          const qid = String(i.scope).slice(6);
          const block = document.querySelector(`.ielts-q-block[data-qid="${qid}"]`);
          const panel = block?.querySelector("[data-score-panel]");
          if (panel && i.result) renderScorePanel(panel, i.result, i.transcript || "");
        });
    } catch (err) {
      console.warn("[ielts-hydrate-scores]", err);
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(hydratePersistedScores, 400));
  } else {
    setTimeout(hydratePersistedScores, 400);
  }
  window.addEventListener("ielts-auth-synced", () => setTimeout(hydratePersistedScores, 200));

  /* —— Mic on static fields (Step 4 notes + Step 5 transcript) —— */
  const pronNotes = document.getElementById("ieltsPronNotes");
  if (pronNotes) {
    pronNotes.insertAdjacentHTML(
      "beforebegin",
      `<span class="ielts-mic-field-label-hint ielts-muted">Có thể gõ hoặc bấm mic</span>`
    );
    attachMic(pronNotes, { tall: true });
  }
  const mockTa = document.getElementById("ieltsMockTranscript");
  if (mockTa) {
    const fields = mockTa.closest(".ielts-fields");
    fields?.insertAdjacentHTML("afterbegin", micHintHtml());
    attachMic(mockTa, { tall: true });
  }
})();
