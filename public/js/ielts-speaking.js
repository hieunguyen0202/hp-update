(() => {
  const lesson = window.IELTS_LESSON;
  if (!lesson) return;

  const storageKey = (part, id) => `ielts:${lesson.meta.slug}:${part}:${id}`;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const speechSupported = Boolean(SpeechRecognition);

  let activeRec = null;
  let activeBtn = null;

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

  const MIC_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;

  const stopSpeech = () => {
    if (activeRec) {
      try {
        activeRec.onend = null;
        activeRec.stop();
      } catch (_) {}
      activeRec = null;
    }
    if (activeBtn) {
      activeBtn.classList.remove("is-listening");
      activeBtn.setAttribute("aria-pressed", "false");
      activeBtn.title = "Nói để điền (en-US)";
      activeBtn = null;
    }
  };

  const appendSpeech = (field, spoken) => {
    const chunk = String(spoken || "").trim();
    if (!chunk) return;
    const cur = field.value.trim();
    field.value = cur ? `${cur} ${chunk}` : chunk;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const startSpeech = (field, btn) => {
    if (!speechSupported) return;
    stopSpeech();
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = true;
    rec.maxAlternatives = 1;

    rec.onresult = (ev) => {
      let piece = "";
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        if (ev.results[i].isFinal) piece += ev.results[i][0].transcript;
      }
      appendSpeech(field, piece);
    };
    rec.onerror = () => stopSpeech();
    rec.onend = () => {
      if (activeRec === rec) stopSpeech();
    };

    activeRec = rec;
    activeBtn = btn;
    btn.classList.add("is-listening");
    btn.setAttribute("aria-pressed", "true");
    btn.title = "Đang nghe… bấm lại để dừng";
    try {
      rec.start();
    } catch (_) {
      stopSpeech();
    }
  };

  /** Wrap input/textarea with a mic button (Google Translate–style). */
  const attachMic = (field, { tall } = {}) => {
    if (!field || field.dataset.micBound === "1") return field;
    field.dataset.micBound = "1";
    const wrap = document.createElement("div");
    wrap.className = tall ? "ielts-mic-wrap ielts-mic-wrap--tall" : "ielts-mic-wrap";
    field.parentNode.insertBefore(wrap, field);
    wrap.appendChild(field);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ielts-mic-btn";
    btn.innerHTML = MIC_SVG;
    btn.setAttribute("aria-pressed", "false");

    if (!speechSupported) {
      btn.disabled = true;
      btn.title = "Trình duyệt không hỗ trợ Speech-to-Text (dùng Chrome/Edge)";
      btn.classList.add("is-unsupported");
    } else {
      btn.title = "Nói để điền (en-US) — bấm lần nữa để dừng";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (activeBtn === btn) stopSpeech();
        else startSpeech(field, btn);
      });
    }
    wrap.appendChild(btn);
    return field;
  };

  const micHintHtml = () =>
    speechSupported
      ? `<p class="ielts-mic-hint ielts-muted">Mic dùng Web Speech API (miễn phí) · Chrome/Edge · tiếng Anh (en-US). Bấm mic → nói → bấm lại để dừng.</p>`
      : `<p class="ielts-mic-hint ielts-muted">Trình duyệt này không hỗ trợ Speech-to-Text. Mở bằng Chrome hoặc Edge để dùng mic.</p>`;

  /* —— Step 1 —— */
  const step1 = document.getElementById("ieltsStep1Body");
  if (step1) {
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
            <button type="button" class="ielts-btn primary" data-act="prompt">Tạo + copy prompt chấm</button>
          </div>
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

    step3Root.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const block = btn.closest(".ielts-q-block");
      const q = lesson.questions.find((x) => x.id === block.dataset.qid);
      saveBlock(block);
      const full = buildAnswer(block);
      const preview = block.querySelector("[data-preview]");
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
Reply in Vietnamese for feedback; keep rewritten answers in English.`;
    const box = document.getElementById("ieltsMockPromptBox");
    if (box) {
      box.hidden = false;
      box.textContent = prompt;
    }
    copyText(prompt, e.currentTarget);
  });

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
