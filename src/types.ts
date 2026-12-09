export type PageRoute =
  | "splash"
  | "login"
  | "register"
  | "dashboard"
  | "plan"
  | "spending"
  | "progress"
  | "next-month"
  | "split"
  | "reminders"
  | "settings";

export type ThemeMode = "light" | "dark" | "system";

export interface UserProfile {
  userId: number;
  name: string;
  email: string;
  college: string;
  course: string;
  year: string;
  twoFactorEnabled?: boolean;
  twoFactorMethod?: "email" | "authenticator";
  token?: string;
}

export interface UserPreferences {
  currency: string;
  monthStartDay: number;
  budgetAlerts: boolean;
  alertThreshold: number;
  paymentReminders: boolean;
  theme: ThemeMode;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
  preferences: UserPreferences;
  requiresTwoFactor?: boolean;
  email?: string;
  method?: "email" | "authenticator";
  demoOtp?: string;
}

export interface PlanResponse {
  planId: number | null;
  month: string;
  income: number;
  categories: Record<string, number>;
  totalBudgeted: number;
}

export interface Expense {
  expenseId: number;
  amount: number;
  category: string;
  expenseDate: string;
  note: string;
}

export interface Reminder {
  reminderId: number;
  title: string;
  amount: number;
  dueDate: string;
  category: string;
  repeatType: "none" | "weekly" | "monthly";
  status: "PENDING" | "PAID";
  urgency: "overdue" | "soon" | "upcoming" | "paid";
}

export interface SplitParticipant {
  participantId: number;
  name: string;
  shareAmount: number;
  settled: boolean;
}

export interface SplitExpense {
  splitId: number;
  title: string;
  totalAmount: number;
  category: string;
  splitDate: string;
  paidBy: string;
  participants: SplitParticipant[];
}

export interface NotificationItem {
  id: string;
  kind: "summary" | "budget" | "reminder";
  severity: "danger" | "warning" | "info";
  title: string;
  message: string;
  targetPage: PageRoute;
}

export interface DashboardSummary {
  month: string;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savings: number;
  balanceAdded?: number;
  savingsAdded?: number;
  totalBudgetLimit: number;
  budgetUsedPercent: number;
  monthlyTrend: { month: string; total: number }[];
  categoryBreakdown: Record<string, number>;
  recentTransactions: Expense[];
  upcomingPayments: Reminder[];
}

export interface ProgressResponse {
  month: string;
  income: number;
  totalBudget: number;
  totalSpent: number;
  remainingBalance: number;
  alertThreshold: number;
  categories: {
    category: string;
    budgetLimit: number;
    spent: number;
    remaining: number;
    percentage: number;
    status: "normal" | "warning" | "over";
  }[];
}

export interface SuggestionResponse {
  currentMonth: string;
  nextMonth: string;
  income: number;
  totalSuggested: number;
  suggestions: {
    category: string;
    currentLimit: number;
    currentSpent: number;
    suggestedLimit: number;
    overBudget: boolean;
  }[];
}
