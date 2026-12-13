/**
 * Local default: empty base → same-origin Node `/api/stt` when `npm start` + GROQ_API_KEY.
 * GitHub Pages: Actions overwrites with STT_API_BASE only (Cloudflare Worker URL).
 * Never put a real gsk_ key in this committed file.
 */
window.IELTS_STT_BASE = "";
window.IELTS_GROQ_API_KEY = "";
window.IELTS_STT_INSECURE_BROWSER_KEY = false;
