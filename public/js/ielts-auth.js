/**
 * IELTS Speaking-only auth + Sheets sync (via STT Worker).
 * Login/Signup UI mounts only on IELTS Speaking pages.
 */
(() => {
  const TOKEN_KEY = "ielts_auth_token";
  const USER_KEY = "ielts_auth_user";
  const LOCAL_DONE = "ielts-speaking-roadmap-done";

  const sttBase = () => String(window.IELTS_STT_BASE || "").replace(/\/$/, "");
  const api = (path) => `${sttBase()}${path}`;

  const getToken = () => localStorage.getItem(TOKEN_KEY) || "";
  const getUser = () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch (_) {
      return null;
    }
  };
  const setSession = (token, user) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  };
  const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  const authHeaders = () => {
    const t = getToken();
    return t
      ? { "Content-Type": "application/json", Authorization: `Bearer ${t}` }
      : { "Content-Type": "application/json" };
  };

  const request = async (path, opts = {}) => {
    if (!sttBase()) {
      const err = new Error("STT_API_BASE / Worker URL chưa cấu hình");
      err.status = 503;
      throw err;
    }
    const res = await fetch(api(path), {
      ...opts,
      headers: { ...authHeaders(), ...(opts.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      const err = new Error(data?.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  };

  window.IeltsAuth = {
    getToken,
    getUser,
    isLoggedIn: () => Boolean(getToken()),
    logout: () => {
      clearSession();
      window.dispatchEvent(new CustomEvent("ielts-auth-changed"));
    },
    signup: async (email, password) => {
      const data = await request("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(data.token, { userId: data.userId, email: data.email });
      window.dispatchEvent(new CustomEvent("ielts-auth-changed"));
      return data;
    },
    login: async (email, password) => {
      const data = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(data.token, { userId: data.userId, email: data.email });
      window.dispatchEvent(new CustomEvent("ielts-auth-changed"));
      return data;
    },
    fetchProgress: () => request("/api/progress"),
    saveProgress: (lesson_n, status = "Done") =>
      request("/api/progress", {
        method: "POST",
        body: JSON.stringify({ lesson_n, status }),
      }),
    fetchScores: (lesson_slug) =>
      request(`/api/scores?lesson_slug=${encodeURIComponent(lesson_slug || "")}`),
    saveScore: (payload) =>
      request("/api/scores", { method: "POST", body: JSON.stringify(payload) }),
    saveRecording: (payload) =>
      request("/api/recordings", { method: "POST", body: JSON.stringify(payload) }),
    fetchRecording: (lesson_slug, field_key) =>
      request(
        `/api/recordings?lesson_slug=${encodeURIComponent(lesson_slug)}&field_key=${encodeURIComponent(field_key || "mic")}`
      ),
    syncLocalDoneFromServer: async () => {
      if (!getToken()) return;
      const data = await request("/api/progress");
      const keys = (data.items || [])
        .filter((i) => i.status === "Done" || i.status === "In progress")
        .map((i) => `p1-${i.lesson_n}`);
      const cur = new Set(JSON.parse(localStorage.getItem(LOCAL_DONE) || "[]"));
      keys.forEach((k) => cur.add(k));
      localStorage.setItem(LOCAL_DONE, JSON.stringify([...cur]));
      return [...cur];
    },
    pushLocalDoneToServer: async () => {
      if (!getToken()) return;
      let keys = [];
      try {
        keys = JSON.parse(localStorage.getItem(LOCAL_DONE) || "[]");
      } catch (_) {}
      for (const k of keys) {
        const m = String(k).match(/^p1-(\d+)$/);
        if (!m) continue;
        try {
          await request("/api/progress", {
            method: "POST",
            body: JSON.stringify({ lesson_n: Number(m[1]), status: "Done" }),
          });
        } catch (_) {}
      }
    },
  };

  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const mountAuthUi = () => {
    if (!document.body.classList.contains("ielts-dol-light") && !document.getElementById("ieltsRoadmapRoot")) {
      // Only IELTS speaking hub/lessons (dol-light) or roadmap root
    }
    const onIelts =
      document.body.classList.contains("ielts-dol-light") ||
      Boolean(document.getElementById("ieltsRoadmapRoot"));
    if (!onIelts) return;
    if (document.getElementById("ieltsAuthBar")) return;

    const bar = document.createElement("div");
    bar.id = "ieltsAuthBar";
    bar.className = "ielts-auth-bar";
    const host =
      document.querySelector(".ielts-roadmap-hero") ||
      document.querySelector(".vocab-topic-hero") ||
      document.querySelector(".docs-main");
    if (!host) return;
    if (host.classList.contains("ielts-roadmap-hero") || host.classList.contains("vocab-topic-hero")) {
      host.appendChild(bar);
    } else {
      host.insertBefore(bar, host.firstChild);
    }

    const render = () => {
      const user = getUser();
      if (user?.email) {
        bar.innerHTML = `
          <div class="ielts-auth-bar__in">
            <span class="ielts-auth-email">${esc(user.email)}</span>
            <button type="button" class="ielts-btn" data-auth="logout">Đăng xuất</button>
          </div>`;
      } else {
        bar.innerHTML = `
          <div class="ielts-auth-bar__out">
            <button type="button" class="ielts-btn primary" data-auth="open-login">Login</button>
            <button type="button" class="ielts-btn" data-auth="open-signup">Sign up</button>
          </div>`;
      }
    };

    const openModal = (mode) => {
      let modal = document.getElementById("ieltsAuthModal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "ieltsAuthModal";
        modal.className = "ielts-auth-modal";
        document.body.appendChild(modal);
      }
      modal.hidden = false;
      modal.innerHTML = `
        <div class="ielts-auth-modal__card" role="dialog" aria-modal="true">
          <button type="button" class="ielts-auth-modal__close" data-auth="close" aria-label="Đóng">×</button>
          <h3>${mode === "signup" ? "Sign up — IELTS Speaking" : "Login — IELTS Speaking"}</h3>
          <p class="ielts-muted" style="font-size:0.85rem;margin:0 0 12px">
            Chỉ dùng cho roadmap IELTS Speaking. Mật khẩu lưu dạng hash (PBKDF2), không plaintext.
          </p>
          <label>Email</label>
          <input type="email" id="ieltsAuthEmail" autocomplete="username" />
          <label>Password (tối thiểu 8 ký tự)</label>
          <input type="password" id="ieltsAuthPassword" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" />
          <p class="ielts-auth-error" id="ieltsAuthError" hidden></p>
          <div class="ielts-actions" style="margin-top:12px">
            <button type="button" class="ielts-btn primary" data-auth="submit" data-mode="${mode}">
              ${mode === "signup" ? "Tạo tài khoản" : "Đăng nhập"}
            </button>
          </div>
        </div>`;
    };

    bar.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-auth]");
      if (!btn) return;
      const act = btn.dataset.auth;
      if (act === "open-login") openModal("login");
      if (act === "open-signup") openModal("signup");
      if (act === "logout") {
        window.IeltsAuth.logout();
        render();
      }
    });

    document.body.addEventListener("click", async (e) => {
      const btn = e.target.closest("#ieltsAuthModal [data-auth]");
      if (!btn) return;
      const act = btn.dataset.auth;
      if (act === "close") {
        document.getElementById("ieltsAuthModal").hidden = true;
        return;
      }
      if (act === "submit") {
        const mode = btn.dataset.mode;
        const email = document.getElementById("ieltsAuthEmail")?.value || "";
        const password = document.getElementById("ieltsAuthPassword")?.value || "";
        const errEl = document.getElementById("ieltsAuthError");
        btn.disabled = true;
        try {
          if (mode === "signup") await window.IeltsAuth.signup(email, password);
          else await window.IeltsAuth.login(email, password);
          try {
            await window.IeltsAuth.pushLocalDoneToServer();
            await window.IeltsAuth.syncLocalDoneFromServer();
          } catch (_) {}
          document.getElementById("ieltsAuthModal").hidden = true;
          render();
          window.dispatchEvent(new CustomEvent("ielts-auth-synced"));
        } catch (err) {
          if (errEl) {
            errEl.hidden = false;
            errEl.textContent = err.message || "Auth failed";
          }
        } finally {
          btn.disabled = false;
        }
      }
    });

    window.addEventListener("ielts-auth-changed", render);
    render();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAuthUi);
  } else {
    mountAuthUi();
  }
})();
