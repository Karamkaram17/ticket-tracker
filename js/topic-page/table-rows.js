// ============================================================
// TABLE ROWS
// The HTML of one ticket row, and of its fold-out "details" row
// (notes and daily logs).
// The table only shows things: changes are made in dialogs.
// ============================================================

// ---------- One ticket row ----------
function ticketRowHtml(ticket) {
  const isExpanded = tableView.expanded.has(ticket.id);
  const saved = savedOf(ticket);
  const savedColour = savedColorClass(saved);

  return `
    <tr data-id="${ticket.id}" class="${rowClasses(ticket)}">
      <td class="drag" tabindex="0" title="${dragHandleTooltip()}">⠿</td>
      <td><span class="badge ${statusBadgeClass(ticket.status)}">${statusLabel(ticket.status)}</span></td>
      <td class="ticket-cell" title="Double-click to edit">${escapeHtml(ticket.ticket)}</td>
      ${mantisCellHtml(ticket)}
      <td class="text-end">${formatNumber(ticket.dev)}</td>
      <td class="text-end text-body-secondary">${formatNumber(mantisDaysOf(ticket))}</td>
      ${loggedCellHtml(ticket)}
      <td class="text-end rest">${formatNumber(restOf(ticket))}</td>
      <td class="text-end ${savedColour}">${formatSigned(saved)}</td>
      <td class="text-end ${savedColour}">${formatSigned(savedDaysOf(ticket))}</td>
      <td class="text-nowrap">${shortDateHtml(startDateOf(ticket))}</td>
      <td class="text-nowrap">${shortDateHtml(endDateOf(ticket))}</td>
      ${rowButtonsHtml(ticket, isExpanded)}
    </tr>${isExpanded ? detailsRowHtml(ticket) : ""}`;
}

// The row colour follows the status.
// "locked" = Done or In UAT (can't be deleted). "done" adds the line through the title.
function rowClasses(ticket) {
  let classes = `st-${ticket.status}`;
  if (isClosed(ticket)) classes += " locked";
  if (isDone(ticket)) classes += " done";
  return classes;
}

function dragHandleTooltip() {
  if (isCustomView()) return "Clear search, filter and sort to reorder";
  return "Drag (or focus and press ↑ / ↓) to reorder";
}

// Mantis number, with "↗ open in Mantis" and "⧉ copy link" (hidden when there is no link)
function mantisCellHtml(ticket) {
  const link = mantisLink(ticket.mantis);
  const hiddenIfNoLink = link ? "" : "hidden";
  const number = ticket.mantis ? `#${escapeHtml(ticket.mantis)}` : `<span class="text-body-secondary">–</span>`;
  return `
      <td class="text-nowrap">
        ${number}
        <a class="icon-btn link" href="${escapeHtml(link)}" target="_blank" rel="noopener" title="Open in Mantis" ${hiddenIfNoLink}>↗</a>
        <button class="icon-btn link" data-act="copy" title="Copy link" ${hiddenIfNoLink}>⧉</button>
      </td>`;
}

// Logged time, a "+" button to log more, and how many logs there are ("3×")
function loggedCellHtml(ticket) {
  const logCount = ticket.logs.length ? `${ticket.logs.length}×` : "";
  return `
      <td class="text-end text-nowrap">
        ${formatNumber(loggedOf(ticket))}
        <button class="icon-btn log-btn" data-act="log" title="Log time">+</button>
        <small class="d-block text-body-secondary log-count">${logCount}</small>
      </td>`;
}

// ✎ edit, ≡ notes & logs, ⇄ move to another topic, ✕ delete
function rowButtonsHtml(ticket, isExpanded) {
  const notesClass = ticket.notes ? "has-notes" : "";
  const deleteButton = isClosed(ticket)
    ? `<button class="icon-btn danger" data-act="del" disabled title="Set the status back to delete">✕</button>`
    : `<button class="icon-btn danger" data-act="del" title="Delete ticket">✕</button>`;
  return `
      <td class="text-end text-nowrap">
        <button class="icon-btn" data-act="edit" title="Edit ticket">✎</button>
        <button class="icon-btn notes-btn ${notesClass}" data-act="details" aria-expanded="${isExpanded}" title="${escapeHtml(notesTooltip(ticket))}">≡</button>
        <button class="icon-btn" data-act="move" title="Move to another topic">⇄</button>
        ${deleteButton}
      </td>`;
}

// "Notes & daily logs (2 logs):" followed by the notes
function notesTooltip(ticket) {
  const count = ticket.logs.length;
  const title = `Notes & daily logs (${count} log${count === 1 ? "" : "s"})`;
  return ticket.notes ? title + ":\n" + ticket.notes : title;
}

// "2026-12-09" → "09/12/26", with the full date as a tooltip. No date → "–"
function shortDateHtml(date) {
  if (!date) return "–";
  const day = date.slice(8, 10);
  const month = date.slice(5, 7);
  const year = date.slice(2, 4);
  return `<span title="${date}">${day}/${month}/${year}</span>`;
}

// ---------- The details row: notes on the left, daily logs on the right ----------
function detailsRowHtml(ticket) {
  const logsSummary = ticket.logs.length
    ? `${formatNumber(loggedOf(ticket))} Mantis Days in ${ticket.logs.length} log(s) · start ${startDateOf(ticket)} · end ${endDateOf(ticket)}`
    : "No time logged yet";
  const notes = ticket.notes ? escapeHtml(ticket.notes) : '<span class="text-body-secondary">–</span>';

  return `
    <tr class="details" data-details="${ticket.id}">
      <td></td>
      <td colspan="12">
        <div class="d-flex flex-wrap gap-4 py-1 small">

          <div class="flex-grow-1 details-notes">
            <div class="text-body-secondary mb-1">Notes</div>
            <div class="notes-text">${notes}</div>
            <div class="text-body-secondary mt-2">Created ${ticket.created || "–"}</div>
          </div>

          <div class="flex-grow-1 details-logs">
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="text-body-secondary me-auto">Daily logs — ${logsSummary}</span>
              <button class="btn btn-sm btn-primary py-0" data-act="log">+ Log time</button>
            </div>
            <table class="table table-sm mb-0 logs">
              <thead>
                <tr>
                  <th class="date-col">Date</th>
                  <th class="text-end md-col">Mantis Days</th>
                  <th>Note</th>
                  <th class="log-buttons-col"></th>
                </tr>
              </thead>
              <tbody>${ticket.logs.map(logRowHtml).join("")}</tbody>
            </table>
          </div>

        </div>
      </td>
    </tr>`;
}

// One daily log, with ✎ edit and ✕ delete
function logRowHtml(log) {
  return `
    <tr data-log="${log.id}">
      <td class="text-nowrap">${log.date}</td>
      <td class="text-end">${formatNumber(log.md)}</td>
      <td class="log-note">${escapeHtml(log.note)}</td>
      <td class="text-end text-nowrap">
        <button class="icon-btn" data-act="editLog" title="Edit this log">✎</button>
        <button class="icon-btn danger" data-act="delLog" title="Delete this log">✕</button>
      </td>
    </tr>`;
}
