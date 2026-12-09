// ============================================================
// TABLE ROWS
// The HTML of one ticket row, and of its fold-out "details" row
// (notes and daily logs).
// The table only shows things: changes are made in dialogs and menus.
//
// Columns: ⠿ | Status | Ticket | Mantis | Estimate | Logged | Rest | Saved | Start | End | buttons
// ============================================================

const COLUMN_COUNT = 11;

// ---------- One ticket row ----------
function ticketRowHtml(ticket) {
  const isExpanded = tableView.expanded.has(ticket.id);
  const saved = savedOf(ticket);
  const savedColour = savedColorClass(saved);

  return `
    <tr data-id="${ticket.id}" class="${rowClasses(ticket)}">
      <td class="drag" tabindex="0" title="${dragHandleTooltip()}" aria-label="Reorder">${icon("grip")}</td>
      <td>${statusButtonHtml(ticket)}</td>
      ${ticketCellHtml(ticket, isExpanded)}
      ${mantisCellHtml(ticket)}
      <td class="num" title="Estimate: ${formatNumber(ticket.dev)} days = ${formatNumber(mantisDaysOf(ticket))} Mantis Days">
        ${formatNumber(ticket.dev)} <span class="unit">days</span>
        <span class="sub">${formatNumber(mantisDaysOf(ticket))} MD</span>
      </td>
      <td class="num">
        ${formatNumber(loggedOf(ticket))}
        ${loggedBarHtml(ticket, openTopic.rate)}
      </td>
      <td class="num rest">${formatNumber(restOf(ticket))}</td>
      <td class="num ${savedColour}" title="${savedTooltip(saved, savedDaysOf(ticket))}">
        ${formatSigned(savedDaysOf(ticket))} <span class="unit">days</span>
        <span class="sub">${formatSigned(saved)} MD</span>
      </td>
      <td class="date">${shortDateHtml(startDateOf(ticket))}</td>
      <td class="date">${shortDateHtml(endDateOf(ticket))}</td>
      ${rowButtonsHtml()}
    </tr>${isExpanded ? detailsRowHtml(ticket) : ""}`;
}

// The colour on the left of the row follows the status.
// "locked" = Done or In UAT (can't be deleted). "done" makes the row grey.
function rowClasses(ticket) {
  let classes = `st-${ticket.status}`;
  if (isClosed(ticket)) classes += " locked";
  if (isDone(ticket)) classes += " done";
  return classes;
}

// "Saved 0.1 Mantis Days (= 0.13 days): faster than estimated"
function savedTooltip(savedMantisDays, savedDays) {
  let meaning = "exactly as estimated";
  if (round2(savedMantisDays) > 0) meaning = "faster than estimated";
  if (round2(savedMantisDays) < 0) meaning = "slower than estimated";
  return `Saved ${formatSigned(savedMantisDays)} Mantis Days (= ${formatSigned(savedDays)} days): ${meaning}`;
}

function dragHandleTooltip() {
  if (isCustomView()) return "Clear search, filter and sort to reorder";
  return "Drag (or focus and press ↑ / ↓) to reorder";
}

// ▸ (show notes & logs), the title, and a notes icon when there are notes
function ticketCellHtml(ticket, isExpanded) {
  const notesIcon = ticket.notes
    ? `<span class="notes-mark" title="${escapeHtml(ticket.notes)}">${icon("notes")}</span>`
    : "";
  return `
      <td class="ticket-cell" title="Click to show notes & logs, double-click to edit">
        <div class="d-flex align-items-start gap-1">
          <button type="button" class="icon-btn expand-btn" data-act="details" aria-expanded="${isExpanded}"
            title="${escapeHtml(detailsTooltip(ticket))}" aria-label="Show notes and daily logs">${icon("chevron-right")}</button>
          <div class="min-w-0">
            <span class="ticket-title">${escapeHtml(ticket.ticket)}</span>
            ${notesIcon}
            ${tagPillsHtml(ticket.tags, true)}
          </div>
        </div>
      </td>`;
}

// "Notes & daily logs (2 logs)"
function detailsTooltip(ticket) {
  const count = ticket.logs.length;
  return `Notes & daily logs (${count} log${count === 1 ? "" : "s"})`;
}

