# HN


Built with **Node.js + Express**. Content is taken from `resume-coming-soon.png` (CV placeholder). Credly badges are linked and served locally.

## Run with Docker Compose

```bash
cd CKA/hieu-portfolio
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

Stop:


```bash
docker compose down
```

## Run locally (without Docker)

```bash
cd CKA/hieu-portfolio
npm install
npm start
```

Dev reload:

```bash
npm run dev
```

### IELTS mic (Whisper — dễ chịu accent hơn Web Speech)

Browser Web Speech (Google) hay kén phát âm. Thu âm kiểu DOL → **Whisper** chuyển chữ.

**Local**

```bash
export GROQ_API_KEY=gsk_...   # hoặc OPENAI_API_KEY
npm start
```

**GitHub Pages (TEMP test)** — workflow inject `GROQ_API_KEY` vào JS công khai (lộ key).  
Chỉ để test; xong thì rotate key + chuyển Cloudflare Worker.

→ [`docs/ielts-stt-github-pages.md`](docs/ielts-stt-github-pages.md)

Push `main` (đã có Secret `GROQ_API_KEY`) → Actions **Deploy GitHub Pages** → mic dùng Groq Whisper.


## Endpoints

| Path | Description |
| --- | --- |
| `/` | Portfolio |
| `/cv/resume-coming-soon.png` | Resume placeholder (coming soon) |
| `/api/health` | Health check |
| `/api/profile` | Profile JSON |
| `POST /api/contact` | Contact form (logged to container stdout) |
