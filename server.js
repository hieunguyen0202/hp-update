const express = require('express');
const path = require('path');
const cors = require('cors');
const profile = require('./data/profile.json');

const app = express();
const PORT = process.env.PORT || 3000;
const TTS_URL = 'https://tts.nhohoai.vn/tts';
const ALLOWED_VOICES = new Set([
  'en-US-AriaNeural',
  'en-US-GuyNeural',
  'en-US-JennyNeural',
  'en-GB-SoniaNeural',
  'en-GB-RyanNeural',
  'en-AU-NatashaNeural',
]);
const ALLOWED_RATES = new Set(['-25%', '-10%', '+0%', '+25%', '+50%']);

app.disable('x-powered-by');
app.use(cors());
// 12mb so /api/stt can accept short webm clips; other JSON routes stay small in practice
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

const GROQ_API_KEY = String(process.env.GROQ_API_KEY || '').trim();
const OPENAI_API_KEY = String(process.env.OPENAI_API_KEY || '').trim();

function sttProvider() {
  if (GROQ_API_KEY) return 'groq';
  if (OPENAI_API_KEY) return 'openai';
  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.get('/api/profile', (_req, res) => {
  res.json(profile);
});

/** Whisper STT availability for IELTS mic (accent-friendly vs browser Web Speech). */
app.get('/api/stt/status', (_req, res) => {
  const provider = sttProvider();
  res.json({
    ok: true,
    available: Boolean(provider),
    scoreAvailable: Boolean(GROQ_API_KEY),
    provider,
    hint: provider
      ? 'Whisper STT ready (better with non-native accents)'
      : 'Set GROQ_API_KEY or OPENAI_API_KEY for Whisper; otherwise browser Web Speech fallback',
  });
});

/**
 * IELTS Speaking score via Groq chat (same key as Whisper).
 * Body: { mode: 'step3'|'mock', transcript, topic?, question?, frameworkId?, mustUse?, questions? }
 */
app.post('/api/score', async (req, res) => {
  if (!GROQ_API_KEY) {
    return res.status(503).json({
      ok: false,
      error: 'Score not configured. Set GROQ_API_KEY.',
    });
  }
  try {
    const { runGroqScore } = await import('./workers/ielts-stt/src/score.mjs');
    const out = await runGroqScore(GROQ_API_KEY, req.body || {});
    if (!out.ok) return res.status(out.status).json({ ok: false, error: out.error });
    return res.json({ ok: true, provider: out.provider, model: out.model, ...out.result });
  } catch (err) {
    console.error('[score]', err?.message || err);
    return res.status(502).json({ ok: false, error: err?.message || 'Score failed' });
  }
});

/**
 * Transcribe short spoken English via Whisper (Groq preferred, else OpenAI).
 * Body JSON: { audio: base64, mime?: string, language?: 'en' }
 */
app.post('/api/stt', async (req, res) => {
  const provider = sttProvider();
  if (!provider) {
    return res.status(503).json({
      ok: false,
      error: 'STT not configured. Set GROQ_API_KEY or OPENAI_API_KEY.',
    });
  }

  try {
    const b64 = String(req.body?.audio || '').replace(/^data:[^;]+;base64,/, '');
    const mime = String(req.body?.mime || 'audio/webm').split(';')[0].trim() || 'audio/webm';
    const language = String(req.body?.language || 'en').slice(0, 8);

    if (!b64) return res.status(400).json({ ok: false, error: 'audio is required' });
    const buf = Buffer.from(b64, 'base64');
    if (!buf.length) return res.status(400).json({ ok: false, error: 'empty audio' });
    if (buf.length > 10 * 1024 * 1024) {
      return res.status(400).json({ ok: false, error: 'audio too large (max 10MB)' });
    }

    const ext = mime.includes('mp4') || mime.includes('m4a')
      ? 'm4a'
      : mime.includes('ogg')
        ? 'ogg'
        : mime.includes('wav')
          ? 'wav'
          : mime.includes('mpeg') || mime.includes('mp3')
            ? 'mp3'
            : 'webm';

    const form = new FormData();
    form.append('file', new Blob([buf], { type: mime }), `speech.${ext}`);
    form.append('language', language);
    form.append('response_format', 'json');

    let url;
    let key;
    if (provider === 'groq') {
      url = 'https://api.groq.com/openai/v1/audio/transcriptions';
      key = GROQ_API_KEY;
      form.append('model', 'whisper-large-v3-turbo');
    } else {
      url = 'https://api.openai.com/v1/audio/transcriptions';
      key = OPENAI_API_KEY;
      form.append('model', 'whisper-1');
    }

    const upstream = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });

    if (!upstream.ok) {
      let detail = `STT upstream ${upstream.status}`;
      try {
        const err = await upstream.json();
        if (err?.error?.message) detail = String(err.error.message);
        else if (err?.message) detail = String(err.message);
      } catch (_) {}
      console.error('[stt]', detail);
      return res.status(502).json({ ok: false, error: detail });
    }

    const data = await upstream.json();
    const text = String(data?.text || '').trim();
    res.json({ ok: true, text, provider });
  } catch (err) {
    console.error('[stt]', err?.message || err);
    res.status(502).json({ ok: false, error: 'STT failed' });
  }
});

