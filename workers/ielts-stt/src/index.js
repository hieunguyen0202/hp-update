/**
 * IELTS STT + score proxy — Cloudflare Worker
 * Keeps GROQ_API_KEY server-side. Used by GitHub Pages frontend.
 */

import { runGroqScore } from "./score.mjs";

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
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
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

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/api/stt/status" && request.method === "GET") {
      const available = Boolean(env.GROQ_API_KEY || env.OPENAI_API_KEY);
      const scoreAvailable = Boolean(env.GROQ_API_KEY);
      return json(
        {
          ok: true,
          available,
          scoreAvailable,
          provider: env.GROQ_API_KEY ? "groq" : env.OPENAI_API_KEY ? "openai" : null,
          hint: available
            ? "Whisper STT ready (Cloudflare Worker)"
            : "Set GROQ_API_KEY worker secret",
        },
        200,
        origin
      );
    }

    if (url.pathname === "/api/score" && request.method === "POST") {
      if (!env.GROQ_API_KEY) {
        return json({ ok: false, error: "Score not configured (need GROQ_API_KEY)" }, 503, origin);
      }
      try {
        const body = await request.json();
        const out = await runGroqScore(env.GROQ_API_KEY, body || {});
        if (!out.ok) return json({ ok: false, error: out.error }, out.status, origin);
        return json(
          { ok: true, provider: out.provider, model: out.model, ...out.result },
          200,
          origin
        );
      } catch (err) {
        return json({ ok: false, error: err?.message || "Score failed" }, 502, origin);
      }
    }

    if (url.pathname === "/api/stt" && request.method === "POST") {
      const key = env.GROQ_API_KEY || env.OPENAI_API_KEY;
      if (!key) {
        return json({ ok: false, error: "STT not configured" }, 503, origin);
      }

      try {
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
      } catch (err) {
        return json({ ok: false, error: err?.message || "STT failed" }, 502, origin);
      }
    }

    return json({ ok: false, error: "not found" }, 404, origin);
  },
};
