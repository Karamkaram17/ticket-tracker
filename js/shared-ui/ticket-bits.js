// ============================================================
// TICKET BITS
// Small pieces that show a ticket, used in the tickets table and in
// "Working on" on the home page:
//   - the status label, which you can click to change the status
//   - the thin bar that shows how much of the estimate is logged
// ============================================================

// ---------- Status label + status menu ----------

// The status label, as a button that opens the status menu
function statusButtonHtml(ticket) {
  const label = statusLabel(ticket.status);
  return `
    <button type="button" class="badge status-btn ${statusBadgeClass(ticket.status)}" data-act="status"
      title="Change the status" aria-label="Status: ${label}. Click to change">
      ${label}${icon("chevron-down")}
    </button>`;
}

function openStatusMenu(button, ticket) {
  const items = STATUSES.map((status) => ({
    label: status.label,
    status: status.id,
    checked: ticket.status === status.id,
    action: () => changeStatus(ticket, status.id),
  }));
  openMenu(button, items);
}

function changeStatus(ticket, newStatus) {
  if (ticket.status === newStatus) return;
  changeWithUndo("", () => {
    ticket.status = newStatus;
    return `“${ticket.ticket}” is now ${statusLabel(newStatus)}`;
  });
  redrawPage();
}

// ---------- Logged bar ----------
// A thin bar: blue = part of the estimate already logged,
// red = more logged than the estimate, green = the ticket is closed.
function loggedBarHtml(ticket, rate) {
  const estimate = mantisDaysOf(ticket, rate);
  if (!estimate) return "";
  const logged = loggedOf(ticket);
  const percent = Math.min(100, Math.round((logged / estimate) * 100));
  let colour = "";
  if (logged > estimate) colour = "over";
  else if (isClosed(ticket)) colour = "closed";
  const tooltip = `${formatNumber(logged)} of ${formatNumber(estimate)} Mantis Days logged`;
  return `<span class="logged-bar ${colour}" title="${tooltip}"><span style="width: ${percent}%"></span></span>`;
}
