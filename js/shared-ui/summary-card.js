// ============================================================
// SUMMARY CARDS
// The boxes with one big number, at the top of both pages.
// ============================================================

//   label      = small title on top
//   value      = the big number (may end with unitHtml("days"))
//   subtitle   = small grey text under the number
//   extra      = more HTML at the bottom (for example a progress bar)
//   highlight  = true for a blue box (the most important number)
//   valueClass = extra class for the number, e.g. "text-success" for green
function summaryCardHtml({ label, value, subtitle = "", extra = "", highlight = false, valueClass = "" }) {
  const boxClass = highlight ? "stat-highlight" : "";
  return `
    <div class="card stat ${boxClass}">
      <div class="card-body">
        <div class="stat-label">${label}</div>
        <div class="stat-value ${valueClass}">${value}</div>
        <div class="stat-sub">${subtitle}</div>
        ${extra}
      </div>
    </div>`;
}

// A small unit after a big number: 3.5 days
function unitHtml(unit) {
  return ` <small class="stat-unit">${unit}</small>`;
}

// The small text under "Tickets": "3 done · 1 in UAT · 4 open · 1 blocked"
// blockedInRed: true shows the blocked count in red
function ticketCountsText(totals, blockedInRed = false) {
  let text = `${totals.done} done`;
  if (totals.inUat) text += ` · ${totals.inUat} in UAT`;
  text += ` · ${totals.count - totals.closed} open`;
  if (totals.blocked) {
    const blocked = `${totals.blocked} blocked`;
    text += blockedInRed ? ` · <span class="text-danger">${blocked}</span>` : ` · ${blocked}`;
  }
  return text;
}

// A thin green bar: how many tickets are closed (Done or In UAT)
function progressBarHtml(totals) {
  const percent = totals.count ? Math.round((totals.closed / totals.count) * 100) : 0;
  return `
    <div class="progress thin-progress" role="progressbar" aria-label="Closed tickets" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar bg-success" style="width: ${percent}%"></div>
    </div>`;
}
