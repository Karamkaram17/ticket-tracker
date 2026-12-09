// ============================================================
// TOPIC PAGE
// Draws the page of one topic: title, summary cards, status chips,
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
  drawTopicTitle();
  drawStatusChips();
  drawSortArrows();
  const tickets = visibleTickets();
  drawTicketRows(tickets);
  drawViewInfo(tickets);
  drawTopicSummary(tickets);
}

// ---------- Title and search box ----------
// (The name, rate and Mantis link are changed in ⋯ → Topic settings.)
function drawTopicTitle() {
  byId("title").textContent = openTopic.title;
  document.title = openTopic.title;
  byId("crumbTopic").textContent = openTopic.title;
  document.querySelector('th[data-sort="mantis"]').textContent = usesJira() ? "Mantis / Jira" : "Mantis";
  if (byId("search").value !== tableView.search) byId("search").value = tableView.search;
}

// ---------- Status chips: All 5 · Open 3 · In progress 2 · … ----------
// Statuses with no tickets are left out (unless that filter is on).
function drawStatusChips() {
  const countPerStatus = {};
  for (const ticket of openTopic.tickets) {
    countPerStatus[ticket.status] = (countPerStatus[ticket.status] || 0) + 1;
  }
  const openCount = openTopic.tickets.filter((ticket) => !isClosed(ticket)).length;

  const chips = [
    { value: "all", label: "All", count: openTopic.tickets.length, tooltip: "All tickets" },
    { value: "open", label: "Open", count: openCount, tooltip: "Not Done and not In UAT" },
  ];
  for (const status of STATUSES) {
    const count = countPerStatus[status.id] || 0;
    if (count || tableView.status === status.id) chips.push({ value: status.id, label: status.label, count, dot: status.id });
  }

  byId("statusChips").innerHTML = chips.map(chipHtml).join("") + tagChipsHtml();
}

// After the status chips: one chip per tag used in this topic (click to show only that tag)
function tagChipsHtml() {
  const tags = tagCounts(openTopic.tickets);
  if (!tags.length) return "";
  const chips = tags.map(({ tag, count }) => {
    const isOn = tableView.tag.toLowerCase() === tag.toLowerCase();
    return `
      <button type="button" class="chip tag-chip ${isOn ? "active" : ""}" data-act="tag" data-tag="${escapeHtml(tag)}" aria-pressed="${isOn}"
        title="Show only tickets tagged “${escapeHtml(tag)}”">
        <span class="status-dot tag-dot tag-colour-${tagColour(tag)}"></span>${escapeHtml(tag)}<span class="chip-count">${count}</span>
      </button>`;
  });
  return `<span class="chip-divider" aria-hidden="true"></span>${chips.join("")}`;
}

function chipHtml(chip) {
  const isOn = chip.value === tableView.status;
  const dot = chip.dot ? `<span class="status-dot dot-${chip.dot}"></span>` : "";
  return `
    <button type="button" class="chip ${isOn ? "active" : ""}" data-status="${chip.value}" aria-pressed="${isOn}" title="${chip.tooltip || ""}">
      ${dot}${chip.label}<span class="chip-count">${chip.count}</span>
    </button>`;
}

// ---------- ▲ / ▼ next to the sorted column ----------
function drawSortArrows() {
  document.querySelectorAll("th[data-sort]").forEach((columnTitle) => {
    const isSorted = columnTitle.dataset.sort === tableView.sortColumn;
    columnTitle.classList.toggle("asc", isSorted && tableView.sortDirection === 1);
    columnTitle.classList.toggle("desc", isSorted && tableView.sortDirection === -1);
    const help = columnTitle.dataset.help ? columnTitle.dataset.help + "\n" : "";
    columnTitle.title = help + "Click to sort (again to reverse, a third time to clear)";
  });
}

// ---------- The rows ----------
function drawTicketRows(tickets) {
  if (!openTopic.tickets.length) {
    ticketRows.innerHTML = emptyTableMessage(
      `<p class="mb-3">No tickets yet.</p>
       <button type="button" class="btn btn-primary btn-sm" data-act="addFirst">${icon("plus")}Add your first ticket</button>`,
    );
  } else if (!tickets.length) {
    ticketRows.innerHTML = emptyTableMessage(
      `No tickets match the search / filter.
       <button type="button" class="btn btn-link btn-sm p-0 align-baseline" data-act="clearView">Clear</button>`,
    );
  } else {
    ticketRows.innerHTML = tickets.map(ticketRowHtml).join("");
  }
}

function emptyTableMessage(html) {
  return `<tr class="empty-row"><td colspan="${COLUMN_COUNT}" class="text-center text-body-secondary py-5">${html}</td></tr>`;
}

// ---------- "Showing 2 of 5 · reordering is off · Clear" ----------
function drawViewInfo(tickets) {
  byId("viewInfo").innerHTML = isCustomView()
    ? `Showing ${tickets.length} of ${openTopic.tickets.length} · reordering is off ·
       <button type="button" class="btn btn-link btn-sm p-0 align-baseline" id="clearView">Clear</button>`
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
    summaryCardHtml({
      label: "Tickets",
      value: totals.count,
      subtitle: ticketCountsText(totals, true),
      extra: progressBarHtml(totals),
    }),
    summaryCardHtml({
      label: "Remaining",
      value: formatNumber(totals.daysRemaining) + unitHtml("days"),
      subtitle: `${formatNumber(totals.rest)} of ${formatNumber(totals.mantisDays)} Mantis Days left`,
      highlight: true,
    }),
    summaryCardHtml({
      label: "Logged",
      value: formatNumber(totals.logged) + unitHtml("MD"),
      subtitle: `${formatNumber(totals.loggedDays)} days`,
    }),
    summaryCardHtml({
      label: "Saved time",
      value: formatSigned(totals.savedDays) + unitHtml("days"),
      subtitle: `${formatSigned(totals.saved)} Mantis Days`,
      valueClass: savedColorClass(totals.saved),
    }),
    summaryCardHtml({
      label: "Done last 7 days",
      value: doneThisWeek.length,
      subtitle: `${formatNumber(mantisDaysThisWeek)} Mantis Days closed`,
    }),
  ].join("");

  drawTotalsRow(shownTickets, totals.count);
}

// The bold row under the table: totals of the tickets that are shown
function drawTotalsRow(shownTickets, allCount) {
  if (!shownTickets.length) {
    byId("foot").innerHTML = "";
    return;
  }
  const shown = topicTotals({ tickets: shownTickets, rate: openTopic.rate });
  const label =
    shownTickets.length === allCount ? `Total (${allCount} tickets)` : `Total (${shownTickets.length} of ${allCount} shown)`;
  const savedColour = savedColorClass(shown.saved);

  byId("foot").innerHTML = `
    <tr>
      <td></td>
      <td></td>
      <td>${label}</td>
      <td></td>
      <td class="num">${formatNumber(shown.days)} <span class="unit">days</span><span class="sub">${formatNumber(shown.mantisDays)} MD</span></td>
      <td class="num">${formatNumber(shown.logged)}</td>
      <td class="num">${formatNumber(shown.rest)}</td>
      <td class="num ${savedColour}">${formatSigned(shown.savedDays)} <span class="unit">days</span><span class="sub">${formatSigned(shown.saved)} MD</span></td>
      <td></td>
      <td></td>
      <td></td>
    </tr>`;
}