/**
 * Proxy Tempo/Nhớ Hoài Azure Neural TTS (Aria/Guy/…) with word timeline.
 * Returns JSON: { audio: base64 mp3, words: [{t,d,w}], mime }.
 */
app.post('/api/tts', async (req, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    const voice = String(req.body?.voice || 'en-US-AriaNeural');
    const voiceB = String(req.body?.voice_b || req.body?.voiceB || '').trim();
    const rate = String(req.body?.rate || '+0%');

    if (!text) return res.status(400).json({ ok: false, error: 'text is required' });
    if (text.length > 5000) return res.status(400).json({ ok: false, error: 'text too long (max 5000)' });
    if (!ALLOWED_VOICES.has(voice)) return res.status(400).json({ ok: false, error: 'invalid voice' });
    if (voiceB && !ALLOWED_VOICES.has(voiceB)) {
      return res.status(400).json({ ok: false, error: 'invalid voice_b' });
    }
    if (!ALLOWED_RATES.has(rate)) return res.status(400).json({ ok: false, error: 'invalid rate' });

    const params = new URLSearchParams({ text, voice, rate, timeline: '1' });
    if (voiceB) params.set('voice_b', voiceB);

    const upstream = await fetch(TTS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: 'https://tempo.nhohoai.vn',
        Referer: 'https://tempo.nhohoai.vn/',
        'User-Agent': 'hieu-portfolio-tts-proxy/1.0',
      },
      body: params.toString(),
    });

    if (!upstream.ok) {
      let detail = `TTS upstream ${upstream.status}`;
      try {
        const err = await upstream.json();
        if (err?.detail) detail = String(err.detail);
      } catch (_) {}
      return res.status(502).json({ ok: false, error: detail });
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    const audioChunks = [];
    const words = [];
    let offset = 0;
    while (offset + 5 <= buf.length) {
      const type = buf[offset];
      const len = buf.readUInt32BE(offset + 1);
      offset += 5;
      if (offset + len > buf.length) break;
      const payload = buf.subarray(offset, offset + len);
      offset += len;
      if (type === 0) audioChunks.push(payload);
      else if (type === 1) {
        try {
          words.push(JSON.parse(payload.toString('utf8')));
        } catch (_) {}
      }
    }

    const audio = Buffer.concat(audioChunks);
    if (!audio.length) {
      return res.status(502).json({ ok: false, error: 'empty audio from TTS' });
    }

    res.json({
      ok: true,
      mime: 'audio/mpeg',
      audio: audio.toString('base64'),
      words,
      duration: words.length
        ? words[words.length - 1].t + (words[words.length - 1].d || 0)
        : null,
    });
  } catch (err) {
    console.error('[tts]', err?.message || err);
    res.status(502).json({ ok: false, error: 'TTS proxy failed' });
  }
});

app.post('/api/contact', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const message = String(req.body?.message || '').trim();

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'name, email, and message are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'invalid email' });
  }

  console.log('[contact]', new Date().toISOString(), {
    name,
    email,
    message: message.slice(0, 800),
  });

  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Portfolio listening on http://0.0.0.0:${PORT}`);
});
