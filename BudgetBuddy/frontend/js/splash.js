// =============================================================
// Budget Buddy - Splash Page Logic
// =============================================================

document.addEventListener("DOMContentLoaded", () => {
  Api.refreshIcons();

  // Type out tagline smoothly (or show immediately for reduced motion)
  const taglineEl = document.getElementById("splashTagline");
  const fullText = "Your friendly student money companion";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (taglineEl) {
    if (reducedMotion) {
      taglineEl.textContent = fullText;
    } else {
      let idx = 0;
      const timer = setInterval(() => {
        idx += 1;
        taglineEl.textContent = fullText.slice(0, idx);
        if (idx >= fullText.length) {
          clearInterval(timer);
        }
      }, 36);
    }
  }

  // Scroll-reveal feature cards
  const cards = document.querySelectorAll(".reveal-card");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    cards.forEach((c) => observer.observe(c));
  } else {
    cards.forEach((c) => c.classList.add("visible"));
  }

  // Start button: verify existing token or go to login
  const startBtn = document.getElementById("startBtn");
  if (startBtn) {
    startBtn.addEventListener("click", async () => {
      let target = "login.html";
      if (Api.getToken()) {
        try {
          await Api.get("/api/users/profile");
          target = "dashboard.html";
        } catch {
          Api.clearSession();
          target = "login.html";
        }
      }

      if (reducedMotion) {
        window.location.href = target;
      } else {
        document.body.classList.add("page-leaving");
        setTimeout(() => {
          window.location.href = target;
        }, 300);
      }
    });
  }
});
