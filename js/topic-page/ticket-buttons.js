// ============================================================
// TICKET BUTTONS
// What the buttons in the table do:
// status, show details, log time, edit, copy link, the "⋯" menu
// (move, delete…), and edit / delete a daily log.
// ============================================================

// ---------- Copy the Mantis or Jira link ----------
async function copyMantisLink(ticket) {
  const worked = await copyText(mantisLink(ticket.mantis));
  showToast(worked ? `Copied the link of #${ticket.mantis}` : "Could not copy the link");
}

async function copyJiraLink(ticket) {
  const worked = await copyText(jiraLink(ticket.jira));
  showToast(worked ? `Copied the link of ${ticket.jira}` : "Could not copy the link");
}

// ---------- Show or hide the notes & daily logs ----------
function toggleDetails(ticket) {
  if (tableView.expanded.has(ticket.id)) tableView.expanded.delete(ticket.id);
  else tableView.expanded.add(ticket.id);
  drawTopicPage();
}

// ---------- The "⋯" menu of a row ----------
function openTicketMenu(button, ticket) {
  const link = mantisLink(ticket.mantis);
  const linkToJira = jiraLink(ticket.jira);
  const isExpanded = tableView.expanded.has(ticket.id);
  const items = [
    { label: isExpanded ? "Hide notes & logs" : "Show notes & logs", icon: "notes", action: () => toggleDetails(ticket) },
  ];
  if (link) {
    items.push(
      { label: "Open in Mantis", icon: "external", action: () => window.open(link, "_blank", "noopener") },
      { label: "Copy Mantis link", icon: "copy", action: () => copyMantisLink(ticket) },
    );
  }
  if (linkToJira) {
    items.push(
      { label: "Open in Jira", icon: "external", action: () => window.open(linkToJira, "_blank", "noopener") },
      { label: "Copy Jira link", icon: "copy", action: () => copyJiraLink(ticket) },
    );
  }
  items.push(
    { label: "Move to another topic…", icon: "move", action: () => moveTicketToOtherTopic(ticket) },
    "divider",
    { label: "Delete ticket…", icon: "trash", danger: true, action: () => deleteTicket(ticket) },
  );
  openMenu(button, items);
}

// ---------- Delete a ticket ----------
async function deleteTicket(ticket) {
  const logCount = ticket.logs.length;
  let question = "Move this ticket to the recycle bin?\n\n";
  question += (ticket.mantis ? `#${ticket.mantis} · ` : "") + ticket.ticket;
  question += `\n${statusLabel(ticket.status)} · ${formatNumber(ticket.dev)} days`;
  if (logCount) {
    question += ` · ${logCount} log${logCount === 1 ? "" : "s"} (${formatNumber(loggedOf(ticket))} Mantis Days)`;
  }

  if (!(await askToDelete(question, "Delete ticket"))) return;

  changeWithUndo(`Moved “${ticket.ticket || "ticket"}” to the recycle bin`, () => {
    putInBin("ticket", ticket, openTopic);
    openTopic.tickets = openTopic.tickets.filter((t) => t.id !== ticket.id);
  });
  drawTopicPage();
}

// ---------- Delete one daily log ----------
async function deleteLog(ticket, log) {
  let question = `Delete this log of “${ticket.ticket}”?\n\n${formatLongDate(log.date)} · ${formatNumber(log.md)} Mantis Days`;
  if (log.note) question += `\n${log.note}`;

  if (!(await askToDelete(question, "Delete log"))) return;

  changeWithUndo(`Deleted the ${formatNumber(log.md)} MD log of ${formatLongDate(log.date)}`, () => {
    ticket.logs = ticket.logs.filter((l) => l.id !== log.id);
  });
  drawTopicPage();
}

// ---------- Move a ticket to the end of another topic ----------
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
    return `Moved “${name}” to “${target.title}”`;
  });
  drawTopicPage();
}

// Small text under each topic in the "move to" question
function moveChoiceHint(topic, ticket) {
  const alreadyHasIt = topic.tickets.some((t) => isSameWork(t, ticket));
  let hint = `${topic.tickets.length} tickets · 1 Day = ${topic.rate} Mantis days`;
  if (topic.archived) hint += " · archived";
  if (alreadyHasIt) hint += ` · already has #${ticket.mantis}`;
  return hint;
}

// ---------- Clicking a row (not on a button or link) shows / hides its details ----------
function onRowClick(event) {
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  if (event.target.closest("a, button, input, .drag")) return;
  // The 2nd click of a double-click: the double-click opens the edit window instead
  if (event.detail > 1) return;
  // You were selecting text, not clicking
  if (String(getSelection()).trim()) return;
  const ticket = openTopic.tickets.find((t) => t.id === row.dataset.id);
  if (ticket) toggleDetails(ticket);
}

// ---------- One click handler for the whole table ----------
ticketRows.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-act]");
  if (!button) return onRowClick(event);
  const action = button.dataset.act;

  // Buttons in the "no tickets" message
  if (action === "addFirst") return openTicketDialog(null);
  if (action === "clearView") {
    clearSearchFilterSort();
    return drawTopicPage();
  }

  // The ticket of this row (a details row has data-details instead of data-id)
  const row = button.closest("tr[data-id], tr[data-details]");
  const ticketId = row.dataset.id || row.dataset.details;
  const ticket = openTopic.tickets.find((t) => t.id === ticketId);

  if (action === "status") openStatusMenu(button, ticket);
  else if (action === "tag") filterByTag(button.dataset.tag);
  else if (action === "details") toggleDetails(ticket);
  else if (action === "log") await openLogDialog(ticket, null, openTopic);
  else if (action === "edit") await openTicketDialog(ticket);
  else if (action === "copy") await copyMantisLink(ticket);
  else if (action === "copyJira") await copyJiraLink(ticket);
  else if (action === "menu") openTicketMenu(button, ticket);
  else if (action === "editLog" || action === "delLog") {
    const logId = button.closest("tr[data-log]").dataset.log;
    const log = ticket.logs.find((l) => l.id === logId);
    if (action === "editLog") await openLogDialog(ticket, log, openTopic);
    else await deleteLog(ticket, log);
  }
});

// Double-click on a ticket's title to edit it
ticketRows.addEventListener("dblclick", (event) => {
  const cell = event.target.closest(".ticket-cell");
  if (!cell || event.target.closest("button")) return;
  const ticket = openTopic.tickets.find((t) => t.id === cell.parentElement.dataset.id);
  if (ticket) openTicketDialog(ticket);
});
