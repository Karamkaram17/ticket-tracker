// ============================================================
// LOG DIALOG
// The window to log time on a ticket, or to edit one daily log.
// ============================================================

// The boxes of the form
const logForm = {
  date: byId("lfDate"),
  mantisDays: byId("lfMd"),
  note: byId("lfNote"),
};

// log = the log to edit, or null to add a new log
async function openLogDialog(ticket, log) {
  const isNew = !log;

  byId("logDlgTitle").textContent = isNew ? "Log time" : "Edit log";
  byId("logDlgTicket").textContent = (ticket.mantis ? `#${ticket.mantis} · ` : "") + ticket.ticket;
  logForm.date.value = isNew ? today() : log.date;
  logForm.mantisDays.value = isNew ? "" : log.md;
  logForm.note.value = isNew ? "" : log.note;

  const pressedSave = await openFormDialog(byId("logDlg"), logForm.mantisDays);
  if (!pressedSave) return;

  const values = {
    date: cleanDate(logForm.date.value) || today(),
    md: round2(toNumber(logForm.mantisDays.value)),
    note: logForm.note.value.trim(),
  };

  changeWithUndo("", () => {
    if (isNew) ticket.logs.push({ id: newId(), ...values });
    else Object.assign(log, values);
    sortLogsByDate(ticket);

    // Logging time on a "To do" ticket means work has started
    if (ticket.status === "todo") ticket.status = "progress";

    return isNew ? `Logged ${formatNumber(values.md)} MD on ${values.date}` : `Saved the log of ${values.date}`;
  });
  drawTopicPage();
}
