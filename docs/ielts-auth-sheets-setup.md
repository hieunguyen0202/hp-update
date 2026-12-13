# IELTS Speaking Auth + Google Sheets — hướng dẫn từng click

Mục tiêu: sau khi làm xong phần Google + dán secret vào **GitHub**, bạn chỉ cần:

1. Commit / push source  
2. Chạy workflow **Deploy IELTS STT Worker**  
3. Chạy workflow **Deploy GitHub Pages** (hoặc Pages tự chạy khi push `main`)

**Không cần** chạy `wrangler secret put` trên máy nếu bạn làm đúng các bước dưới (workflow sẽ đẩy secret từ GitHub → Cloudflare Worker).

---

## Bạn dán secret ở đâu?

| Tên | Dán ở đâu? | Ai đọc? |
|-----|------------|---------|
| `CLOUDFLARE_API_TOKEN` | GitHub → Settings → Secrets and variables → **Actions** → Secrets | Workflow deploy Worker |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions Secrets | Workflow deploy Worker |
| `GROQ_API_KEY` | GitHub Actions Secrets | Workflow → đồng bộ vào Worker |
| `AUTH_JWT_SECRET` | GitHub Actions Secrets (**mới**) | Workflow → Worker (ký JWT login) |
| `GOOGLE_SHEET_ID` | GitHub Actions Secrets (**mới**) | Workflow → Worker |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | GitHub Actions Secrets (**mới**) | Workflow → Worker |
| `REGISTRY_ADMIN_TOKEN` | GitHub Actions Secrets (tuỳ chọn) | Workflow → Worker |
| `STT_API_BASE` | GitHub → Settings → Secrets and variables → **Actions** → tab **Variables** (không phải Secrets) | Workflow **Pages** ghi vào `ielts-stt-config.js` |

> **Không** dán Google JSON / JWT / Groq vào code, Pages env, hay browser.  
> Worker Cloudflare nhận secret qua `wrangler secret put` trong GitHub Actions — bạn chỉ cần khai báo trên GitHub.

---

## Phần A — Google Sheet (click từng bước)

### A1. Tạo spreadsheet

