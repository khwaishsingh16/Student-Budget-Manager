// =============================================================
// Budget Buddy - Split Expenses Controller
// =============================================================

let participantRows = [
  { name: "You", shareAmount: "", settled: true },
  { name: "Rohan", shareAmount: "", settled: false },
  { name: "Priya", shareAmount: "", settled: false }
];

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("splitDate").value = new Date().toISOString().slice(0, 10);

  document.getElementById("splitMode").addEventListener("change", renderParticipantInputs);
  document.getElementById("splitTotal").addEventListener("input", renderParticipantInputs);
  document.getElementById("addParticipantBtn").addEventListener("click", () => {
    participantRows.push({ name: "", shareAmount: "", settled: false });
    renderParticipantInputs();
  });
  document.getElementById("splitForm").addEventListener("submit", handleCreateSplit);

  renderParticipantInputs();
  loadSplits();
});

function renderParticipantInputs() {
  const mode = document.getElementById("splitMode").value;
  const total = Number(document.getElementById("splitTotal").value || 0);
  const perPerson = participantRows.length > 0 && total > 0
    ? (total / participantRows.length).toFixed(2)
    : "0.00";

  const container = document.getElementById("participantsContainer");
  container.innerHTML = participantRows.map((row, idx) => `
    <div style="display:grid;grid-template-columns:1fr 150px auto;gap:10px;align-items:center;">
      <input
        class="form-input part-name"
        data-idx="${idx}"
        type="text"
        placeholder="${idx === 0 ? "You" : "Friend name"}"
        value="${Api.escapeHtml(row.name)}"
        required
      />
      <input
        class="form-input tabular-nums part-share"
        data-idx="${idx}"
        type="number"
        step="0.01"
        min="0"
        placeholder="Share"
        value="${mode === "equal" ? perPerson : Api.escapeHtml(row.shareAmount)}"
        ${mode === "equal" ? "readonly" : ""}
      />
      ${participantRows.length > 2 ? `
        <button type="button" class="btn btn-danger btn-sm part-remove" data-idx="${idx}" aria-label="Remove participant">
          <i data-lucide="trash-2" width="15"></i>
        </button>` : `<span style="width:36px;"></span>`}
    </div>
  `).join("");

  container.querySelectorAll(".part-name").forEach((inp) => {
    inp.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.idx);
      participantRows[i].name = e.target.value;
    });
  });

  container.querySelectorAll(".part-share").forEach((inp) => {
    inp.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.idx);
      participantRows[i].shareAmount = e.target.value;
    });
  });

  container.querySelectorAll(".part-remove").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const i = Number(e.currentTarget.dataset.idx);
      participantRows.splice(i, 1);
      renderParticipantInputs();
    });
  });

  Api.refreshIcons();
}

async function handleCreateSplit(e) {
  e.preventDefault();
  Api.hideMessage("splitAlert");

  const title = document.getElementById("splitTitle").value.trim();
  const totalAmount = Number(document.getElementById("splitTotal").value || 0);
  const category = document.getElementById("splitCategory").value;
  const splitDate = document.getElementById("splitDate").value;
  const paidByChoice = document.getElementById("splitPaidBy").value;
  const splitMode = document.getElementById("splitMode").value;

  const cleaned = participantRows
    .map((p) => ({
      name: (p.name || "").trim(),
      shareAmount: Number(p.shareAmount || 0)
    }))
    .filter((p) => p.name.length > 0);

  if (cleaned.length < 2) {
    Api.showMessage("splitAlert", "Add at least 2 participants to split a bill.", "error");
    return;
  }

  let paidBy = "You";
  if (paidByChoice === "Friend") {
    const firstFriend = cleaned.find((p) => p.name.toLowerCase() !== "you");
    paidBy = firstFriend ? firstFriend.name : cleaned[0].name;
  }

  const participants = cleaned.map((p) => ({
    name: p.name,
    shareAmount: splitMode === "custom" ? p.shareAmount : undefined,
    settled: p.name.toLowerCase() === paidBy.toLowerCase()
  }));

  try {
    await Api.post("/api/splits", {
      title,
      totalAmount,
      category,
      splitDate,
      paidBy,
      splitMode,
      participants
    });

    document.getElementById("splitTitle").value = "";
    document.getElementById("splitTotal").value = "";
    participantRows = [
      { name: "You", shareAmount: "", settled: true },
      { name: "Rohan", shareAmount: "", settled: false }
    ];
    renderParticipantInputs();
    Api.showMessage("splitAlert", "Shared expense saved.", "success");
    await loadSplits();
  } catch (err) {
    Api.showMessage("splitAlert", err.message, "error");
  }
}

