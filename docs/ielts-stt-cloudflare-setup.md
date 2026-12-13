# Setup Cloudflare Worker (an toàn) — từng bước

Flow cuối:

```text
Browser (imhieu.info)
  → POST https://ielts-stt.xxx.workers.dev/api/stt
  → Worker đọc env GROQ_API_KEY
  → Groq Whisper
```

Pages **không** chứa `gsk_...`.

---

## Bước 0 — Rotate key (nên làm)

Key cũ từng lộ trên `ielts-stt-config.js`.

1. https://console.groq.com → API Keys  
2. **Delete / revoke** key cũ  
3. **Create** key mới → copy `gsk_...`  
4. GitHub repo → Settings → Secrets → Actions → edit `GROQ_API_KEY` → dán key mới

---

## Bước 1 — Cloudflare account + token (permission tối thiểu)

1. Đăng ký/login: https://dash.cloudflare.com (free OK)  
2. Sidebar trái → **Workers & Pages** (bật nếu được hỏi)  
3. Ghi **Account ID**: Workers overview → bên phải / overview có Account ID  
4. Avatar → **My Profile** → **API Tokens** → **Create Token**  
5. Chọn **Create Custom Token** (đừng dùng “Edit Cloudflare Workers” — template đó thừa KV/R2/Routes/User)  
6. Name ví dụ: `hieu-profile-ielts-stt-deploy`  
7. **Permissions** — chỉ cần 2 dòng Account:

| Type | Item | Access |
|------|------|--------|
| Account | **Workers Scripts** | **Edit** |
| Account | **Account Settings** | **Read** |

Giải thích ngắn:
- **Workers Scripts → Edit**: `wrangler deploy` + `wrangler secret put GROQ_API_KEY`
- **Account Settings → Read**: Wrangler cần để resolve account (thiếu dễ lỗi auth `10000` / memberships)

**Không cần** (Worker `ielts-stt` không dùng): Workers KV, R2, D1, Queues, Workers Routes, Zone DNS, User Details, billing, “All resources”.

8. **Account Resources**: Include → **Specific account** → chọn đúng account (không All accounts)  
9. Zone Resources: có thể để mặc định / không cần zone  
10. Continue → Create Token → **copy ngay** (chỉ hiện 1 lần)

> Template “Edit Cloudflare Workers” cũng chạy được nhưng rộng hơn (KV Write, R2 Write, Workers Routes trên zone, User Details/Memberships Read). Prefer Custom như bảng trên.

---

## Bước 2 — GitHub Secrets

Repo `hieu-profile` → **Settings → Secrets and variables → Actions → Secrets**:

| Name | Value |
|------|--------|
| `GROQ_API_KEY` | `gsk_...` (key **mới**) |
| `CLOUDFLARE_API_TOKEN` | token bước 1 |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID bước 1 |

---

## Bước 3 — Deploy Worker

1. Actions → **Deploy IELTS STT Worker** → **Run workflow**  
2. Đợi xanh  
3. Trong log **Deploy worker** / notice: copy URL dạng  
   `https://ielts-stt.<subdomain>.workers.dev`

Kiểm tra Worker (không lộ key):

```bash
curl -s https://ielts-stt.<subdomain>.workers.dev/api/stt/status
# On-page IELTS score (same GROQ_API_KEY → Groq Llama chat)
curl -s -X POST https://ielts-stt.<subdomain>.workers.dev/api/score \
  -H 'Content-Type: application/json' \
  -d '{"mode":"step3","transcript":"I living in a flat.","question":"Where do you live?"}'
```

Kỳ vọng:

```json
{"ok":true,"available":true,"provider":"groq",...}
```

`available:false` → secret `GROQ_API_KEY` chưa sync vào Worker (re-run workflow).

---

## Bước 4 — Variable cho Pages

Settings → Secrets and variables → Actions → tab **Variables** → New:

| Name | Value |
|------|--------|
| `STT_API_BASE` | `https://ielts-stt.<subdomain>.workers.dev` (**không** `/` cuối) |

Đây chỉ là URL công khai — **không** phải API key.

---

## Bước 5 — Redeploy Pages

1. Actions → **Deploy GitHub Pages** → Run workflow  
2. Log **Write IELTS STT config** phải thấy:
   - `IELTS_STT_BASE=(set)`
   - file config **không** có `gsk_`

---

## Bước 6 — Verify an toàn + mic hoạt động

### A. Key không còn plain text trên Pages

Mở:

```text
https://imhieu.info/js/ielts-stt-config.js
```

Phải giống:

```js
window.IELTS_STT_BASE = "https://ielts-stt....workers.dev";
window.IELTS_GROQ_API_KEY = "";
window.IELTS_STT_INSECURE_BROWSER_KEY = false;
```

Search `gsk_` trên site → **0 kết quả**.

Console:

```js
window.IELTS_GROQ_API_KEY   // ""
window.IELTS_STT_BASE       // "https://ielts-stt...."
```

### B. Mic dùng Worker

1. Mở `/blog/ielts-speaking/accommodation/` (hard refresh)  
2. Hint mic: Whisper / groq (không còn chữ TEMP key trong browser)  
3. DevTools → Network → bấm mic → nói → dừng  
4. Thấy request tới **`…workers.dev/api/stt`** (không phải `api.groq.com` từ browser)  
5. Status **200**, text vào ô

### C. Worker status

```bash
curl -s "$STT_API_BASE/api/stt/status"
```

---

## Local vẫn dùng env (không đụng Cloudflare)

```bash
export GROQ_API_KEY=gsk_...   # key mới
cd CKA/hieu-portfolio && npm start
# IELTS_STT_BASE="" → gọi http://localhost:3000/api/stt (server.js đọc process.env)
```

---

## Checklist nhanh

- [ ] Revoke key cũ  
- [ ] Secret `GROQ_API_KEY` (mới) + `CLOUDFLARE_*`  
- [ ] Run **Deploy IELTS STT Worker**  
- [ ] Variable `STT_API_BASE`  
- [ ] Run **Deploy GitHub Pages**  
- [ ] `ielts-stt-config.js` không có `gsk_`  
- [ ] Mic → Network gọi `workers.dev/api/stt` → 200  
