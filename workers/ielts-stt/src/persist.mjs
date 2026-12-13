/**
 * Progress / scores / lessons / recordings persistence on Google Sheets (+ optional R2).
 */

import {
  sheetsConfigured,
  ensureAllSheets,
  readAll,
  appendRows,
  updateRow,
} from "./sheets.mjs";

const MAX_AUDIO = 2.5 * 1024 * 1024; // 2.5 MB
const MAX_RESULT_JSON = 45000;

export async function getProgress(env, userId) {
  await ensureAllSheets(env);
  const rows = await readAll(env, "progress");
  return rows
    .filter((r) => r[0] === userId)
    .map((r) => ({
      lesson_n: Number(r[1]),
      status: r[2] || "Done",
      updated_at: r[3] || "",
    }));
}

export async function setProgress(env, userId, { lesson_n, status = "Done" }) {
  const n = Number(lesson_n);
  if (!Number.isFinite(n) || n < 1) throw Object.assign(new Error("Invalid lesson_n"), { status: 400 });
  const st = ["Done", "In progress", "Skipped", "Not started"].includes(status) ? status : "Done";
  await ensureAllSheets(env);
  const rows = await readAll(env, "progress");
  const idx = rows.findIndex((r) => r[0] === userId && Number(r[1]) === n);
  const now = new Date().toISOString();
  const values = [userId, String(n), st, now];
  if (idx >= 0) {
    await updateRow(env, "progress", idx + 2, values);
  } else {
    await appendRows(env, "progress", [values]);
  }
  return { lesson_n: n, status: st, updated_at: now };
}

export async function getScores(env, userId, lessonSlug) {
  await ensureAllSheets(env);
  const rows = await readAll(env, "scores");
  return rows
    .filter((r) => r[0] === userId && (!lessonSlug || r[1] === lessonSlug))
    .map((r) => ({
      lesson_slug: r[1],
      scope: r[2],
      band: r[3],
      result: safeJson(r[4]),
      transcript: r[5] || "",
      updated_at: r[6] || "",
    }));
}

function safeJson(s) {
  try {
    return JSON.parse(s || "null");
  } catch (_) {
    return null;
  }
}

/**
 * Upsert score — only when client explicitly saves after a (re)grade API call.
 */
export async function upsertScore(env, userId, body) {
  const lesson_slug = String(body?.lesson_slug || "").trim().slice(0, 80);
  const scope = String(body?.scope || "mock").trim().slice(0, 80);
  if (!lesson_slug || !scope) {
    throw Object.assign(new Error("lesson_slug and scope required"), { status: 400 });
  }
  const band = String(body?.band || body?.bandEstimate || "").slice(0, 20);
  const transcript = String(body?.transcript || "").slice(0, 8000);
  let result_json = "{}";
  try {
    result_json = JSON.stringify(body?.result || body || {}).slice(0, MAX_RESULT_JSON);
  } catch (_) {}
  const now = new Date().toISOString();
  await ensureAllSheets(env);
  const rows = await readAll(env, "scores");
  const idx = rows.findIndex((r) => r[0] === userId && r[1] === lesson_slug && r[2] === scope);
  const values = [userId, lesson_slug, scope, band, result_json, transcript, now];
  if (idx >= 0) {
    await updateRow(env, "scores", idx + 2, values);
  } else {
    await appendRows(env, "scores", [values]);
  }
  return { lesson_slug, scope, band, updated_at: now, updated: idx >= 0 };
}

/**
 * Register lessons without deleting existing progress (append-only by lesson_n).
 */
export async function registerLessons(env, lessons) {
  if (!Array.isArray(lessons) || !lessons.length) {
    throw Object.assign(new Error("lessons[] required"), { status: 400 });
  }
  await ensureAllSheets(env);
  const rows = await readAll(env, "lessons_registry");
  const have = new Set(rows.map((r) => Number(r[0])));
  const now = new Date().toISOString();
  const toAdd = [];
  let skipped = 0;
  for (const L of lessons) {
    const n = Number(L.n ?? L.lesson_n);
    if (!Number.isFinite(n) || have.has(n)) {
      skipped += 1;
      continue;
    }
    have.add(n);
    toAdd.push([
      String(n),
      String(L.title || L.label || `Lesson ${n}`).slice(0, 200),
      String(L.kind || "topic").slice(0, 40),
      String(L.href || "").slice(0, 500),
      L.external === false || L.on_site ? "Yes" : "No",
      now,
    ]);
  }
  if (toAdd.length) await appendRows(env, "lessons_registry", toAdd);
  return { added: toAdd.length, skipped, total_registered: have.size };
}

export async function saveRecording(env, userId, { lesson_slug, field_key, mime, audioBase64 }) {
  if (!env.IELTS_AUDIO) {
    return { stored: false, reason: "R2 not bound (IELTS_AUDIO) — audio skipped" };
  }
  const slug = String(lesson_slug || "unknown").slice(0, 80);
  const field = String(field_key || "mic").slice(0, 80);
  const b64 = String(audioBase64 || "").replace(/^data:[^;]+;base64,/, "");
  if (!b64) throw Object.assign(new Error("audio required"), { status: 400 });

  const binary = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  if (binary.byteLength > MAX_AUDIO) {
    return {
      stored: false,
      reason: `Audio too large (${binary.byteLength} > ${MAX_AUDIO} bytes) — skipped`,
    };
  }
  const safeMime = String(mime || "audio/webm").split(";")[0].slice(0, 64);
  const ext = safeMime.includes("mp4") || safeMime.includes("m4a") ? "m4a" : "webm";
  const key = `ielts/${userId}/${slug}/${field}-${Date.now()}.${ext}`;
  await env.IELTS_AUDIO.put(key, binary, {
    httpMetadata: { contentType: safeMime },
    customMetadata: { userId, lesson_slug: slug, field_key: field },
  });

  await ensureAllSheets(env);
  const rows = await readAll(env, "recordings");
  const idx = rows.findIndex((r) => r[0] === userId && r[1] === slug && r[2] === field);
  const now = new Date().toISOString();
  const values = [userId, slug, field, key, safeMime, String(binary.byteLength), now];
  if (idx >= 0) {
    // delete old object if different key
    const oldKey = rows[idx][3];
    if (oldKey && oldKey !== key) {
      try {
        await env.IELTS_AUDIO.delete(oldKey);
      } catch (_) {}
    }
    await updateRow(env, "recordings", idx + 2, values);
  } else {
    await appendRows(env, "recordings", [values]);
  }
  return { stored: true, r2_key: key, size: binary.byteLength };
}

export async function getRecordingUrl(env, userId, { lesson_slug, field_key }) {
  if (!env.IELTS_AUDIO) return { stored: false };
  await ensureAllSheets(env);
  const rows = await readAll(env, "recordings");
  const row = rows.find(
    (r) => r[0] === userId && r[1] === lesson_slug && r[2] === (field_key || "mic")
  );
  if (!row?.[3]) return { stored: false };
  const obj = await env.IELTS_AUDIO.get(row[3]);
  if (!obj) return { stored: false };
  const bytes = new Uint8Array(await obj.arrayBuffer());
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return {
    stored: true,
    mime: row[4] || "audio/webm",
    audio: btoa(bin),
    size: Number(row[5] || bytes.byteLength),
  };
}

export function persistConfigured(env) {
  return sheetsConfigured(env);
}