async function loadSplits() {
  const wrap = document.getElementById("splitsListWrap");
  try {
    const splits = await Api.get("/api/splits");
    const list = Array.isArray(splits) ? splits : [];
    renderSplitStats(list);
    renderSplitsList(list);
  } catch (err) {
    wrap.innerHTML = `<div class="empty-state"><p>${Api.escapeHtml(err.message)}</p></div>`;
  }
}

function renderSplitStats(splits) {
  let totalShared = 0;
  let owedToYou = 0;
  let youOwe = 0;

  splits.forEach((s) => {
    totalShared += Number(s.totalAmount || 0);
    const paidByYou = String(s.paidBy || "").toLowerCase() === "you";
    (s.participants || []).forEach((p) => {
      if (p.settled) return;
      const isYou = String(p.name || "").toLowerCase() === "you";
      if (paidByYou && !isYou) {
        owedToYou += Number(p.shareAmount || 0);
      } else if (!paidByYou && isYou) {
        youOwe += Number(p.shareAmount || 0);
      }
    });
  });

  const net = owedToYou - youOwe;
  document.getElementById("splitStatTotal").textContent = Api.formatMoney(totalShared);
  document.getElementById("splitStatOwedToYou").textContent = Api.formatMoney(owedToYou);
  document.getElementById("splitStatYouOwe").textContent = Api.formatMoney(youOwe);
  document.getElementById("splitStatNet").textContent = Api.formatMoney(net);
}

function renderSplitsList(splits) {
  const wrap = document.getElementById("splitsListWrap");
  if (!splits.length) {
    wrap.innerHTML = `<div class="empty-state"><p>No shared bills yet. Add a roommate or group expense above.</p></div>`;
    return;
  }

  wrap.innerHTML = `<div class="stack-lg" style="gap:14px;">
    ${splits.map((s) => `
      <div class="card" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div>
            <h3 style="font-size:1rem;font-weight:700;">${Api.escapeHtml(s.title)}</h3>
            <div class="text-muted" style="font-size:0.82rem;margin-top:3px;">
              ${Api.escapeHtml(s.category)} · ${Api.escapeHtml(s.splitDate)} · Paid by <strong>${Api.escapeHtml(s.paidBy)}</strong>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <strong class="tabular-nums" style="font-size:1.05rem;">${Api.formatMoney(s.totalAmount)}</strong>
            <button type="button" class="btn btn-danger btn-sm split-delete-btn" data-id="${s.splitId}">
              <i data-lucide="trash-2" width="14"></i>
            </button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
          ${(s.participants || []).map((p) => `
            <div class="split-participant-chip ${p.settled ? "settled" : ""}">
              <span><strong>${Api.escapeHtml(p.name)}</strong>: <span class="tabular-nums">${Api.formatMoney(p.shareAmount)}</span></span>
              <button
                type="button"
                class="btn btn-outline btn-sm split-settle-btn"
                data-split="${s.splitId}"
                data-part="${p.participantId}"
                style="padding:3px 8px;font-size:0.74rem;"
              >
                ${p.settled ? "Settled" : "Mark Settled"}
              </button>
            </div>
          `).join("")}
        </div>
      </div>
    `).join("")}
  </div>`;

  wrap.querySelectorAll(".split-settle-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const splitId = btn.dataset.split;
      const partId = btn.dataset.part;
      try {
        await Api.put(`/api/splits/${splitId}/settle/${partId}`, {});
        await loadSplits();
      } catch (err) {
        Api.showMessage("splitAlert", err.message, "error");
      }
    });
  });

  wrap.querySelectorAll(".split-delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await Api.del(`/api/splits/${btn.dataset.id}`);
        await loadSplits();
      } catch (err) {
        Api.showMessage("splitAlert", err.message, "error");
      }
    });
  });

  Api.refreshIcons();
}
