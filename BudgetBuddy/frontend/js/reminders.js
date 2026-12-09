// =============================================================
// Budget Buddy - Payment Reminders Controller
// =============================================================

let loadedReminders = [];
let pendingPaidId = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("remDueDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("reminderForm").addEventListener("submit", handleReminderSubmit);
  document.getElementById("remCancelEditBtn").addEventListener("click", resetReminderForm);
  document.getElementById("cancelPaidBtn").addEventListener("click", closePaidModal);
  document.getElementById("confirmPaidBtn").addEventListener("click", confirmMarkPaid);

  loadReminders();
});

async function loadReminders() {
  try {
    loadedReminders = await Api.get("/api/reminders");
    renderReminders(loadedReminders);
  } catch (err) {
    Api.showMessage("reminderAlert", err.message, "error");
  }
}

function renderReminders(items) {
  const wrap = document.getElementById("remindersTableWrap");
  if (!items.length) {
    wrap.innerHTML = `<div class="empty-state"><p>No reminders scheduled yet.</p></div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Category</th>
            <th>Due Date</th>
            <th>Repeat</th>
            <th>Alert</th>
            <th class="text-right">Amount</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((r) => {
            const alertColor = r.urgency === "overdue" ? "text-expense"
              : r.urgency === "soon" ? "text-warning"
              : r.urgency === "paid" ? "text-income" : "text-muted";
            const alertLabel = r.urgency === "overdue" ? "Overdue"
              : r.urgency === "soon" ? "Due within 3 days"
              : r.urgency === "paid" ? "Paid" : "Upcoming";

            return `
              <tr>
                <td><strong>${Api.escapeHtml(r.title)}</strong></td>
                <td>${Api.escapeHtml(r.category)}</td>
                <td class="tabular-nums">${Api.escapeHtml(r.dueDate)}</td>
                <td>${Api.escapeHtml(r.repeatType)}</td>
                <td class="${alertColor}" style="font-weight:600;">${alertLabel}</td>
                <td class="text-right tabular-nums">${Api.formatMoney(r.amount)}</td>
                <td class="text-right" style="white-space:nowrap;">
                  ${r.status !== "PAID"
                    ? `<button type="button" class="btn btn-primary btn-sm" onclick="openPaidModal(${r.reminderId})">Mark Paid</button>`
                    : ""}
                  <button type="button" class="btn btn-outline btn-sm" onclick="editReminder(${r.reminderId})">Edit</button>
                  <button type="button" class="btn btn-danger btn-sm" onclick="deleteReminder(${r.reminderId})">Delete</button>
                </td>
              </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`;
}

async function handleReminderSubmit(e) {
  e.preventDefault();
  Api.hideMessage("reminderAlert");
  const editId = document.getElementById("remEditId").value;
  const payload = {
    title: document.getElementById("remTitle").value.trim(),
    amount: Number(document.getElementById("remAmount").value),
    dueDate: document.getElementById("remDueDate").value,
    category: document.getElementById("remCategory").value,
    repeatType: document.getElementById("remRepeat").value,
    status: document.getElementById("remStatus").value
  };

  try {
    if (editId) {
      await Api.put(`/api/reminders/${editId}`, payload);
      Api.showMessage("reminderAlert", "Reminder updated.", "success");
    } else {
      await Api.post("/api/reminders", payload);
      Api.showMessage("reminderAlert", "Reminder created.", "success");
    }
    resetReminderForm();
    loadReminders();
  } catch (err) {
    Api.showMessage("reminderAlert", err.message, "error");
  }
}

function editReminder(id) {
  const r = loadedReminders.find((x) => x.reminderId === id);
  if (!r) return;
  document.getElementById("remEditId").value = r.reminderId;
  document.getElementById("remTitle").value = r.title;
  document.getElementById("remAmount").value = r.amount;
  document.getElementById("remDueDate").value = r.dueDate;
  document.getElementById("remCategory").value = r.category;
  document.getElementById("remRepeat").value = r.repeatType;
  document.getElementById("remStatus").value = r.status;
  document.getElementById("remFormTitle").textContent = "Edit Reminder";
  document.getElementById("remCancelEditBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetReminderForm() {
  document.getElementById("remEditId").value = "";
  document.getElementById("remTitle").value = "";
  document.getElementById("remAmount").value = "";
  document.getElementById("remDueDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("remCategory").value = "Rent";
  document.getElementById("remRepeat").value = "none";
  document.getElementById("remStatus").value = "PENDING";
  document.getElementById("remFormTitle").textContent = "Add Payment Reminder";
  document.getElementById("remCancelEditBtn").classList.add("hidden");
}

function openPaidModal(id) {
  pendingPaidId = id;
  document.getElementById("paidModal").classList.add("open");
}

function closePaidModal() {
  pendingPaidId = null;
  document.getElementById("paidModal").classList.remove("open");
}

async function confirmMarkPaid() {
  if (!pendingPaidId) return;
  const createExpense = document.getElementById("autoCreateExpenseCheck").checked;
  try {
    await Api.put(`/api/reminders/${pendingPaidId}/paid`, { createExpense });
    closePaidModal();
    Api.showMessage("reminderAlert", "Reminder marked as paid.", "success");
    loadReminders();
  } catch (err) {
    closePaidModal();
    Api.showMessage("reminderAlert", err.message, "error");
  }
}

async function deleteReminder(id) {
  try {
    await Api.del(`/api/reminders/${id}`);
    Api.showMessage("reminderAlert", "Reminder deleted.", "success");
    loadReminders();
  } catch (err) {
    Api.showMessage("reminderAlert", err.message, "error");
  }
}
