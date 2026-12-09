// ============================================================
// SETTINGS
// Fixed values that the whole app uses.
// ============================================================

// ---------- Names under which this browser keeps our things ----------
const STORAGE_KEY = 'z-ticket-tracker-data'; // all topics and tickets
const LAST_BACKUP_KEY = 'z-ticket-tracker-last-backup'; // time of the last backup
const THEME_KEY = 'z-ticket-tracker-theme'; // "light" or "dark"
const FILE_MEMORY_NAME = 'z-ticket-tracker'; // remembers the auto-save file
const WORKING_ON_OPEN_KEY = 'z-ticket-tracker-working-on-open'; // is "Working on" unfolded?

// ---------- What a new topic starts with ----------
const DEFAULTS = {
	title: 'Ticket Tracker',
	rate: 0.8, // 1 Day = 0.8 Mantis Days
	mantisBase: 'https://mantis.coexya.eu/cma-cgm/view.php?id=',
	jiraEnabled: false, // Jira is only for links; time is always logged in Mantis
	jiraBase: '', // e.g. "https://company.atlassian.net/browse/"
	dayTarget: 0.8, // a full working day, in Mantis Days (the Settings window changes it)
};

// ---------- Ticket statuses ----------
// In the order they are shown. "badge" is the colour of the status label.
const STATUSES = [
	{ id: 'todo', label: 'To do', badge: 'text-bg-secondary' },
	{ id: 'progress', label: 'In progress', badge: 'text-bg-primary' },
	{ id: 'blocked', label: 'Blocked', badge: 'text-bg-danger' },
	{ id: 'waiting', label: 'Waiting BA', badge: 'text-bg-warning' },
	{ id: 'uat', label: 'In UAT', badge: 'text-bg-info' },
	{ id: 'done', label: 'Done', badge: 'text-bg-success' },
];

// Just the ids: ["todo", "progress", ...]
const STATUS_IDS = STATUSES.map((status) => status.id);

// Finds a status by its id. An unknown id gives the first one ("To do").
function findStatus(statusId) {
	return STATUSES.find((status) => status.id === statusId) || STATUSES[0];
}

// "progress" → "In progress"
function statusLabel(statusId) {
	return findStatus(statusId).label;
}

// "progress" → "text-bg-primary"
function statusBadgeClass(statusId) {
	return findStatus(statusId).badge;
}
