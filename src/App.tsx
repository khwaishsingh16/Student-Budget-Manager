import { useEffect, useState } from "react";
import {
  apiRequest,
  applyDocumentTheme,
  clearSession,
  currentMonth,
  getStoredPrefs,
  getStoredUser,
  getToken,
} from "./api";
import { AuthResponse, NotificationItem, PageRoute, ThemeMode, UserPreferences, UserProfile } from "./types";
import { AppShell } from "./components/Shell";
import { LoginPage, RegisterPage, SplashPage } from "./pages/PublicPages";
import {
  DashboardPage,
  MonthlyPlanPage,
  NextMonthPage,
  ProgressPage,
  RemindersPage,
  SettingsPage,
  SpendingPage,
  SplitExpensesPage,
} from "./pages/AppPages";

const PUBLIC_ROUTES: PageRoute[] = ["splash", "login", "register"];

const ROUTE_TITLES: Record<PageRoute, string> = {
  splash: "Budget Buddy",
  login: "Login",
  register: "Register",
  dashboard: "Dashboard",
  plan: "Monthly Plan",
  spending: "Log Spending",
  progress: "Budget Progress",
  "next-month": "Next Month",
  split: "Split Expenses",
  reminders: "Reminders",
  settings: "Settings",
};

export default function App() {
  const [route, setRoute] = useState<PageRoute>("splash");
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
  const [prefs, setPrefs] = useState<UserPreferences>(() => getStoredPrefs());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    () => (localStorage.getItem("bb_theme") as ThemeMode) || "system"
  );
  const [effectiveTheme, setEffectiveTheme] = useState<"light" | "dark">(() =>
    applyDocumentTheme((localStorage.getItem("bb_theme") as ThemeMode) || "system")
  );
  const [themeTick, setThemeTick] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());

  // Sync authenticated profile & preferences from backend on mount so login profile == settings profile
  useEffect(() => {
    if (!getToken()) return;
    Promise.all([
      apiRequest<UserProfile>("/api/users/profile", {}, handleUnauthorized),
      apiRequest<UserPreferences>("/api/users/preferences", {}, handleUnauthorized),
    ])
      .then(([prof, fetchedPrefs]) => {
        setUser(prof);
        setPrefs(fetchedPrefs);
        localStorage.setItem("bb_user", JSON.stringify(prof));
        localStorage.setItem("bb_prefs", JSON.stringify(fetchedPrefs));
      })
      .catch(() => {});
  }, []);

  // Refresh notifications bar whenever user, route, month, or preferences change
  useEffect(() => {
    if (!getToken() || PUBLIC_ROUTES.includes(route)) {
      setNotifications([]);
      return;
    }
    apiRequest<NotificationItem[]>(
      `/api/notifications?month=${encodeURIComponent(selectedMonth)}`,
      {},
      handleUnauthorized
    )
      .then(setNotifications)
      .catch(() => {});
  }, [route, selectedMonth, user, prefs, refreshTick]);

  // Apply theme & listen to system color scheme changes
  useEffect(() => {
    const eff = applyDocumentTheme(themeMode);
    setEffectiveTheme(eff);
    setThemeTick((t) => t + 1);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      if (themeMode === "system") {
        const nextEff = applyDocumentTheme("system");
        setEffectiveTheme(nextEff);
        setThemeTick((t) => t + 1);
      }
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [themeMode]);

  function navigate(nextRoute: PageRoute) {
    if (!PUBLIC_ROUTES.includes(nextRoute) && !getToken()) {
      setRoute("login");
      return;
    }
    setRoute(nextRoute);
  }

  function handleUnauthorized() {
    clearSession();
    setUser(null);
    setNotifications([]);
    setRoute("login");
  }

  function handleLogout() {
    clearSession();
    setUser(null);
    setNotifications([]);
    setRoute("login");
  }

  function handleAuthSuccess(auth: AuthResponse) {
    setUser(auth.user);
    setPrefs(auth.preferences);
    const localTheme = localStorage.getItem("bb_theme") as ThemeMode | null;
    if (localTheme && localTheme !== "system") {
      setThemeMode(localTheme);
    } else if (auth.preferences?.theme) {
      setThemeMode(auth.preferences.theme);
    }
    setRoute("dashboard");
  }

  async function handleToggleTheme() {
    const nextMode: ThemeMode = effectiveTheme === "dark" ? "light" : "dark";
    const eff = applyDocumentTheme(nextMode);
    setThemeMode(nextMode);
    setEffectiveTheme(eff);
    setThemeTick((t) => t + 1);
    if (getToken()) {
      try {
        const updated = await apiRequest<UserPreferences>("/api/users/preferences", {
          method: "PUT",
          body: JSON.stringify({ ...prefs, theme: nextMode }),
        });
        setPrefs(updated);
        localStorage.setItem("bb_prefs", JSON.stringify(updated));
      } catch {}
    }
  }

  if (route === "splash") {
    return (
      <SplashPage
        onNavigate={navigate}
        effectiveTheme={effectiveTheme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  if (route === "login") {
    return (
      <LoginPage
        onNavigate={navigate}
        onAuthSuccess={handleAuthSuccess}
        effectiveTheme={effectiveTheme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  if (route === "register") {
    return (
      <RegisterPage
        onNavigate={navigate}
        onAuthSuccess={handleAuthSuccess}
        effectiveTheme={effectiveTheme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  const showMonthSelector = route === "dashboard" || route === "progress" || route === "next-month";

  return (
    <AppShell
      title={ROUTE_TITLES[route]}
      activeRoute={route}
      onNavigate={navigate}
      onLogout={handleLogout}
      effectiveTheme={effectiveTheme}
      onToggleTheme={handleToggleTheme}
      user={user}
      notifications={notifications}
      topbarExtra={
        showMonthSelector ? (
          <input
            type="month"
            className="bb-input"
            style={{ width: "auto", padding: "6px 10px" }}
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select month"
          />
        ) : undefined
      }
    >
      {route === "dashboard" && (
        <DashboardPage
          month={selectedMonth}
          currency={prefs.currency}
          themeTick={themeTick}
          onNavigate={navigate}
          onDataChange={() => setRefreshTick((t) => t + 1)}
          onUnauthorized={handleUnauthorized}
        />
      )}
      {route === "plan" && (
        <MonthlyPlanPage currency={prefs.currency} onUnauthorized={handleUnauthorized} />
      )}
      {route === "spending" && (
        <SpendingPage currency={prefs.currency} onUnauthorized={handleUnauthorized} />
      )}
      {route === "progress" && (
        <ProgressPage
          month={selectedMonth}
          currency={prefs.currency}
          themeTick={themeTick}
          onUnauthorized={handleUnauthorized}
        />
      )}
      {route === "next-month" && (
        <NextMonthPage
          month={selectedMonth}
          currency={prefs.currency}
          onUnauthorized={handleUnauthorized}
        />
      )}
      {route === "split" && (
        <SplitExpensesPage currency={prefs.currency} onUnauthorized={handleUnauthorized} />
      )}
      {route === "reminders" && (
        <RemindersPage currency={prefs.currency} onUnauthorized={handleUnauthorized} />
      )}
      {route === "settings" && (
        <SettingsPage
          user={user}
          onProfileUpdate={(u) => setUser(u)}
          onPreferencesUpdate={(p) => {
            setPrefs(p);
            setThemeMode(p.theme);
          }}
          onThemeSelect={(tMode) => {
            const eff = applyDocumentTheme(tMode);
            setThemeMode(tMode);
            setEffectiveTheme(eff);
            setThemeTick((tick) => tick + 1);
          }}
          onUnauthorized={handleUnauthorized}
        />
      )}
    </AppShell>
  );
}
