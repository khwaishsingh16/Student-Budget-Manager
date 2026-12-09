// =============================================================
// Budget Buddy - Settings Controller (Profile, Preferences, 2FA & Support)
// =============================================================

const HELP_GUIDES = [
  {
    title: "Setting Your Monthly Budget Plan",
    desc: "Open Monthly Plan to enter your allowance or stipend and set limits for Food, Travel, Rent, Study, Entertainment, and Other."
  },
  {
    title: "Tracking & Splitting Hostel Bills",
    desc: "Use Log Spending for daily expenses and Split Expenses to divide shared pizza nights, cab rides, or Wi-Fi bills with friends."
  },
  {
    title: "Monthly Expense Summary & Alerts",
    desc: "Your Notifications Bar automatically highlights your monthly spend %, top category, budget threshold warnings, and upcoming dues."
  },
  {
    title: "Two-Factor Authentication (2FA)",
    desc: "Enable Email OTP or Authenticator App verification under Security (2FA) so sign-ins always require a 6-digit code."
  }
];

const FAQ_ITEMS = [
  {
    q: "How is the Monthly Expense Summary calculated?",
    a: "It totals your logged expenses for the current month against your total Monthly Plan budget, shows the overall % used, highlights your top spending category, and displays your remaining balance."
  },
  {
    q: "What happens if I enable Two-Factor Authentication?",
    a: "Each time you sign in with your password, Budget Buddy asks for a 6-digit verification code before opening your dashboard."
  },
  {
    q: "How do Split Expenses work?",
    a: "Enter the total group bill and participants; Budget Buddy divides the cost fairly and lets you mark each friend's share as settled or pending."
  }
];

document.addEventListener("DOMContentLoaded", () => {
  const tabs = [
    { btn: document.getElementById("tabProfileBtn"), panel: document.getElementById("profilePanel") },
    { btn: document.getElementById("tabPrefsBtn"), panel: document.getElementById("prefsPanel") },
    { btn: document.getElementById("tabSecurityBtn"), panel: document.getElementById("securityPanel") },
    { btn: document.getElementById("tabSupportBtn"), panel: document.getElementById("supportPanel") }
  ];

  tabs.forEach((entry) => {
    entry.btn.addEventListener("click", () => {
      tabs.forEach((other) => {
        const active = other === entry;
        other.btn.classList.toggle("active", active);
        other.panel.classList.toggle("hidden", !active);
      });
    });
  });

  document.getElementById("profileForm").addEventListener("submit", saveProfile);
  document.getElementById("passwordForm").addEventListener("submit", changePassword);
  document.getElementById("prefsForm").addEventListener("submit", savePreferences);
  document.getElementById("prefTheme").addEventListener("change", (e) => {
    ThemeManager.applyTheme(e.target.value);
  });

  document.getElementById("twoFaSetupBtn").addEventListener("click", setupTwoFactor);
  document.getElementById("twoFaVerifyBtn").addEventListener("click", verifyTwoFactor);
  document.getElementById("twoFaDisableBtn").addEventListener("click", disableTwoFactor);
  document.getElementById("helpSearchInput").addEventListener("input", (e) => renderHelpGuides(e.target.value));
  document.getElementById("contactSupportForm").addEventListener("submit", submitSupportTicket);

  renderHelpGuides("");
  renderFaqs();
  loadSettings();
});

function renderHelpGuides(query) {
  const q = (query || "").trim().toLowerCase();
  const filtered = HELP_GUIDES.filter(
    (g) => !q || g.title.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q)
  );
  const box = document.getElementById("helpGuidesGrid");
  box.innerHTML = filtered.map((g) => `
    <div class="faq-item">
      <div style="font-weight:700;margin-bottom:4px;">${Api.escapeHtml(g.title)}</div>
      <div class="text-muted" style="font-size:0.85rem;">${Api.escapeHtml(g.desc)}</div>
    </div>
  `).join("") || `<div class="text-muted">No matching help guides found.</div>`;
}

