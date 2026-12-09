// ============================================================
// TOPIC CARD
// The card of one topic on the home page.
// The title is a real link: click it (or the card) to open the topic,
// or middle-click to open it in a new tab.
// ============================================================

function topicCardHtml(topic) {
  const totals = topicTotals(topic);
  const blocked = totals.blocked ? `<span class="badge text-bg-danger">${totals.blocked} blocked</span>` : "";

  return `
    <div class="card topic-card" data-topic="${topic.id}">
      <div class="card-body d-flex flex-column gap-3">

        <div class="d-flex align-items-start gap-2">
          <h3 class="h6 mb-0 flex-grow-1 text-break">
            <a class="topic-link stretched-link" href="#topic=${topic.id}">${escapeHtml(topic.title)}</a>
          </h3>
          <button type="button" class="icon-btn above-link" data-act="menu" title="Topic actions" aria-label="Actions for ${escapeHtml(topic.title)}">
            ${icon("more")}
          </button>
        </div>

        <div class="topic-stats">
          ${smallNumber("Tickets", totals.count)}
          ${smallNumber("Days left", formatNumber(totals.daysRemaining))}
          ${smallNumber("MD left", formatNumber(totals.rest))}
        </div>

        <div>
          <div class="d-flex align-items-center gap-2 small mb-1">
            <span class="me-auto">${doneText(totals)}</span>
            ${blocked}
          </div>
          ${progressBarHtml(totals)}
        </div>

        <div class="small text-body-secondary">
          ${loggedAndSavedText(totals)}
        </div>

      </div>
    </div>`;
}

// A small label with a number under it
function smallNumber(label, value) {
  return `<div><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`;
}

// "1 of 4 done · 1 in UAT"
function doneText(totals) {
  let text = `${totals.done} of ${totals.count} done`;
  if (totals.inUat) text += ` · ${totals.inUat} in UAT`;
  return text;
}

// "Logged 1.8 MD · saved +0.1 MD (+0.13 days)"
function loggedAndSavedText(totals) {
  const savedColour = savedColorClass(totals.saved);
  return (
    `Logged ${formatNumber(totals.logged)} MD · saved ` +
    `<span class="${savedColour}">${formatSigned(totals.saved)}</span> MD ` +
    `(<span class="${savedColour}">${formatSigned(totals.savedDays)}</span> days)`
  );
}