1. Mở [https://drive.google.com](https://drive.google.com) (đăng nhập Google của bạn).  
2. **New** → **Google Sheets** → **Blank spreadsheet**.  
3. Đổi tên (góc trên trái) thành ví dụ: `IELTS-Speaking-Cloud`.  
4. Nhìn URL thanh địa chỉ, dạng:

   `https://docs.google.com/spreadsheets/d/1AbCxxxxxxxxxxxxxxxxxxxxxxxxxxxx/edit#gid=0`

5. Copy đoạn giữa `/d/` và `/edit` — đó là **`GOOGLE_SHEET_ID`**.  
   Ví dụ ID: `1AbCxxxxxxxxxxxxxxxxxxxxxxxxxxxx`  
6. Giữ tab Sheet này mở (sẽ share cho Service Account ở bước B5).

> Không cần tự tạo tab `users` / `progress`… Worker sẽ tạo khi bạn Sign up / gọi init lần đầu.

---

## Phần B — Google Cloud Service Account (click từng bước)

### B1. Mở / tạo project

1. Mở [https://console.cloud.google.com/](https://console.cloud.google.com/).  
2. Trên thanh trên cùng, click tên project (hoặc **Select a project**).  
3. **New Project**:
   - Project name: ví dụ `ielts-speaking-sheets`
   - Click **Create**
4. Đợi tạo xong → chọn đúng project vừa tạo trên thanh trên.

### B2. Bật Google Sheets API

1. Trong search bar của Console, gõ: `Google Sheets API`  
2. Click kết quả **Google Sheets API**.  
3. Click **Enable** (nếu đã Enable thì bỏ qua).

### B3. Tạo Service Account

1. Menu trái (≡) → **IAM & Admin** → **Service Accounts**  
   (hoặc search `Service Accounts`).  
2. Click **+ Create service account**.  
3. **Service account name**: ví dụ `ielts-sheets-writer`  
4. Click **Create and continue**.  
5. (Optional) Grant role — có thể **Skip** / **Continue** (quyền vào Sheet lấy bằng Share Editor, không cần role project).  
6. Click **Done**.

### B4. Tạo JSON key (file tải về)

1. Trong danh sách Service Accounts, click vào SA vừa tạo (`ielts-sheets-writer@...`).  
2. Tab **Keys**.  
3. **Add key** → **Create new key**.  
4. Chọn **JSON** → **Create**.  
5. File `.json` tải về máy (vd. `ielts-speaking-sheets-xxxxx.json`).  
6. Mở file bằng VS Code / TextEdit — bạn sẽ thấy dạng:

```json
{
  "type": "service_account",
  "project_id": "...",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "ielts-sheets-writer@....iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "...",
  "token_uri": "...",
  ...
}
```

7. Copy **toàn bộ** nội dung file (cả `{` … `}`) — đây là giá trị **`GOOGLE_SERVICE_ACCOUNT_JSON`**.  
8. Copy riêng trường **`client_email`** (dạng `...@....iam.gserviceaccount.com`) để share Sheet.

### B5. Share Sheet cho Service Account (bắt buộc)

1. Quay lại Google Sheet `IELTS-Speaking-Cloud`.  
2. Click **Share** (góc phải trên).  
3. Dán `client_email` của Service Account.  
4. Quyền: **Editor**.  
5. Bỏ tick “Notify people” nếu có (SA không đọc email).  
6. Click **Share** / **Send**.

Nếu quên bước này, Worker sẽ lỗi kiểu `The caller does not have permission`.

---

## Phần C — Dán vào GitHub repo Settings (click từng bước)

Repo: **hieu-portfolio** (repo chứa `workers/ielts-stt`).

### C1. Mở Secrets

1. GitHub → mở repo portfolio.  
2. **Settings** (tab repo, không phải profile).  
3. Trái: **Secrets and variables** → **Actions**.  
4. Tab **Secrets** → **Repository secrets**.

### C2. Secret đã có (giữ nguyên nếu đã set trước đó)

Kiểm tra đã có:

- `GROQ_API_KEY`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Nếu thiếu → **New repository secret** từng cái (giống lúc setup STT).

### C3. Thêm 3 secret mới (Auth + Sheets)

Click **New repository secret** lần lượt:

#### 1) `AUTH_JWT_SECRET`

- **Name:** đúng `AUTH_JWT_SECRET`  
- **Secret:** chuỗi ngẫu nhiên ≥ 16 ký tự  
  Ví dụ tạo nhanh trên máy:

  ```bash
  openssl rand -hex 32
  ```

  Copy output dán vào ô Secret → **Add secret**.

#### 2) `GOOGLE_SHEET_ID`

- **Name:** `GOOGLE_SHEET_ID`  
- **Secret:** chỉ ID sheet (phần A1), **không** dán cả URL.  
- **Add secret**.

#### 3) `GOOGLE_SERVICE_ACCOUNT_JSON`

- **Name:** `GOOGLE_SERVICE_ACCOUNT_JSON`  
- **Secret:** dán **nguyên file JSON** đã tải (phần B4), một khối từ `{` đến `}`.  
- **Add secret**.

> GitHub secret cho phép nhiều dòng. Không cần ép thành 1 dòng.

#### (Tuỳ chọn) `REGISTRY_ADMIN_TOKEN`

- Chuỗi random dùng khi gọi `/api/lessons/register` / `/api/sheets/init` không qua user login.  
- Có thể bỏ qua lúc đầu (Sign up trên web rồi gọi API bằng JWT cũng được).

### C4. Variable `STT_API_BASE` (không phải Secret)

1. Cùng trang **Secrets and variables** → **Actions**.  
2. Tab **Variables** (không phải Secrets).  
3. Nếu chưa có: **New repository variable**  
   - **Name:** `STT_API_BASE`  
   - **Value:** URL Worker, không slash cuối, ví dụ:

     `https://ielts-stt.<subdomain>.workers.dev`

4. URL này lấy từ lần chạy workflow Worker trước (log `Worker URL: …`) hoặc Cloudflare Dashboard → Workers → `ielts-stt` → URL.  
5. Nếu đã set từ lúc STT → **giữ nguyên**, không đổi trừ khi Worker URL đổi.

---

## Phần D — Commit code + chạy đúng 2 workflow

### D1. Commit & push

Commit toàn bộ thay đổi source (Worker auth, `ielts-auth.js`, docs…) rồi `git push origin main`.

### D2. Workflow 1 — Deploy IELTS STT Worker

1. GitHub repo → tab **Actions**.  
2. Trái: chọn workflow **Deploy IELTS STT Worker**.  
3. **Run workflow** → branch `main` → **Run workflow**.  
4. Đợi job xanh.  
5. Mở log step deploy — xác nhận có notice Worker URL.  
6. Workflow sẽ `wrangler secret put` các key:  
   `GROQ_API_KEY`, `AUTH_JWT_SECRET`, `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`  
   (và `REGISTRY_ADMIN_TOKEN` nếu bạn đã tạo secret đó).

### D3. Workflow 2 — Deploy GitHub Pages

1. Actions → **Deploy GitHub Pages** (hoặc tên workflow Pages trong repo, thường `pages.yml`).  
2. **Run workflow** (nếu không tự chạy sau push).  
3. Đợi deploy xong.  
4. Hard refresh trang IELTS Speaking.

### D4. Kiểm tra nhanh trên web

1. Mở `https://imhieu.info/blog/ielts-speaking/` (hoặc domain của bạn).  
2. Thấy nút **Login** / **Sign up**.  
3. **Sign up** email + password (≥ 8 ký tự).  
4. Mở lại Google Sheet — sẽ thấy các tab `users`, `progress`, … và 1 dòng user (password là hash, không đọc được plaintext).  
5. Tick 1 mốc roadmap → refresh / login lại → tiến trình còn.  
6. Vào lesson → **Chấm trên trang** → sheet `scores` có dòng mới.

### D5. (Tuỳ chọn) Đăng ký 144 lesson vào `lessons_registry`

Sau khi đã Sign up trên web, lấy JWT từ DevTools → Application → Local Storage → `ielts_auth_token`, rồi:

```bash
cd CKA/hieu-portfolio
STT_API_BASE='https://ielts-stt.YOUR.workers.dev' \
IELTS_AUTH_TOKEN='paste_jwt_here' \
node scripts/register-ielts-lessons.mjs
```

Hoặc nếu có `REGISTRY_ADMIN_TOKEN`:

```bash
STT_API_BASE='https://...' \
REGISTRY_ADMIN_TOKEN='...' \
node scripts/register-ielts-lessons.mjs
```

---

## Phần E — Checklist “xong chưa?”

- [ ] Sheet đã tạo + copy đúng `GOOGLE_SHEET_ID`  
- [ ] Sheets API Enabled  
- [ ] JSON key đã tải + share Sheet cho `client_email` quyền **Editor**  
- [ ] GitHub Secrets: `AUTH_JWT_SECRET`, `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` (+ 3 secret CF/Groq cũ)  
- [ ] GitHub Variable: `STT_API_BASE`  
- [ ] Đã chạy **Deploy IELTS STT Worker** (xanh)  
- [ ] Đã chạy **Deploy GitHub Pages** (xanh)  
- [ ] Sign up trên web OK, thấy dòng trong sheet `users`

---

## Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Cách xử |
|------------|-------------|---------|
| Sign up: `Sheets not configured` | Thiếu secret trên Worker / chưa chạy deploy-stt sau khi thêm secret | Check GitHub Secrets tên đúng → Run lại **Deploy IELTS STT Worker** |
| `The caller does not have permission` | Chưa Share Sheet cho `client_email` | B5 lại, quyền Editor |
| Login OK nhưng progress mất sau F5 | Chưa login / `STT_API_BASE` sai → request lệch origin | Variable `STT_API_BASE` đúng Worker URL, hard refresh |
| Pages vẫn gọi `/api/...` trên imhieu.info | `STT_API_BASE` trống hoặc chưa redeploy Pages | Set Variable + Run Pages workflow |
| JSON secret lỗi parse | Dán thiếu `{` `}` hoặc cắt `private_key` | Dán lại nguyên file JSON |

---

## R2 audio (tuỳ chọn, làm sau)

Progress + scores **không cần** R2. Khi muốn lưu mic lên cloud:

1. Cloudflare Dashboard → R2 → Create bucket `ielts-speaking-audio`  
2. Uncomment `[[r2_buckets]]` trong `workers/ielts-stt/wrangler.toml`  
3. Commit + Run **Deploy IELTS STT Worker** lại  

---

## Tóm tắt flow bạn muốn

```
[Google Sheet + SA JSON]  →  dán vào GitHub Actions Secrets
[STT_API_BASE]            →  GitHub Actions Variables
         ↓
git push
         ↓
Actions: Deploy IELTS STT Worker   ← đẩy code + secrets vào Cloudflare
Actions: Deploy GitHub Pages       ← site có Login/Sign up
         ↓
Sign up trên /blog/ielts-speaking/
```