function renderFaqs() {
  const box = document.getElementById("faqList");
  box.innerHTML = FAQ_ITEMS.map((item, idx) => `
    <div class="faq-item">
      <button type="button" class="faq-question" data-faq-idx="${idx}">
        <span>${Api.escapeHtml(item.q)}</span>
        <span>+</span>
      </button>
      <div id="faqAns-${idx}" class="faq-answer ${idx === 0 ? "" : "hidden"}">
        ${Api.escapeHtml(item.a)}
      </div>
    </div>
  `).join("");

  box.querySelectorAll(".faq-question").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.getAttribute("data-faq-idx");
      const ans = document.getElementById(`faqAns-${idx}`);
      if (ans) ans.classList.toggle("hidden");
    });
  });
}

function updateTwoFaUI(enabled, method) {
  const badge = document.getElementById("twoFaStatusBadge");
  const setupBox = document.getElementById("twoFaSetupBox");
  const verifyBox = document.getElementById("twoFaVerifyBox");
  const disableBox = document.getElementById("twoFaDisableBox");

  if (enabled) {
    badge.className = "notif-chip info";
    badge.textContent = `Enabled (${method || "email"})`;
    setupBox.classList.add("hidden");
    verifyBox.classList.add("hidden");
    disableBox.classList.remove("hidden");
  } else {
    badge.className = "notif-chip warning";
    badge.textContent = "Disabled";
    setupBox.classList.remove("hidden");
    disableBox.classList.add("hidden");
  }
}

