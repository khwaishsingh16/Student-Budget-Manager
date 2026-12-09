// =============================================================
// Budget Buddy - Monthly Plan Controller
// =============================================================

document.addEventListener("DOMContentLoaded", () => {
  const monthInput = document.getElementById("planMonth");
  monthInput.value = Api.currentMonth();

  monthInput.addEventListener("change", () => loadPlan(monthInput.value));
  document.querySelectorAll(".cat-limit").forEach((inp) => {
    inp.addEventListener("input", updateAllocatedTotal);
  });

  document.getElementById("planForm").addEventListener("submit", savePlan);
  loadPlan(monthInput.value);
});

async function loadPlan(month) {
  Api.hideMessage("planAlert");
  try {
    const plan = await Api.get(`/api/plan?month=${encodeURIComponent(month)}`);
    document.getElementById("planIncome").value = Number(plan.income || 0);
    document.querySelectorAll(".cat-limit").forEach((inp) => {
      const cat = inp.getAttribute("data-category");
      inp.value = Number((plan.categories && plan.categories[cat]) || 0);
    });
    updateAllocatedTotal();
  } catch (err) {
    Api.showMessage("planAlert", err.message, "error");
  }
}

function updateAllocatedTotal() {
  let sum = 0;
  document.querySelectorAll(".cat-limit").forEach((inp) => {
    sum += Number(inp.value || 0);
  });
  document.getElementById("planTotalAllocated").textContent = `Allocated: ${Api.formatMoney(sum)}`;
}

async function savePlan(e) {
  e.preventDefault();
  Api.hideMessage("planAlert");
  const btn = document.getElementById("savePlanBtn");
  btn.disabled = true;

  const categories = {};
  document.querySelectorAll(".cat-limit").forEach((inp) => {
    categories[inp.getAttribute("data-category")] = Number(inp.value || 0);
  });

  try {
    await Api.post("/api/plan", {
      month: document.getElementById("planMonth").value,
      income: Number(document.getElementById("planIncome").value || 0),
      categories
    });
    Api.showMessage("planAlert", "Monthly plan saved successfully.", "success");
    updateAllocatedTotal();
  } catch (err) {
    Api.showMessage("planAlert", err.message, "error");
  } finally {
    btn.disabled = false;
  }
}
