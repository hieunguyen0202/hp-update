/**
 * IELTS STT + score + auth/persistence proxy (Cloudflare Worker)
 * Secrets: GROQ_API_KEY, AUTH_JWT_SECRET, GOOGLE_SERVICE_ACCOUNT_JSON, GOOGLE_SHEET_ID
 * Optional R2 binding: IELTS_AUDIO
 */

import { runGroqScore } from "./score.mjs";
import { signup, login, bearerUser } from "./auth.mjs";
import {
  persistConfigured,
  getProgress,
  setProgress,
  getScores,
  upsertScore,
  registerLessons,
  saveRecording,
  getRecordingUrl,
} from "./persist.mjs";
import { ensureAllSheets } from "./sheets.mjs";

const ALLOWED_ORIGINS = [
  "https://imhieu.info",
  "https://www.imhieu.info",
  "https://hieunguyen0202.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}

async function requireUser(request, env, origin) {
  const user = await bearerUser(request, env);
  if (!user?.userId) {
    return { error: json({ ok: false, error: "Unauthorized — login required" }, 401, origin) };
  }
  return { user };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    try {
      // —— Status ——
      if (url.pathname === "/api/stt/status" && request.method === "GET") {
        const available = Boolean(env.GROQ_API_KEY || env.OPENAI_API_KEY);
        return json(
          {
            ok: true,
            available,
            scoreAvailable: Boolean(env.GROQ_API_KEY),
            authAvailable: Boolean(env.AUTH_JWT_SECRET && persistConfigured(env)),
            persistAvailable: persistConfigured(env),
            audioAvailable: Boolean(env.IELTS_AUDIO),
            provider: env.GROQ_API_KEY ? "groq" : env.OPENAI_API_KEY ? "openai" : null,
            hint: available
              ? "Whisper STT ready (Cloudflare Worker)"
              : "Set GROQ_API_KEY worker secret",
          },
          200,
          origin
        );
      }

      // —— Auth ——
      if (url.pathname === "/api/auth/signup" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const out = await signup(env, body);
        return json({ ok: true, ...out }, 201, origin);
      }
      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const out = await login(env, body);
        return json({ ok: true, ...out }, 200, origin);
      }
      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        return json({ ok: true, userId: user.userId, email: user.email }, 200, origin);
      }

      // —— Progress ——
      if (url.pathname === "/api/progress" && request.method === "GET") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        if (!persistConfigured(env)) {
          return json({ ok: false, error: "Sheets not configured" }, 503, origin);
        }
        const items = await getProgress(env, user.userId);
        return json({ ok: true, items }, 200, origin);
      }
      if (url.pathname === "/api/progress" && request.method === "POST") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        const body = await request.json().catch(() => ({}));
        const item = await setProgress(env, user.userId, body);
        return json({ ok: true, item }, 200, origin);
      }

      // —— Scores (upsert only when client posts after grade) ——
      if (url.pathname === "/api/scores" && request.method === "GET") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        const lesson = url.searchParams.get("lesson_slug") || "";
        const items = await getScores(env, user.userId, lesson);
        return json({ ok: true, items }, 200, origin);
      }
      if (url.pathname === "/api/scores" && request.method === "POST") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        const body = await request.json().catch(() => ({}));
        const item = await upsertScore(env, user.userId, body);
        return json({ ok: true, item }, 200, origin);
      }

      // —— Recordings (R2 optional) ——
      if (url.pathname === "/api/recordings" && request.method === "POST") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        const body = await request.json().catch(() => ({}));
        const out = await saveRecording(env, user.userId, body);
        return json({ ok: true, ...out }, 200, origin);
      }
      if (url.pathname === "/api/recordings" && request.method === "GET") {
        const { user, error } = await requireUser(request, env, origin);
        if (error) return error;
        const out = await getRecordingUrl(env, user.userId, {
          lesson_slug: url.searchParams.get("lesson_slug") || "",
          field_key: url.searchParams.get("field_key") || "mic",
        });
        return json({ ok: true, ...out }, 200, origin);
      }

      // —— Register lessons (append-only; protect with REGISTRY_ADMIN_TOKEN if set) ——
      if (url.pathname === "/api/lessons/register" && request.method === "POST") {
        const admin = env.REGISTRY_ADMIN_TOKEN;
        if (admin) {
          const h = request.headers.get("X-Admin-Token") || "";
          if (h !== admin) return json({ ok: false, error: "Forbidden" }, 403, origin);
        } else {
          const { error } = await requireUser(request, env, origin);
          if (error) return error;
        }
        const body = await request.json().catch(() => ({}));
        const out = await registerLessons(env, body.lessons || []);
        return json({ ok: true, ...out }, 200, origin);
      }

      if (url.pathname === "/api/sheets/init" && request.method === "POST") {
        const admin = env.REGISTRY_ADMIN_TOKEN;
        if (admin) {
          const h = request.headers.get("X-Admin-Token") || "";
          if (h !== admin) return json({ ok: false, error: "Forbidden" }, 403, origin);
        } else {
          const { error } = await requireUser(request, env, origin);
          if (error) return error;
        }
        if (!persistConfigured(env)) {
          return json({ ok: false, error: "Sheets not configured" }, 503, origin);
        }
        await ensureAllSheets(env);
        return json({ ok: true, message: "Sheets ensured" }, 200, origin);
      }

      // —— Score (Groq) ——
      if (url.pathname === "/api/score" && request.method === "POST") {
        if (!env.GROQ_API_KEY) {
          return json({ ok: false, error: "Score not configured (need GROQ_API_KEY)" }, 503, origin);
        }
        const body = await request.json();
        const out = await runGroqScore(env.GROQ_API_KEY, body || {});
        if (!out.ok) return json({ ok: false, error: out.error }, out.status, origin);
        return json(
          { ok: true, provider: out.provider, model: out.model, ...out.result },
          200,
          origin
        );
      }

      // —— STT ——
      if (url.pathname === "/api/stt" && request.method === "POST") {
        const key = env.GROQ_API_KEY || env.OPENAI_API_KEY;
        if (!key) return json({ ok: false, error: "STT not configured" }, 503, origin);

        const body = await request.json();
        const b64 = String(body?.audio || "").replace(/^data:[^;]+;base64,/, "");
        const mime = String(body?.mime || "audio/webm").split(";")[0].trim() || "audio/webm";
        const language = String(body?.language || "en").slice(0, 8);
        if (!b64) return json({ ok: false, error: "audio is required" }, 400, origin);

        const binary = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        if (binary.byteLength > 10 * 1024 * 1024) {
          return json({ ok: false, error: "audio too large (max 10MB)" }, 400, origin);
        }

        const ext = mime.includes("mp4") || mime.includes("m4a")
          ? "m4a"
          : mime.includes("ogg")
            ? "ogg"
            : mime.includes("wav")
              ? "wav"
              : mime.includes("mpeg") || mime.includes("mp3")
                ? "mp3"
                : "webm";

        const form = new FormData();
        form.append("file", new Blob([binary], { type: mime }), `speech.${ext}`);
        form.append("language", language);
        form.append("response_format", "json");

        let upstreamUrl;
        let provider;
        if (env.GROQ_API_KEY) {
          provider = "groq";
          upstreamUrl = "https://api.groq.com/openai/v1/audio/transcriptions";
          form.append("model", "whisper-large-v3-turbo");
        } else {
          provider = "openai";
          upstreamUrl = "https://api.openai.com/v1/audio/transcriptions";
          form.append("model", "whisper-1");
        }

        const upstream = await fetch(upstreamUrl, {
          method: "POST",
          headers: { Authorization: `Bearer ${key}` },
          body: form,
        });

        if (!upstream.ok) {
          let detail = `STT upstream ${upstream.status}`;
          try {
            const err = await upstream.json();
            if (err?.error?.message) detail = String(err.error.message);
          } catch (_) {}
          return json({ ok: false, error: detail }, 502, origin);
        }

        const data = await upstream.json();
        return json({ ok: true, text: String(data?.text || "").trim(), provider }, 200, origin);
      }

      return json({ ok: false, error: "not found" }, 404, origin);
    } catch (err) {
      const status = err?.status || 502;
      return json({ ok: false, error: err?.message || "Request failed" }, status, origin);
    }
  },
};
