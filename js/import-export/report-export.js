// ============================================================
// REPORT (for seniors)
// Home page → "Report": a window with every ticket of every topic,
// grouped by month. Tick the ones you want, then download them as a
// CSV file for Excel: estimate, logged and saved in DAYS, the same in
// MANTIS DAYS, the ticket's notes and the notes of its daily logs.
//
// A ticket's month = the month of its last time log
// (or the month it was created, when it has no logs yet).
// The search box hides the tickets that don't match; ticking a month,
// "all" or "none" only touches the tickets you can see.
// ============================================================

// The tickets ticked in the window. Keys look like "topicId/ticketId".
let reportSelection = new Set();

function reportKey(topic, ticket) {
  return `${topic.id}/${ticket.id}`;
}

// "2026-12", or "" when the ticket has no date at all
function reportMonthOf(ticket) {
  const date = endDateOf(ticket) || ticket.created;
  return date ? date.slice(0, 7) : "";
}

// Every ticket, grouped by month, newest month first:
// [{ month: "2026-12", items: [{ topic, ticket }, ...] }, ...]
function ticketsByMonth() {
  const groups = new Map();
  for (const topic of appData.topics) {
    for (const ticket of topic.tickets) {
      const month = reportMonthOf(ticket);
      if (!groups.has(month)) groups.set(month, []);
      groups.get(month).push({ topic, ticket });
    }
  }
  const months = [...groups.keys()].sort().reverse(); // "" (no date) ends up last
  return months.map((month) => ({ month, items: groups.get(month) }));
}

// ---------- The numbers of one ticket ----------
// In days (estimate, logged, saved) and in Mantis Days (estimateMd, loggedMd, savedMd)
function reportNumbers({ topic, ticket }) {
  const rate = topic.rate;
  return {
    estimate: ticket.dev,
    logged: rate ? loggedOf(ticket) / rate : 0,
    saved: rate ? savedOf(ticket, rate) / rate : 0,
    estimateMd: mantisDaysOf(ticket, rate),
    loggedMd: loggedOf(ticket),
    savedMd: savedOf(ticket, rate),
  };
}

// The numbers of several tickets added up
function reportTotals(items) {
  const total = { estimate: 0, logged: 0, saved: 0, estimateMd: 0, loggedMd: 0, savedMd: 0 };
  for (const item of items) {
    const numbers = reportNumbers(item);
    for (const name of Object.keys(total)) total[name] += numbers[name];
  }
  return total;
}

// A number in days, with the Mantis Days under it
function daysAndMdHtml(days, mantisDays, signed = false) {
  const show = signed ? formatSigned : formatNumber;
  return `${show(days)} d<span class="d-block small text-body-secondary">${show(mantisDays)} MD</span>`;
}

// ---------- The window ----------
async function openReportDialog() {
  reportSelection = new Set();
  byId("reportSearch").value = "";
  drawReportList();
  applyReportSearch();

  const pressedExport = await openFormDialog(byId("reportDlg"), byId("reportSearch"));
  if (pressedExport) downloadReportCsv();
}

function drawReportList() {
  const groups = ticketsByMonth();
  if (!groups.length) {
    byId("reportList").innerHTML = `<p class="text-body-secondary p-3 mb-0">No tickets yet.</p>`;
    return;
  }
  byId("reportList").innerHTML = `
    <table class="table table-sm align-middle mb-0 report-table">
      <thead>
        <tr>
          <th></th>
          <th>Ticket</th>
          <th class="text-end">Estimate</th>
          <th class="text-end">Logged</th>
          <th class="text-end">Saved</th>
        </tr>
      </thead>
      ${groups.map(monthHtml).join("")}
    </table>`;
  updateMonthTicks();
}

// One month: a header line (tick = whole month) and its tickets
function monthHtml({ month, items }) {
  const label = month ? formatMonth(month) : "No date";
  const total = reportTotals(items);
  return `
    <tbody data-month="${month}">
      <tr class="month-row">
        <th colspan="5">
          <label class="d-flex align-items-center gap-2">
            <input type="checkbox" class="form-check-input mt-0" data-pick-month="${month}" />
            <span>${label}</span>
            <span class="fw-normal text-body-secondary small">
              · ${items.length} ticket${items.length === 1 ? "" : "s"} · ${formatNumber(total.logged)} days logged (${formatNumber(total.loggedMd)} MD)
            </span>
          </label>
        </th>
      </tr>
      ${items.map(reportRowHtml).join("")}
    </tbody>`;
}

