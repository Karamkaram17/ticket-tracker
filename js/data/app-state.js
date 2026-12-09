// ============================================================
// APP STATE
// What the app remembers while the page is open.
//
// What the data looks like:
//
//   appData = { topics: [ topic, ... ], trash: [ deleted things ], savedAt: timestamp,
//               settings: { dayTarget } }   (dayTarget = a full day in Mantis Days)
//
//   topic  = { id, title, rate, mantisBase, jiraEnabled, jiraBase, archived, tickets: [ ticket, ... ] }
//              rate       = how many Mantis Days one of your days is (e.g. 0.8)
//              mantisBase = the start of a Mantis link, the ticket number goes after it
//              jiraEnabled / jiraBase = the same for Jira (only links: time is logged in Mantis)
//
//   ticket = { id, ticket, mantis, jira, tags, dev, status, notes, created, logs: [ log, ... ] }
//              ticket = the title text      mantis = the Mantis number   jira = the Jira key ("PROJ-123")
//              dev    = estimate in days    status = "todo", "progress", ... (see settings.js)
//              tags   = short words like "bug" (see helpers/tags.js)
//
//   log    = { id, date, md, note }
//              md = Mantis Days spent on that date
// ============================================================

// The error we got if the saved data couldn't be read (then a red bar is shown)
let loadProblem = null;

// All topics and tickets
let appData = loadData();

// The page that is shown: "home", "topic" or "timesheet"
let currentPage = 'home';

// The topic whose page is open. null on the other pages.
let openTopic = null;

// How the tickets table is shown right now (search, filter, sort, open details)
let tableView = newTableView();

function newTableView() {
	return {
		search: '', // text typed in the search box
		status: 'all', // "all", "open" or a status id
		tag: '', // show only tickets with this tag ("" = all)
		sortColumn: null, // e.g. "dev". null = your own order
		sortDirection: 1, // 1 = small to big, -1 = big to small
		expanded: new Set(), // ids of the tickets whose notes & logs are shown
	};
}

// The topic a ticket belongs to
function findTopicOfTicket(ticket) {
	return appData.topics.find((topic) => topic.tickets.includes(ticket));
}

// Clears the search, the filter and the sort, but keeps open details open
function clearSearchFilterSort() {
	const expanded = tableView.expanded;
	tableView = newTableView();
	tableView.expanded = expanded;
}
