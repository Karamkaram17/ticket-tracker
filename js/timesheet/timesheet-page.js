// ============================================================
// TIMESHEET (read only)
// One week on one page: a row per ticket that has time that week,
// a column per day (Mon → Sun), with totals per day and per week.
// Nothing can be changed by typing here, so no log is added or
// removed by mistake. To log time: "+ Add log" → pick a ticket →
// the normal log window.
// Click a ticket (or a topic) to open it.
// ============================================================

// The Monday of the week shown, like "2026-12-07"
let timesheetWeek = mondayOf(today());

// Opens the timesheet (on a given week, or this week)
function openTimesheetPage(monday = null) {
	const isThisWeek = !monday || monday === mondayOf(today());
	location.hash = isThisWeek ? 'timesheet' : 'timesheet=' + monday;
}

// The 7 dates of the week shown
function weekDates() {
	return [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(timesheetWeek, n));
}

// The rows: [{ topic, ticket }] with time logged that week,
// in the order of the topics and their tickets
function timesheetRows(dates) {
	const rows = [];
	for (const topic of appData.topics) {
		for (const ticket of topic.tickets) {
			if (ticket.logs.some((log) => dates.includes(log.date))) rows.push({ topic, ticket });
		}
	}
	return rows;
}

// "07 – 13 Dec 2026", or "29 Dec 2025 – 04 Jan 2026" across months / years
function weekLabel(dates) {
	const first = textToDate(dates[0]);
	const last = textToDate(dates[6]);
	const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear();
	const start = sameMonth ? twoDigits(first.getDate()) : formatDayMonthYear(dates[0]);
	return `${start} – ${formatDayMonthYear(dates[6])}`;
}

// ---------- Drawing the page ----------
function drawTimesheetPage() {
	const dates = weekDates();
	const isThisWeek = timesheetWeek === mondayOf(today());
	document.title = 'Timesheet';
	byId('tsWeekLabel').textContent = weekLabel(dates) + (isThisWeek ? ' · this week' : '');
	byId('tsToday').disabled = isThisWeek;

	const rows = timesheetRows(dates);
	if (!rows.length) {
		byId('tsTable').innerHTML = `
      <div class="text-center text-body-secondary py-5">
        <p class="mb-3">No time logged this week.</p>
        <button type="button" class="btn btn-primary btn-sm" data-ts-act="add">${icon('plus')}Add log</button>
      </div>`;
		return;
	}

	const dayTotals = dates.map((date) => rows.reduce((sum, { ticket }) => sum + loggedOnDate(ticket, date), 0));
	const weekTotal = dayTotals.reduce((sum, amount) => sum + amount, 0);

	byId('tsTable').innerHTML = `
    <table class="table table-sm align-middle mb-0 ts-table">
      <thead>
        <tr>
          <th class="ts-ticket-col">Ticket</th>
          ${dates.map(dayHeaderHtml).join('')}
          <th class="text-end ts-total-col">Week</th>
        </tr>
      </thead>
      <tbody>${rowsGroupedByTopicHtml(rows, dates)}</tbody>
      <tfoot>
        <tr>
          <td>Total per day <span class="fw-normal text-body-secondary small">(Mantis Days)</span></td>
          ${dates.map((date, i) => dayTotalCellHtml(date, dayTotals[i])).join('')}
          <td class="text-end ts-total-col">${formatNumber(weekTotal)}</td>
        </tr>
      </tfoot>
    </table>`;
}

// The total of one day, orange under a full day, red over it (see shared-ui/day-target.js)
function dayTotalCellHtml(date, total) {
	const check = dayCheck(total, date);
	const tooltip = dayCheckText(total, check);
	return `<td class="ts-day ${dayClasses(date)} ${dayCheckClass(check)}" title="${tooltip}">${amountText(total)}</td>`;
}

// "0.3", or "–" for nothing
function amountText(mantisDays) {
	return mantisDays ? formatNumber(mantisDays) : `<span class="text-body-secondary">–</span>`;
}

// "Mon 07", with today and the weekend marked
function dayHeaderHtml(date) {
	const day = textToDate(date);
	return `<th class="ts-day ${dayClasses(date)}" title="${formatLongDate(date)}">
            ${DAY_NAMES[day.getDay()]} <span class="fw-normal">${twoDigits(day.getDate())}</span>
          </th>`;
}

