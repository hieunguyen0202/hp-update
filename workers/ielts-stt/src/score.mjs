/**
 * Groq chat scoring for IELTS Speaking (Part 1).
 * Shared helpers used by the Worker fetch handler.
 */

// Prefer free-tier models first (70B versatile is often Enterprise-only).
const SCORE_MODELS = [
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-20b",
  "llama3-70b-8192",
];
const MAX_TRANSCRIPT = 6000;

const isRetryableModelError = (status, message) => {
  if (status === 429 || status >= 500) return true;
  const m = String(message || "").toLowerCase();
  return (
    m.includes("does not exist") ||
    m.includes("do not have access") ||
    m.includes("model_not_found") ||
    m.includes("not found") ||
    m.includes("decommissioned") ||
    m.includes("unsupported")
  );
};

export function buildScoreMessages(body) {
  const mode = String(body?.mode || "mock");
  const transcript = String(body?.transcript || "").trim().slice(0, MAX_TRANSCRIPT);
  const topic = String(body?.topic || "IELTS Speaking Part 1");
  const question = String(body?.question || "").trim();
  const frameworkId = String(body?.frameworkId || "").trim();
  const mustUse = Array.isArray(body?.mustUse) ? body.mustUse.map(String).slice(0, 12) : [];
  const questions = Array.isArray(body?.questions)
    ? body.questions.map(String).slice(0, 16)
    : [];

  if (!transcript) {
    return { error: "transcript is required" };
  }

  const system = `You are a supportive IELTS Speaking Part 1 coach for Vietnamese learners.
Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "bandEstimate": "5.5",
  "summaryVi": "1-2 câu tiếng Việt tổng quan",
  "scores": { "fluency": 1-5, "vocab": 1-5, "grammar": 1-5, "structure": 1-5 },
  "fixes": [
    {
      "type": "grammar|syntax|structure|vocab",
      "wrong": "exact substring copied from the learner transcript",
      "correct": "corrected phrase",
      "noteVi": "giải thích ngắn tiếng Việt"
    }
  ],
  "strengthsVi": ["..."],
  "improvementsVi": ["..."],
  "improvedEn": "one improved English version keeping the learner's facts"
}
Rules:
- "wrong" MUST be an exact contiguous substring from the learner transcript (for UI highlight).
- Max 8 fixes; only important grammar/syntax/structure/vocab issues.
- Soft tone; do not invent facts the learner did not say.
- Prefer short wrong spans (phrase/clause), not entire paragraphs.`;

  let user;
  if (mode === "step3") {
    user = `Mode: single Part 1 answer (Answer–Reason–Example scaffold).
Topic: ${topic}
Question: ${question || "(not provided)"}
Framework: ${frameworkId || "n/a"}
Target vocab (use if natural): ${mustUse.join("; ") || "n/a"}

Learner answer:
"""
${transcript}
"""`;
  } else {
    user = `Mode: full Part 1 mock set.
Topic: ${topic}
Questions:
${questions.length ? questions.map((q, i) => `${i + 1}. ${q}`).join("\n") : "(not listed)"}

Candidate transcript:
"""
${transcript}
"""`;
  }

  return { messages: [{ role: "system", content: system }, { role: "user", content: user }] };
}

export function parseScoreJson(raw) {
  let text = String(raw || "").trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) text = text.slice(start, end + 1);
  const data = JSON.parse(text);
  const fixes = Array.isArray(data.fixes)
    ? data.fixes
        .map((f) => ({
          type: ["grammar", "syntax", "structure", "vocab"].includes(f?.type)
            ? f.type
            : "grammar",
          wrong: String(f?.wrong || "").trim(),
          correct: String(f?.correct || "").trim(),
          noteVi: String(f?.noteVi || "").trim(),
        }))
        .filter((f) => f.wrong && f.correct)
        .slice(0, 8)
    : [];

  return {
    bandEstimate: String(data.bandEstimate || "").trim() || null,
    summaryVi: String(data.summaryVi || "").trim(),
    scores: data.scores && typeof data.scores === "object" ? data.scores : {},
    fixes,
    strengthsVi: Array.isArray(data.strengthsVi)
      ? data.strengthsVi.map(String).slice(0, 5)
      : [],
    improvementsVi: Array.isArray(data.improvementsVi)
      ? data.improvementsVi.map(String).slice(0, 5)
      : [],
    improvedEn: String(data.improvedEn || "").trim(),
  };
}

export async function runGroqScore(apiKey, body) {
  const built = buildScoreMessages(body);
  if (built.error) return { ok: false, status: 400, error: built.error };

  let lastErr = "Score failed";
  for (const model of SCORE_MODELS) {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 1800,
        response_format: { type: "json_object" },
        messages: built.messages,
      }),
    });

    if (upstream.status === 429) {
      lastErr = "Rate limit — dùng nút Copy prompt hoặc thử lại sau";
      continue;
    }

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      lastErr = data?.error?.message || `Groq score ${upstream.status}`;
      if (isRetryableModelError(upstream.status, lastErr)) continue;
      return { ok: false, status: 502, error: lastErr };
    }

    try {
      const content = data?.choices?.[0]?.message?.content || "";
      const result = parseScoreJson(content);
      return { ok: true, status: 200, result, model, provider: "groq" };
    } catch (_) {
      lastErr = "Model returned invalid JSON";
      continue;
    }
  }

  const status = /rate limit/i.test(lastErr) ? 429 : 502;
  return { ok: false, status, error: lastErr };
}