// One ticket: tick · status, title, topic · estimate · logged · saved (in days)
function reportRowHtml(item) {
  const { topic, ticket } = item;
  const numbers = reportNumbers(item);
  const key = reportKey(topic, ticket);
  let where = escapeHtml(topic.title);
  if (usesJira(topic) && ticket.jira) where = `${escapeHtml(ticket.jira)} · ` + where;
  if (ticket.mantis) where = `#${escapeHtml(ticket.mantis)} · ` + where;
  if (topic.archived) where += " (archived)";

  return `
      <tr data-search="${escapeHtml(searchTextOf(item))}">
        <td class="pick-col"><input type="checkbox" class="form-check-input" data-pick="${key}" id="pick-${key}" /></td>
        <td>
          <label for="pick-${key}" class="d-block">
            <span class="status-dot dot-${ticket.status}" title="${statusLabel(ticket.status)}"></span>
            ${escapeHtml(ticket.ticket)}
            <span class="d-block small text-body-secondary">${where}</span>
          </label>
        </td>
        <td class="num">${daysAndMdHtml(numbers.estimate, numbers.estimateMd)}</td>
        <td class="num">${daysAndMdHtml(numbers.logged, numbers.loggedMd)}</td>
        <td class="num ${savedColorClass(numbers.saved)}">${daysAndMdHtml(numbers.saved, numbers.savedMd, true)}</td>
      </tr>`;
}

// Everything the search looks in: title, Mantis #, Jira key, topic, status, notes and log notes
function searchTextOf({ topic, ticket }) {
  const places = [ticket.ticket, ticket.mantis, ticket.jira, topic.title, statusLabel(ticket.status), ticket.notes];
  for (const log of ticket.logs) places.push(log.note);
  return places.join(" ").toLowerCase();
}

// Hides the tickets (and the months) that don't match the search.
// Several words: a ticket must contain all of them, in any order.
function applyReportSearch() {
  const words = byId("reportSearch").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let shownTickets = 0;
  byId("reportList").querySelectorAll("tbody[data-month]").forEach((month) => {
    let shownInMonth = 0;
    month.querySelectorAll("tr[data-search]").forEach((row) => {
      const matches = words.every((word) => row.dataset.search.includes(word));
      row.hidden = !matches;
      if (matches) shownInMonth++;
    });
    month.hidden = !shownInMonth;
    shownTickets += shownInMonth;
  });
  byId("reportNoMatch").hidden = shownTickets > 0 || !words.length;
  updateMonthTicks();
  drawReportFooter();
}

// The tick boxes of the tickets you can see (not hidden by the search)
function visibleTicks(container) {
  return [...container.querySelectorAll("tr:not([hidden]) [data-pick]")];
}

// The tickets that are ticked, in the order of the list
function selectedReportItems() {
  const items = [];
  for (const group of ticketsByMonth()) {
    for (const item of group.items) {
      if (reportSelection.has(reportKey(item.topic, item.ticket))) items.push({ ...item, month: group.month });
    }
  }
  return items;
}

// "3 tickets selected · estimate 4.5 d (3.6 MD) · logged 3.8 d (3.0 MD) · saved +0.7 d (+0.56 MD)"
function drawReportFooter() {
  const items = selectedReportItems();
  const total = reportTotals(items);
  const visibleKeys = new Set(visibleTicks(byId("reportList")).map((tick) => tick.dataset.pick));
  const hiddenCount = [...reportSelection].filter((key) => !visibleKeys.has(key)).length;
  const hiddenNote = hiddenCount ? ` · <span class="text-warning-emphasis">${hiddenCount} of them hidden by the search</span>` : "";
  byId("reportSummary").innerHTML = items.length
    ? `<b>${items.length}</b> ticket${items.length === 1 ? "" : "s"} selected ·
       estimate <b>${formatNumber(total.estimate)} d</b> (${formatNumber(total.estimateMd)} MD) ·
       logged <b>${formatNumber(total.logged)} d</b> (${formatNumber(total.loggedMd)} MD) ·
       saved <b class="${savedColorClass(total.saved)}">${formatSigned(total.saved)} d</b> (${formatSigned(total.savedMd)} MD)${hiddenNote}`
    : "Tick the tickets (or whole months) to export.";
  byId("reportExport").disabled = !items.length;
}

