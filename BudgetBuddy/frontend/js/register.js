// =============================================================
// Budget Buddy - Student Registration Logic
// =============================================================

document.addEventListener("DOMContentLoaded", () => {
  Api.refreshIcons();

  const form = document.getElementById("registerForm");
  const submitBtn = document.getElementById("registerSubmitBtn");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    Api.hideMessage("registerAlert");

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const college = document.getElementById("college").value.trim();
    const course = document.getElementById("course").value.trim();
    const year = document.getElementById("year").value.trim();

    if (!name || !email || !password || !college || !course || !year) {
      Api.showMessage("registerAlert", "Please fill in all required fields.", "error");
      return;
    }
    if (password.length < 6) {
      Api.showMessage("registerAlert", "Password must be at least 6 characters.", "error");
      return;
    }
    if (password !== confirmPassword) {
      Api.showMessage("registerAlert", "Passwords do not match.", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";

    try {
      const auth = await Api.post("/api/auth/register", {
        name,
        email,
        password,
        college,
        course,
        year
      });
      Api.setSession(auth);
      window.location.href = "dashboard.html";
    } catch (err) {
      Api.showMessage("registerAlert", err.message, "error");
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Account";
    }
  });
});
