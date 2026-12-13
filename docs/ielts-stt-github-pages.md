# IELTS Whisper STT + GitHub Pages

**Setup an toàn (Cloudflare):** xem [`ielts-stt-cloudflare-setup.md`](ielts-stt-cloudflare-setup.md).

Pages chỉ chứa `STT_API_BASE` (URL Worker). Key nằm Worker secret / `server.js` env.

---

## Kiến trúc (Cloudflare Worker)

GitHub Pages chỉ host **file tĩnh** (`public/`).  
Key nên nằm server-side.

Cách đúng:

| Thành phần | Chứa gì |
|------------|---------|
| GitHub Pages (`imhieu.info`) | HTML/CSS/JS + `IELTS_STT_BASE` (URL công khai) |
| Cloudflare Worker `ielts-stt` | `GROQ_API_KEY` (secret, server-side) |
| Repo Secret `GROQ_API_KEY` | Chỉ dùng trong Actions → đẩy vào Worker |

```text
Browser  →  Pages (static)
         →  POST https://ielts-stt....workers.dev/api/stt
         →  Worker + GROQ_API_KEY  →  Groq Whisper
```

## Checklist setup (một lần)

### 1. Secret đã có
- [x] `GROQ_API_KEY` (Repository secret)

### 2. Thêm 2 secret Cloudflare (bắt buộc để deploy Worker)

1. Tạo tài khoản free: https://dash.cloudflare.com  
2. **Workers & Pages** → tạo quyền dùng Workers  
3. **My Profile → API Tokens → Create Token**  
   - Template: **Edit Cloudflare Workers** (hoặc custom: Account → Workers Scripts Edit)  
4. Copy **Account ID** (sidebar Workers overview)

Thêm vào repo → Settings → Secrets and variables → Actions:

| Secret | Giá trị |
|--------|---------|
| `CLOUDFLARE_API_TOKEN` | token vừa tạo |
| `CLOUDFLARE_ACCOUNT_ID` | account id |

### 3. Deploy Worker

- Actions → **Deploy IELTS STT Worker** → Run workflow  
- Hoặc push thay đổi trong `workers/ielts-stt/`  
- Log sẽ deploy worker tên `ielts-stt`  
- URL dạng: `https://ielts-stt.<subdomain>.workers.dev`

Kiểm tra:

```bash
curl -s https://ielts-stt.<subdomain>.workers.dev/api/stt/status
# {"ok":true,"available":true,"provider":"groq",...}
```

### 4. Gắn URL vào Pages (Variable — không phải Secret)

Settings → Secrets and variables → Actions → tab **Variables** → New variable:

| Name | Value |
|------|--------|
| `STT_API_BASE` | `https://ielts-stt.<subdomain>.workers.dev` (không có `/` cuối) |

### 5. Redeploy Pages

Actions → **Deploy GitHub Pages** → Run workflow  

Workflow ghi `public/js/ielts-stt-config.js` với `window.IELTS_STT_BASE = "..."`.

Mở bài Accommodation → hint mic phải hiện **Whisper (groq)**.

## Local (Docker / npm)

```bash
export GROQ_API_KEY=gsk_...
npm start
# IELTS_STT_BASE="" → gọi cùng origin /api/stt (server.js)
```

## Không làm

- ❌ Commit `.env` / hardcode `gsk_...` vào `public/`  
- ❌ `echo ${{ secrets.GROQ_API_KEY }}` ra log PR  
- ❌ Build Pages với key trong bundle JS  
