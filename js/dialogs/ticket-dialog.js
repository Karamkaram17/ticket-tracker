// ============================================================
// TICKET DIALOG
// The window to add a new ticket to the open topic, or to edit one.
// ============================================================

// The boxes of the form
const ticketForm = {
  title: byId("tfTicket"),
  mantis: byId("tfMantis"),
  days: byId("tfDev"),
  status: byId("tfStatus"),
  notes: byId("tfNotes"),
};

// Fill the status list once
ticketForm.status.innerHTML = STATUSES.map((status) => `<option value="${status.id}">${status.label}</option>`).join("");

// ---------- Fill in the Mantis # from the title ----------
// Typing "5689 - title" puts 5689 in the Mantis # box,
// unless you typed a different Mantis # yourself.
let autoFilledMantis = "";

ticketForm.title.addEventListener("input", () => {
  const typedMantis = mantisNumber(ticketForm.mantis.value);
  if (!typedMantis || typedMantis === autoFilledMantis) {
    autoFilledMantis = numberAtStart(ticketForm.title.value);
    ticketForm.mantis.value = autoFilledMantis;
  }
});

// ---------- Show the estimate in Mantis Days too ----------
function showEstimateInMantisDays() {
  const days = toNumber(ticketForm.days.value);
  byId("tfDevHint").textContent = `= ${formatNumber(days * openTopic.rate)} Mantis Days`;
}
ticketForm.days.addEventListener("input", showEstimateInMantisDays);

// ---------- Open the dialog ----------
// ticket = the ticket to edit, or null for a new ticket (added at the end)
async function openTicketDialog(ticket) {
  const isNew = !ticket;

  byId("ticketDlgTitle").textContent = isNew ? "New ticket" : "Edit ticket";
  byId("ticketDlgSave").textContent = isNew ? "Add ticket" : "Save";
  ticketForm.title.value = isNew ? "" : ticket.ticket;
  ticketForm.mantis.value = isNew ? "" : ticket.mantis;
  ticketForm.days.value = isNew ? 1 : ticket.dev;
  ticketForm.status.value = isNew ? "todo" : ticket.status;
  ticketForm.notes.value = isNew ? "" : ticket.notes;
  autoFilledMantis = numberAtStart(ticketForm.title.value);
  showEstimateInMantisDays();

  const pressedSave = await openFormDialog(byId("ticketDlg"), ticketForm.title);
  if (!pressedSave) return;

  const values = {
    ticket: ticketForm.title.value.trim(),
    mantis: mantisNumber(ticketForm.mantis.value),
    dev: Math.max(0, toNumber(ticketForm.days.value)),
    status: STATUS_IDS.includes(ticketForm.status.value) ? ticketForm.status.value : "todo",
    notes: ticketForm.notes.value.trim(),
  };

  changeWithUndo("", () => {
    let target = ticket;
    if (isNew) {
      target = { id: newId(), created: today(), logs: [] };
      openTopic.tickets.push(target);
    }
    Object.assign(target, values);
    return `${isNew ? "Added" : "Saved"} “${values.ticket}”`;
  });

  // Make sure the new ticket is visible: clear the search, filter and sort
  if (isNew) clearSearchFilterSort();
  drawTopicPage();
}
