// ============================================================
// TOPIC PAGE
// Draws the page of one topic: title, settings, summary cards,
// the tickets table and its totals row.
// ============================================================

// The body of the tickets table, where the rows go
const ticketRows = byId("rows");

// The table row of a ticket
function rowOfTicket(ticketId) {
  return ticketRows.querySelector(`tr[data-id="${ticketId}"]`);
}

// Draws everything again. Call this after every change on the topic page.
function drawTopicPage() {
  drawTitleAndSettings();
  drawStatusFilter();
  drawSortArrows();
  const tickets = visibleTickets();
  drawTicketRows(tickets);
  drawViewInfo(tickets);
  drawTopicSummary(tickets);
}

// ---------- Title, settings and search box ----------
function drawTitleAndSettings() {
  byId("title").textContent = openTopic.title;
  document.title = openTopic.title;
  // Don't touch a box while you are typing in it
  if (document.activeElement !== byId("rate")) byId("rate").value = openTopic.rate;
  if (document.activeElement !== byId("base")) byId("base").value = openTopic.mantisBase;
  if (byId("search").value !== tableView.search) byId("search").value = tableView.search;
}

// ---------- Status filter: "All statuses (5)", "Open (3)", "To do (1)", … ----------
function drawStatusFilter() {
  const countPerStatus = {};
  for (const ticket of openTopic.tickets) {
    countPerStatus[ticket.status] = (countPerStatus[ticket.status] || 0) + 1;
  }
  const openCount = openTopic.tickets.filter((ticket) => !isClosed(ticket)).length;

  const choices = [
    ["all", `All statuses (${openTopic.tickets.length})`],
    ["open", `Open — not done / UAT (${openCount})`],
    ...STATUSES.map((status) => [status.id, `${status.label} (${countPerStatus[status.id] || 0})`]),
  ];
  byId("statusFilter").innerHTML = choices
    .map(([value, label]) => `<option value="${value}" ${value === tableView.status ? "selected" : ""}>${label}</option>`)
    .join("");
}

// ---------- ▲ / ▼ next to the sorted column ----------
function drawSortArrows() {
  document.querySelectorAll("th[data-sort]").forEach((columnTitle) => {
    const isSorted = columnTitle.dataset.sort === tableView.sortColumn;
    columnTitle.classList.toggle("asc", isSorted && tableView.sortDirection === 1);
    columnTitle.classList.toggle("desc", isSorted && tableView.sortDirection === -1);
    columnTitle.title = "Sort (click again to reverse, a third time to clear)";
  });
}

// ---------- The rows ----------
function drawTicketRows(tickets) {
  if (!openTopic.tickets.length) {
    ticketRows.innerHTML = emptyTableMessage("No tickets yet — click “+ Add ticket” or Import a file.");
  } else if (!tickets.length) {
    ticketRows.innerHTML = emptyTableMessage("No tickets match the search / filter.");
  } else {
    ticketRows.innerHTML = tickets.map(ticketRowHtml).join("");
  }
}

function emptyTableMessage(text) {
  return `<tr><td colspan="13" class="text-center text-body-secondary py-4">${text}</td></tr>`;
}

// ---------- "Showing 2 of 5 · reordering is off  Clear" ----------
function drawViewInfo(tickets) {
  byId("viewInfo").innerHTML = isCustomView()
    ? `Showing ${tickets.length} of ${openTopic.tickets.length} · reordering is off
       <button class="btn btn-sm btn-link py-0" id="clearView">Clear</button>`
    : "";
}

// ---------- Summary cards (all tickets) and the totals row (tickets shown) ----------
function drawTopicSummary(shownTickets) {
  const totals = topicTotals();

  // Tickets done in the last 7 days (the day of their last log counts)
  const weekStart = daysAgo(6);
  const doneThisWeek = openTopic.tickets.filter((ticket) => isDone(ticket) && endDateOf(ticket) >= weekStart);
  let mantisDaysThisWeek = 0;
  for (const ticket of doneThisWeek) mantisDaysThisWeek += mantisDaysOf(ticket);

  byId("summary").innerHTML = [
    summaryCardHtml("Tickets", totals.count, ticketCountsText(totals, true)),
    summaryCardHtml("Days remaining", formatNumber(totals.daysRemaining), `of ${formatNumber(totals.days)} days total`, {
      highlight: true,
    }),
    summaryCardHtml("Mantis Days remaining", formatNumber(totals.rest), `of ${formatNumber(totals.mantisDays)} Mantis Days total`, {
      highlight: true,
    }),
    summaryCardHtml("Logged", formatNumber(totals.logged), `Mantis Days · ${formatNumber(totals.loggedDays)} days`),
    summaryCardHtml("Rest", formatNumber(totals.rest), `Mantis Days · ${formatNumber(totals.daysRemaining)} days`),
    summaryCardHtml("Saved time", formatSigned(totals.saved), `Mantis Days · ${formatSigned(totals.savedDays)} days`, {
      valueClass: savedColorClass(totals.saved),
    }),
    summaryCardHtml("Done last 7 days", doneThisWeek.length, `${formatNumber(mantisDaysThisWeek)} Mantis Days closed`),
  ].join("");

  drawTotalsRow(shownTickets, totals.count);
}

// The bold row under the table: totals of the tickets that are shown
function drawTotalsRow(shownTickets, allCount) {
  const shown = topicTotals({ tickets: shownTickets, rate: openTopic.rate });
  const label =
    shownTickets.length === allCount ? `Total (${allCount} tickets)` : `Total (${shownTickets.length} of ${allCount} tickets shown)`;
  const savedColour = savedColorClass(shown.saved);

  byId("foot").innerHTML = `
    <tr>
      <td></td>
      <td></td>
      <td>${label}</td>
      <td></td>
      <td class="text-end">${formatNumber(shown.days)}</td>
      <td class="text-end">${formatNumber(shown.mantisDays)}</td>
      <td class="text-end">${formatNumber(shown.logged)}</td>
      <td class="text-end">${formatNumber(shown.rest)}</td>
      <td class="text-end ${savedColour}">${formatSigned(shown.saved)}</td>
      <td class="text-end ${savedColour}">${formatSigned(shown.savedDays)}</td>
      <td></td>
      <td></td>
      <td></td>
    </tr>`;
}
