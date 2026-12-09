// ============================================================
// WORKING ON
// The panel at the top of the home page: the tickets you are busy with,
// from every active topic, so you can log time or change a status
// without opening each topic.
//
// A ticket shows up when it is In progress, Blocked or Waiting BA,
// or when you logged time on it today.
// Click anywhere on its header bar to fold or unfold it (remembered in this browser).
// ============================================================

const WORKING_STATUSES = ['progress', 'blocked', 'waiting'];

// [{ topic, ticket }, ...] — most recently worked on first
function workingOnList() {
	const todayText = today();
	const list = [];
	for (const topic of appData.topics) {
		if (topic.archived) continue;
		for (const ticket of topic.tickets) {
			const isBusy = WORKING_STATUSES.includes(ticket.status);
			const loggedToday = loggedOnDate(ticket, todayText) > 0;
			if (isBusy || loggedToday) list.push({ topic, ticket });
		}
	}
	list.sort((a, b) => endDateOf(b.ticket).localeCompare(endDateOf(a.ticket)));
	return list;
}

function isWorkingOnOpen() {
	return readPreference(WORKING_ON_OPEN_KEY, true);
}

function drawWorkingOn() {
	const list = workingOnList();
	const isOpen = isWorkingOnOpen();
	const loggedToday = loggedOnDay(today());
	const todayCheck = dayCheck(loggedToday, today()); // orange under a full day, red over it

	let body = '';
	if (isOpen && list.length) {
		body = `<div class="working-list">${list.map(workingRowHtml).join('')}</div>`;
	} else if (isOpen) {
		body = `<div class="card-body small text-body-secondary">
              Nothing in progress. Open a topic and log time on a ticket — it will show up here.
            </div>`;
	}

	byId('workingOn').innerHTML = `
    <div class="card">
      <div class="card-header working-header bg-body d-flex flex-wrap align-items-center gap-2 ${isOpen ? '' : 'border-0'}">
        <button type="button" class="working-toggle me-auto" data-act="toggle" aria-expanded="${isOpen}"
          title="${isOpen ? 'Fold' : 'Unfold'} this list">
          ${icon('chevron-right')}
          <h2 class="h6 mb-0">Working on</h2>
          <span class="badge rounded-pill text-bg-secondary">${list.length}</span>
        </button>
        <span class="small text-body-secondary">
          Logged today: <b class="text-body today-total ${dayCheckClass(todayCheck)}" title="${dayCheckText(loggedToday, todayCheck)}">${formatNumber(loggedToday)}</b>
          of ${formatNumber(dayTarget())} Mantis Days
        </span>
      </div>
      ${body}
    </div>`;
}

// One ticket: status · title and topic · logged today · logged in total · Log button
function workingRowHtml({ topic, ticket }) {
	const lastLog = endDateOf(ticket);
	let details = escapeHtml(topic.title);
	if (ticket.mantis) details += ` · #${escapeHtml(ticket.mantis)}`;
	if (usesJira(topic) && ticket.jira) details += ` · ${escapeHtml(ticket.jira)}`;
	if (lastLog) details += ` · last log ${formatShortDate(lastLog)}`;

	const todayAmount = loggedOnDate(ticket, today());
	const todayHtml = todayAmount ? `<b>${formatNumber(todayAmount)}</b> MD` : `<span class="text-body-secondary">–</span>`;

	return `
    <div class="working-row" data-topic-id="${topic.id}" data-ticket-id="${ticket.id}">
      <div>${statusButtonHtml(ticket)}</div>
      <div class="min-w-0">
        <a class="working-title" href="#topic=${topic.id}">${escapeHtml(ticket.ticket)}</a>
        <div class="small text-body-secondary text-truncate">${details}</div>
      </div>
      <div class="working-today small text-end" title="Logged on this ticket today">
        <span class="working-label">Today</span>
        ${todayHtml}
      </div>
      <div class="working-logged small text-end" title="Logged on this ticket in total, of its estimate">
        <span class="working-label">Total</span>
        ${formatNumber(loggedOf(ticket))} / ${formatNumber(mantisDaysOf(ticket, topic.rate))} MD
        ${loggedBarHtml(ticket, topic.rate)}
      </div>
      <button type="button" class="btn btn-sm btn-outline-primary log-btn" data-act="log" title="Log time on this ticket">
        ${icon('clock')}Log
      </button>
    </div>`;
}

function foldOrUnfoldWorkingOn() {
	savePreference(WORKING_ON_OPEN_KEY, !isWorkingOnOpen());
	drawWorkingOn();
	byId('workingOn').querySelector('[data-act="toggle"]').focus();
}

// ---------- Connect the buttons (fold / unfold, Log, status) ----------
byId('workingOn').addEventListener('click', (event) => {
	// A click anywhere on the header bar folds / unfolds the list
	if (event.target.closest('.working-header')) return foldOrUnfoldWorkingOn();

	const button = event.target.closest('[data-act]');
	if (!button) return;

	const row = button.closest('.working-row');
	const topic = appData.topics.find((t) => t.id === row.dataset.topicId);
	const ticket = topic.tickets.find((t) => t.id === row.dataset.ticketId);
	if (button.dataset.act === 'log') openLogDialog(ticket, null, topic);
	else if (button.dataset.act === 'status') openStatusMenu(button, ticket);
});
