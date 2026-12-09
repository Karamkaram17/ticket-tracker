// ============================================================
// TICKET BUTTONS
// What the small buttons in the table do:
// copy link, log time, show details, edit, move, delete,
// and edit / delete a daily log.
// ============================================================

// ---------- ⧉ Copy the Mantis link ----------
// The button shows ✓ (or ✕ if it failed) for a moment
async function copyMantisLink(button, ticket) {
  const worked = await copyText(mantisLink(ticket.mantis));
  button.textContent = worked ? "✓" : "✕";
  button.classList.toggle("copied", worked);
  setTimeout(() => {
    button.textContent = "⧉";
    button.classList.remove("copied");
  }, 1200);
}

// ---------- ≡ Show or hide the notes & daily logs ----------
function toggleDetails(ticket) {
  if (tableView.expanded.has(ticket.id)) tableView.expanded.delete(ticket.id);
  else tableView.expanded.add(ticket.id);
  drawTopicPage();
}

// ---------- ✕ Delete a ticket ----------
async function deleteTicket(ticket) {
  const logCount = ticket.logs.length;
  let question = "Delete this ticket?\n\n";
  question += (ticket.mantis ? `#${ticket.mantis} · ` : "") + ticket.ticket;
  question += `\n${statusLabel(ticket.status)} · ${formatNumber(ticket.dev)} days`;
  if (logCount) {
    question += ` · ${logCount} log${logCount === 1 ? "" : "s"} (${formatNumber(loggedOf(ticket))} Mantis Days)`;
  }

  if (!(await askToDelete(question, "Delete ticket"))) return;

  changeWithUndo(`Deleted "${ticket.ticket || "ticket"}"`, () => {
    openTopic.tickets = openTopic.tickets.filter((t) => t.id !== ticket.id);
  });
  drawTopicPage();
}

// ---------- ✕ Delete one daily log ----------
async function deleteLog(ticket, log) {
  let question = `Delete this log of "${ticket.ticket}"?\n\n${log.date} · ${formatNumber(log.md)} Mantis Days`;
  if (log.note) question += `\n${log.note}`;

  if (!(await askToDelete(question, "Delete log"))) return;

  changeWithUndo(`Deleted the ${formatNumber(log.md)} MD log of ${log.date}`, () => {
    ticket.logs = ticket.logs.filter((l) => l.id !== log.id);
  });
  drawTopicPage();
}

// ---------- ⇄ Move a ticket to the end of another topic ----------
// It keeps its Days estimate, so its Mantis Days follow the other topic's rate.
async function moveTicketToOtherTopic(ticket) {
  const otherTopics = appData.topics.filter((topic) => topic.id !== openTopic.id);
  if (!otherTopics.length) return showToast("Create another topic first");

  const name = ticket.ticket || (ticket.mantis ? `#${ticket.mantis}` : "this ticket");
  const choices = otherTopics.map((topic) => [topic.id, topic.title, moveChoiceHint(topic, ticket)]);
  const targetId = await askChoice(`Move “${name}” to which topic?`, choices);
  if (!targetId) return;

  const target = appData.topics.find((topic) => topic.id === targetId);
  changeWithUndo("", () => {
    openTopic.tickets = openTopic.tickets.filter((t) => t.id !== ticket.id);
    const movedTicket = { ...ticket };
    // Very rare: the other topic already has a ticket with this id
    if (target.tickets.some((t) => t.id === movedTicket.id)) movedTicket.id = newId();
    target.tickets.push(movedTicket);
    tableView.expanded.delete(ticket.id);
    return `Moved "${name}" to "${target.title}"`;
  });
  drawTopicPage();
}

// Small text under each topic in the "move to" question
function moveChoiceHint(topic, ticket) {
  const alreadyHasIt = ticket.mantis && topic.tickets.some((t) => t.mantis === ticket.mantis);
  let hint = `${topic.tickets.length} tickets · 1 Day = ${topic.rate} Mantis days`;
  if (topic.archived) hint += " · archived";
  if (alreadyHasIt) hint += ` · already has #${ticket.mantis}`;
  return hint;
}

// ---------- One click handler for every button in the table ----------
ticketRows.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-act]");
  if (!button) return;

  // The ticket of this row (a details row has data-details instead of data-id)
  const row = button.closest("tr[data-id], tr[data-details]");
  const ticketId = row.dataset.id || row.dataset.details;
  const ticket = openTopic.tickets.find((t) => t.id === ticketId);
  const action = button.dataset.act;

  if (action === "copy") await copyMantisLink(button, ticket);
  else if (action === "details") toggleDetails(ticket);
  else if (action === "edit") await openTicketDialog(ticket);
  else if (action === "log") await openLogDialog(ticket, null);
  else if (action === "move") await moveTicketToOtherTopic(ticket);
  else if (action === "del") await deleteTicket(ticket);
  else if (action === "editLog" || action === "delLog") {
    const logId = button.closest("tr[data-log]").dataset.log;
    const log = ticket.logs.find((l) => l.id === logId);
    if (action === "editLog") await openLogDialog(ticket, log);
    else await deleteLog(ticket, log);
  }
});

// Double-click on a ticket's title to edit it
ticketRows.addEventListener("dblclick", (event) => {
  const cell = event.target.closest(".ticket-cell");
  if (!cell) return;
  const ticket = openTopic.tickets.find((t) => t.id === cell.parentElement.dataset.id);
  if (ticket) openTicketDialog(ticket);
});
