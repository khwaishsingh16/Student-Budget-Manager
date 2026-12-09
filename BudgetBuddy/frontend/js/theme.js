// =============================================================
// Budget Buddy - Theme Manager (Light / Dark / System)
// Reads/writes localStorage and syncs with /api/users/preferences
// =============================================================

const ThemeManager = {
  resolveTheme(mode) {
    if (mode === "system") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return mode === "dark" ? "dark" : "light";
  },

  applyTheme(mode) {
    const effective = this.resolveTheme(mode);
    const root = document.documentElement;
    if (effective === "dark") {
      root.setAttribute("data-theme", "dark");
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.removeAttribute("data-theme");
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    localStorage.setItem("bb_theme", mode);
    this.updateToggleIcon(effective);
    window.dispatchEvent(new CustomEvent("themeChanged", { detail: { theme: effective, mode } }));
  },

  updateToggleIcon(effective) {
    document.querySelectorAll("[data-theme-icon]").forEach((el) => {
      el.setAttribute("data-lucide", effective === "dark" ? "sun" : "moon");
    });
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  },

  getChartColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      text: styles.getPropertyValue("--text").trim(),
      muted: styles.getPropertyValue("--text-muted").trim(),
      border: styles.getPropertyValue("--border").trim(),
      primary: styles.getPropertyValue("--primary").trim(),
      income: styles.getPropertyValue("--income").trim(),
      expense: styles.getPropertyValue("--expense").trim(),
      warning: styles.getPropertyValue("--warning").trim(),
      surface: styles.getPropertyValue("--surface").trim()
    };
  },

  async setAndSyncTheme(mode) {
    this.applyTheme(mode);
    if (!Api.getToken()) return;
    try {
      const prefs = JSON.parse(localStorage.getItem("bb_prefs") || "{}");
      const payload = {
        currency: prefs.currency || "₹",
        monthStartDay: prefs.monthStartDay || 1,
        budgetAlerts: prefs.budgetAlerts !== undefined ? prefs.budgetAlerts : true,
        alertThreshold: prefs.alertThreshold || 80,
        paymentReminders: prefs.paymentReminders !== undefined ? prefs.paymentReminders : true,
        theme: mode
      };
      const updated = await Api.put("/api/users/preferences", payload);
      localStorage.setItem("bb_prefs", JSON.stringify(updated));
    } catch {
      // Keep local theme applied even if offline
    }
  },

  toggle() {
    const currentEffective = document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark" : "light";
    const nextMode = currentEffective === "dark" ? "light" : "dark";
    this.setAndSyncTheme(nextMode);
  },

  init() {
    const saved = localStorage.getItem("bb_theme") || "system";
    this.applyTheme(saved);

    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if ((localStorage.getItem("bb_theme") || "system") === "system") {
        this.applyTheme("system");
      }
    });

    document.addEventListener("DOMContentLoaded", () => {
      this.updateToggleIcon(this.resolveTheme(localStorage.getItem("bb_theme") || "system"));
      document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => this.toggle());
      });
    });
  }
};

ThemeManager.init();
