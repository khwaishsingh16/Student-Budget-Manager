// =============================================================
// Budget Buddy - Dashboard Controller & Chart.js Sync
// =============================================================

let barChartInstance = null;
let pieChartInstance = null;
let lastSummaryData = null;

document.addEventListener("DOMContentLoaded", () => {
  const monthInput = document.getElementById("dashMonth");
  monthInput.value = Api.currentMonth();

  monthInput.addEventListener("change", () => loadDashboard(monthInput.value));
  window.addEventListener("themeChanged", () => {
    if (lastSummaryData) {
      renderCharts(lastSummaryData);
    }
  });

  loadDashboard(monthInput.value);
});

async function loadDashboard(month) {
  Api.hideMessage("dashAlert");
  try {
    const data = await Api.get(`/api/dashboard/summary?month=${encodeURIComponent(month)}`);
    lastSummaryData = data;
    renderSummary(data);
    renderCharts(data);
    renderRecentTransactions(data.recentTransactions || []);
    renderUpcomingPayments(data.upcomingPayments || []);
    if (window.BudgetNotifications) {
      window.BudgetNotifications.refresh(month);
    }
  } catch (err) {
    Api.showMessage("dashAlert", err.message, "error");
  }
}

function renderSummary(data) {
  document.getElementById("statBalance").textContent = Api.formatMoney(data.totalBalance);
  document.getElementById("statIncome").textContent = Api.formatMoney(data.monthlyIncome);
  document.getElementById("statExpenses").textContent = Api.formatMoney(data.monthlyExpenses);
  document.getElementById("statSavings").textContent = Api.formatMoney(data.savings);
  document.getElementById("statMonthLabel").textContent = `Plan for ${data.month}`;

  const pct = Math.min(100, Math.max(0, Number(data.budgetUsedPercent || 0)));
  const rawPct = Number(data.budgetUsedPercent || 0);
  const bar = document.getElementById("budgetUsedBar");
  bar.style.width = `${pct}%`;
  bar.classList.remove("warning", "over");
  if (rawPct >= 100) bar.classList.add("over");
  else if (rawPct >= 80) bar.classList.add("warning");

  document.getElementById("budgetUsedText").textContent =
    `${rawPct.toFixed(1)}% (${Api.formatMoney(data.monthlyExpenses)} / ${Api.formatMoney(data.totalBudgetLimit)})`;

  const hint = document.getElementById("budgetUsedHint");
  if (Number(data.totalBudgetLimit) === 0) {
    hint.textContent = "No monthly budget limits set yet. Visit Monthly Plan to set category caps.";
  } else if (rawPct >= 100) {
    hint.textContent = "You have exceeded your planned budget for this month.";
  } else if (rawPct >= 80) {
    hint.textContent = "Heads up: you have used over 80% of your monthly budget.";
  } else {
    hint.textContent = "Your spending is on track with your monthly plan.";
  }
}

