import { AuthResponse, ThemeMode, UserPreferences, UserProfile } from "./types";

export const CATEGORIES = ["Food", "Travel", "Rent", "Study", "Entertainment", "Other"] as const;

export function getToken(): string | null {
  return localStorage.getItem("bb_token");
}

export function setSession(auth: AuthResponse): void {
  localStorage.setItem("bb_token", auth.token);
  localStorage.setItem("bb_user", JSON.stringify(auth.user));
  localStorage.setItem("bb_prefs", JSON.stringify(auth.preferences));
  if (auth.preferences?.theme) {
    localStorage.setItem("bb_theme", auth.preferences.theme);
  }
}

export function clearSession(): void {
  localStorage.removeItem("bb_token");
  localStorage.removeItem("bb_user");
  localStorage.removeItem("bb_prefs");
}

export function getStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem("bb_user");
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function getStoredPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem("bb_prefs");
    if (raw) return JSON.parse(raw) as UserPreferences;
  } catch {}
  return {
    currency: "₹",
    monthStartDay: 1,
    budgetAlerts: true,
    alertThreshold: 80,
    paymentReminders: true,
    theme: (localStorage.getItem("bb_theme") as ThemeMode) || "system",
  };
}

export function resolveEffectiveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode === "dark" ? "dark" : "light";
}

export function applyDocumentTheme(mode: ThemeMode): "light" | "dark" {
  const effective = resolveEffectiveTheme(mode);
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
  return effective;
}

export function formatMoney(amount: number | undefined | null, currency?: string): string {
  const sym = currency || getStoredPrefs().currency || "₹";
  const num = Number(amount || 0);
  const sign = num < 0 ? "-" : "";
  const formatted = Math.abs(num).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${sym}${formatted}`;
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function todayDate(): string {
  return new Date().toISOString().split("T")[0];
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  onUnauthorized?: () => void
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    clearSession();
    if (onUnauthorized) onUnauthorized();
    throw new Error("Session expired. Please log in again.");
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const errMsg = (data as { message?: string } | null)?.message || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}
