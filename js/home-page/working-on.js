// ============================================================
// WORKING ON
// The panel at the top of the home page: the tickets you are busy with,
// from every active topic, so you can log time or change a status
// without opening each topic.
//
// A ticket shows up when it is In progress, Blocked or Waiting BA,
// or when you logged time on it today.
// ============================================================

const WORKING_STATUSES = ["progress", "blocked", "waiting"];

// [{ topic, ticket }, ...] — most recently worked on first
function workingOnList() {
  const todayText = today();
  const list = [];
  for (const topic of appData.topics) {
    if (topic.archived) continue;
    for (const ticket of topic.tickets) {
      const isBusy = WORKING_STATUSES.includes(ticket.status);
      const loggedToday = ticket.logs.some((log) => log.date === todayText);
      if (isBusy || loggedToday) list.push({ topic, ticket });
    }
  }
  list.sort((a, b) => endDateOf(b.ticket).localeCompare(endDateOf(a.ticket)));
  return list;
}

function drawWorkingOn() {
  const list = workingOnList();
  const loggedToday = loggedOnDay(today());

  const rows = list.length
    ? `<div class="working-list">${list.map(workingRowHtml).join("")}</div>`
    : `<div class="card-body small text-body-secondary">
         Nothing in progress. Open a topic and log time on a ticket — it will show up here.
       </div>`;

  byId("workingOn").innerHTML = `
    <div class="card">
      <div class="card-header bg-body d-flex flex-wrap align-items-center gap-2">
        <h2 class="h6 mb-0 me-auto">Working on</h2>
        <span class="small text-body-secondary">
          Logged today: <b class="text-body">${formatNumber(loggedToday)}</b> Mantis Days
        </span>
      </div>
      ${rows}
    </div>`;
}

// One ticket: status · title and topic · logged of estimate · Log button
function workingRowHtml({ topic, ticket }) {
  const lastLog = endDateOf(ticket);
  let details = escapeHtml(topic.title);
  if (ticket.mantis) details += ` · #${escapeHtml(ticket.mantis)}`;
  if (lastLog) details += ` · last log ${formatShortDate(lastLog)}`;

  return `
    <div class="working-row" data-topic-id="${topic.id}" data-ticket-id="${ticket.id}">
      <div>${statusButtonHtml(ticket)}</div>
      <div class="min-w-0">
        <a class="working-title" href="#topic=${topic.id}">${escapeHtml(ticket.ticket)}</a>
        <div class="small text-body-secondary text-truncate">${details}</div>
      </div>
      <div class="working-logged small text-end">
        ${formatNumber(loggedOf(ticket))} / ${formatNumber(mantisDaysOf(ticket, topic.rate))} MD
        ${loggedBarHtml(ticket, topic.rate)}
      </div>
      <button type="button" class="btn btn-sm btn-outline-primary log-btn" data-act="log" title="Log time on this ticket">
        ${icon("clock")}Log
      </button>
    </div>`;
}

// ---------- Connect the buttons (Log, status) ----------
byId("workingOn").addEventListener("click", (event) => {
  const button = event.target.closest("[data-act]");
  if (!button) return;
  const row = button.closest(".working-row");
  const topic = appData.topics.find((t) => t.id === row.dataset.topicId);
  const ticket = topic.tickets.find((t) => t.id === row.dataset.ticketId);

  if (button.dataset.act === "log") openLogDialog(ticket, null, topic);
  else if (button.dataset.act === "status") openStatusMenu(button, ticket);
});
