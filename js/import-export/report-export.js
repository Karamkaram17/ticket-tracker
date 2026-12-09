// ============================================================
// REPORT (for seniors)
// Home page → "Report": a window with every ticket of every topic,
// grouped by month. Tick the ones you want, then download them as a
// CSV file for Excel: estimate, logged and saved in DAYS, the same in
// MANTIS DAYS, the tags, the ticket's notes and the notes of its daily logs.
//
// Two ways to put tickets in months (the choice is remembered):
//   "last"  = each ticket once, in the month of its last time log
//             (or the month it was created, when it has no logs yet)
//   "split" = a ticket in every month it has time in, with only the
//             time of that month. Estimate and Saved are on the
//             ticket's last month only, so totals never count them twice.
//
// The search box hides the tickets that don't match; ticking a month,
// "all" or "none" only touches the tickets you can see.
// ============================================================

const REPORT_MODE_KEY = "z-ticket-tracker-report-mode";

// The lines ticked in the window. Keys look like "topicId/ticketId/2026-12".
let reportSelection = new Set();

function reportMode() {
  return readPreference(REPORT_MODE_KEY, "last") === "split" ? "split" : "last";
}

// One line of the report: { topic, ticket, month, logs, isLastMonth }
//   logs        = the logs counted on this line (all of them, or only this month's)
//   isLastMonth = this line shows the ticket's estimate and saved time
function reportKey(item) {
  return `${item.topic.id}/${item.ticket.id}/${item.month}`;
}

// "2026-12", or "" when there is no date at all
function monthOfDate(date) {
  return date ? date.slice(0, 7) : "";
}

// The lines of one ticket
function reportLinesOf(topic, ticket) {
  const lastMonth = monthOfDate(endDateOf(ticket) || ticket.created);
  if (reportMode() === "last" || !ticket.logs.length) {
    return [{ topic, ticket, month: lastMonth, logs: ticket.logs, isLastMonth: true }];
  }
  // "split": one line per month that has logs
  const logsPerMonth = new Map();
  for (const log of ticket.logs) {
    const month = monthOfDate(log.date);
    if (!logsPerMonth.has(month)) logsPerMonth.set(month, []);
    logsPerMonth.get(month).push(log);
  }
  return [...logsPerMonth].map(([month, logs]) => ({ topic, ticket, month, logs, isLastMonth: month === lastMonth }));
}

// Every line, grouped by month, newest month first:
// [{ month: "2026-12", items: [line, line, ...] }, ...]
function ticketsByMonth() {
  const groups = new Map();
  for (const topic of appData.topics) {
    for (const ticket of topic.tickets) {
      for (const line of reportLinesOf(topic, ticket)) {
        if (!groups.has(line.month)) groups.set(line.month, []);
        groups.get(line.month).push(line);
      }
    }
  }
  const months = [...groups.keys()].sort().reverse(); // "" (no date) ends up last
  return months.map((month) => ({ month, items: groups.get(month) }));
}

// ---------- The numbers of one line ----------
// In days (estimate, logged, saved) and in Mantis Days (estimateMd, loggedMd, savedMd).
// Estimate and saved are null on the earlier months of a split ticket.
function reportNumbers(item) {
  const { topic, ticket, logs, isLastMonth } = item;
  const rate = topic.rate;
  let loggedMd = 0;
  for (const log of logs) loggedMd += log.md;
  loggedMd = round2(loggedMd);
  return {
    estimate: isLastMonth ? ticket.dev : null,
    logged: rate ? loggedMd / rate : 0,
    saved: isLastMonth && rate ? savedOf(ticket, rate) / rate : null,
    estimateMd: isLastMonth ? mantisDaysOf(ticket, rate) : null,
    loggedMd,
    savedMd: isLastMonth ? savedOf(ticket, rate) : null,
  };
}

// The numbers of several lines added up (null counts as 0)
function reportTotals(items) {
  const total = { estimate: 0, logged: 0, saved: 0, estimateMd: 0, loggedMd: 0, savedMd: 0 };
  for (const item of items) {
    const numbers = reportNumbers(item);
    for (const name of Object.keys(total)) total[name] += numbers[name] || 0;
  }
  return total;
}

// A number in days, with the Mantis Days under it ("–" when there is no number)
function daysAndMdHtml(days, mantisDays, signed = false) {
  if (days === null) return `<span class="text-body-secondary" title="Shown in the ticket's last month">–</span>`;
  const show = signed ? formatSigned : formatNumber;
  return `${show(days)} d<span class="d-block small text-body-secondary">${show(mantisDays)} MD</span>`;
}

