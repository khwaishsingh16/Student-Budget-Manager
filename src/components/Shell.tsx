import { useState, ReactNode } from "react";
import {
  LayoutDashboard,
  CalendarCheck,
  Receipt,
  BarChart3,
  Sparkles,
  Users,
  Bell,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  AlertTriangle,
  Clock,
  TrendingDown,
} from "lucide-react";
import { NotificationItem, PageRoute, UserProfile } from "../types";

const LIGHT_LOGO = "/assets/aistudio/Budget_Buddy_Growth_Logo_d49eeb4d.png";
const DARK_LOGO = "/assets/aistudio/Budget_Buddy_Finance_Owl_Logo_13872736.png";

interface ShellProps {
  title: string;
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onLogout: () => void;
  effectiveTheme: "light" | "dark";
  onToggleTheme: () => void;
  user: UserProfile | null;
  notifications: NotificationItem[];
  topbarExtra?: ReactNode;
  children: ReactNode;
}

const NAV_ITEMS: { route: PageRoute; label: string; icon: typeof LayoutDashboard }[] = [
  { route: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { route: "plan", label: "Monthly Plan", icon: CalendarCheck },
  { route: "spending", label: "Log Spending", icon: Receipt },
  { route: "progress", label: "Budget Progress", icon: BarChart3 },
  { route: "next-month", label: "Next Month", icon: Sparkles },
  { route: "split", label: "Split Expenses", icon: Users },
  { route: "reminders", label: "Reminders", icon: Bell },
  { route: "settings", label: "Settings", icon: Settings },
];

export function AppShell({
  title,
  activeRoute,
  onNavigate,
  onLogout,
  effectiveTheme,
  onToggleTheme,
  user,
  notifications,
  topbarExtra,
  children,
}: ShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const summaryItem = notifications.find((n) => n.kind === "summary");
  const alertItems = notifications.filter((n) => n.kind !== "summary");
  const dangerCount = alertItems.filter((n) => n.severity === "danger").length;

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden"
          style={{ backgroundColor: "var(--overlay-bg)" }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 flex flex-col justify-between p-4 transition-transform duration-300 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          backgroundColor: "var(--sidebar)",
          color: "var(--sidebar-text)",
          borderRight: "1px solid var(--border)",
        }}
      >
        <div>
          <div
            className="flex items-center justify-between gap-2 pb-4 mb-4"
            style={{ borderBottom: "1px solid var(--sidebar-active)" }}
          >
            <button
              type="button"
              onClick={() => onNavigate("splash")}
              className="flex flex-col gap-2 text-left cursor-pointer flex-1 min-w-0"
              title="Back to Budget Buddy start page"
            >
              <div
                className="w-full rounded-xl p-1.5 transition-colors duration-300"
                style={{
                  backgroundColor: effectiveTheme === "dark" ? "#000000" : "#FFFFFF",
                }}
              >
                <img
                  src={effectiveTheme === "dark" ? DARK_LOGO : LIGHT_LOGO}
                  alt="Budget Buddy — Plan • Track • Save"
                  className="w-full h-16 object-contain block select-none"
                />
              </div>
              <div className="text-[11px] leading-tight text-center" style={{ color: "var(--sidebar-muted)" }}>
                Your friendly student money companion
              </div>
            </button>
            <button
              type="button"
              className="md:hidden p-1 rounded self-start"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    onNavigate(item.route);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: isActive ? "var(--sidebar-active)" : "transparent",
                    color: isActive ? "var(--sidebar-text)" : "var(--sidebar-muted)",
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 flex flex-col gap-3" style={{ borderTop: "1px solid var(--sidebar-active)" }}>
          <button
            type="button"
            onClick={() => {
              onNavigate("settings");
              setMobileOpen(false);
            }}
            className="px-2 text-left cursor-pointer rounded-lg py-1 transition-colors"
          >
            <div className="font-semibold text-sm truncate" style={{ color: "var(--sidebar-text)" }}>
              {user?.name || "Student"}
            </div>
            <div className="text-xs truncate" style={{ color: "var(--sidebar-muted)" }}>
              {user ? `${user.college} · ${user.year}` : "Campus Account"}
            </div>
            {user?.email && (
              <div className="text-[11px] truncate opacity-80" style={{ color: "var(--sidebar-muted)" }}>
                {user.email}
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-colors"
            style={{
              border: "1px solid var(--sidebar-active)",
              color: "var(--sidebar-text)",
              backgroundColor: "transparent",
            }}
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen min-w-0">
        <header
          className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 md:px-7 py-3.5"
          style={{
            backgroundColor: "var(--surface)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg cursor-pointer"
              style={{ border: "1px solid var(--border)", color: "var(--text)" }}
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-lg md:text-xl whitespace-nowrap">{title}</h1>
          </div>

          <div className="flex items-center gap-2 relative">
            {topbarExtra}

            {/* Notifications Bar Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  border: "1px solid var(--border)",
                  backgroundColor: notifOpen ? "var(--surface-alt)" : "var(--surface)",
                  color: "var(--text)",
                }}
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="hidden sm:inline">Alerts</span>
                {alertItems.length > 0 && (
                  <span
                    className="px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums leading-none"
                    style={{
                      backgroundColor: dangerCount > 0 ? "var(--expense)" : "var(--warning)",
                      color: "var(--on-primary)",
                    }}
                  >
                    {alertItems.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className="bb-card absolute right-0 mt-2 w-80 sm:w-96 p-4 z-50"
                  style={{ boxShadow: "var(--card-hover-shadow)" }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display font-bold text-sm">Monthly Summary, Warnings & Reminders</h2>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="p-1 rounded cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                      aria-label="Close notifications"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="py-5 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                      All clear! No budget warnings or urgent reminders right now.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5 max-h-80 overflow-y-auto">
                      {notifications.map((n) => {
                        const isDanger = n.severity === "danger";
                        const isSummary = n.kind === "summary";
                        const color = isSummary
                          ? "var(--primary)"
                          : isDanger
                          ? "var(--expense)"
                          : "var(--warning)";
                        const bg = isSummary
                          ? "var(--primary-soft)"
                          : isDanger
                          ? "var(--expense-soft)"
                          : "var(--warning-soft)";
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              onNavigate(n.targetPage);
                            }}
                            className="w-full text-left p-3 rounded-xl flex items-start gap-2.5 cursor-pointer transition-opacity hover:opacity-90"
                            style={{ backgroundColor: bg, border: `1px solid ${color}` }}
                          >
                            {isSummary ? (
                              <TrendingDown className="w-4 h-4 shrink-0 mt-0.5" style={{ color }} />
                            ) : n.kind === "budget" ? (
                              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color }} />
                            ) : (
                              <Clock className="w-4 h-4 shrink-0 mt-0.5" style={{ color }} />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-bold" style={{ color }}>
                                {n.title}
                              </div>
                              <div className="text-xs mt-0.5" style={{ color: "var(--text)" }}>
                                {n.message}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              style={{
                border: "1px solid var(--border)",
                backgroundColor: "var(--surface)",
                color: "var(--text)",
              }}
              aria-label="Toggle light or dark theme"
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
          </div>
        </header>

        {/* Inline Notifications Bar: Monthly Expense Summary + Budget Warnings + Payment Reminders */}
        {notifications.length > 0 && (
          <div
            className="px-5 md:px-7 py-2.5 flex flex-col gap-2 text-xs"
            style={{
              backgroundColor:
                dangerCount > 0
                  ? "var(--expense-soft)"
                  : alertItems.length > 0
                  ? "var(--warning-soft)"
                  : "var(--primary-soft)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            {summaryItem && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <TrendingDown className="w-4 h-4 shrink-0" style={{ color: "var(--primary)" }} />
                  <span className="font-bold" style={{ color: "var(--primary)" }}>
                    Monthly Expense Summary:
                  </span>
                  <span className="font-medium">{summaryItem.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(summaryItem.targetPage)}
                  className="font-semibold underline cursor-pointer"
                  style={{ color: "var(--primary)" }}
                >
                  View Details
                </button>
              </div>
            )}

            {alertItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <AlertTriangle
                    className="w-4 h-4 shrink-0"
                    style={{ color: dangerCount > 0 ? "var(--expense)" : "var(--warning)" }}
                  />
                  <span
                    className="font-semibold"
                    style={{ color: dangerCount > 0 ? "var(--expense)" : "var(--warning)" }}
                  >
                    {alertItems[0].title}:
                  </span>
                  <span>{alertItems[0].message}</span>
                  {alertItems.length > 1 && (
                    <span style={{ color: "var(--text-muted)" }}>
                      · +{alertItems.length - 1} more
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(alertItems[0].targetPage)}
                    className="font-semibold underline cursor-pointer"
                    style={{ color: "var(--primary)" }}
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(true)}
                    className="font-semibold underline cursor-pointer"
                    style={{ color: "var(--text)" }}
                  >
                    All Alerts ({notifications.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto p-5 md:p-7">{children}</main>

        <footer
          className="px-6 py-3.5 text-center text-xs md:text-sm"
          style={{
            backgroundColor: "var(--surface)",
            borderTop: "1px solid var(--border)",
            color: "var(--text-muted)",
          }}
        >
          Budget Buddy — Your friendly student money companion
        </footer>
      </div>
    </div>
  );
}
