import { useEffect, useState, FormEvent } from "react";
import {
  Plus,
  SlidersHorizontal,
  BellPlus,
  Save,
  Check,
  Users,
  Trash2,
  ShieldCheck,
  HelpCircle,
  ChevronDown,
  Send,
  Info,
  Search,
  Mail,
} from "lucide-react";
import {
  apiRequest,
  CATEGORIES,
  currentMonth,
  formatMoney,
  todayDate,
} from "../api";
import {
  DashboardSummary,
  Expense,
  PageRoute,
  PlanResponse,
  ProgressResponse,
  Reminder,
  SplitExpense,
  SuggestionResponse,
  ThemeMode,
  UserPreferences,
  UserProfile,
} from "../types";
import { BudgetVsSpentChart, CategoryPieChart, MonthlyTrendChart } from "../components/Charts";

function AlertBanner({ msg }: { msg: { text: string; type: "success" | "error" } | null }) {
  if (!msg) return null;
  const isErr = msg.type === "error";
  return (
    <div
      className="p-3.5 rounded-xl text-sm font-medium mb-5"
      style={{
        backgroundColor: isErr ? "var(--expense-soft)" : "var(--income-soft)",
        color: isErr ? "var(--expense)" : "var(--income)",
        border: `1px solid ${isErr ? "var(--expense)" : "var(--income)"}`,
      }}
    >
      {msg.text}
    </div>
  );
}

// =============================================================
// 3. DASHBOARD PAGE
// =============================================================
type QuickAddTarget = "balance" | "income" | "expense" | "savings";