// ---------- The window ----------
async function openReportDialog() {
  reportSelection = new Set();
  byId("reportSearch").value = "";
  drawReportModeSwitch();
  drawReportList();
  applyReportSearch();

  const pressedExport = await openFormDialog(byId("reportDlg"), byId("reportSearch"));
  if (pressedExport) downloadReportCsv();
}

// "List each ticket in: (•) the month of its last log  ( ) every month it has time in"
function drawReportModeSwitch() {
  const mode = reportMode();
  byId("reportModeLast").checked = mode === "last";
  byId("reportModeSplit").checked = mode === "split";
  byId("reportModeHint").textContent =
    mode === "last"
      ? "Each ticket once, with all its time, in the month of its last time log."
      : "A ticket appears in every month it has time in, with only that month's time and log notes. Estimate and Saved are shown in its last month.";
}

function changeReportMode(mode) {
  savePreference(REPORT_MODE_KEY, mode);
  reportSelection = new Set(); // the lines are different now
  drawReportModeSwitch();
  drawReportList();
  applyReportSearch();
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

// One line: tick · status, title, topic, tags · estimate · logged · saved
function reportRowHtml(item) {
  const { topic, ticket } = item;
  const numbers = reportNumbers(item);
  const key = reportKey(item);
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
            <span class="d-block small text-body-secondary">${where} ${tagPillsHtml(ticket.tags)}</span>
          </label>
        </td>
        <td class="num">${daysAndMdHtml(numbers.estimate, numbers.estimateMd)}</td>
        <td class="num">${daysAndMdHtml(numbers.logged, numbers.loggedMd)}</td>
        <td class="num ${savedColorClass(numbers.saved || 0)}">${daysAndMdHtml(numbers.saved, numbers.savedMd, true)}</td>
      </tr>`;
}

// Everything the search looks in: title, Mantis #, Jira key, topic, status, tags, notes and log notes
function searchTextOf({ topic, ticket, logs }) {
  const places = [ticket.ticket, ticket.mantis, ticket.jira, topic.title, statusLabel(ticket.status), ticket.notes];
  places.push(...(ticket.tags || []));
  for (const log of logs) places.push(log.note);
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

// The lines that are ticked, in the order of the list
function selectedReportItems() {
  const items = [];
  for (const group of ticketsByMonth()) {
    for (const item of group.items) {
      if (reportSelection.has(reportKey(item))) items.push(item);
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
    ? `<b>${items.length}</b> line${items.length === 1 ? "" : "s"} selected ·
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
    monthTick.checked = ticks.length > 0 && ticked === ticks.length;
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

  // The columns before the numbers, then the numbers, then the notes
  const textColumns = ["Month", "Topic", "Mantis", ...(withJira ? ["Jira"] : []), "Ticket", "Status", "Tags"];
  const numberColumns = ["Estimate (days)", "Logged (days)", "Saved (days)", "Estimate (MD)", "Logged (MD)", "Saved (MD)"];
  const header = [...textColumns, ...numberColumns, "Notes", "Log notes"];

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
      csvText((ticket.tags || []).join(", ")),
      ...reportNumberCells(numbers),
      csvText(ticket.notes),
      csvText(logNotesText(item.logs)),
    ];
  });

  // The last line adds everything up, under the number columns
  const total = reportTotals(items);
  const emptyTextCells = Array(textColumns.length - 1).fill("");
  rows.push(["Total", ...emptyTextCells, ...reportNumberCells(total), "", ""]);

  downloadCsv([header, ...rows], reportFileName(items) + ".csv");
  showToast(`Exported ${items.length} line${items.length === 1 ? "" : "s"}`);
}

// The 6 number cells (an empty cell when a number is not shown on this line)
function reportNumberCells(numbers) {
  const names = ["estimate", "logged", "saved", "estimateMd", "loggedMd", "savedMd"];
  return names.map((name) => (numbers[name] === null ? "" : csvNumber(numbers[name])));
}

// Log notes, oldest first, one per line (logs without a note are left out):
//   "03 Dec 2026 (0.3 MD): checked the import rules"
function logNotesText(logs) {
  return logs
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

byId("reportModeLast").addEventListener("change", () => changeReportMode("last"));
byId("reportModeSplit").addEventListener("change", () => changeReportMode("split"));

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