// The Mantis number, and under it the Jira key when the topic uses Jira.
// Each one is a link; its copy button appears when you point at the row.
function mantisCellHtml(ticket) {
  const mantisLine = ticket.mantis
    ? linkLineHtml(`#${ticket.mantis}`, mantisLink(ticket.mantis), "Mantis", "copy")
    : `<div class="text-body-secondary">–</div>`;
  const jiraLine = usesJira() && ticket.jira ? linkLineHtml(ticket.jira, jiraLink(ticket.jira), "Jira", "copyJira", "jira-line") : "";
  return `<td class="text-nowrap links-cell">${mantisLine}${jiraLine}</td>`;
}

// One line: "#5689 ↗ ⧉" (or just the text when there is no link prefix)
function linkLineHtml(text, link, site, copyAction, extraClass = "") {
  if (!link) return `<div class="${extraClass}">${escapeHtml(text)}</div>`;
  return `
        <div class="${extraClass}">
          <a class="mantis-link" href="${escapeHtml(link)}" target="_blank" rel="noopener" title="Open in ${site}">${escapeHtml(text)}${icon("external")}</a>
          <button type="button" class="icon-btn copy-btn" data-act="${copyAction}" title="Copy the ${site} link" aria-label="Copy the ${site} link">${icon("copy")}</button>
        </div>`;
}

// Log (the main daily action), Edit, and "⋯" for the rest
function rowButtonsHtml() {
  return `
      <td class="row-buttons">
        <button type="button" class="btn btn-sm btn-outline-primary log-btn" data-act="log" title="Log time on this ticket">${icon("clock")}Log</button>
        <button type="button" class="icon-btn" data-act="edit" title="Edit ticket" aria-label="Edit ticket">${icon("pencil")}</button>
        <button type="button" class="icon-btn" data-act="menu" title="More actions" aria-label="More actions">${icon("more")}</button>
      </td>`;
}

// "2026-12-09" → "09 Dec", with the full date as a tooltip. No date → "–"
function shortDateHtml(date) {
  if (!date) return `<span class="text-body-secondary">–</span>`;
  return `<span title="${formatLongDate(date)}">${formatShortDate(date)}</span>`;
}

// ---------- The details row: notes on the left, daily logs on the right ----------
function detailsRowHtml(ticket) {
  const count = ticket.logs.length;
  const logsSummary = count
    ? `${formatNumber(loggedOf(ticket))} Mantis Days in ${count} log${count === 1 ? "" : "s"} · ${formatShortDate(startDateOf(ticket))} → ${formatShortDate(endDateOf(ticket))}`
    : "No time logged yet";
  const notes = ticket.notes ? escapeHtml(ticket.notes) : '<span class="text-body-secondary">No notes.</span>';
  const logsTable = count
    ? `<table class="table table-sm mb-0 logs">
         <thead>
           <tr>
             <th class="date-col">Date</th>
             <th class="text-end md-col">Mantis Days</th>
             <th>Note</th>
             <th class="log-buttons-col"></th>
           </tr>
         </thead>
         <tbody>${ticket.logs.map(logRowHtml).join("")}</tbody>
       </table>`
    : "";

  return `
    <tr class="details" data-details="${ticket.id}">
      <td></td>
      <td colspan="${COLUMN_COUNT - 1}">
        <div class="details-box">

          <div class="details-notes">
            <div class="details-heading">Notes</div>
            <div class="notes-text">${notes}</div>
            <div class="small text-body-secondary mt-2">Created ${ticket.created ? formatLongDate(ticket.created) : "–"}</div>
          </div>

          <div class="details-logs">
            <div class="details-heading">
              <span class="me-auto">Daily logs <span class="fw-normal text-body-secondary">· ${logsSummary}</span></span>
              <button type="button" class="btn btn-sm btn-primary log-btn" data-act="log">${icon("plus")}Log time</button>
            </div>
            ${logsTable}
          </div>

        </div>
      </td>
    </tr>`;
}

// One daily log, with edit and delete
function logRowHtml(log) {
  return `
    <tr data-log="${log.id}">
      <td class="text-nowrap">${formatLongDate(log.date)}</td>
      <td class="text-end">${formatNumber(log.md)}</td>
      <td class="log-note">${escapeHtml(log.note)}</td>
      <td class="text-end text-nowrap">
        <button type="button" class="icon-btn" data-act="editLog" title="Edit this log" aria-label="Edit this log">${icon("pencil")}</button>
        <button type="button" class="icon-btn danger" data-act="delLog" title="Delete this log" aria-label="Delete this log">${icon("trash")}</button>
      </td>
    </tr>`;
}
