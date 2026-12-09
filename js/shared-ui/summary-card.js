// ============================================================
// SUMMARY CARDS
// The small boxes with one big number, at the top of both pages.
// ============================================================

//   label    = small title on top            value = the big number
//   subtitle = small text under the number
//   highlight: true  → blue box (for the most important numbers)
//   valueClass       → extra class for the number, e.g. "text-success" for green
function summaryCardHtml(label, value, subtitle, { highlight = false, valueClass = "" } = {}) {
  const boxClass = highlight ? "border-primary bg-primary-subtle" : "";
  return `
    <div class="card stat ${boxClass}">
      <div class="card-body">
        <div class="stat-label">${label}</div>
        <div class="stat-value ${valueClass}">${value}</div>
        <div class="stat-sub">${subtitle}</div>
      </div>
    </div>`;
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
