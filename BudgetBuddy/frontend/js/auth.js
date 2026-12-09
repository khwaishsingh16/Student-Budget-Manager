// =============================================================
// Budget Buddy - Auth Guard, Profile Sync & Notifications Bar
// =============================================================

(function () {
  const publicPages = ["index.html", "login.html", "register.html", ""];
  const fileName = window.location.pathname.split("/").pop() || "index.html";

  if (!publicPages.includes(fileName) && !Api.getToken()) {
    window.location.href = "login.html";
    return;
  }

  function renderSidebarUser(user) {
    if (!user || !user.name) return;
    const nameEl = document.getElementById("sidebarUserName");
    const metaEl = document.getElementById("sidebarUserMeta");
    if (nameEl) nameEl.textContent = user.name;
    if (metaEl) {
      const parts = [user.college, user.year].filter(Boolean);
      const emailPart = user.email ? ` · ${user.email}` : "";
      metaEl.textContent = (parts.join(" · ") || "Campus Account") + emailPart;
    }
  }

  async function syncProfileAndPrefs() {
    if (publicPages.includes(fileName) || !Api.getToken()) return;
    try {
      const [profile, prefs] = await Promise.all([
        Api.get("/api/users/profile"),
        Api.get("/api/users/preferences")
      ]);
      if (profile) {
        localStorage.setItem("bb_user", JSON.stringify(profile));
        renderSidebarUser(profile);
      }
      if (prefs) {
        localStorage.setItem("bb_prefs", JSON.stringify(prefs));
      }
    } catch {
      // Handled by Api.request 401 redirect if token invalid
    }
  }

  async function initNotifications(monthOverride) {
    if (publicPages.includes(fileName) || !Api.getToken()) return;
    const topbarRight = document.querySelector(".topbar-right");
    const pageContent = document.querySelector(".page-content");
    if (!topbarRight || !pageContent) return;

    // Create notification bell in topbar if not already present
    let bellWrap = document.getElementById("notifBellWrap");
    if (!bellWrap) {
      bellWrap = document.createElement("div");
      bellWrap.id = "notifBellWrap";
      bellWrap.className = "notif-wrapper";
      bellWrap.innerHTML = `
        <button id="notifBellBtn" class="icon-btn" type="button" aria-label="Notifications">
          <i data-lucide="bell"></i>
          <span id="notifBadge" class="notif-badge hidden">0</span>
        </button>
        <div id="notifDropdown" class="notif-dropdown hidden">
          <div class="notif-dropdown-header">
            <span>Alerts & Reminders</span>
            <span id="notifDropdownCount" class="text-muted" style="font-size:0.78rem;">0 active</span>
          </div>
          <div id="notifDropdownList" class="notif-dropdown-list"></div>
        </div>
      `;
      const themeBtn = topbarRight.querySelector("[data-theme-toggle]");
      if (themeBtn) {
        topbarRight.insertBefore(bellWrap, themeBtn);
      } else {
        topbarRight.appendChild(bellWrap);
      }

      const bellBtn = document.getElementById("notifBellBtn");
      const dropdown = document.getElementById("notifDropdown");
      bellBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("hidden");
      });
      document.addEventListener("click", (e) => {
        if (!bellWrap.contains(e.target)) {
          dropdown.classList.add("hidden");
        }
      });
    }

    // Create inline notifications bar container at top of main page content
    let barEl = document.getElementById("globalNotificationsBar");
    if (!barEl) {
      barEl = document.createElement("section");
      barEl.id = "globalNotificationsBar";
      barEl.className = "notifications-bar hidden";
      pageContent.insertBefore(barEl, pageContent.firstChild);
    }

    try {
      const month = monthOverride || Api.currentMonth();
      const items = await Api.get(`/api/notifications?month=${encodeURIComponent(month)}`);
      const list = Array.isArray(items) ? items : [];

      const badge = document.getElementById("notifBadge");
      const countText = document.getElementById("notifDropdownCount");
      const dropdownList = document.getElementById("notifDropdownList");
      const summaryItem = list.find((n) => n.kind === "summary");
      const alertsOnly = list.filter((n) => n.kind !== "summary");

      if (badge) {
        badge.textContent = String(list.length);
        badge.classList.toggle("hidden", list.length === 0);
      }
      if (countText) {
        countText.textContent = `${alertsOnly.length} active`;
      }
      if (dropdownList) {
        if (!list.length) {
          dropdownList.innerHTML = `<div class="empty-state" style="padding:20px;"><p style="margin:0;">All clear! No budget alerts or urgent reminders.</p></div>`;
        } else {
          dropdownList.innerHTML = list.map((n) => {
            const href = n.targetPage === "reminders" || n.targetPage === "reminders.html" ? "reminders.html"
              : n.targetPage === "progress" || n.targetPage === "progress.html" ? "progress.html" : "dashboard.html";
            const cls = n.severity === "danger" ? "text-expense"
              : n.severity === "warning" ? "text-warning" : "text-primary";
            return `
              <a href="${href}" class="notif-item">
                <div>
                  <div class="${cls}" style="font-weight:700;font-size:0.84rem;">${Api.escapeHtml(n.title)}</div>
                  <div class="text-muted" style="font-size:0.78rem;margin-top:2px;">${Api.escapeHtml(n.message)}</div>
                </div>
              </a>`;
          }).join("");
        }
      }

      // Show prominent Notifications Bar with Monthly Expense Summary + warnings/reminders
      const important = list.filter((n) => n.kind === "summary" || n.severity === "danger" || n.severity === "warning");
      if (!important.length) {
        barEl.classList.add("hidden");
      } else {
        const hasDanger = important.some((n) => n.severity === "danger");
        const hasWarning = important.some((n) => n.severity === "warning");
        barEl.className = `notifications-bar ${hasDanger ? "has-danger" : hasWarning ? "" : "info-only"}`;
        barEl.innerHTML = `
          <div class="notifications-bar-head">
            <span style="display:inline-flex;align-items:center;gap:8px;">
              <i data-lucide="${hasDanger || hasWarning ? "alert-triangle" : "pie-chart"}" width="17"></i>
              Notifications &amp; Monthly Expense Summary (${important.length})
            </span>
            <span class="text-muted" style="font-size:0.78rem;font-weight:500;">Monthly summary, budget warnings &amp; payment reminders</span>
          </div>
          <div class="notifications-bar-items">
            ${summaryItem ? `<a href="dashboard.html" class="notif-chip info"><strong>${Api.escapeHtml(summaryItem.title)}:</strong> ${Api.escapeHtml(summaryItem.message)}</a>` : ""}
            ${alertsOnly.filter((n) => n.severity === "danger" || n.severity === "warning").map((n) => {
              const href = n.targetPage === "reminders" || n.targetPage === "reminders.html" ? "reminders.html" : "progress.html";
              const sevClass = n.severity === "danger" ? "danger" : "warning";
              return `<a href="${href}" class="notif-chip ${sevClass}"><strong>${Api.escapeHtml(n.title)}:</strong> ${Api.escapeHtml(n.message)}</a>`;
            }).join("")}
          </div>
        `;
      }

      Api.refreshIcons();
    } catch {
      // Ignore notification fetch errors silently
    }
  }

  window.BudgetNotifications = {
    refresh: initNotifications,
    renderSidebarUser
  };

  document.addEventListener("DOMContentLoaded", () => {
    // Upgrade sidebar brand to display theme-reactive Budget Buddy logo
    const sidebarBrand = document.querySelector(".sidebar-brand");
    if (sidebarBrand) {
      sidebarBrand.style.flexDirection = "column";
      sidebarBrand.style.alignItems = "stretch";
      sidebarBrand.style.gap = "8px";
      sidebarBrand.innerHTML = `
        <a href="index.html" class="theme-logo-frame" style="padding:6px;border-radius:12px;">
          <img class="theme-logo-light" src="/assets/aistudio/Budget_Buddy_Growth_Logo_d49eeb4d.png" alt="Budget Buddy" style="max-height:62px;" />
          <img class="theme-logo-dark" src="/assets/aistudio/Budget_Buddy_Finance_Owl_Logo_13872736.png" alt="Budget Buddy" style="max-height:62px;" />
        </a>
        <span style="font-size:0.72rem;color:var(--sidebar-muted);text-align:center;">Your friendly student money companion</span>
      `;
    }

    // Highlight current sidebar item
    document.querySelectorAll(".nav-link[data-page]").forEach((link) => {
      if (link.getAttribute("data-page") === fileName) {
        link.classList.add("active");
      }
    });

    // Populate user summary immediately from localStorage, then sync from API
    try {
      const user = JSON.parse(localStorage.getItem("bb_user") || "{}");
      renderSidebarUser(user);
    } catch {}

    // Wire logout button
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        Api.clearSession();
        window.location.href = "login.html";
      });
    }

    // Mobile sidebar drawer
    const menuBtn = document.getElementById("mobileMenuBtn");
    const sidebar = document.getElementById("appSidebar");
    const overlay = document.getElementById("sidebarOverlay");
    if (menuBtn && sidebar && overlay) {
      const closeMenu = () => {
        sidebar.classList.remove("open");
        overlay.classList.remove("open");
      };
      menuBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("open");
      });
      overlay.addEventListener("click", closeMenu);
    }

    syncProfileAndPrefs();
    initNotifications();
    Api.refreshIcons();
  });
})();
