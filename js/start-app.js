// ============================================================
// START THE APP
// This file is loaded last. It decides which page to show,
// and keeps several open tabs in sync.
// ============================================================

const homeView = byId("homeView");
const topicView = byId("topicView");
const timesheetView = byId("timesheetView");

// The address decides the page:
//   ticket-tracker.html#topic=abc123            → the page of topic abc123
//   ticket-tracker.html#timesheet               → the timesheet, this week
//   ticket-tracker.html#timesheet=2026-12-07    → the timesheet, that week
//   anything else                               → the home page
function showCurrentPage(scrollToTop = true) {
  closeMenu(false);
  const topicMatch = location.hash.match(/^#topic=(.+)$/);
  const timesheetMatch = location.hash.match(/^#timesheet(?:=(\d{4}-\d{2}-\d{2}))?$/);
  const topic = topicMatch ? appData.topics.find((t) => t.id === topicMatch[1]) || null : null;

  // Another topic (or another page): start with a fresh search / filter / sort
  if (!topic || !openTopic || topic.id !== openTopic.id) tableView = newTableView();
  openTopic = topic;
  currentPage = topic ? "topic" : timesheetMatch ? "timesheet" : "home";

  homeView.hidden = currentPage !== "home";
  topicView.hidden = currentPage !== "topic";
  timesheetView.hidden = currentPage !== "timesheet";
  byId("crumb").hidden = currentPage !== "topic";
  byId("timesheetBtn").classList.toggle("active", currentPage === "timesheet");

  if (currentPage === "topic") {
    drawTopicPage();
  } else if (currentPage === "timesheet") {
    timesheetWeek = mondayOf(timesheetMatch[1] || today());
    drawTimesheetPage();
  } else {
    document.title = "Ticket Tracker";
    drawHomePage();
  }
  drawBackupStatus();
  if (scrollToTop) window.scrollTo(0, 0);

  // Search everything asked to show one ticket (see dialogs/search-dialog.js)
  if (currentPage === "topic" && ticketToShow) showWaitingTicket();
}

// Draws the page you are on again, after a change (keeps the scroll position)
function redrawPage() {
  showCurrentPage(false);
}

// Opens a topic's page (the address changes, and "hashchange" below shows it)
function openTopicPage(topicId) {
  location.hash = "topic=" + topicId;
}

// The address changed (a topic was opened, or "Ticket Tracker" was clicked)
window.addEventListener("hashchange", () => showCurrentPage());

// Another tab saved: reload the data, so neither tab overwrites the other
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY) return;
  appData = loadData();
  undoAction = null; // the old undo would bring back outdated data
  redrawPage();
  showToast("Updated from another tab");
});

// ---------- Go! ----------
if (loadProblem) {
  showSaveError(
    `Saved data couldn't be read (${loadProblem.message}). It was kept under "${STORAGE_KEY}-unreadable"; import a backup to continue.`,
  );
}
showCurrentPage();
startAutoSave();
