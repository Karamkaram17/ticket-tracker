// ============================================================
// START THE APP
// This file is loaded last. It decides which page to show,
// and keeps several open tabs in sync.
// ============================================================

const homeView = byId("homeView");
const topicView = byId("topicView");

// The address decides the page:
//   ticket-tracker.html#topic=abc123  → the page of topic abc123
//   anything else                     → the home page
function showCurrentPage(scrollToTop = true) {
  const found = location.hash.match(/^#topic=(.+)$/);
  const topic = found ? appData.topics.find((t) => t.id === found[1]) || null : null;

  // Another topic (or the home page): start with a fresh search / filter / sort
  if (!topic || !openTopic || topic.id !== openTopic.id) tableView = newTableView();
  openTopic = topic;

  homeView.hidden = !!openTopic;
  topicView.hidden = !openTopic;
  if (openTopic) {
    drawTopicPage();
  } else {
    document.title = "Ticket Tracker";
    drawHomePage();
  }
  drawBackupBar();
  if (scrollToTop) window.scrollTo(0, 0);
}

// The address changed (a topic was opened, or "← All topics" was clicked)
window.addEventListener("hashchange", () => showCurrentPage());

// Another tab saved: reload the data, so neither tab overwrites the other
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY) return;
  appData = loadData();
  undoAction = null; // the old undo would bring back outdated data
  showCurrentPage(false);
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