async function loadSettings() {
  try {
    const [profile, prefs] = await Promise.all([
      Api.get("/api/users/profile"),
      Api.get("/api/users/preferences")
    ]);

    if (profile) {
      localStorage.setItem("bb_user", JSON.stringify(profile));
      if (window.BudgetNotifications) {
        window.BudgetNotifications.renderSidebarUser(profile);
      }
      updateTwoFaUI(Boolean(profile.twoFactorEnabled), profile.twoFactorMethod);
    }

    document.getElementById("profName").value = profile.name || "";
    document.getElementById("profEmail").value = profile.email || "";
    document.getElementById("profCollege").value = profile.college || "";
    document.getElementById("profCourse").value = profile.course || "";
    document.getElementById("profYear").value = profile.year || "1st Year";

    document.getElementById("prefTheme").value = prefs.theme || "system";
    document.getElementById("prefCurrency").value = prefs.currency || "₹";
    document.getElementById("prefStartDay").value = prefs.monthStartDay || 1;
    document.getElementById("prefThreshold").value = prefs.alertThreshold || 80;
    document.getElementById("prefBudgetAlerts").checked = Boolean(prefs.budgetAlerts);
    document.getElementById("prefPaymentReminders").checked = Boolean(prefs.paymentReminders);

    try {
      const tickets = await Api.get("/api/support/tickets");
      renderSupportTickets(tickets);
    } catch {}
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

function renderSupportTickets(tickets) {
  const container = document.getElementById("supportTicketsList");
  if (!Array.isArray(tickets) || !tickets.length) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = `
    <div style="font-weight:700;font-size:0.88rem;margin-bottom:8px;">Recent Support Requests</div>
    <div class="stack-lg" style="gap:8px;">
      ${tickets.map((t) => `
        <div class="faq-item">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <strong>${Api.escapeHtml(t.subject)}</strong>
            <span class="notif-chip info">${Api.escapeHtml(t.status || "Submitted")}</span>
          </div>
          <div class="text-muted" style="font-size:0.82rem;margin-top:4px;">${Api.escapeHtml(t.message)}</div>
        </div>
      `).join("")}
    </div>
  `;
}

async function setupTwoFactor() {
  Api.hideMessage("settingsAlert");
  try {
    const method = document.getElementById("twoFaMethod").value;
    const res = await Api.post("/api/users/2fa/setup", { method });
    document.getElementById("twoFaVerifyBox").classList.remove("hidden");
    document.getElementById("twoFaCodeHint").textContent = `Demo verification code (${res.method}): ${res.demoOtp}`;
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

async function verifyTwoFactor() {
  Api.hideMessage("settingsAlert");
  try {
    const otpCode = document.getElementById("twoFaOtpInput").value.trim();
    const res = await Api.post("/api/users/2fa/verify", { otpCode });
    document.getElementById("twoFaOtpInput").value = "";
    updateTwoFaUI(true, res.twoFactorMethod);
    Api.showMessage("settingsAlert", "Two-Factor Authentication enabled.", "success");
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

async function disableTwoFactor() {
  Api.hideMessage("settingsAlert");
  try {
    const password = document.getElementById("twoFaDisablePwd").value;
    await Api.post("/api/users/2fa/disable", { password });
    document.getElementById("twoFaDisablePwd").value = "";
    updateTwoFaUI(false, "email");
    Api.showMessage("settingsAlert", "Two-Factor Authentication disabled.", "success");
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

async function submitSupportTicket(e) {
  e.preventDefault();
  Api.hideMessage("settingsAlert");
  try {
    await Api.post("/api/support/contact", {
      subject: document.getElementById("supportSubject").value.trim(),
      category: document.getElementById("supportCategory").value,
      message: document.getElementById("supportMessage").value.trim()
    });
    document.getElementById("contactSupportForm").reset();
    const tickets = await Api.get("/api/support/tickets");
    renderSupportTickets(tickets);
    Api.showMessage("settingsAlert", "Support message sent! Our team will respond shortly.", "success");
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

async function saveProfile(e) {
  e.preventDefault();
  Api.hideMessage("settingsAlert");
  try {
    const updated = await Api.put("/api/users/profile", {
      name: document.getElementById("profName").value.trim(),
      email: document.getElementById("profEmail").value.trim(),
      college: document.getElementById("profCollege").value.trim(),
      course: document.getElementById("profCourse").value.trim(),
      year: document.getElementById("profYear").value
    });
    if (updated.token) {
      localStorage.setItem("bb_token", updated.token);
    }
    localStorage.setItem("bb_user", JSON.stringify(updated));
    if (window.BudgetNotifications) {
      window.BudgetNotifications.renderSidebarUser(updated);
    }
    Api.showMessage("settingsAlert", "Profile updated successfully.", "success");
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

async function changePassword(e) {
  e.preventDefault();
  Api.hideMessage("settingsAlert");
  try {
    await Api.put("/api/users/password", {
      currentPassword: document.getElementById("currPwd").value,
      newPassword: document.getElementById("newPwd").value
    });
    document.getElementById("passwordForm").reset();
    Api.showMessage("settingsAlert", "Password updated successfully.", "success");
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}

async function savePreferences(e) {
  e.preventDefault();
  Api.hideMessage("settingsAlert");
  const payload = {
    theme: document.getElementById("prefTheme").value,
    currency: document.getElementById("prefCurrency").value.trim() || "₹",
    monthStartDay: Number(document.getElementById("prefStartDay").value || 1),
    alertThreshold: Number(document.getElementById("prefThreshold").value || 80),
    budgetAlerts: document.getElementById("prefBudgetAlerts").checked,
    paymentReminders: document.getElementById("prefPaymentReminders").checked
  };

  try {
    const updated = await Api.put("/api/users/preferences", payload);
    localStorage.setItem("bb_prefs", JSON.stringify(updated));
    ThemeManager.applyTheme(updated.theme);
    if (window.BudgetNotifications) {
      window.BudgetNotifications.refresh();
    }
    Api.showMessage("settingsAlert", "Preferences saved and applied.", "success");
  } catch (err) {
    Api.showMessage("settingsAlert", err.message, "error");
  }
}