export function DashboardPage({
  month,
  currency,
  themeTick,
  onNavigate,
  onDataChange,
  onUnauthorized,
}: {
  month: string;
  currency: string;
  themeTick: number;
  onNavigate: (r: PageRoute) => void;
  onDataChange?: () => void;
  onUnauthorized: () => void;
}) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [addModal, setAddModal] = useState<QuickAddTarget | null>(null);
  const [addAmount, setAddAmount] = useState("");
  const [addNote, setAddNote] = useState("");
  const [addCategory, setAddCategory] = useState<string>("Food");
  const [addDate, setAddDate] = useState(todayDate());
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState("");

  async function refreshDashboard(showSpinner = false) {
    if (showSpinner) setLoading(true);
    setError("");
    try {
      const res = await apiRequest<DashboardSummary>(
        `/api/dashboard/summary?month=${encodeURIComponent(month)}`,
        {},
        onUnauthorized
      );
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest<DashboardSummary>(`/api/dashboard/summary?month=${encodeURIComponent(month)}`, {}, onUnauthorized)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month]);

  function openQuickAdd(target: QuickAddTarget) {
    setAddModal(target);
    setAddAmount("");
    setAddNote("");
    setAddCategory("Food");
    const today = todayDate();
    setAddDate(today.startsWith(month) ? today : `${month}-01`);
    setAddError("");
  }

  async function handleQuickAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (!addModal) return;
    const numAmount = Number(addAmount);
    if (!numAmount || numAmount <= 0) {
      setAddError("Please enter a valid positive amount.");
      return;
    }

    setAddSaving(true);
    setAddError("");
    try {
      if (addModal === "expense") {
        await apiRequest(
          "/api/expenses",
          {
            method: "POST",
            body: JSON.stringify({
              amount: numAmount,
              category: addCategory,
              expenseDate: addDate,
              note: addNote.trim(),
            }),
          },
          onUnauthorized
        );
        setBanner({ text: `${formatMoney(numAmount, currency)} added to Monthly Expenses.`, type: "success" });
      } else {
        await apiRequest(
          "/api/dashboard/add-money",
          {
            method: "POST",
            body: JSON.stringify({
              target: addModal,
              amount: numAmount,
              month,
              note: addNote.trim(),
            }),
          },
          onUnauthorized
        );
        const label =
          addModal === "balance"
            ? "Total Balance"
            : addModal === "income"
            ? "Monthly Income"
            : "Savings";
        setBanner({ text: `${formatMoney(numAmount, currency)} added to ${label}.`, type: "success" });
      }
      setAddModal(null);
      await refreshDashboard(false);
      if (onDataChange) onDataChange();
    } catch (err) {
      setAddError((err as Error).message);
    } finally {
      setAddSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-center" style={{ color: "var(--text-muted)" }}>Loading dashboard...</div>;
  if (error) return <AlertBanner msg={{ text: error, type: "error" }} />;
  if (!data) return null;

  const pct = Math.min(100, Math.max(0, data.budgetUsedPercent || 0));
  const barColor =
    data.budgetUsedPercent >= 100
      ? "var(--expense)"
      : data.budgetUsedPercent >= 80
      ? "var(--warning)"
      : "var(--primary)";

  const modalMeta: Record<QuickAddTarget, { title: string; subtitle: string; notePlaceholder: string }> = {
    balance: {
      title: "Add Money to Total Balance",
      subtitle: "Add opening balance, cash gift, or extra funds to your overall balance.",
      notePlaceholder: "e.g., Opening balance, gift, transfer",
    },
    income: {
      title: "Add Money to Monthly Income",
      subtitle: `Adds to your income plan for ${month} and updates Savings & Total Balance.`,
      notePlaceholder: "e.g., Pocket money, scholarship, freelance",
    },
    expense: {
      title: "Add Money to Monthly Expenses",
      subtitle: `Logs a spending entry for ${month} and updates charts & budget progress.`,
      notePlaceholder: "e.g., Canteen lunch, metro recharge",
    },
    savings: {
      title: "Add Money to Savings",
      subtitle: `Adds saved funds for ${month} to your Savings and Total Balance.`,
      notePlaceholder: "e.g., Piggy bank, emergency savings",
    },
  };

  return (
    <div className="flex flex-col gap-6">
      <AlertBanner msg={banner} />

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate("spending")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          <Plus className="w-4 h-4" /> Add Expense
        </button>
        <button
          type="button"
          onClick={() => onNavigate("plan")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{ border: "1px solid var(--border)", color: "var(--text)" }}
        >
          <SlidersHorizontal className="w-4 h-4" /> Set Monthly Plan
        </button>
        <button
          type="button"
          onClick={() => onNavigate("reminders")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{ border: "1px solid var(--border)", color: "var(--text)" }}
        >
          <BellPlus className="w-4 h-4" /> Add Reminder
        </button>
        <button
          type="button"
          onClick={() => onNavigate("split")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{ border: "1px solid var(--border)", color: "var(--text)" }}
        >
          <Users className="w-4 h-4" /> Split a Bill
        </button>
      </div>

      {/* 4 Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bb-card p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Total Balance
            </span>
            <button
              type="button"
              onClick={() => openQuickAdd("balance")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary)" }}
            >
              <Plus className="w-3 h-3" /> Add Money
            </button>
          </div>
          <div className="text-2xl font-bold tabular-nums">{formatMoney(data.totalBalance, currency)}</div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            {Number(data.balanceAdded || 0) > 0
              ? `Includes +${formatMoney(data.balanceAdded, currency)} added`
              : "All saved income minus expenses"}
          </div>
        </div>

        <div className="bb-card p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Monthly Income
            </span>
            <button
              type="button"
              onClick={() => openQuickAdd("income")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--income-soft)", color: "var(--income)", border: "1px solid var(--income)" }}
            >
              <Plus className="w-3 h-3" /> Add Money
            </button>
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--income)" }}>
            {formatMoney(data.monthlyIncome, currency)}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            Plan for {data.month}
          </div>
        </div>

        <div className="bb-card p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Monthly Expenses
            </span>
            <button
              type="button"
              onClick={() => openQuickAdd("expense")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--expense-soft)", color: "var(--expense)", border: "1px solid var(--expense)" }}
            >
              <Plus className="w-3 h-3" /> Add Money
            </button>
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--expense)" }}>
            {formatMoney(data.monthlyExpenses, currency)}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            Logged spending this month
          </div>
        </div>

        <div className="bb-card p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Savings
            </span>
            <button
              type="button"
              onClick={() => openQuickAdd("savings")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary)" }}
            >
              <Plus className="w-3 h-3" /> Add Money
            </button>
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--primary)" }}>
            {formatMoney(data.savings, currency)}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            {Number(data.savingsAdded || 0) > 0
              ? `Includes +${formatMoney(data.savingsAdded, currency)} saved`
              : "Monthly income minus expenses"}
          </div>
        </div>
      </section>

      {addModal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center p-4"
          style={{ backgroundColor: "var(--overlay-bg)" }}
          role="dialog"
          aria-modal="true"
        >
          <div className="bb-card w-full max-w-md p-6">
            <h3 className="font-display font-bold text-lg mb-1">{modalMeta[addModal].title}</h3>
            <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
              {modalMeta[addModal].subtitle}
            </p>

            {addError && <AlertBanner msg={{ text: addError, type: "error" }} />}

            <form onSubmit={handleQuickAddSubmit} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="quickAddAmt">
                  Amount ({currency})
                </label>
                <input
                  id="quickAddAmt"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="bb-input tabular-nums"
                  placeholder="500.00"
                  value={addAmount}
                  onChange={(e) => setAddAmount(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {addModal === "expense" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1" htmlFor="quickAddCat">
                      Category
                    </label>
                    <select
                      id="quickAddCat"
                      className="bb-input"
                      value={addCategory}
                      onChange={(e) => setAddCategory(e.target.value)}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" htmlFor="quickAddDate">
                      Date
                    </label>
                    <input
                      id="quickAddDate"
                      type="date"
                      className="bb-input"
                      value={addDate}
                      onChange={(e) => setAddDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="quickAddNote">
                  Note (Optional)
                </label>
                <input
                  id="quickAddNote"
                  type="text"
                  className="bb-input"
                  placeholder={modalMeta[addModal].notePlaceholder}
                  value={addNote}
                  onChange={(e) => setAddNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2.5 mt-2">
                <button
                  type="button"
                  onClick={() => setAddModal(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ border: "1px solid var(--border)", color: "var(--text)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addSaving ? "Saving..." : "Add Money"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Budget Used Progress Bar */}
      <section className="bb-card p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="font-display font-bold text-base">Monthly Budget Used</h2>
          <span className="text-sm tabular-nums" style={{ color: "var(--text-muted)" }}>
            {data.budgetUsedPercent.toFixed(1)}% ({formatMoney(data.monthlyExpenses, currency)} /{" "}
            {formatMoney(data.totalBudgetLimit, currency)})
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--border)" }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: barColor }}
          />
        </div>
        <p className="text-xs mt-2.5" style={{ color: "var(--text-muted)" }}>
          {data.totalBudgetLimit === 0
            ? "No monthly budget limits set yet. Visit Monthly Plan to configure category limits."
            : data.budgetUsedPercent >= 100
            ? "You have exceeded your planned budget for this month."
            : data.budgetUsedPercent >= 80
            ? "Heads up: you have used over 80% of your monthly budget."
            : "Your spending is on track with your monthly plan."}
        </p>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bb-card p-5">
          <h2 className="font-display font-bold text-base mb-4">Monthly Expense Trend</h2>
          <div className="h-64">
            <MonthlyTrendChart data={data.monthlyTrend} themeTick={themeTick} />
          </div>
        </div>
        <div className="bb-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base">Spending by Category</h2>
            <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
              Total: {formatMoney(data.monthlyExpenses, currency)}
            </span>
          </div>
          <div className="h-56">
            <CategoryPieChart breakdown={data.categoryBreakdown} currency={currency} themeTick={themeTick} />
          </div>
          <div className="mt-4 pt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs" style={{ borderTop: "1px solid var(--border)" }}>
            {Object.entries(data.categoryBreakdown).map(([cat, amt]) => {
              const totalSpent = Object.values(data.categoryBreakdown).reduce((a, b) => a + Number(b || 0), 0);
              const catPct = totalSpent > 0 ? ((Number(amt || 0) / totalSpent) * 100).toFixed(1) : "0.0";
              return (
                <div key={cat} className="flex items-center justify-between gap-2">
                  <span style={{ color: "var(--text-muted)" }}>{cat}</span>
                  <span className="tabular-nums font-semibold">
                    {catPct}% <span className="font-normal" style={{ color: "var(--text-muted)" }}>({formatMoney(amt, currency)})</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Transactions & Upcoming Payments */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bb-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base">Last 5 Transactions</h2>
            <button
              type="button"
              onClick={() => onNavigate("spending")}
              className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ border: "1px solid var(--border)" }}
            >
              View All
            </button>
          </div>
          {data.recentTransactions.length === 0 ? (
            <div className="text-center py-8" style={{ color: "var(--text-muted)" }}>
              <p className="mb-3 text-sm">No expenses logged yet.</p>
              <button
                type="button"
                onClick={() => onNavigate("spending")}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                Log First Expense
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)" }}>
                    <th className="text-left py-2 font-semibold text-xs">Date</th>
                    <th className="text-left py-2 font-semibold text-xs">Category</th>
                    <th className="text-left py-2 font-semibold text-xs">Note</th>
                    <th className="text-right py-2 font-semibold text-xs">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentTransactions.map((tx) => (
                    <tr key={tx.expenseId} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td className="py-2.5 tabular-nums">{tx.expenseDate}</td>
                      <td className="py-2.5">{tx.category}</td>
                      <td className="py-2.5" style={{ color: "var(--text-muted)" }}>
                        {tx.note || "-"}
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-medium" style={{ color: "var(--expense)" }}>
                        {formatMoney(tx.amount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bb-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base">Next 3 Upcoming Payments</h2>
            <button
              type="button"
              onClick={() => onNavigate("reminders")}
              className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ border: "1px solid var(--border)" }}
            >
              Manage
            </button>
          </div>
          {data.upcomingPayments.length === 0 ? (
            <div className="text-center py-8" style={{ color: "var(--text-muted)" }}>
              <p className="mb-3 text-sm">No upcoming payment reminders.</p>
              <button
                type="button"
                onClick={() => onNavigate("reminders")}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ border: "1px solid var(--border)" }}
              >
                Add Reminder
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)" }}>
                    <th className="text-left py-2 font-semibold text-xs">Title</th>
                    <th className="text-left py-2 font-semibold text-xs">Due Date</th>
                    <th className="text-left py-2 font-semibold text-xs">Status</th>
                    <th className="text-right py-2 font-semibold text-xs">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.upcomingPayments.map((r) => {
                    const color =
                      r.urgency === "overdue"
                        ? "var(--expense)"
                        : r.urgency === "soon"
                        ? "var(--warning)"
                        : "var(--text-muted)";
                    const label =
                      r.urgency === "overdue" ? "Overdue" : r.urgency === "soon" ? "Due soon" : "Upcoming";
                    return (
                      <tr key={r.reminderId} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td className="py-2.5 font-medium">{r.title}</td>
                        <td className="py-2.5 tabular-nums">{r.dueDate}</td>
                        <td className="py-2.5 font-semibold" style={{ color }}>
                          {label}
                        </td>
                        <td className="py-2.5 text-right tabular-nums">{formatMoney(r.amount, currency)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// =============================================================
// 4. MONTHLY PLAN PAGE
// =============================================================
export function MonthlyPlanPage({
  currency,
  onUnauthorized,
}: {
  currency: string;
  onUnauthorized: () => void;
}) {
  const [month, setMonth] = useState(currentMonth());
  const [income, setIncome] = useState("0");
  const [cats, setCats] = useState<Record<string, string>>({
    Food: "0",
    Travel: "0",
    Rent: "0",
    Study: "0",
    Entertainment: "0",
    Other: "0",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    setLoading(true);
    setMsg(null);
    apiRequest<PlanResponse>(`/api/plan?month=${encodeURIComponent(month)}`, {}, onUnauthorized)
      .then((res) => {
        setIncome(String(res.income || 0));
        const next: Record<string, string> = {};
        for (const c of CATEGORIES) next[c] = String(res.categories[c] || 0);
        setCats(next);
      })
      .catch((err) => setMsg({ text: (err as Error).message, type: "error" }))
      .finally(() => setLoading(false));
  }, [month]);

  const allocated = CATEGORIES.reduce((sum, c) => sum + Number(cats[c] || 0), 0);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const numericCats: Record<string, number> = {};
    for (const c of CATEGORIES) numericCats[c] = Number(cats[c] || 0);
    try {
      await apiRequest("/api/plan", {
        method: "POST",
        body: JSON.stringify({ month, income: Number(income || 0), categories: numericCats }),
      }, onUnauthorized);
      setMsg({ text: "Monthly plan saved successfully.", type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <AlertBanner msg={msg} />
      <section className="bb-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h2 className="font-display font-bold text-base">Set Income & Category Limits</h2>
          <span className="text-sm tabular-nums" style={{ color: "var(--text-muted)" }}>
            Allocated: {formatMoney(allocated, currency)}
          </span>
        </div>

        {loading ? (
          <div className="py-8 text-center" style={{ color: "var(--text-muted)" }}>
            Loading monthly plan...
          </div>
        ) : (
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="planMonth">
                Month
              </label>
              <input
                id="planMonth"
                type="month"
                className="bb-input"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="planIncome">
                Monthly Income / Allowance
              </label>
              <input
                id="planIncome"
                type="number"
                step="0.01"
                min="0"
                className="bb-input tabular-nums"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                required
              />
            </div>

            {CATEGORIES.map((cat) => (
              <div key={cat}>
                <label className="block text-xs font-semibold mb-1" htmlFor={`cat-${cat}`}>
                  {cat} Limit
                </label>
                <input
                  id={`cat-${cat}`}
                  type="number"
                  step="0.01"
                  min="0"
                  className="bb-input tabular-nums"
                  value={cats[cat] || "0"}
                  onChange={(e) => setCats({ ...cats, [cat]: e.target.value })}
                />
              </div>
            ))}

            <div className="sm:col-span-2 flex justify-end mt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Monthly Plan"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

// =============================================================
// 5. LOG SPENDING PAGE
// =============================================================
export function SpendingPage({
  currency,
  onUnauthorized,
}: {
  currency: string;
  onUnauthorized: () => void;
}) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>("Food");
  const [expenseDate, setExpenseDate] = useState(todayDate());
  const [note, setNote] = useState("");

  const [filterMonth, setFilterMonth] = useState(currentMonth());
  const [filterCategory, setFilterCategory] = useState("");
  const [filterSearch, setFilterSearch] = useState("");

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  function fetchExpenses() {
    const params = new URLSearchParams();
    if (filterMonth) params.set("month", filterMonth);
    if (filterCategory) params.set("category", filterCategory);
    if (filterSearch.trim()) params.set("search", filterSearch.trim());

    setLoading(true);
    apiRequest<Expense[]>(`/api/expenses?${params.toString()}`, {}, onUnauthorized)
      .then((list) => setExpenses(list))
      .catch((err) => setMsg({ text: (err as Error).message, type: "error" }))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchExpenses();
  }, [filterMonth, filterCategory, filterSearch]);

  function resetForm() {
    setEditingId(null);
    setAmount("");
    setCategory("Food");
    setExpenseDate(todayDate());
    setNote("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const payload = { amount: Number(amount), category, expenseDate, note: note.trim() };
    try {
      if (editingId) {
        await apiRequest(`/api/expenses/${editingId}`, { method: "PUT", body: JSON.stringify(payload) }, onUnauthorized);
        setMsg({ text: "Expense updated successfully.", type: "success" });
      } else {
        await apiRequest("/api/expenses", { method: "POST", body: JSON.stringify(payload) }, onUnauthorized);
        setMsg({ text: "Expense added successfully.", type: "success" });
      }
      resetForm();
      fetchExpenses();
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function confirmDelete() {
    if (!deleteTargetId) return;
    try {
      await apiRequest(`/api/expenses/${deleteTargetId}`, { method: "DELETE" }, onUnauthorized);
      setDeleteTargetId(null);
      setMsg({ text: "Expense deleted.", type: "success" });
      fetchExpenses();
    } catch (err) {
      setDeleteTargetId(null);
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AlertBanner msg={msg} />

      <section className="bb-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-base">{editingId ? "Edit Expense" : "Add New Expense"}</h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ border: "1px solid var(--border)" }}
            >
              Cancel Edit
            </button>
          )}
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="expAmt">
              Amount
            </label>
            <input
              id="expAmt"
              type="number"
              step="0.01"
              min="0.01"
              className="bb-input tabular-nums"
              placeholder="120.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="expCat">
              Category
            </label>
            <select id="expCat" className="bb-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="expDate">
              Date
            </label>
            <input
              id="expDate"
              type="date"
              className="bb-input"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="expNote">
              Note
            </label>
            <input
              id="expNote"
              type="text"
              className="bb-input"
              placeholder="Canteen lunch, metro card..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Plus className="w-4 h-4" />
              {editingId ? "Update Expense" : "Add Expense"}
            </button>
          </div>
        </form>
      </section>

      <section className="bb-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-display font-bold text-base">Expense History</h2>
          <div className="flex flex-wrap gap-2.5">
            <input
              type="month"
              className="bb-input"
              style={{ width: "auto" }}
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              aria-label="Filter by month"
            />
            <select
              className="bb-input"
              style={{ width: "auto" }}
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="search"
              className="bb-input"
              style={{ width: "200px" }}
              placeholder="Search notes..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center" style={{ color: "var(--text-muted)" }}>
            Loading expenses...
          </div>
        ) : expenses.length === 0 ? (
          <div className="py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
            No matching expenses found for your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)" }}>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Date</th>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Category</th>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Note</th>
                  <th className="text-right py-2.5 px-2 text-xs font-semibold">Amount</th>
                  <th className="text-right py-2.5 px-2 text-xs font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((item) => (
                  <tr key={item.expenseId} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td className="py-2.5 px-2 tabular-nums">{item.expenseDate}</td>
                    <td className="py-2.5 px-2">{item.category}</td>
                    <td className="py-2.5 px-2" style={{ color: "var(--text-muted)" }}>
                      {item.note || "-"}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums font-medium" style={{ color: "var(--expense)" }}>
                      {formatMoney(item.amount, currency)}
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.expenseId);
                          setAmount(String(item.amount));
                          setCategory(item.category);
                          setExpenseDate(item.expenseDate);
                          setNote(item.note || "");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                        style={{ border: "1px solid var(--border)" }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(item.expenseId)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: "var(--expense-soft)", color: "var(--expense)" }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {deleteTargetId !== null && (
        <div
          className="fixed inset-0 z-50 grid place-items-center p-4"
          style={{ backgroundColor: "var(--overlay-bg)" }}
          role="dialog"
          aria-modal="true"
        >
          <div className="bb-card w-full max-w-md p-6">
            <h3 className="font-display font-bold text-lg mb-2">Delete Expense</h3>
            <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
              Are you sure you want to delete this expense record? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ border: "1px solid var(--border)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--expense)", color: "var(--on-primary)" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================
// 6. BUDGET PROGRESS PAGE
// =============================================================
export function ProgressPage({
  month,
  currency,
  themeTick,
  onUnauthorized,
}: {
  month: string;
  currency: string;
  themeTick: number;
  onUnauthorized: () => void;
}) {
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    apiRequest<ProgressResponse>(`/api/progress?month=${encodeURIComponent(month)}`, {}, onUnauthorized)
      .then(setData)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [month]);

  if (loading) return <div className="p-8 text-center" style={{ color: "var(--text-muted)" }}>Loading budget progress...</div>;
  if (error) return <AlertBanner msg={{ text: error, type: "error" }} />;
  if (!data) return null;

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Total Planned Budget
          </div>
          <div className="text-2xl font-bold tabular-nums">{formatMoney(data.totalBudget, currency)}</div>
        </div>
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Total Spent
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--expense)" }}>
            {formatMoney(data.totalSpent, currency)}
          </div>
        </div>
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Remaining Balance
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--income)" }}>
            {formatMoney(data.remainingBalance, currency)}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bb-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-base">Category Progress</h2>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              Warning at {data.alertThreshold}%
            </span>
          </div>
          <div className="flex flex-col gap-4">
            {data.categories.map((cat) => {
              const width = Math.min(100, Math.max(0, cat.percentage));
              const fillColor =
                cat.status === "over"
                  ? "var(--expense)"
                  : cat.status === "warning"
                  ? "var(--warning)"
                  : "var(--primary)";
              const label =
                cat.status === "over" ? "Over budget" : cat.status === "warning" ? "Near limit" : "On track";
              const textColor =
                cat.status === "over"
                  ? "var(--expense)"
                  : cat.status === "warning"
                  ? "var(--warning)"
                  : "var(--income)";
              return (
                <div key={cat.category}>
                  <div className="flex justify-between items-baseline text-sm mb-1.5">
                    <strong>{cat.category}</strong>
                    <span className="tabular-nums text-xs">
                      {formatMoney(cat.spent, currency)} / {formatMoney(cat.budgetLimit, currency)}
                      <span className="ml-2 font-semibold" style={{ color: textColor }}>
                        {label} ({cat.percentage.toFixed(0)}%)
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--border)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${width}%`, backgroundColor: fillColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bb-card p-6">
          <h2 className="font-display font-bold text-base mb-4">Budget vs Spent Chart</h2>
          <div className="h-80">
            <BudgetVsSpentChart categories={data.categories} themeTick={themeTick} />
          </div>
        </div>
      </section>
    </div>
  );
}

// =============================================================
// 7. NEXT MONTH SUGGESTION PAGE
// =============================================================
export function NextMonthPage({
  month,
  currency,
  onUnauthorized,
}: {
  month: string;
  currency: string;
  onUnauthorized: () => void;
}) {
  const [data, setData] = useState<SuggestionResponse | null>(null);
  const [income, setIncome] = useState("0");
  const [limits, setLimits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    setLoading(true);
    setMsg(null);
    apiRequest<SuggestionResponse>(`/api/suggestion?month=${encodeURIComponent(month)}`, {}, onUnauthorized)
      .then((res) => {
        setData(res);
        setIncome(String(res.income || 0));
        const map: Record<string, string> = {};
        for (const s of res.suggestions) map[s.category] = String(s.suggestedLimit || 0);
        setLimits(map);
      })
      .catch((err) => setMsg({ text: (err as Error).message, type: "error" }))
      .finally(() => setLoading(false));
  }, [month]);

  const totalSuggested = Object.values(limits).reduce((sum, v) => sum + Number(v || 0), 0);

  async function acceptPlan() {
    if (!data) return;
    setMsg(null);
    const categories: Record<string, number> = {};
    for (const c of CATEGORIES) categories[c] = Number(limits[c] || 0);
    try {
      await apiRequest("/api/suggestion/accept", {
        method: "POST",
        body: JSON.stringify({ month: data.nextMonth, income: Number(income || 0), categories }),
      }, onUnauthorized);
      setMsg({ text: `Plan for ${data.nextMonth} accepted and saved!`, type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  return (
    <div>
      <AlertBanner msg={msg} />
      <section className="bb-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display font-bold text-base">
              {data ? `Suggested Plan for ${data.nextMonth}` : "Suggested Budget Plan"}
            </h2>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              Calculated from your spending average + 10% buffer. Categories over budget this month are flagged.
            </p>
          </div>
          <div className="min-w-[200px]">
            <label className="block text-xs font-semibold mb-1" htmlFor="nextMonthIncome">
              Next Month Income
            </label>
            <input
              id="nextMonthIncome"
              type="number"
              step="0.01"
              min="0"
              className="bb-input tabular-nums"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
            />
          </div>
        </div>

        {loading || !data ? (
          <div className="py-8 text-center" style={{ color: "var(--text-muted)" }}>
            Calculating suggestions...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)" }}>
                    <th className="text-left py-2.5 px-2 text-xs font-semibold">Category</th>
                    <th className="text-right py-2.5 px-2 text-xs font-semibold">Current Limit</th>
                    <th className="text-right py-2.5 px-2 text-xs font-semibold">Spent</th>
                    <th className="text-left py-2.5 px-2 text-xs font-semibold">Status</th>
                    <th className="text-right py-2.5 px-2 text-xs font-semibold">Suggested Limit (+10%)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.suggestions.map((s) => (
                    <tr key={s.category} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td className="py-2.5 px-2 font-semibold">{s.category}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{formatMoney(s.currentLimit, currency)}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{formatMoney(s.currentSpent, currency)}</td>
                      <td className="py-2.5 px-2 font-semibold" style={{ color: s.overBudget ? "var(--expense)" : "var(--income)" }}>
                        {s.overBudget ? "Went over budget" : "Within limit"}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="bb-input tabular-nums text-right"
                          style={{ width: "130px", display: "inline-block" }}
                          value={limits[s.category] || "0"}
                          onChange={(e) => setLimits({ ...limits, [s.category]: e.target.value })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
              <strong className="tabular-nums text-sm">Total Suggested: {formatMoney(totalSuggested, currency)}</strong>
              <button
                type="button"
                onClick={acceptPlan}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                <Check className="w-4 h-4" /> Accept Next Month Plan
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

// =============================================================
// 8. REMINDERS PAGE
// =============================================================
export function RemindersPage({
  currency,
  onUnauthorized,
}: {
  currency: string;
  onUnauthorized: () => void;
}) {
  const [editId, setEditId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayDate());
  const [category, setCategory] = useState("Rent");
  const [repeatType, setRepeatType] = useState<"none" | "weekly" | "monthly">("none");
  const [status, setStatus] = useState<"PENDING" | "PAID">("PENDING");

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [paidTargetId, setPaidTargetId] = useState<number | null>(null);
  const [autoExpense, setAutoExpense] = useState(true);

  function loadReminders() {
    setLoading(true);
    apiRequest<Reminder[]>("/api/reminders", {}, onUnauthorized)
      .then(setReminders)
      .catch((err) => setMsg({ text: (err as Error).message, type: "error" }))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadReminders();
  }, []);

  function resetForm() {
    setEditId(null);
    setTitle("");
    setAmount("");
    setDueDate(todayDate());
    setCategory("Rent");
    setRepeatType("none");
    setStatus("PENDING");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const payload = { title: title.trim(), amount: Number(amount), dueDate, category, repeatType, status };
    try {
      if (editId) {
        await apiRequest(`/api/reminders/${editId}`, { method: "PUT", body: JSON.stringify(payload) }, onUnauthorized);
        setMsg({ text: "Reminder updated.", type: "success" });
      } else {
        await apiRequest("/api/reminders", { method: "POST", body: JSON.stringify(payload) }, onUnauthorized);
        setMsg({ text: "Reminder created.", type: "success" });
      }
      resetForm();
      loadReminders();
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function confirmPaid() {
    if (!paidTargetId) return;
    try {
      await apiRequest(
        `/api/reminders/${paidTargetId}/paid`,
        { method: "PUT", body: JSON.stringify({ createExpense: autoExpense }) },
        onUnauthorized
      );
      setPaidTargetId(null);
      setMsg({ text: "Reminder marked as paid.", type: "success" });
      loadReminders();
    } catch (err) {
      setPaidTargetId(null);
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function deleteReminder(id: number) {
    try {
      await apiRequest(`/api/reminders/${id}`, { method: "DELETE" }, onUnauthorized);
      setMsg({ text: "Reminder deleted.", type: "success" });
      loadReminders();
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AlertBanner msg={msg} />

      <section className="bb-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-base">{editId ? "Edit Reminder" : "Add Payment Reminder"}</h2>
          {editId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ border: "1px solid var(--border)" }}
            >
              Cancel Edit
            </button>
          )}
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="remTitle">
              Title
            </label>
            <input
              id="remTitle"
              type="text"
              className="bb-input"
              placeholder="Hostel Rent / Mess Fee"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="remAmt">
              Amount
            </label>
            <input
              id="remAmt"
              type="number"
              step="0.01"
              min="0.01"
              className="bb-input tabular-nums"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="remDate">
              Due Date
            </label>
            <input
              id="remDate"
              type="date"
              className="bb-input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="remCat">
              Category
            </label>
            <select id="remCat" className="bb-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="remRepeat">
              Repeat
            </label>
            <select
              id="remRepeat"
              className="bb-input"
              value={repeatType}
              onChange={(e) => setRepeatType(e.target.value as "none" | "weekly" | "monthly")}
            >
              <option value="none">One-time (none)</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="remStat">
              Status
            </label>
            <select
              id="remStat"
              className="bb-input"
              value={status}
              onChange={(e) => setStatus(e.target.value as "PENDING" | "PAID")}
            >
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <BellPlus className="w-4 h-4" />
              Save Reminder
            </button>
          </div>
        </form>
      </section>

      <section className="bb-card p-6">
        <h2 className="font-display font-bold text-base mb-4">Upcoming & Past Reminders</h2>
        {loading ? (
          <div className="py-8 text-center" style={{ color: "var(--text-muted)" }}>
            Loading reminders...
          </div>
        ) : reminders.length === 0 ? (
          <div className="py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
            No reminders scheduled yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)" }}>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Title</th>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Category</th>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Due Date</th>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Repeat</th>
                  <th className="text-left py-2.5 px-2 text-xs font-semibold">Alert</th>
                  <th className="text-right py-2.5 px-2 text-xs font-semibold">Amount</th>
                  <th className="text-right py-2.5 px-2 text-xs font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reminders.map((r) => {
                  const color =
                    r.urgency === "overdue"
                      ? "var(--expense)"
                      : r.urgency === "soon"
                      ? "var(--warning)"
                      : r.urgency === "paid"
                      ? "var(--income)"
                      : "var(--text-muted)";
                  const label =
                    r.urgency === "overdue"
                      ? "Overdue"
                      : r.urgency === "soon"
                      ? "Due within 3 days"
                      : r.urgency === "paid"
                      ? "Paid"
                      : "Upcoming";
                  return (
                    <tr key={r.reminderId} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td className="py-2.5 px-2 font-semibold">{r.title}</td>
                      <td className="py-2.5 px-2">{r.category}</td>
                      <td className="py-2.5 px-2 tabular-nums">{r.dueDate}</td>
                      <td className="py-2.5 px-2">{r.repeatType}</td>
                      <td className="py-2.5 px-2 font-semibold" style={{ color }}>
                        {label}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{formatMoney(r.amount, currency)}</td>
                      <td className="py-2.5 px-2 text-right whitespace-nowrap space-x-1.5">
                        {r.status !== "PAID" && (
                          <button
                            type="button"
                            onClick={() => setPaidTargetId(r.reminderId)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditId(r.reminderId);
                            setTitle(r.title);
                            setAmount(String(r.amount));
                            setDueDate(r.dueDate);
                            setCategory(r.category);
                            setRepeatType(r.repeatType);
                            setStatus(r.status);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ border: "1px solid var(--border)" }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteReminder(r.reminderId)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: "var(--expense-soft)", color: "var(--expense)" }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {paidTargetId !== null && (
        <div
          className="fixed inset-0 z-50 grid place-items-center p-4"
          style={{ backgroundColor: "var(--overlay-bg)" }}
          role="dialog"
          aria-modal="true"
        >
          <div className="bb-card w-full max-w-md p-6">
            <h3 className="font-display font-bold text-lg mb-2">Mark Payment as Paid</h3>
            <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
              Would you also like to log this payment automatically as an expense?
            </p>
            <label className="flex items-center gap-2 text-sm cursor-pointer mb-5">
              <input type="checkbox" checked={autoExpense} onChange={(e) => setAutoExpense(e.target.checked)} />
              <span>Automatically create expense entry</span>
            </label>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPaidTargetId(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ border: "1px solid var(--border)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPaid}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                Mark Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================
// 9. SPLIT EXPENSES PAGE (SHARED PAYMENTS)
// =============================================================
export function SplitExpensesPage({
  currency,
  onUnauthorized,
}: {
  currency: string;
  onUnauthorized: () => void;
}) {
  const [title, setTitle] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [splitDate, setSplitDate] = useState(todayDate());
  const [paidBy, setPaidBy] = useState("Me");
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [participants, setParticipants] = useState<Array<{ name: string; shareAmount: string }>>([
    { name: "Me", shareAmount: "" },
    { name: "Rohan", shareAmount: "" },
  ]);

  const [splits, setSplits] = useState<SplitExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  function loadSplits() {
    setLoading(true);
    apiRequest<SplitExpense[]>("/api/splits", {}, onUnauthorized)
      .then(setSplits)
      .catch((err) => setMsg({ text: (err as Error).message, type: "error" }))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadSplits();
  }, []);

  const totalNum = Number(totalAmount || 0);
  const validParticipants = participants.filter((p) => p.name.trim().length > 0);
  const equalPerPerson =
    validParticipants.length > 0 && totalNum > 0
      ? Math.round((totalNum / validParticipants.length) * 100) / 100
      : 0;

  // Compute student's shared payment summary
  let totalShared = 0;
  let owedToYou = 0;
  let youOwe = 0;
  for (const s of splits) {
    totalShared += Number(s.totalAmount || 0);
    const iPaid = s.paidBy.trim().toLowerCase() === "me";
    for (const p of s.participants) {
      if (p.settled) continue;
      const isMe = p.name.trim().toLowerCase() === "me";
      if (iPaid && !isMe) {
        owedToYou += Number(p.shareAmount || 0);
      } else if (!iPaid && isMe) {
        youOwe += Number(p.shareAmount || 0);
      }
    }
  }
  const netShared = owedToYou - youOwe;

  async function handleCreateSplit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!title.trim() || totalNum <= 0 || validParticipants.length < 2) {
      setMsg({ text: "Enter a title, valid amount, and at least 2 participants.", type: "error" });
      return;
    }

    try {
      await apiRequest(
        "/api/splits",
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            totalAmount: totalNum,
            category,
            splitDate,
            paidBy: paidBy.trim() || "Me",
            splitMode,
            participants: validParticipants.map((p) => ({
              name: p.name.trim(),
              shareAmount: splitMode === "custom" ? Number(p.shareAmount || 0) : equalPerPerson,
            })),
          }),
        },
        onUnauthorized
      );
      setTitle("");
      setTotalAmount("");
      setPaidBy("Me");
      setSplitMode("equal");
      setParticipants([
        { name: "Me", shareAmount: "" },
        { name: "", shareAmount: "" },
      ]);
      setMsg({ text: "Shared payment created successfully.", type: "success" });
      loadSplits();
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handleToggleSettled(splitId: number, participantId: number) {
    try {
      const updated = await apiRequest<SplitExpense>(
        `/api/splits/${splitId}/settle/${participantId}`,
        { method: "PUT" },
        onUnauthorized
      );
      setSplits((prev) => prev.map((s) => (s.splitId === splitId ? updated : s)));
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handleDeleteSplit(splitId: number) {
    try {
      await apiRequest(`/api/splits/${splitId}`, { method: "DELETE" }, onUnauthorized);
      setMsg({ text: "Shared expense deleted.", type: "success" });
      loadSplits();
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AlertBanner msg={msg} />

      {/* Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Total Shared Bills
          </div>
          <div className="text-2xl font-bold tabular-nums">{formatMoney(totalShared, currency)}</div>
        </div>
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Owed to You
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--income)" }}>
            {formatMoney(owedToYou, currency)}
          </div>
        </div>
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            You Owe Friends
          </div>
          <div className="text-2xl font-bold tabular-nums" style={{ color: "var(--expense)" }}>
            {formatMoney(youOwe, currency)}
          </div>
        </div>
        <div className="bb-card p-5">
          <div className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Net Shared Balance
          </div>
          <div
            className="text-2xl font-bold tabular-nums"
            style={{ color: netShared >= 0 ? "var(--income)" : "var(--expense)" }}
          >
            {formatMoney(netShared, currency)}
          </div>
        </div>
      </section>

      {/* Create Shared Payment Form */}
      <section className="bb-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-base">Split a Shared Bill</h2>
          <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
            {splitMode === "equal" && validParticipants.length > 0
              ? `Each person: ${formatMoney(equalPerPerson, currency)}`
              : "Custom amounts"}
          </span>
        </div>

        <form onSubmit={handleCreateSplit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="splitTitle">
              Bill Title
            </label>
            <input
              id="splitTitle"
              type="text"
              className="bb-input"
              placeholder="Hostel Pizza Night / Shared Cab"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="splitTotal">
              Total Amount
            </label>
            <input
              id="splitTotal"
              type="number"
              step="0.01"
              min="0.01"
              className="bb-input tabular-nums"
              placeholder="1200.00"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="splitCat">
              Category
            </label>
            <select id="splitCat" className="bb-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="splitDate">
              Date
            </label>
            <input
              id="splitDate"
              type="date"
              className="bb-input"
              value={splitDate}
              onChange={(e) => setSplitDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="splitPayer">
              Paid By
            </label>
            <input
              id="splitPayer"
              type="text"
              className="bb-input"
              placeholder="Me or friend's name"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" htmlFor="splitMode">
              Split Method
            </label>
            <select
              id="splitMode"
              className="bb-input"
              value={splitMode}
              onChange={(e) => setSplitMode(e.target.value as "equal" | "custom")}
            >
              <option value="equal">Equal Split</option>
              <option value="custom">Custom Amounts</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold">Participants (use &quot;Me&quot; for yourself)</span>
              <button
                type="button"
                onClick={() => setParticipants([...participants, { name: "", shareAmount: "" }])}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ border: "1px solid var(--border)" }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Friend
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {participants.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    className="bb-input"
                    placeholder={idx === 0 ? "Me" : "Friend name"}
                    value={p.name}
                    onChange={(e) => {
                      const next = [...participants];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setParticipants(next);
                    }}
                  />
                  {splitMode === "custom" && (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="bb-input tabular-nums"
                      style={{ width: "110px" }}
                      placeholder="Share"
                      value={p.shareAmount}
                      onChange={(e) => {
                        const next = [...participants];
                        next[idx] = { ...next[idx], shareAmount: e.target.value };
                        setParticipants(next);
                      }}
                    />
                  )}
                  {participants.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setParticipants(participants.filter((_, i) => i !== idx))}
                      className="p-2 rounded-lg cursor-pointer"
                      style={{ color: "var(--expense)" }}
                      aria-label="Remove participant"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Users className="w-4 h-4" />
              Create Shared Bill
            </button>
          </div>
        </form>
      </section>

      {/* Shared Bills List */}
      <section className="bb-card p-6">
        <h2 className="font-display font-bold text-base mb-4">Shared Payments History</h2>
        {loading ? (
          <div className="py-8 text-center" style={{ color: "var(--text-muted)" }}>
            Loading shared bills...
          </div>
        ) : splits.length === 0 ? (
          <div className="py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
            No shared bills recorded yet. Create one above to split costs with roommates or classmates.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {splits.map((split) => (
              <article
                key={split.splitId}
                className="p-4 rounded-xl flex flex-col gap-3"
                style={{ border: "1px solid var(--border)", backgroundColor: "var(--surface-alt)" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-base">{split.title}</h3>
                    <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {split.splitDate} · {split.category} · Paid by <strong>{split.paidBy}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums text-base">
                      {formatMoney(split.totalAmount, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSplit(split.splitId)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: "var(--expense)" }}
                      aria-label="Delete shared bill"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2" style={{ borderTop: "1px solid var(--border)" }}>
                  {split.participants.map((p) => (
                    <div key={p.participantId} className="flex items-center justify-between text-xs">
                      <span className="font-medium">
                        {p.name} ·{" "}
                        <span className="tabular-nums font-semibold">
                          {formatMoney(p.shareAmount, currency)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleSettled(split.splitId, p.participantId)}
                        className="px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                        style={{
                          backgroundColor: p.settled ? "var(--income-soft)" : "var(--warning-soft)",
                          color: p.settled ? "var(--income)" : "var(--warning)",
                        }}
                      >
                        {p.settled ? "Settled" : "Mark Settled"}
                      </button>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// =============================================================
// 10. SETTINGS PAGE (PROFILE, PREFERENCES, 2FA, SUPPORT)
// =============================================================
const HELP_TOPICS = [
  {
    title: "Getting Started & Monthly Plan",
    body: "Set your monthly allowance and category caps (Food, Travel, Rent, Study, Entertainment, Other) under Monthly Plan. Budget Buddy compares every logged expense against your plan automatically.",
  },
  {
    title: "Tracking Spending & Category Percentages",
    body: "Log canteen meals, auto fares, and hostel purchases in Log Spending. Your Dashboard Spending by Category chart calculates exact percentages so you can spot top spending areas instantly.",
  },
  {
    title: "Splitting Roommate & Friend Bills",
    body: "Use Split Expenses to record group bills with equal or custom shares. Click Mark Settled once a friend pays you back to keep Owed to You and You Owe balances accurate.",
  },
  {
    title: "Notifications Bar, Warnings & Reminders",
    body: "Your Notifications Bar always summarizes this month's spending alongside budget threshold warnings (default 80%) and overdue or upcoming payment reminders.",
  },
];

const FAQ_ITEMS = [
  {
    q: "How is Next Month's suggested budget calculated?",
    a: "Budget Buddy averages your historical spending per category and adds a 10% safety buffer while flagging any category where you went over budget.",
  },
  {
    q: "What happens when I mark a reminder as Paid?",
    a: "Marking a reminder Paid can automatically create an expense entry for this month and schedule the next due date if it is set to Weekly or Monthly repeat.",
  },
  {
    q: "How does Two-Factor Authentication (2FA) protect my account?",
    a: "When 2FA is enabled under Settings → Security (2FA), signing in requires a 6-digit verification code in addition to your email and password.",
  },
  {
    q: "Is my student profile synced between login and settings?",
    a: "Yes. Your name, email, college, course, and year are fetched directly from the backend database so the sidebar and Settings profile always stay identical.",
  },
];

export function SettingsPage({
  user,
  onProfileUpdate,
  onPreferencesUpdate,
  onThemeSelect,
  onUnauthorized,
}: {
  user: UserProfile | null;
  onProfileUpdate: (u: UserProfile) => void;
  onPreferencesUpdate: (p: UserPreferences) => void;
  onThemeSelect: (t: ThemeMode) => void;
  onUnauthorized: () => void;
}) {
  const [tab, setTab] = useState<"profile" | "preferences" | "security" | "support">("profile");
  const [supportView, setSupportView] = useState<"help" | "faqs" | "contact" | "about">("help");

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [college, setCollege] = useState(user?.college || "");
  const [course, setCourse] = useState(user?.course || "");
  const [year, setYear] = useState(user?.year || "1st Year");

  const [currPwd, setCurrPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");

  const [theme, setTheme] = useState<ThemeMode>("system");
  const [currency, setCurrency] = useState("₹");
  const [monthStartDay, setMonthStartDay] = useState("1");
  const [alertThreshold, setAlertThreshold] = useState("80");
  const [budgetAlerts, setBudgetAlerts] = useState(true);
  const [paymentReminders, setPaymentReminders] = useState(true);

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.twoFactorEnabled));
  const [twoFactorMethod, setTwoFactorMethod] = useState<"email" | "authenticator">(user?.twoFactorMethod || "email");
  const [setupInfo, setSetupInfo] = useState<{ demoOtp: string; secret: string; method: string } | null>(null);
  const [verifyOtp, setVerifyOtp] = useState("");
  const [disablePwd, setDisablePwd] = useState("");

  // Support state
  const [helpQuery, setHelpQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSubject, setContactSubject] = useState("");
  const [contactCategory, setContactCategory] = useState("General Help");
  const [contactMessage, setContactMessage] = useState("");
  const [tickets, setTickets] = useState<Array<{ ticketId: number; subject: string; category: string; createdAt: string }>>([]);

  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<UserProfile>("/api/users/profile", {}, onUnauthorized),
      apiRequest<UserPreferences>("/api/users/preferences", {}, onUnauthorized),
      apiRequest<Array<{ ticketId: number; subject: string; category: string; createdAt: string }>>("/api/support/tickets", {}, onUnauthorized).catch(() => []),
    ])
      .then(([prof, prefs, loadedTickets]) => {
        setName(prof.name);
        setEmail(prof.email);
        setCollege(prof.college);
        setCourse(prof.course);
        setYear(prof.year);
        setTwoFactorEnabled(Boolean(prof.twoFactorEnabled));
        setTwoFactorMethod(prof.twoFactorMethod || "email");
        localStorage.setItem("bb_user", JSON.stringify(prof));
        onProfileUpdate(prof);

        setTheme(prefs.theme);
        setCurrency(prefs.currency);
        setMonthStartDay(String(prefs.monthStartDay));
        setAlertThreshold(String(prefs.alertThreshold));
        setBudgetAlerts(prefs.budgetAlerts);
        setPaymentReminders(prefs.paymentReminders);

        setTickets(Array.isArray(loadedTickets) ? loadedTickets : []);
      })
      .catch((err) => setMsg({ text: (err as Error).message, type: "error" }));
  }, []);

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const updated = await apiRequest<UserProfile>(
        "/api/users/profile",
        { method: "PUT", body: JSON.stringify({ name, email, college, course, year }) },
        onUnauthorized
      );
      if (updated.token) {
        localStorage.setItem("bb_token", updated.token);
      }
      const cleanProfile: UserProfile = {
        userId: updated.userId,
        name: updated.name,
        email: updated.email,
        college: updated.college,
        course: updated.course,
        year: updated.year,
        twoFactorEnabled: updated.twoFactorEnabled,
        twoFactorMethod: updated.twoFactorMethod,
      };
      localStorage.setItem("bb_user", JSON.stringify(cleanProfile));
      onProfileUpdate(cleanProfile);
      setMsg({ text: "Profile updated successfully.", type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handlePasswordSave(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await apiRequest(
        "/api/users/password",
        { method: "PUT", body: JSON.stringify({ currentPassword: currPwd, newPassword: newPwd }) },
        onUnauthorized
      );
      setCurrPwd("");
      setNewPwd("");
      setMsg({ text: "Password updated successfully.", type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handlePrefsSave(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const updated = await apiRequest<UserPreferences>(
        "/api/users/preferences",
        {
          method: "PUT",
          body: JSON.stringify({
            theme,
            currency: currency.trim() || "₹",
            monthStartDay: Number(monthStartDay || 1),
            alertThreshold: Number(alertThreshold || 80),
            budgetAlerts,
            paymentReminders,
          }),
        },
        onUnauthorized
      );
      localStorage.setItem("bb_prefs", JSON.stringify(updated));
      onPreferencesUpdate(updated);
      setMsg({ text: "Preferences saved and applied.", type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handleStart2FA() {
    setMsg(null);
    try {
      const res = await apiRequest<{ demoOtp: string; secret: string; method: string; message: string }>(
        "/api/users/2fa/setup",
        { method: "POST", body: JSON.stringify({ method: twoFactorMethod }) },
        onUnauthorized
      );
      setSetupInfo({ demoOtp: res.demoOtp, secret: res.secret, method: res.method });
      setVerifyOtp("");
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handleVerify2FA(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const updated = await apiRequest<UserProfile>(
        "/api/users/2fa/verify",
        { method: "POST", body: JSON.stringify({ otpCode: verifyOtp.trim() }) },
        onUnauthorized
      );
      setTwoFactorEnabled(true);
      setSetupInfo(null);
      setVerifyOtp("");
      localStorage.setItem("bb_user", JSON.stringify(updated));
      onProfileUpdate(updated);
      setMsg({ text: "Two-Factor Authentication enabled successfully.", type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handleDisable2FA(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const updated = await apiRequest<UserProfile>(
        "/api/users/2fa/disable",
        { method: "POST", body: JSON.stringify({ password: disablePwd }) },
        onUnauthorized
      );
      setTwoFactorEnabled(false);
      setDisablePwd("");
      localStorage.setItem("bb_user", JSON.stringify(updated));
      onProfileUpdate(updated);
      setMsg({ text: "Two-Factor Authentication disabled.", type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  async function handleContactSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const ticket = await apiRequest<{ ticketId: number; subject: string; category: string; createdAt: string }>(
        "/api/support/contact",
        {
          method: "POST",
          body: JSON.stringify({
            subject: contactSubject.trim(),
            category: contactCategory,
            message: contactMessage.trim(),
          }),
        },
        onUnauthorized
      );
      setTickets((prev) => [ticket, ...prev]);
      setContactSubject("");
      setContactMessage("");
      setMsg({ text: `Support request #${ticket.ticketId} sent! Our team will respond via college email.`, type: "success" });
    } catch (err) {
      setMsg({ text: (err as Error).message, type: "error" });
    }
  }

  const filteredHelp = HELP_TOPICS.filter(
    (item) =>
      !helpQuery.trim() ||
      item.title.toLowerCase().includes(helpQuery.toLowerCase()) ||
      item.body.toLowerCase().includes(helpQuery.toLowerCase())
  );

  return (
    <div className="max-w-4xl flex flex-col gap-5">
      <AlertBanner msg={msg} />

      <div
        className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl self-start"
        style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}
      >
        {(
          [
            { id: "profile", label: "Profile" },
            { id: "preferences", label: "Preferences" },
            { id: "security", label: "Security (2FA)" },
            { id: "support", label: "Support" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
            style={{
              backgroundColor: tab === item.id ? "var(--primary)" : "transparent",
              color: tab === item.id ? "var(--on-primary)" : "var(--text-muted)",
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="flex flex-col gap-5">
          <section className="bb-card p-6">
            <h2 className="font-display font-bold text-base mb-4">Student Profile</h2>
            <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="profName">
                  Full Name
                </label>
                <input id="profName" type="text" className="bb-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="profEmail">
                  Email
                </label>
                <input id="profEmail" type="email" className="bb-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="profCol">
                  College
                </label>
                <input id="profCol" type="text" className="bb-input" value={college} onChange={(e) => setCollege(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="profCrs">
                  Course
                </label>
                <input id="profCrs" type="text" className="bb-input" value={course} onChange={(e) => setCourse(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="profYr">
                  Year
                </label>
                <select id="profYr" className="bb-input" value={year} onChange={(e) => setYear(e.target.value)}>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                >
                  Save Profile
                </button>
              </div>
            </form>
          </section>

          <section className="bb-card p-6">
            <h2 className="font-display font-bold text-base mb-4">Change Password</h2>
            <form onSubmit={handlePasswordSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="currPwd">
                  Current Password
                </label>
                <input
                  id="currPwd"
                  type="password"
                  className="bb-input"
                  value={currPwd}
                  onChange={(e) => setCurrPwd(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="newPwd">
                  New Password
                </label>
                <input
                  id="newPwd"
                  type="password"
                  minLength={6}
                  className="bb-input"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{ border: "1px solid var(--border)", color: "var(--text)" }}
                >
                  Update Password
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {tab === "preferences" && (
        <section className="bb-card p-6">
          <h2 className="font-display font-bold text-base mb-4">App Preferences</h2>
          <form onSubmit={handlePrefsSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="prefTheme">
                Theme
              </label>
              <select
                id="prefTheme"
                className="bb-input"
                value={theme}
                onChange={(e) => {
                  const val = e.target.value as ThemeMode;
                  setTheme(val);
                  onThemeSelect(val);
                }}
              >
                <option value="system">System Default</option>
                <option value="light">Light (Emerald Finance)</option>
                <option value="dark">Dark (Midnight Blue & Orange)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="prefCurr">
                Currency Symbol
              </label>
              <input
                id="prefCurr"
                type="text"
                maxLength={5}
                className="bb-input"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="prefStart">
                Month Start Day (1–28)
              </label>
              <input
                id="prefStart"
                type="number"
                min={1}
                max={28}
                className="bb-input tabular-nums"
                value={monthStartDay}
                onChange={(e) => setMonthStartDay(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" htmlFor="prefThresh">
                Alert Threshold (%)
              </label>
              <input
                id="prefThresh"
                type="number"
                min={50}
                max={100}
                className="bb-input tabular-nums"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col justify-center gap-2.5 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={budgetAlerts} onChange={(e) => setBudgetAlerts(e.target.checked)} />
                <span>Enable Budget Alerts</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentReminders}
                  onChange={(e) => setPaymentReminders(e.target.checked)}
                />
                <span>Enable Payment Reminders</span>
              </label>
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                Save Preferences
              </button>
            </div>
          </form>
        </section>
      )}

      {tab === "security" && (
        <section className="bb-card p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" style={{ color: "var(--primary)" }} />
                <h2 className="font-display font-bold text-base">Two-Factor Authentication (2FA)</h2>
              </div>
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                Protect your student finance account with an extra 6-digit verification step at sign-in.
              </p>
            </div>
            <span
              className="px-3 py-1 rounded-lg text-xs font-bold"
              style={{
                backgroundColor: twoFactorEnabled ? "var(--income-soft)" : "var(--warning-soft)",
                color: twoFactorEnabled ? "var(--income)" : "var(--warning)",
              }}
            >
              {twoFactorEnabled ? "Enabled" : "Disabled"}
            </span>
          </div>

          {!twoFactorEnabled ? (
            <div className="flex flex-col gap-4">
              <div className="max-w-sm">
                <label className="block text-xs font-semibold mb-1.5" htmlFor="twoFactorMethod">
                  Verification Method
                </label>
                <select
                  id="twoFactorMethod"
                  className="bb-input"
                  value={twoFactorMethod}
                  onChange={(e) => setTwoFactorMethod(e.target.value === "authenticator" ? "authenticator" : "email")}
                >
                  <option value="email">College Email OTP</option>
                  <option value="authenticator">Authenticator App (TOTP)</option>
                </select>
              </div>

              {!setupInfo ? (
                <div>
                  <button
                    type="button"
                    onClick={handleStart2FA}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                    style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Setup & Enable 2FA</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleVerify2FA}
                  className="p-4 rounded-xl flex flex-col gap-3.5"
                  style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}
                >
                  <div className="text-xs">
                    <strong>Verification Code Sent ({setupInfo.method}):</strong>{" "}
                    <span className="tabular-nums font-bold" style={{ color: "var(--primary)" }}>
                      {setupInfo.demoOtp}
                    </span>
                    {setupInfo.method === "authenticator" && (
                      <div className="mt-1" style={{ color: "var(--text-muted)" }}>
                        Authenticator Setup Key: <code className="tabular-nums font-semibold">{setupInfo.secret}</code>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      maxLength={6}
                      className="bb-input tabular-nums max-w-[180px]"
                      placeholder="Enter 6-digit OTP"
                      value={verifyOtp}
                      onChange={(e) => setVerifyOtp(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                      style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                    >
                      Verify & Activate 2FA
                    </button>
                    <button
                      type="button"
                      onClick={() => setSetupInfo(null)}
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                      style={{ border: "1px solid var(--border)" }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleDisable2FA}
              className="p-4 rounded-xl flex flex-col gap-3"
              style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}
            >
              <div className="text-sm font-semibold">
                Active Method:{" "}
                <span style={{ color: "var(--primary)" }}>
                  {twoFactorMethod === "authenticator" ? "Authenticator App (TOTP)" : "College Email OTP"}
                </span>
              </div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Confirm your account password to turn off Two-Factor Authentication.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="password"
                  className="bb-input max-w-xs"
                  placeholder="Enter password to disable 2FA"
                  value={disablePwd}
                  onChange={(e) => setDisablePwd(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: "var(--expense-soft)", color: "var(--expense)" }}
                >
                  Disable 2FA
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {tab === "support" && (
        <div className="flex flex-col gap-5">
          {/* Sub-navigation for Support: Help Center, FAQs, Contact Us, About Us */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                { id: "help", label: "Help Center", icon: HelpCircle },
                { id: "faqs", label: "FAQs", icon: ChevronDown },
                { id: "contact", label: "Contact Us", icon: Mail },
                { id: "about", label: "About Us", icon: Info },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = supportView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSupportView(item.id)}
                  className="bb-card p-3.5 flex items-center gap-2.5 text-left text-sm font-semibold cursor-pointer"
                  style={{
                    borderColor: active ? "var(--primary)" : "var(--border)",
                    backgroundColor: active ? "var(--primary-soft)" : "var(--surface)",
                    color: active ? "var(--primary)" : "var(--text)",
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {supportView === "help" && (
            <section className="bb-card p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-base">Help Center</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
                  <input
                    type="search"
                    className="bb-input"
                    style={{ paddingLeft: "34px" }}
                    placeholder="Search help guides..."
                    value={helpQuery}
                    onChange={(e) => setHelpQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredHelp.map((topic) => (
                  <article
                    key={topic.title}
                    className="p-4 rounded-xl"
                    style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}
                  >
                    <h3 className="font-display font-bold text-sm mb-1.5">{topic.title}</h3>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                      {topic.body}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {supportView === "faqs" && (
            <section className="bb-card p-6 flex flex-col gap-3">
              <h2 className="font-display font-bold text-base mb-1">FAQs</h2>
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-xl overflow-hidden"
                    style={{ border: "1px solid var(--border)", backgroundColor: "var(--surface-alt)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-sm font-semibold cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3.5 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {supportView === "contact" && (
            <section className="bb-card p-6 flex flex-col gap-5">
              <div>
                <h2 className="font-display font-bold text-base">Contact Us</h2>
                <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                  Student Helpdesk: support@budgetbuddy.edu · Mon–Sat, 9:00 AM – 6:00 PM IST
                </p>
              </div>
              <form onSubmit={handleContactSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="supSubject">
                    Subject
                  </label>
                  <input
                    id="supSubject"
                    type="text"
                    className="bb-input"
                    placeholder="Issue with budget plan or split bill"
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="supCategory">
                    Topic
                  </label>
                  <select
                    id="supCategory"
                    className="bb-input"
                    value={contactCategory}
                    onChange={(e) => setContactCategory(e.target.value)}
                  >
                    <option value="General Help">General Help</option>
                    <option value="Account & 2FA">Account & 2FA</option>
                    <option value="Split Expenses">Split Expenses</option>
                    <option value="Bug Report">Bug Report</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1" htmlFor="supMsg">
                    Message
                  </label>
                  <textarea
                    id="supMsg"
                    rows={4}
                    className="bb-input"
                    placeholder="Describe how we can help..."
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                    style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Message</span>
                  </button>
                </div>
              </form>

              {tickets.length > 0 && (
                <div className="pt-4" style={{ borderTop: "1px solid var(--border)" }}>
                  <h3 className="font-display font-bold text-xs mb-2" style={{ color: "var(--text-muted)" }}>
                    Your Submitted Requests
                  </h3>
                  <div className="flex flex-col gap-2">
                    {tickets.map((tk) => (
                      <div
                        key={tk.ticketId}
                        className="px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs"
                        style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}
                      >
                        <span>
                          <strong>#{tk.ticketId}</strong> · {tk.subject}{" "}
                          <span style={{ color: "var(--text-muted)" }}>({tk.category})</span>
                        </span>
                        <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>
                          {tk.createdAt.slice(0, 10)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {supportView === "about" && (
            <section className="bb-card p-6 flex flex-col gap-3">
              <h2 className="font-display font-bold text-base">About Us</h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                <strong>Budget Buddy</strong> ("Your friendly student money companion") is a dedicated personal finance web
                platform built for college and hostel students. It brings monthly allowance planning, category spending
                percentages, shared roommate bill splitting, smart next-month suggestions, and proactive budget & payment
                notifications together in one simple workspace.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 text-xs">
                <div className="p-3.5 rounded-xl" style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}>
                  <div className="font-bold mb-1">Security</div>
                  <div style={{ color: "var(--text-muted)" }}>JWT Auth, BCrypt & 2FA</div>
                </div>
                <div className="p-3.5 rounded-xl" style={{ backgroundColor: "var(--surface-alt)", border: "1px solid var(--border)" }}>
                  <div className="font-bold mb-1">Version</div>
                  <div className="tabular-nums" style={{ color: "var(--text-muted)" }}>Budget Buddy v2.4</div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
