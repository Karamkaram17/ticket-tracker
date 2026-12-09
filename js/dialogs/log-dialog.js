// ============================================================
// LOG DIALOG
// The window to log time on a ticket, or to edit one daily log.
// Works from the topic page and from "Working on" on the home page.
// ============================================================

// The boxes of the form
const logForm = {
	date: byId('lfDate'),
	mantisDays: byId('lfMd'),
	note: byId('lfNote'),
};

// Amounts you can pick with one click
const QUICK_AMOUNTS = [0.1, 0.2, 0.25, 0.5];

// The log being edited (left out of "already logged on this day")
let logBeingEdited = null;

// ticket = the ticket,  log = the log to edit, or null to add a new log
// date = the day a new log starts on (the timesheet passes the day you double-clicked)
async function openLogDialog(ticket, log, topic = findTopicOfTicket(ticket), date = today()) {
	const isNew = !log;
	logBeingEdited = log;

	byId('logDlgTitle').textContent = isNew ? 'Log time' : 'Edit log';
	byId('logDlgTicket').textContent = ticketName(ticket);
	byId('logDlgTopic').textContent = topic.title;
	logForm.date.value = isNew ? date : log.date;
	logForm.mantisDays.value = isNew ? '' : log.md;
	logForm.note.value = isNew ? '' : log.note;
	drawQuickAmounts(ticket, topic, isNew);
	showTicketProgress(ticket, topic);
	showDayTotal();

	const pressedSave = await openFormDialog(byId('logDlg'), logForm.mantisDays);
	logBeingEdited = null;
	if (!pressedSave) return;

	const values = {
		date: cleanDate(logForm.date.value) || today(),
		md: round2(toNumber(logForm.mantisDays.value)),
		note: logForm.note.value.trim(),
	};

	changeWithUndo('', () => {
		if (isNew) ticket.logs.push({ id: newId(), ...values });
		else Object.assign(log, values);
		sortLogsByDate(ticket);

		// Logging time on a "To do" ticket means work has started
		if (ticket.status === 'todo') ticket.status = 'progress';

		return isNew ? `Logged ${formatNumber(values.md)} MD on ${formatLongDate(values.date)}` : `Saved the log of ${formatLongDate(values.date)}`;
	});
	redrawPage();
}

// "#5689 · Fix login", or just "5689 - Fix login" when the title already starts with the number
function ticketName(ticket) {
	if (!ticket.mantis || numberAtStart(ticket.ticket) === ticket.mantis) return ticket.ticket;
	return `#${ticket.mantis} · ${ticket.ticket}`;
}

// ---------- Quick amounts: 0.1 · 0.2 · 0.25 · 0.5 · 1 day · Rest ----------
function drawQuickAmounts(ticket, topic, isNew) {
	const picks = QUICK_AMOUNTS.map((amount) => [amount, formatNumber(amount)]);
	picks.push([topic.rate, `1 day (${formatNumber(topic.rate)})`]);
	const rest = restOf(ticket, topic.rate);
	if (isNew && rest > 0) picks.push([rest, `All the rest (${formatNumber(rest)})`]);

	byId('lfMdPicks').innerHTML = picks
		.map(([amount, label]) => `<button type="button" class="btn btn-outline-secondary" data-amount="${amount}">${label}</button>`)
		.join('');
}

// "This ticket: 1.1 of 1.2 Mantis Days logged."
function showTicketProgress(ticket, topic) {
	const estimate = mantisDaysOf(ticket, topic.rate);
	byId('lfMdHint').textContent = `This ticket: ${formatNumber(loggedOf(ticket))} of ${formatNumber(estimate)} Mantis Days logged.`;
}

// "Already logged today: 0.4 Mantis Days (all tickets)."
function showDayTotal() {
	const date = cleanDate(logForm.date.value);
	if (!date) {
		byId('lfDateHint').textContent = '';
		return;
	}
	const others = loggedOnDay(date, logBeingEdited);
	const day = date === today() ? 'today' : `on ${formatLongDate(date)}`;
	let text = others ? `Already logged ${day}: ${formatNumber(others)} MD (all tickets).` : `Nothing logged ${day} yet.`;

	// With the amount typed: how the day compares to a full day (orange under, red over)
	const thisLog = round2(toNumber(logForm.mantisDays.value));
	let check = 'ok';
	if (thisLog > 0) {
		const withThisLog = round2(others + thisLog);
		check = dayCheck(withThisLog, date);
		const comparison = check === 'ok' ? 'a full day' : dayCheckText(withThisLog, check);
		text += ` With this log: ${formatNumber(withThisLog)} MD — ${comparison}.`;
	}
	const hint = byId('lfDateHint');
	hint.textContent = text;
	hint.className = `form-text ${check === 'ok' ? '' : 'day-hint ' + dayCheckClass(check)}`;
}

// ---------- Connect the quick buttons ----------
byId('lfMdPicks').addEventListener('click', (event) => {
	const button = event.target.closest('[data-amount]');
	if (!button) return;
	logForm.mantisDays.value = button.dataset.amount;
	showDayTotal();
	logForm.mantisDays.focus();
});

document.querySelectorAll('#logDlg [data-date]').forEach((button) => {
	button.onclick = () => {
		logForm.date.value = button.dataset.date === 'today' ? today() : daysAgo(1);
		showDayTotal();
	};
});

logForm.date.addEventListener('input', showDayTotal);
logForm.mantisDays.addEventListener('input', showDayTotal); // typing, − / +, ↑ / ↓
