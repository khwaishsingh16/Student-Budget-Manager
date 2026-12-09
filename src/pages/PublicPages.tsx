import { useEffect, useState, FormEvent } from "react";
import {
  PiggyBank,
  Coins,
  CircleDollarSign,
  ArrowRight,
  Receipt,
  SlidersHorizontal,
  BellRing,
  TrendingUp,
  Sun,
  Moon,
  ShieldCheck,
} from "lucide-react";
import { apiRequest, getToken, setSession, clearSession } from "../api";
import { AuthResponse, PageRoute } from "../types";

export const LIGHT_LOGO = "/assets/aistudio/Budget_Buddy_Growth_Logo_d49eeb4d.png";
export const DARK_LOGO = "/assets/aistudio/Budget_Buddy_Finance_Owl_Logo_13872736.png";

export function ThemeLogo({
  effectiveTheme,
  className = "",
  alt = "Budget Buddy — Plan • Track • Save",
}: {
  effectiveTheme: "light" | "dark";
  className?: string;
  alt?: string;
}) {
  const isDark = effectiveTheme === "dark";
  return (
    <div
      className={`overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: isDark ? "#000000" : "#FFFFFF",
        border: "1px solid var(--border)",
      }}
    >
      <img
        src={isDark ? DARK_LOGO : LIGHT_LOGO}
        alt={alt}
        className="w-full h-full object-contain block select-none"
      />
    </div>
  );
}

interface PublicHeaderProps {
  onNavigate: (r: PageRoute) => void;
  effectiveTheme: "light" | "dark";
  onToggleTheme: () => void;
  showAuthLinks?: boolean;
}

function PublicHeader({
  onNavigate,
  effectiveTheme,
  onToggleTheme,
  showAuthLinks,
}: PublicHeaderProps) {
  return (
    <header
      className="flex items-center justify-between gap-4 px-5 md:px-8 py-3.5"
      style={{ backgroundColor: "var(--surface)", borderBottom: "1px solid var(--border)" }}
    >
      <button
        type="button"
        onClick={() => onNavigate("splash")}
        className="flex items-center gap-3 cursor-pointer"
      >
        <ThemeLogo effectiveTheme={effectiveTheme} className="w-16 h-10 rounded-xl p-1 shrink-0" />
        <span className="font-display font-bold text-lg whitespace-nowrap" style={{ color: "var(--text)" }}>
          Budget Buddy
        </span>
      </button>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          style={{ border: "1px solid var(--border)", backgroundColor: "var(--surface)", color: "var(--text)" }}
          aria-label="Toggle theme"
        >
          {effectiveTheme === "dark" ? (
            <>
              <Sun className="w-4 h-4" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" />
              <span>Dark</span>
            </>
          )}
        </button>
        {showAuthLinks && (
          <>
            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer whitespace-nowrap"
              style={{ border: "1px solid var(--border)", color: "var(--text)" }}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate("register")}
              className="px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              Register
            </button>
          </>
        )}
      </div>
    </header>
  );
}

export function SplashPage({
  onNavigate,
  effectiveTheme,
  onToggleTheme,
}: {
  onNavigate: (r: PageRoute) => void;
  effectiveTheme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const fullTagline = "Your friendly student money companion";
  const [typed, setTyped] = useState("");
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTyped(fullTagline);
      return;
    }
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setTyped(fullTagline.slice(0, idx));
      if (idx >= fullTagline.length) window.clearInterval(timer);
    }, 30);
    return () => window.clearInterval(timer);
  }, [fullTagline]);

  async function handleStart() {
    let target: PageRoute = "login";
    if (getToken()) {
      try {
        await apiRequest("/api/users/profile");
        target = "dashboard";
      } catch {
        clearSession();
        target = "login";
      }
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onNavigate(target);
      return;
    }
    setLeaving(true);
    window.setTimeout(() => onNavigate(target), 280);
  }

  return (
    <div
      className={`min-h-screen flex flex-col transition-all duration-300 ${leaving ? "opacity-0 scale-[0.99]" : "opacity-100"}`}
      style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}
    >
      <PublicHeader
        onNavigate={onNavigate}
        effectiveTheme={effectiveTheme}
        onToggleTheme={onToggleTheme}
        showAuthLinks
      />

      <section className="bb-splash-hero relative min-h-[calc(100vh-68px)] flex flex-col items-center justify-center text-center px-5 py-12 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <span className="bb-float absolute top-[14%] left-[10%] text-4xl font-extrabold opacity-20" style={{ color: "var(--primary)" }}>
            ₹
          </span>
          <span
            className="bb-float absolute top-[20%] right-[13%] opacity-20"
            style={{ color: "var(--primary)", animationDelay: "1.1s" }}
          >
            <Coins className="w-10 h-10" />
          </span>
          <span
            className="bb-float absolute bottom-[22%] left-[16%] text-3xl font-extrabold opacity-20"
            style={{ color: "var(--primary)", animationDelay: "2s" }}
          >
            ₹
          </span>
          <span
            className="bb-float absolute bottom-[18%] right-[12%] opacity-20"
            style={{ color: "var(--primary)", animationDelay: "0.8s" }}
          >
            <CircleDollarSign className="w-9 h-9" />
          </span>
          <span
            className="bb-float absolute top-[54%] left-[7%] opacity-20"
            style={{ color: "var(--primary)", animationDelay: "1.5s" }}
          >
            <PiggyBank className="w-11 h-11" />
          </span>
          <span
            className="bb-float absolute top-[46%] right-[8%] opacity-20"
            style={{ color: "var(--primary)", animationDelay: "2.4s" }}
          >
            <PiggyBank className="w-10 h-10" />
          </span>
        </div>

        <div className="relative z-10 max-w-2xl w-full flex flex-col items-center">
          <div
            className="bb-pop-in w-full max-w-md rounded-3xl p-3 sm:p-4 mb-6"
            style={{
              backgroundColor: effectiveTheme === "dark" ? "#000000" : "#FFFFFF",
              border: "1px solid var(--border)",
              boxShadow: "var(--card-hover-shadow)",
            }}
          >
            <img
              src={effectiveTheme === "dark" ? DARK_LOGO : LIGHT_LOGO}
              alt="Budget Buddy — Plan • Track • Save"
              className="w-full h-auto max-h-60 object-contain mx-auto block select-none rounded-2xl"
            />
          </div>

          <h1 className="bb-fade-up font-display font-extrabold text-3xl sm:text-5xl tracking-tight mb-2.5">
            Budget Buddy
          </h1>
          <p className="text-base sm:text-xl min-h-[2rem] mb-7" style={{ color: "var(--text-muted)" }}>
            {typed}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={handleStart}
              className="bb-pulse-btn inline-flex items-center gap-2.5 px-10 py-3.5 rounded-2xl text-lg font-bold cursor-pointer"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <span>Start</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-semibold cursor-pointer transition-colors"
              style={{
                border: "1px solid var(--border)",
                backgroundColor: "var(--surface)",
                color: "var(--text)",
              }}
            >
              {effectiveTheme === "dark" ? (
                <>
                  <Sun className="w-4 h-4" />
                  <span>Switch to Light Theme</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" />
                  <span>Switch to Dark Theme</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <main className="w-full max-w-6xl mx-auto px-5 py-14">
        <div className="text-center mb-9">
          <h2 className="font-display font-bold text-2xl sm:text-3xl mb-2">Built for College Life</h2>
          <p style={{ color: "var(--text-muted)" }}>Simple tools to stretch your monthly allowance and avoid end-of-month stress.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Receipt, title: "Track Expenses", desc: "Log daily canteen, travel, and study expenses in seconds with instant filtering." },
            { icon: SlidersHorizontal, title: "Plan Budgets", desc: "Set clear monthly limits across Food, Rent, Travel, Study, Entertainment, and Other." },
            { icon: BellRing, title: "Never Miss a Payment", desc: "Get overdue and 3-day warnings for hostel rent, Wi-Fi, and mess bills." },
            { icon: TrendingUp, title: "Savings Insights", desc: "See visual charts and next-month budget suggestions based on your real spending." },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <article key={feat.title} className="bb-card p-5">
                <div
                  className="w-10 h-10 rounded-xl grid place-items-center mb-3.5"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base mb-1.5">{feat.title}</h3>
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  {feat.desc}
                </p>
              </article>
            );
          })}
        </div>
      </main>

      <footer
        className="px-6 py-4 text-center text-sm"
        style={{ backgroundColor: "var(--surface)", borderTop: "1px solid var(--border)", color: "var(--text-muted)" }}
      >
        Budget Buddy — Your friendly student money companion
      </footer>
    </div>
  );
}

export function LoginPage({
  onNavigate,
  onAuthSuccess,
  effectiveTheme,
  onToggleTheme,
}: {
  onNavigate: (r: PageRoute) => void;
  onAuthSuccess: (auth: AuthResponse) => void;
  effectiveTheme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpStep, setOtpStep] = useState<{ method: string; demoOtp?: string } | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }
    setLoading(true);
    try {
      const auth = await apiRequest<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
          otpCode: otpStep ? otpCode.trim() : undefined,
        }),
      });
      if (auth.requiresTwoFactor) {
        setOtpStep({ method: auth.method || "email", demoOtp: auth.demoOtp });
        setLoading(false);
        return;
      }
      setSession(auth);
      onAuthSuccess(auth);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setEmail("student@budgetbuddy.edu");
    setPassword("password123");
    setLoading(true);
    try {
      const auth = await apiRequest<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "student@budgetbuddy.edu", password: "password123" }),
      });
      if (auth.requiresTwoFactor) {
        setOtpStep({ method: auth.method || "email", demoOtp: auth.demoOtp });
        setLoading(false);
        return;
      }
      setSession(auth);
      onAuthSuccess(auth);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      <PublicHeader
        onNavigate={onNavigate}
        effectiveTheme={effectiveTheme}
        onToggleTheme={onToggleTheme}
      />
      <main className="flex-1 grid place-items-center p-5">
        <section className="bb-card w-full max-w-md p-6 sm:p-7">
          <ThemeLogo effectiveTheme={effectiveTheme} className="max-w-[230px] mx-auto rounded-2xl p-2 mb-4" />
          <h1 className="font-display font-bold text-2xl mb-1 text-center">Welcome Back to Budget Buddy</h1>
          <p className="text-sm mb-5 text-center" style={{ color: "var(--text-muted)" }}>
            Your friendly student money companion
          </p>

          {error && (
            <div
              className="p-3 rounded-xl text-sm font-medium mb-4"
              style={{ backgroundColor: "var(--expense-soft)", color: "var(--expense)", border: "1px solid var(--expense)" }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {!otpStep ? (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" htmlFor="loginEmail">
                    Email Address
                  </label>
                  <input
                    id="loginEmail"
                    type="email"
                    className="bb-input"
                    placeholder="you@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" htmlFor="loginPassword">
                    Password
                  </label>
                  <input
                    id="loginPassword"
                    type="password"
                    className="bb-input"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl font-semibold text-sm cursor-pointer transition-colors"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  {loading ? "Signing in..." : "Sign In"}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDemoLogin}
                  className="w-full py-2.5 rounded-xl font-semibold text-sm cursor-pointer transition-colors"
                  style={{ border: "1px solid var(--border)", color: "var(--text)", backgroundColor: "var(--surface-alt)" }}
                >
                  Try Demo Student (Aarav Sharma)
                </button>
              </>
            ) : (
              <>
                <div
                  className="p-3 rounded-xl text-xs"
                  style={{ backgroundColor: "var(--primary-soft)", border: "1px solid var(--primary)" }}
                >
                  <div className="flex items-center gap-2 font-bold mb-1" style={{ color: "var(--primary)" }}>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Two-Factor Verification Required ({otpStep.method})</span>
                  </div>
                  <p>
                    Enter the 6-digit code to finish signing in.
                    {otpStep.demoOtp && (
                      <strong className="ml-1 tabular-nums">Demo OTP: {otpStep.demoOtp}</strong>
                    )}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" htmlFor="loginOtp">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="loginOtp"
                    type="text"
                    maxLength={6}
                    className="bb-input tabular-nums text-center tracking-widest text-lg"
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl font-semibold text-sm cursor-pointer transition-colors"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  {loading ? "Verifying..." : "Verify & Sign In"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(null);
                    setOtpCode("");
                  }}
                  className="w-full py-2 rounded-xl font-semibold text-xs cursor-pointer"
                  style={{ border: "1px solid var(--border)", color: "var(--text-muted)" }}
                >
                  Back to Email & Password
                </button>
              </>
            )}
          </form>

          <p className="text-center text-xs mt-3" style={{ color: "var(--text-muted)" }}>
            Demo login: student@budgetbuddy.edu · password123
          </p>

          <p className="text-center text-sm mt-5" style={{ color: "var(--text-muted)" }}>
            New student here?{" "}
            <button
              type="button"
              onClick={() => onNavigate("register")}
              className="font-semibold cursor-pointer"
              style={{ color: "var(--primary)" }}
            >
              Create an account
            </button>
          </p>
        </section>
      </main>
      <footer
        className="px-6 py-4 text-center text-sm"
        style={{ backgroundColor: "var(--surface)", borderTop: "1px solid var(--border)", color: "var(--text-muted)" }}
      >
        Budget Buddy — Your friendly student money companion
      </footer>
    </div>
  );
}

export function RegisterPage({
  onNavigate,
  onAuthSuccess,
  effectiveTheme,
  onToggleTheme,
}: {
  onNavigate: (r: PageRoute) => void;
  onAuthSuccess: (auth: AuthResponse) => void;
  effectiveTheme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [college, setCollege] = useState("");
  const [course, setCourse] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !password || !college.trim() || !course.trim() || !year) {
      setError("Please fill in all required fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const auth = await apiRequest<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          college: college.trim(),
          course: course.trim(),
          year,
        }),
      });
      setSession(auth);
      onAuthSuccess(auth);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      <PublicHeader
        onNavigate={onNavigate}
        effectiveTheme={effectiveTheme}
        onToggleTheme={onToggleTheme}
      />
      <main className="flex-1 grid place-items-center p-5">
        <section className="bb-card w-full max-w-lg p-6 sm:p-7">
          <ThemeLogo effectiveTheme={effectiveTheme} className="max-w-[230px] mx-auto rounded-2xl p-2 mb-4" />
          <h1 className="font-display font-bold text-2xl mb-1 text-center">Create Your Student Account</h1>
          <p className="text-sm mb-5 text-center" style={{ color: "var(--text-muted)" }}>
            Budget Buddy — Your friendly student money companion
          </p>

          {error && (
            <div
              className="p-3 rounded-xl text-sm font-medium mb-4"
              style={{ backgroundColor: "var(--expense-soft)", color: "var(--expense)", border: "1px solid var(--expense)" }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" noValidate>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1" htmlFor="regName">
                Full Name
              </label>
              <input
                id="regName"
                type="text"
                className="bb-input"
                placeholder="Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1" htmlFor="regEmail">
                College Email
              </label>
              <input
                id="regEmail"
                type="email"
                className="bb-input"
                placeholder="aarav@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="regPwd">
                Password
              </label>
              <input
                id="regPwd"
                type="password"
                className="bb-input"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="regPwd2">
                Confirm Password
              </label>
              <input
                id="regPwd2"
                type="password"
                className="bb-input"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1" htmlFor="regCollege">
                College / University
              </label>
              <input
                id="regCollege"
                type="text"
                className="bb-input"
                placeholder="GLA University"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="regCourse">
                Course
              </label>
              <input
                id="regCourse"
                type="text"
                className="bb-input"
                placeholder="B.Tech CSE"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="regYear">
                Year
              </label>
              <select id="regYear" className="bb-input" value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">Select year</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </div>

            <div className="sm:col-span-2 mt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl font-semibold text-sm cursor-pointer"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </div>
          </form>

          <p className="text-center text-sm mt-5" style={{ color: "var(--text-muted)" }}>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="font-semibold cursor-pointer"
              style={{ color: "var(--primary)" }}
            >
              Log in here
            </button>
          </p>
        </section>
      </main>
      <footer
        className="px-6 py-4 text-center text-sm"
        style={{ backgroundColor: "var(--surface)", borderTop: "1px solid var(--border)", color: "var(--text-muted)" }}
      >
        Budget Buddy — Your friendly student money companion
      </footer>
    </div>
  );
}
