// =============================================================
// Budget Buddy - Student Login Logic
// =============================================================

document.addEventListener("DOMContentLoaded", () => {
  Api.refreshIcons();

  const form = document.getElementById("loginForm");
  const submitBtn = document.getElementById("loginSubmitBtn");
  const twoFaBox = document.getElementById("twoFaLoginBox");
  const twoFaHint = document.getElementById("twoFaLoginHint");
  const otpInput = document.getElementById("otpCode");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    Api.hideMessage("loginAlert");

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const otpCode = otpInput ? otpInput.value.trim() : "";

    if (!email || !password) {
      Api.showMessage("loginAlert", "Please enter both your email and password.", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";

    try {
      const payload = otpCode ? { email, password, otpCode } : { email, password };
      const auth = await Api.post("/api/auth/login", payload);
      if (auth.requiresTwoFactor) {
        twoFaBox.classList.remove("hidden");
        twoFaHint.textContent = auth.demoOtp ? `Demo OTP (${auth.method || "email"}): ${auth.demoOtp}` : "";
        submitBtn.disabled = false;
        submitBtn.textContent = "Verify 2FA & Sign In";
        if (otpInput) otpInput.focus();
        return;
      }
      Api.setSession(auth);
      if (auth.preferences && auth.preferences.theme) {
        ThemeManager.applyTheme(auth.preferences.theme);
      }
      window.location.href = "dashboard.html";
    } catch (err) {
      Api.showMessage("loginAlert", err.message, "error");
      submitBtn.disabled = false;
      submitBtn.textContent = twoFaBox && !twoFaBox.classList.contains("hidden") ? "Verify 2FA & Sign In" : "Sign In";
    }
  });

  const demoBtn = document.getElementById("demoLoginBtn");
  if (demoBtn) {
    demoBtn.addEventListener("click", async () => {
      document.getElementById("email").value = "student@budgetbuddy.edu";
      document.getElementById("password").value = "password123";
      form.dispatchEvent(new Event("submit", { cancelable: true }));
    });
  }
});
