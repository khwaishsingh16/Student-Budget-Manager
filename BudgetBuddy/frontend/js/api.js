// =============================================================
// Budget Buddy - Shared API Client
// Handles fetch() calls, JWT injection, and 401 auto-redirect
// =============================================================

const API_BASE_URL = window.BUDGET_BUDDY_API || "http://localhost:8080";

const Api = {
  getToken() {
    return localStorage.getItem("bb_token");
  },

  setSession(authResponse) {
    localStorage.setItem("bb_token", authResponse.token);
    localStorage.setItem("bb_user", JSON.stringify(authResponse.user));
    if (authResponse.preferences) {
      localStorage.setItem("bb_prefs", JSON.stringify(authResponse.preferences));
      if (authResponse.preferences.theme) {
        localStorage.setItem("bb_theme", authResponse.preferences.theme);
      }
    }
  },

  clearSession() {
    localStorage.removeItem("bb_token");
    localStorage.removeItem("bb_user");
    localStorage.removeItem("bb_prefs");
  },

  getCurrency() {
    try {
      const prefs = JSON.parse(localStorage.getItem("bb_prefs") || "{}");
      return prefs.currency || "₹";
    } catch {
      return "₹";
    }
  },

  formatMoney(amount) {
    const num = Number(amount || 0);
    const sign = num < 0 ? "-" : "";
    const abs = Math.abs(num).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${sign}${this.getCurrency()}${abs}`;
  },

  currentMonth() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  },

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  },

  async request(path, options = {}) {
    const token = this.getToken();
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers
    });

    if (res.status === 401 && !path.startsWith("/api/auth/")) {
      this.clearSession();
      window.location.href = "login.html";
      throw new Error("Session expired. Redirecting to login.");
    }

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }

    if (!res.ok) {
      throw new Error((data && data.message) || `Request failed (${res.status})`);
    }
    return data;
  },

  get(path) {
    return this.request(path, { method: "GET" });
  },

  post(path, body) {
    return this.request(path, { method: "POST", body: JSON.stringify(body) });
  },

  put(path, body) {
    return this.request(path, { method: "PUT", body: JSON.stringify(body) });
  },

  del(path) {
    return this.request(path, { method: "DELETE" });
  },

  showMessage(elId, text, type = "success") {
    const box = document.getElementById(elId);
    if (!box) return;
    box.className = `alert alert-${type}`;
    box.textContent = text;
    box.classList.remove("hidden");
  },

  hideMessage(elId) {
    const box = document.getElementById(elId);
    if (!box) return;
    box.classList.add("hidden");
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }
};