function renderCharts(data) {
  const colors = ThemeManager.getChartColors();

  // Monthly Expense Bar Chart
  const barCtx = document.getElementById("monthlyBarChart").getContext("2d");
  if (barChartInstance) barChartInstance.destroy();
  const trend = data.monthlyTrend || [];
  barChartInstance = new Chart(barCtx, {
    type: "bar",
    data: {
      labels: trend.map((p) => p.month),
      datasets: [
        {
          label: "Monthly Expenses",
          data: trend.map((p) => Number(p.total || 0)),
          backgroundColor: colors.primary,
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: colors.text } }
      },
      scales: {
        x: {
          ticks: { color: colors.muted },
          grid: { color: colors.border }
        },
        y: {
          beginAtZero: true,
          ticks: { color: colors.muted },
          grid: { color: colors.border }
        }
      }
    }
  });

  // Category Breakdown Pie Chart with Percentages
  const pieCtx = document.getElementById("categoryPieChart").getContext("2d");
  if (pieChartInstance) pieChartInstance.destroy();
  const breakdown = data.categoryBreakdown || {};
  const labels = Object.keys(breakdown);
  const values = labels.map((k) => Number(breakdown[k] || 0));
  const totalSpent = values.reduce((sum, val) => sum + val, 0);
  const hasValues = totalSpent > 0;
  const palette = [
    colors.primary,
    colors.income,
    colors.warning,
    colors.expense,
    "#38BDF8",
    "#A855F7"
  ];
  const labelsWithPct = labels.map((label, idx) => {
    const pct = totalSpent > 0 ? ((values[idx] / totalSpent) * 100).toFixed(1) : "0.0";
    return `${label} (${pct}%)`;
  });

  pieChartInstance = new Chart(pieCtx, {
    type: "doughnut",
    data: {
      labels: hasValues ? labelsWithPct : ["No expenses logged"],
      datasets: [
        {
          data: hasValues ? values : [1],
          backgroundColor: hasValues ? palette : [colors.border],
          borderColor: colors.surface,
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: colors.text }
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              if (!hasValues) return "No expenses logged";
              const rawVal = Number(ctx.parsed || 0);
              const pct = totalSpent > 0 ? ((rawVal / totalSpent) * 100).toFixed(1) : "0.0";
              return `${labels[ctx.dataIndex]}: ${Api.formatMoney(rawVal)} (${pct}%)`;
            }
          }
        }
      }
    }
  });

  const pctListWrap = document.getElementById("categoryPercentList");
  if (pctListWrap) {
    if (!hasValues) {
      pctListWrap.innerHTML = "";
    } else {
      pctListWrap.innerHTML = labels.map((cat, idx) => {
        const val = values[idx];
        const pct = ((val / totalSpent) * 100).toFixed(1);
        const swatch = palette[idx % palette.length];
        return `
          <div class="category-pct-row">
            <span style="display:inline-flex;align-items:center;gap:7px;">
              <span style="width:9px;height:9px;border-radius:999px;background:${swatch};display:inline-block;"></span>
              <strong>${Api.escapeHtml(cat)}</strong>
            </span>
            <span class="tabular-nums text-muted">${pct}% · ${Api.formatMoney(val)}</span>
          </div>`;
      }).join("");
    }
  }
}

function renderRecentTransactions(items) {
  const wrap = document.getElementById("recentTransactionsWrap");
  if (!items.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <p>No expenses logged yet.</p>
        <a href="spending.html" class="btn btn-primary btn-sm">Log First Expense</a>
      </div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Date</th><th>Category</th><th>Note</th><th class="text-right">Amount</th></tr>
        </thead>
        <tbody>
          ${items.map((tx) => `
            <tr>
              <td class="tabular-nums">${Api.escapeHtml(tx.expenseDate)}</td>
              <td>${Api.escapeHtml(tx.category)}</td>
              <td class="text-muted">${Api.escapeHtml(tx.note || "-")}</td>
              <td class="text-right tabular-nums text-expense">${Api.formatMoney(tx.amount)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderUpcomingPayments(items) {
  const wrap = document.getElementById("upcomingPaymentsWrap");
  if (!items.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <p>No upcoming payment reminders.</p>
        <a href="reminders.html" class="btn btn-outline btn-sm">Add Reminder</a>
      </div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Title</th><th>Due Date</th><th>Status</th><th class="text-right">Amount</th></tr>
        </thead>
        <tbody>
          ${items.map((r) => {
            const cls = r.urgency === "overdue" ? "text-expense"
              : r.urgency === "soon" ? "text-warning" : "text-muted";
            const label = r.urgency === "overdue" ? "Overdue"
              : r.urgency === "soon" ? "Due soon" : "Upcoming";
            return `
              <tr>
                <td>${Api.escapeHtml(r.title)}</td>
                <td class="tabular-nums">${Api.escapeHtml(r.dueDate)}</td>
                <td class="${cls}" style="font-weight:600;">${label}</td>
                <td class="text-right tabular-nums">${Api.formatMoney(r.amount)}</td>
              </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`;
}
