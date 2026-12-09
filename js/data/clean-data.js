// ============================================================
// CLEAN DATA
// Data read from the browser or from a file can be old, broken or
// written by hand. These functions make sure every topic, ticket and
// log has all its fields, with the right kind of value, and that no
// two items share the same id.
// ============================================================

// All data: { topics: [...], trash: [...], savedAt, settings }
//   trash   = the recycle bin (deleted tickets and topics, see data/recycle-bin.js)
//   savedAt = when the data was last saved (a timestamp), to tell which copy is newer
function cleanAllData(data) {
	if (!data || !Array.isArray(data.topics)) {
		throw new Error('Invalid data: expected { topics: [...] }');
	}
	const topics = data.topics.map(cleanTopic);
	return {
		topics: makeIdsUnique(topics),
		trash: cleanTrash(data.trash),
		savedAt: toNumber(data.savedAt) || 0,
		settings: cleanSettings(data.settings),
	};
}

// Settings for the whole app (the Settings window): { dayTarget }
//   dayTarget = a full working day, in Mantis Days
function cleanSettings(settings) {
	settings = settings || {};
	return {
		dayTarget: toNumber(settings.dayTarget) > 0 ? round2(toNumber(settings.dayTarget)) : DEFAULTS.dayTarget,
	};
}

// The recycle bin: [{ id, kind, deletedAt, fromTopicId, fromTopicTitle, item }]
//   kind = "ticket" or "topic",  item = the deleted ticket or topic
// Broken entries are dropped.
function cleanTrash(trash) {
	if (!Array.isArray(trash)) return [];
	const cleaned = [];
	for (const entry of trash) {
		try {
			if (!entry || (entry.kind !== 'ticket' && entry.kind !== 'topic')) continue;
			cleaned.push({
				id: safeId(entry.id),
				kind: entry.kind,
				deletedAt: toNumber(entry.deletedAt) || Date.now(),
				fromTopicId: String(entry.fromTopicId ?? ''),
				fromTopicTitle: String(entry.fromTopicTitle ?? ''),
				item: entry.kind === 'topic' ? cleanTopic(entry.item) : cleanTicket(entry.item),
			});
		} catch (error) {
			console.warn('Dropped a broken recycle bin entry', error);
		}
	}
	return makeIdsUnique(cleaned);
}

// One topic: { id, title, rate, mantisBase, jiraEnabled, jiraBase, archived, tickets: [...] }
function cleanTopic(topic) {
	if (!topic || !Array.isArray(topic.tickets)) {
		throw new Error('Invalid data: expected { tickets: [...] }');
	}
	const tickets = topic.tickets.map(cleanTicket);
	return {
		id: safeId(topic.id),
		title: topic.title ? String(topic.title) : DEFAULTS.title,
		rate: toNumber(topic.rate) || DEFAULTS.rate,
		mantisBase: topic.mantisBase != null ? String(topic.mantisBase) : DEFAULTS.mantisBase,
		jiraEnabled: !!topic.jiraEnabled,
		jiraBase: topic.jiraBase != null ? String(topic.jiraBase) : DEFAULTS.jiraBase,
		archived: !!topic.archived,
		tickets: makeIdsUnique(tickets),
	};
}

// One ticket: { id, ticket, mantis, jira, tags, dev, status, notes, created, logs: [...] }
//   ticket  = the title text,  mantis = the Mantis number,  jira = the Jira key,
//   tags    = short words like "bug" (see helpers/tags.js),
//   dev     = your estimate in days,  created = the day it was added
function cleanTicket(ticket) {
	ticket = ticket || {};
	const cleaned = {
		id: safeId(ticket.id),
		ticket: String(ticket.ticket ?? ''),
		mantis: mantisNumber(ticket.mantis),
		jira: jiraKey(ticket.jira),
		tags: cleanTags(ticket.tags),
		dev: toNumber(ticket.dev),
		status: STATUS_IDS.includes(ticket.status) ? ticket.status : 'todo',
		notes: String(ticket.notes ?? ''),
		created: cleanDate(ticket.created),
		// Old files had one "logged" total instead of daily logs
		logs: Array.isArray(ticket.logs) ? cleanLogs(ticket.logs) : logsFromOldTotal(ticket),
	};
	sortLogsByDate(cleaned);
	return cleaned;
}

// Daily logs: time spent on a ticket on one day, in Mantis Days.
// One log: { id, date, md, note }   (md = Mantis Days)
// Logs without a valid date are dropped.
function cleanLogs(logs) {
	const cleaned = logs.map((log) => {
		log = log || {};
		return {
			id: safeId(log.id),
			date: cleanDate(log.date),
			md: toNumber(log.md),
			note: String(log.note ?? ''),
		};
	});
	return makeIdsUnique(cleaned).filter((log) => log.date);
}

// Files from before daily logs only had one "logged" total.
// We keep it as a single log, on the old start date.
function logsFromOldTotal(ticket) {
	const logged = toNumber(ticket.logged);
	if (logged <= 0) return [];
	return [
		{
			id: newId(),
			date: cleanDate(ticket.started) || cleanDate(ticket.doneAt) || cleanDate(ticket.created) || today(),
			md: logged,
			note: 'Total logged before daily logs',
		},
	];
}

// When two items in a list have the same id, the later one gets a new id
function makeIdsUnique(items) {
	const usedIds = new Set();
	for (const item of items) {
		if (usedIds.has(item.id)) item.id = newId();
		usedIds.add(item.id);
	}
	return items;
}

// A file can hold all data ({ topics }) or a single topic ({ tickets }).
// Either way we get back a list of clean topics.
function topicsFromFile(data) {
	if (data && Array.isArray(data.topics)) return cleanAllData(data).topics;
	return [cleanTopic(data)];
}
