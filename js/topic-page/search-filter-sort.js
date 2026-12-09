// ============================================================
// SEARCH, FILTER AND SORT
// Decides which tickets the table shows, and in which order.
// ============================================================

// How to compare two tickets, for each column you can sort by
const SORT_RULES = {
  status: (a, b) => STATUS_IDS.indexOf(a.status) - STATUS_IDS.indexOf(b.status),
  ticket: (a, b) => a.ticket.localeCompare(b.ticket, undefined, { numeric: true, sensitivity: "base" }),
  mantis: (a, b) => toNumber(a.mantis) - toNumber(b.mantis),
  dev: (a, b) => a.dev - b.dev,
  logged: (a, b) => loggedOf(a) - loggedOf(b),
  rest: (a, b) => restOf(a) - restOf(b),
  saved: (a, b) => savedOf(a) - savedOf(b),
  start: (a, b) => startDateOf(a).localeCompare(startDateOf(b)),
  end: (a, b) => endDateOf(a).localeCompare(endDateOf(b)),
};

// True when a search, a filter or a sort is on.
// (Then you can't reorder tickets by hand.)
function isCustomView() {
  return !!(tableView.search.trim() || tableView.status !== "all" || tableView.tag || tableView.sortColumn);
}

// The tickets to show, after the search, the status and tag filters, and the sort
function visibleTickets() {
  const searchText = tableView.search.trim().toLowerCase();
  let tickets = openTopic.tickets.filter(
    (ticket) => passesStatusFilter(ticket) && passesTagFilter(ticket) && matchesSearch(ticket, searchText),
  );

  if (tableView.sortColumn) {
    const compare = SORT_RULES[tableView.sortColumn];
    tickets = tickets.slice().sort((a, b) => tableView.sortDirection * compare(a, b));
  }
  return tickets;
}

function passesStatusFilter(ticket) {
  if (tableView.status === "all") return true;
  if (tableView.status === "open") return !isClosed(ticket);
  return ticket.status === tableView.status;
}

// "" = no tag filter
function passesTagFilter(ticket) {
  return !tableView.tag || hasTag(ticket, tableView.tag);
}

// Shows only the tickets with this tag (or all again when it is already the filter)
function filterByTag(tag) {
  const isAlreadyOn = tableView.tag.toLowerCase() === tag.toLowerCase();
  tableView.tag = isAlreadyOn ? "" : tag;
  drawTopicPage();
}

// Looks for the text in the title, the Mantis number, the Jira key, the tags, the notes, the status and the log notes
function matchesSearch(ticket, searchText) {
  if (!searchText) return true;
  const placesToLook = [
    ticket.ticket,
    ticket.mantis,
    ticket.jira || "",
    ...(ticket.tags || []),
    ticket.notes,
    statusLabel(ticket.status),
    ...ticket.logs.map((log) => log.note),
  ];
  return placesToLook.some((text) => String(text).toLowerCase().includes(searchText));
}

// Clicking a column title: 1st click = small to big, 2nd = big to small, 3rd = sort off
function sortBy(column) {
  if (tableView.sortColumn !== column) {
    tableView.sortColumn = column;
    tableView.sortDirection = 1;
  } else if (tableView.sortDirection === 1) {
    tableView.sortDirection = -1;
  } else {
    tableView.sortColumn = null;
  }
  drawTopicPage();
}

// ---------- Connect the search box, the status chips, the column titles and "Clear" ----------
byId("search").addEventListener("input", (event) => {
  tableView.search = event.target.value;
  drawTopicPage();
});

// Esc in the search box clears it
byId("search").addEventListener("keydown", (event) => {
  if (event.key === "Escape" && event.target.value) {
    event.preventDefault();
    tableView.search = "";
    drawTopicPage();
  }
});

byId("statusChips").addEventListener("click", (event) => {
  const tagChip = event.target.closest("[data-tag]");
  if (tagChip) return filterByTag(tagChip.dataset.tag);
  const chip = event.target.closest("[data-status]");
  if (!chip) return;
  tableView.status = chip.dataset.status;
  drawTopicPage();
});

document.querySelector("#topicView thead").addEventListener("click", (event) => {
  const columnTitle = event.target.closest("th[data-sort]");
  if (columnTitle) sortBy(columnTitle.dataset.sort);
});

byId("viewInfo").addEventListener("click", (event) => {
  if (event.target.id !== "clearView") return;
  clearSearchFilterSort();
  drawTopicPage();
});
