/**
 * IELTS STT config
 *
 * Local:
 *   - Leave GROQ key empty and run `GROQ_API_KEY=... npm start` (uses /api/stt), OR
 *   - TEMP test: paste key below (do NOT commit a real key).
 *
 * GitHub Pages:
 *   - Actions overwrites this file from repo Secret GROQ_API_KEY (TEMPORARY insecure mode).
 *   - Anyone can read the key in DevTools — rotate key after switching to Cloudflare Worker.
 */
window.IELTS_STT_BASE = "";
window.IELTS_GROQ_API_KEY = ""; // TEMP: paste gsk_... for local browser test, or leave empty
window.IELTS_STT_INSECURE_BROWSER_KEY = true; // allow browser→Groq when key is set
