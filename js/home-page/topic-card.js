// ============================================================
// TOPIC CARD
// The card of one topic on the home page.
// ============================================================

// position and list: where the card is, so the first ‹ and the last › can be turned off
function topicCardHtml(topic, position, list) {
  const totals = topicTotals(topic);
  const percentClosed = totals.count ? Math.round((totals.closed / totals.count) * 100) : 0;

  return `
    <div class="card topic" data-topic="${topic.id}" tabindex="0" title="Open">
      <div class="card-body d-flex flex-column gap-3">

        <div class="d-flex align-items-start gap-2">
          <h2 class="h6 mb-0 flex-grow-1 text-break">${escapeHtml(topic.title)}</h2>
          <div class="d-flex flex-wrap justify-content-end">
            ${moveAndArchiveButtons(topic, position, list)}
            <button class="icon-btn" data-act="renameTopic" title="Rename">✎</button>
            <button class="icon-btn danger" data-act="delTopic" title="Delete topic">✕</button>
          </div>
        </div>

        <div class="topic-stats">
          ${smallNumber("Tickets", totals.count)}
          ${smallNumber("MD remaining", formatNumber(totals.rest))}
          ${smallNumber("Days remaining", formatNumber(totals.daysRemaining))}
        </div>

        <div class="progress topic-progress" role="progressbar" aria-valuenow="${percentClosed}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar bg-success" style="width: ${percentClosed}%"></div>
        </div>

        <div class="small text-body-secondary">
          ${topicCardFooter(totals)}
        </div>

      </div>
    </div>`;
}

// Archived topics only get "↺ Unarchive".
// Active topics get "‹ move left", "› move right" and "⊟ archive".
function moveAndArchiveButtons(topic, position, list) {
  if (topic.archived) {
    return `<button class="icon-btn" data-act="archive" title="Unarchive">↺</button>`;
  }
  const isFirst = position === 0;
  const isLast = position === list.length - 1;
  return `
    <button class="icon-btn" data-act="moveLeft" title="Move left" ${isFirst ? "disabled" : ""}>‹</button>
    <button class="icon-btn" data-act="moveRight" title="Move right" ${isLast ? "disabled" : ""}>›</button>
    <button class="icon-btn" data-act="archive" title="Archive">⊟</button>`;
}

// A small label with a number under it
function smallNumber(label, value) {
  return `<div><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`;
}

// "1 of 4 done · logged 1.8 MD · saved +0.1 MD (+0.13 days)"
function topicCardFooter(totals) {
  const savedColour = savedColorClass(totals.saved);
  let text = `${totals.done} of ${totals.count} done`;
  if (totals.inUat) text += ` · ${totals.inUat} in UAT`;
  if (totals.blocked) text += ` · <span class="text-danger">${totals.blocked} blocked</span>`;
  text += ` · logged ${formatNumber(totals.logged)} MD`;
  text += ` · saved <span class="${savedColour}">${formatSigned(totals.saved)}</span> MD`;
  text += ` (<span class="${savedColour}">${formatSigned(totals.savedDays)}</span> days)`;
  return text;
}
