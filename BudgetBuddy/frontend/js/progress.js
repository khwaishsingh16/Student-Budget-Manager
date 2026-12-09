// =============================================================
// Budget Buddy - Budget Progress Controller
// =============================================================

let progressChartInstance = null;
let lastProgressData = null;

document.addEventListener("DOMContentLoaded", () => {
  const monthInput = document.getElementById("progressMonth");
  monthInput.value = Api.currentMonth();
  monthInput.addEventListener("change", () => loadProgress(monthInput.value));

  window.addEventListener("themeChanged", () => {
    if (lastProgressData) renderProgressChart(lastProgressData);
  });

  loadProgress(monthInput.value);
});

async function loadProgress(month) {
  Api.hideMessage("progressAlert");
  try {
    const data = await Api.get(`/api/progress?month=${encodeURIComponent(month)}`);
    lastProgressData = data;

    document.getElementById("progBudget").textContent = Api.formatMoney(data.totalBudget);
    document.getElementById("progSpent").textContent = Api.formatMoney(data.totalSpent);
    document.getElementById("progBalance").textContent = Api.formatMoney(data.remainingBalance);
    document.getElementById("thresholdNote").textContent = `Warning at ${data.alertThreshold}%`;

    renderProgressBars(data.categories || []);
    renderProgressChart(data);
  } catch (err) {
    Api.showMessage("progressAlert", err.message, "error");
  }
}

function renderProgressBars(categories) {
  const wrap = document.getElementById("progressBarsWrap");
  if (!categories.length) {
    wrap.innerHTML = `<div class="empty-state"><p>No budget categories configured.</p></div>`;
    return;
  }

  wrap.innerHTML = categories.map((item) => {
    const fillPct = Math.min(100, Math.max(0, Number(item.percentage || 0)));
    const statusClass = item.status === "over" ? "over" : item.status === "warning" ? "warning" : "";
    const statusText = item.status === "over" ? "Over budget" : item.status === "warning" ? "Near limit" : "On track";
    const statusColor = item.status === "over" ? "text-expense" : item.status === "warning" ? "text-warning" : "text-income";

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
          <strong>${Api.escapeHtml(item.category)}</strong>
          <span class="tabular-nums" style="font-size:0.86rem;">
            ${Api.formatMoney(item.spent)} / ${Api.formatMoney(item.budgetLimit)}
            <span class="${statusColor}" style="margin-left:8px;font-weight:600;">${statusText} (${Number(item.percentage).toFixed(0)}%)</span>
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${statusClass}" style="width:${fillPct}%;"></div>
        </div>
      </div>`;
  }).join("");
}

function renderProgressChart(data) {
  const colors = ThemeManager.getChartColors();
  const ctx = document.getElementById("progressChart").getContext("2d");
  if (progressChartInstance) progressChartInstance.destroy();

  const cats = data.categories || [];
  progressChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: cats.map((c) => c.category),
      datasets: [
        {
          label: "Budget Limit",
          data: cats.map((c) => Number(c.budgetLimit || 0)),
          backgroundColor: colors.primary,
          borderRadius: 6
        },
        {
          label: "Spent",
          data: cats.map((c) => Number(c.spent || 0)),
          backgroundColor: colors.expense,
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
        x: { ticks: { color: colors.muted }, grid: { color: colors.border } },
        y: { beginAtZero: true, ticks: { color: colors.muted }, grid: { color: colors.border } }
      }
    }
  });
}
