// ============================================================
// HOME PAGE
// Draws the home page: the totals of all topics, and one card per topic.
// ============================================================

function drawHomePage() {
  const activeTopics = appData.topics.filter((topic) => !topic.archived);
  const archivedTopics = appData.topics.filter((topic) => topic.archived);
  drawHomeSummary(activeTopics, archivedTopics);
  drawTopicCards(activeTopics, archivedTopics);
}

// ---------- The summary cards at the top ----------
// Archived topics are not counted.
function drawHomeSummary(activeTopics, archivedTopics) {
  const all = allTopicsTotals(activeTopics);
  const summary = byId("homeSummary");
  summary.hidden = !activeTopics.length;
  summary.innerHTML = [
    summaryCardHtml("Topics", activeTopics.length, `${archivedTopics.length} archived`),
    summaryCardHtml("Tickets", all.count, ticketCountsText(all)),
    summaryCardHtml("Days remaining", formatNumber(all.daysRemaining), "all active topics", { highlight: true }),
    summaryCardHtml("Mantis Days remaining", formatNumber(all.rest), "all active topics", { highlight: true }),
    summaryCardHtml("Logged", formatNumber(all.logged), "Mantis Days"),
    summaryCardHtml("Saved time", formatSigned(all.saved), `Mantis Days · ${formatSigned(all.savedDays)} days`, {
      valueClass: savedColorClass(all.saved),
    }),
  ].join("");
}

// The numbers of several topics added together
function allTopicsTotals(topics) {
  const sum = {
    count: 0,
    done: 0,
    inUat: 0,
    closed: 0,
    blocked: 0,
    rest: 0,
    daysRemaining: 0,
    logged: 0,
    saved: 0,
    savedDays: 0,
  };
  for (const topic of topics) {
    const totals = topicTotals(topic);
    for (const name of Object.keys(sum)) {
      sum[name] += totals[name];
    }
  }
  return sum;
}

// ---------- The topic cards ----------
function drawTopicCards(activeTopics, archivedTopics) {
  byId("topics").innerHTML = activeTopics.length
    ? activeTopics.map(topicCardHtml).join("")
    : noTopicsMessage(archivedTopics.length > 0);

  // Archived topics are in a fold-out part under the others
  byId("archived").hidden = !archivedTopics.length;
  byId("archivedCount").textContent = archivedTopics.length;
  byId("archivedTopics").innerHTML = archivedTopics.map(topicCardHtml).join("");
}

function noTopicsMessage(someAreArchived) {
  const text = someAreArchived
    ? "All topics are archived — open “Archived topics” below to bring one back."
    : "No topics yet — click “+ New topic” (e.g. “Hazardous Ticket Tracker”).";
  return `<div class="card card-body text-center text-body-secondary py-5 empty-topics">${text}</div>`;
}
