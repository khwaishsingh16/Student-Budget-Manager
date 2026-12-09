// =============================================================
// Budget Buddy - Next Month Suggestion Controller
// =============================================================

let currentSuggestion = null;

document.addEventListener("DOMContentLoaded", () => {
  const baseMonth = document.getElementById("baseMonth");
  baseMonth.value = Api.currentMonth();
  baseMonth.addEventListener("change", () => loadSuggestion(baseMonth.value));

  document.getElementById("acceptPlanBtn").addEventListener("click", acceptPlan);
  loadSuggestion(baseMonth.value);
});

async function loadSuggestion(month) {
  Api.hideMessage("nextAlert");
  try {
    const data = await Api.get(`/api/suggestion?month=${encodeURIComponent(month)}`);
    currentSuggestion = data;
    document.getElementById("nextTitle").textContent = `Suggested Plan for ${data.nextMonth}`;
    document.getElementById("nextIncome").value = Number(data.income || 0);
    renderSuggestions(data.suggestions || []);
    updateSuggestedTotal();
  } catch (err) {
    Api.showMessage("nextAlert", err.message, "error");
  }
}

function renderSuggestions(items) {
  const wrap = document.getElementById("suggestionTableWrap");
  if (!items.length) {
    wrap.innerHTML = `<div class="empty-state"><p>No spending history yet to compute suggestions.</p></div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Category</th>
            <th class="text-right">Current Limit</th>
            <th class="text-right">Spent</th>
            <th>Status</th>
            <th class="text-right">Suggested Limit (+10%)</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item) => `
            <tr>
              <td><strong>${Api.escapeHtml(item.category)}</strong></td>
              <td class="text-right tabular-nums">${Api.formatMoney(item.currentLimit)}</td>
              <td class="text-right tabular-nums">${Api.formatMoney(item.currentSpent)}</td>
              <td>
                ${item.overBudget
                  ? `<span class="text-expense" style="font-weight:600;">Went over budget</span>`
                  : `<span class="text-income">Within limit</span>`}
              </td>
              <td class="text-right">
                <input class="form-input tabular-nums sug-input"
                  style="width:130px;display:inline-block;text-align:right;"
                  type="number" step="0.01" min="0"
                  data-category="${Api.escapeHtml(item.category)}"
                  value="${Number(item.suggestedLimit || 0)}" />
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>`;

  document.querySelectorAll(".sug-input").forEach((inp) => {
    inp.addEventListener("input", updateSuggestedTotal);
  });
}

function updateSuggestedTotal() {
  let total = 0;
  document.querySelectorAll(".sug-input").forEach((inp) => {
    total += Number(inp.value || 0);
  });
  document.getElementById("suggestedTotalText").textContent = `Total Suggested: ${Api.formatMoney(total)}`;
}

async function acceptPlan() {
  if (!currentSuggestion) return;
  Api.hideMessage("nextAlert");

  const categories = {};
  document.querySelectorAll(".sug-input").forEach((inp) => {
    categories[inp.getAttribute("data-category")] = Number(inp.value || 0);
  });

  try {
    await Api.post("/api/suggestion/accept", {
      month: currentSuggestion.nextMonth,
      income: Number(document.getElementById("nextIncome").value || 0),
      categories
    });
    Api.showMessage("nextAlert", `Plan for ${currentSuggestion.nextMonth} accepted and saved!`, "success");
  } catch (err) {
    Api.showMessage("nextAlert", err.message, "error");
  }
}