// A month's tick is ✓ when all its (visible) tickets are ticked, "–" when only some are
function updateMonthTicks() {
  byId("reportList").querySelectorAll("tbody[data-month]").forEach((month) => {
    const ticks = visibleTicks(month);
    const ticked = ticks.filter((tick) => tick.checked).length;
    const monthTick = month.querySelector("[data-pick-month]");
    monthTick.checked = ticked === ticks.length;
    monthTick.indeterminate = ticked > 0 && ticked < ticks.length;
  });
}

function tickTicket(tick, isTicked) {
  tick.checked = isTicked;
  if (isTicked) reportSelection.add(tick.dataset.pick);
  else reportSelection.delete(tick.dataset.pick);
}

// ---------- The CSV file ----------
function downloadReportCsv() {
  const items = selectedReportItems();
  if (!items.length) return;
  const withJira = items.some(({ topic, ticket }) => usesJira(topic) && ticket.jira);

  const header = ["Month", "Topic", "Mantis", ...(withJira ? ["Jira"] : []), "Ticket", "Status"];
  header.push("Estimate (days)", "Logged (days)", "Saved (days)");
  header.push("Estimate (MD)", "Logged (MD)", "Saved (MD)", "Notes", "Log notes");

  const rows = items.map((item) => {
    const { topic, ticket, month } = item;
    const numbers = reportNumbers(item);
    const jira = withJira ? [csvText(usesJira(topic) ? ticket.jira : "")] : [];
    return [
      csvText(month ? formatMonth(month) : ""),
      csvText(topic.title),
      csvText(ticket.mantis),
      ...jira,
      csvText(ticket.ticket),
      csvText(statusLabel(ticket.status)),
      csvNumber(numbers.estimate),
      csvNumber(numbers.logged),
      csvNumber(numbers.saved),
      csvNumber(numbers.estimateMd),
      csvNumber(numbers.loggedMd),
      csvNumber(numbers.savedMd),
      csvText(ticket.notes),
      csvText(logNotesText(ticket)),
    ];
  });

  // The last line adds everything up
  const total = reportTotals(items);
  const emptyCells = header.length - 9; // Month … Status, except the first cell (8 columns come after Status)
  rows.push([
    "Total",
    ...Array(emptyCells).fill(""),
    csvNumber(total.estimate),
    csvNumber(total.logged),
    csvNumber(total.saved),
    csvNumber(total.estimateMd),
    csvNumber(total.loggedMd),
    csvNumber(total.savedMd),
    "",
    "",
  ]);

  downloadCsv([header, ...rows], reportFileName(items) + ".csv");
  showToast(`Exported ${items.length} ticket${items.length === 1 ? "" : "s"}`);
}

// Every log note of a ticket, oldest first, one per line (logs without a note are left out):
//   "03 Dec 2026 (0.3 MD): checked the import rules"
function logNotesText(ticket) {
  return ticket.logs
    .filter((log) => log.note)
    .map((log) => `${formatDayMonthYear(log.date)} (${formatNumber(log.md)} MD): ${log.note}`)
    .join("\n");
}

// "ticket-report-december-2026", or just "ticket-report" when several months are mixed
function reportFileName(items) {
  const months = new Set(items.map((item) => item.month));
  if (months.size === 1) {
    const [month] = months;
    if (month) return "ticket-report-" + fileNameFrom(formatMonth(month));
  }
  return "ticket-report";
}

// ---------- Connect the buttons and tick boxes ----------
byId("reportBtn").onclick = openReportDialog;

byId("reportList").addEventListener("change", (event) => {
  const tick = event.target;
  if (tick.dataset.pick) {
    tickTicket(tick, tick.checked);
  } else if (tick.dataset.pickMonth !== undefined) {
    const month = tick.closest("tbody");
    visibleTicks(month).forEach((ticketTick) => tickTicket(ticketTick, tick.checked));
  }
  updateMonthTicks();
  drawReportFooter();
});

// "All" and "None"
byId("reportDlg").addEventListener("click", (event) => {
  const button = event.target.closest("[data-pick-all]");
  if (!button) return;
  const isTicked = button.dataset.pickAll === "yes";
  visibleTicks(byId("reportList")).forEach((tick) => tickTicket(tick, isTicked));
  updateMonthTicks();
  drawReportFooter();
});

// The search box. Enter must not export (it would submit the form);
// Esc clears the search first, and closes the window only when it is empty.
byId("reportSearch").addEventListener("input", applyReportSearch);
byId("reportSearch").addEventListener("keydown", (event) => {
  if (event.key === "Enter") event.preventDefault();
  if (event.key === "Escape" && event.target.value) {
    event.preventDefault();
    event.target.value = "";
    applyReportSearch();
  }
});
