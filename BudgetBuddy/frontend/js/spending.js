// =============================================================
// Budget Buddy - Log Spending Controller
// =============================================================

let pendingDeleteId = null;
let loadedExpenses = [];

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("expDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("filterMonth").value = Api.currentMonth();

  document.getElementById("expenseForm").addEventListener("submit", handleExpenseSubmit);
  document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

  document.getElementById("filterMonth").addEventListener("change", loadExpenses);
  document.getElementById("filterCategory").addEventListener("change", loadExpenses);
  document.getElementById("filterSearch").addEventListener("input", loadExpenses);

  document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
  document.getElementById("confirmDeleteBtn").addEventListener("click", confirmDelete);

  loadExpenses();
});

async function loadExpenses() {
  const month = document.getElementById("filterMonth").value;
  const category = document.getElementById("filterCategory").value;
  const search = document.getElementById("filterSearch").value.trim();

  const params = new URLSearchParams();
  if (month) params.set("month", month);
  if (category) params.set("category", category);
  if (search) params.set("search", search);

  try {
    loadedExpenses = await Api.get(`/api/expenses?${params.toString()}`);
    renderExpensesTable(loadedExpenses);
  } catch (err) {
    Api.showMessage("spendingAlert", err.message, "error");
  }
}

function renderExpensesTable(items) {
  const wrap = document.getElementById("expensesTableWrap");
  if (!items.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <p>No matching expenses found for your filter.</p>
      </div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Note</th>
            <th class="text-right">Amount</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((e) => `
            <tr>
              <td class="tabular-nums">${Api.escapeHtml(e.expenseDate)}</td>
              <td>${Api.escapeHtml(e.category)}</td>
              <td class="text-muted">${Api.escapeHtml(e.note || "-")}</td>
              <td class="text-right tabular-nums text-expense">${Api.formatMoney(e.amount)}</td>
              <td class="text-right" style="white-space:nowrap;">
                <button type="button" class="btn btn-outline btn-sm" onclick="startEdit(${e.expenseId})">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" onclick="openDeleteModal(${e.expenseId})">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>`;
}

async function handleExpenseSubmit(e) {
  e.preventDefault();
  Api.hideMessage("spendingAlert");

  const editId = document.getElementById("editingId").value;
  const payload = {
    amount: Number(document.getElementById("expAmount").value),
    category: document.getElementById("expCategory").value,
    expenseDate: document.getElementById("expDate").value,
    note: document.getElementById("expNote").value.trim()
  };

  try {
    if (editId) {
      await Api.put(`/api/expenses/${editId}`, payload);
      Api.showMessage("spendingAlert", "Expense updated successfully.", "success");
    } else {
      await Api.post("/api/expenses", payload);
      Api.showMessage("spendingAlert", "Expense added successfully.", "success");
    }
    resetForm();
    loadExpenses();
  } catch (err) {
    Api.showMessage("spendingAlert", err.message, "error");
  }
}

function startEdit(id) {
  const item = loadedExpenses.find((x) => x.expenseId === id);
  if (!item) return;
  document.getElementById("editingId").value = item.expenseId;
  document.getElementById("expAmount").value = item.amount;
  document.getElementById("expCategory").value = item.category;
  document.getElementById("expDate").value = item.expenseDate;
  document.getElementById("expNote").value = item.note || "";

  document.getElementById("expenseFormTitle").textContent = "Edit Expense";
  document.getElementById("expenseSubmitBtn").textContent = "Update Expense";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  document.getElementById("editingId").value = "";
  document.getElementById("expAmount").value = "";
  document.getElementById("expCategory").value = "Food";
  document.getElementById("expDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("expNote").value = "";
  document.getElementById("expenseFormTitle").textContent = "Add New Expense";
  document.getElementById("expenseSubmitBtn").innerHTML = `<i data-lucide="plus" width="17"></i>Add Expense`;
  document.getElementById("cancelEditBtn").classList.add("hidden");
  Api.refreshIcons();
}

function openDeleteModal(id) {
  pendingDeleteId = id;
  document.getElementById("deleteModal").classList.add("open");
}

function closeDeleteModal() {
  pendingDeleteId = null;
  document.getElementById("deleteModal").classList.remove("open");
}

async function confirmDelete() {
  if (!pendingDeleteId) return;
  try {
    await Api.del(`/api/expenses/${pendingDeleteId}`);
    closeDeleteModal();
    Api.showMessage("spendingAlert", "Expense deleted.", "success");
    loadExpenses();
  } catch (err) {
    closeDeleteModal();
    Api.showMessage("spendingAlert", err.message, "error");
  }
}
