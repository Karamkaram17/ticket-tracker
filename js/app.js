// Startup: routing between the home page and a topic page, sync between tabs

const homeView = $("homeView");
const topicView = $("topicView");

// #topic=<id> opens a topic, anything else shows the home page
function route(scroll = true) {
  const m = location.hash.match(/^#topic=(.+)$/);
  const next = m ? db.topics.find((t) => t.id === m[1]) || null : null;
  if (!next || !state || next.id !== state.id) view = freshView();
  state = next;
  homeView.hidden = !!state;
  topicView.hidden = !state;
  if (state) render();
  else {
    document.title = "Ticket Tracker";
    renderHome();
  }
  renderBackupBar();
  if (scroll) window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => route());

// Another tab saved: reload the data so neither tab overwrites the other
window.addEventListener("storage", (e) => {
  if (e.key !== LOCAL_STORAGE_KEY) return;
  db = load();
  undoFn = null;
  route(false);
  toast("Updated from another tab");
});

if (loadError)
  setSaveError(
    `Saved data couldn't be read (${loadError.message}). It was kept under "${LOCAL_STORAGE_KEY}-unreadable"; import a backup to continue.`,
  );
route();
initBackup();
