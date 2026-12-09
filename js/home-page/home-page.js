// ============================================================
// HOME PAGE
// Draws the home page: today's date, the totals of all topics,
// "Working on", and one card per topic.
// ============================================================

function drawHomePage() {
  const activeTopics = appData.topics.filter((topic) => !topic.archived);
  const archivedTopics = appData.topics.filter((topic) => topic.archived);

  byId("homeDate").textContent = formatLongDate(today());
  drawHomeSummary(activeTopics, archivedTopics);
  byId("workingOn").hidden = !activeTopics.length;
  if (activeTopics.length) drawWorkingOn();
  drawTopicCards(activeTopics, archivedTopics);
}

// ---------- The summary cards at the top ----------
// Archived topics are not counted.
function drawHomeSummary(activeTopics, archivedTopics) {
  const all = allTopicsTotals(activeTopics);
  const summary = byId("homeSummary");
  summary.hidden = !activeTopics.length;
  summary.innerHTML = [
    summaryCardHtml({
      label: "Topics",
      value: activeTopics.length,
      subtitle: `${archivedTopics.length} archived`,
    }),
    summaryCardHtml({
      label: "Tickets",
      value: all.count,
      subtitle: ticketCountsText(all, true),
      extra: progressBarHtml(all),
    }),
    summaryCardHtml({
      label: "Remaining",
      value: formatNumber(all.daysRemaining) + unitHtml("days"),
      subtitle: `${formatNumber(all.rest)} Mantis Days · all active topics`,
      highlight: true,
    }),
    summaryCardHtml({
      label: "Logged",
      value: formatNumber(all.logged) + unitHtml("MD"),
      subtitle: "Mantis Days, all active topics",
    }),
    summaryCardHtml({
      label: "Saved time",
      value: formatSigned(all.savedDays) + unitHtml("days"),
      subtitle: `${formatSigned(all.saved)} Mantis Days`,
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
  if (someAreArchived) {
    return `<div class="card card-body text-center text-body-secondary py-5 empty-topics">
      All topics are archived — open “Archived topics” below to bring one back.
    </div>`;
  }
  return `<div class="card card-body text-center py-5 empty-topics">
    <p class="mb-3 text-body-secondary">No topics yet. A topic is a group of tickets, for example “Hazardous Ticket Tracker”.</p>
    <div><button type="button" class="btn btn-primary" data-act="newTopic">${icon("plus")}Create your first topic</button></div>
  </div>`;
}