function dayClasses(date) {
	let classes = '';
	if (date === today()) classes += ' is-today';
	if (isWeekend(date)) classes += ' is-weekend';
	return classes;
}

// A small heading line per topic (a link to it), then its tickets
function rowsGroupedByTopicHtml(rows, dates) {
	let html = '';
	let lastTopicId = null;
	for (const row of rows) {
		if (row.topic.id !== lastTopicId) {
			lastTopicId = row.topic.id;
			html += `<tr class="ts-topic-row"><td colspan="${dates.length + 2}">
                 <a href="#topic=${row.topic.id}">${escapeHtml(row.topic.title)}</a>
               </td></tr>`;
		}
		html += ticketWeekRowHtml(row, dates);
	}
	return html;
}

// One ticket: its name (a link to it) · its time per day · its time that week
function ticketWeekRowHtml({ topic, ticket }, dates) {
	// "#5689" in front, unless the title already starts with that number
	const showNumber = ticket.mantis && numberAtStart(ticket.ticket) !== ticket.mantis;
	const number = showNumber ? `<span class="text-body-secondary small">#${escapeHtml(ticket.mantis)}</span> ` : '';
	const weekTotal = dates.reduce((sum, date) => sum + loggedOnDate(ticket, date), 0);
	return `
    <tr>
      <td class="ts-ticket-col">
        <div class="d-flex align-items-center gap-2 min-w-0">
          <span class="status-dot dot-${ticket.status}" title="${statusLabel(ticket.status)}"></span>
          <a class="ts-ticket-link text-truncate" href="#topic=${topic.id}" data-topic-id="${topic.id}" data-ticket-id="${ticket.id}"
            title="Open “${escapeHtml(ticket.ticket)}”">${number}${escapeHtml(ticket.ticket)}</a>
        </div>
      </td>
      ${dates.map((date) => dayCellHtml(ticket, date)).join('')}
      <td class="text-end ts-total-col">${formatNumber(weekTotal)}</td>
    </tr>`;
}

// One day: the Mantis Days logged. A dot in the corner when a log of that day has a note
// (point at it to read the note).
function dayCellHtml(ticket, date) {
	const notes = ticket.logs.filter((log) => log.date === date && log.note).map((log) => log.note);
	const tooltip = notes.length ? `title="${escapeHtml(notes.join('\n'))}"` : '';
	const amount = loggedOnDate(ticket, date);
	// An empty day stays blank, so the days with time stand out
	return `<td class="ts-day ${dayClasses(date)} ${notes.length ? 'has-note' : ''}" ${tooltip}>${amount ? formatNumber(amount) : ''}</td>`;
}

// ---------- "+ Add log" ----------
// Pick a ticket (all tickets, the most recently logged first), then log time on it.
// A new log starts on today, or on the Monday of the week shown when that is another week.
async function addLogFromTimesheet() {
	const picked = await pickTicket('Log time on… type a title, Mantis #, Jira key, tag…');
	if (!picked) return;
	const dates = weekDates();
	const date = dates.includes(today()) ? today() : dates[0];
	openLogDialog(picked.ticket, null, picked.topic, date);
}

// ---------- Connect the buttons and links ----------
byId('tsPrev').onclick = () => openTimesheetPage(addDays(timesheetWeek, -7));
byId('tsNext').onclick = () => openTimesheetPage(addDays(timesheetWeek, 7));
byId('tsToday').onclick = () => openTimesheetPage();
byId('tsAdd').onclick = addLogFromTimesheet;
byId('timesheetBtn').onclick = () => openTimesheetPage();

byId('tsTable').addEventListener('click', (event) => {
	// A ticket name: open its topic with the ticket unfolded
	const ticketLink = event.target.closest('.ts-ticket-link');
	if (ticketLink) {
		event.preventDefault();
		showTicket(ticketLink.dataset.topicId, ticketLink.dataset.ticketId);
		return;
	}
	if (event.target.closest('[data-ts-act="add"]')) addLogFromTimesheet();
});
