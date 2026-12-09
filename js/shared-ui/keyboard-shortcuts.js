// ============================================================
// KEYBOARD SHORTCUTS
//   Ctrl+K = search all tickets (works everywhere, even while typing)
//   N      = new ticket (on a topic page) or new topic (on the home page)
//   /      = jump to the search box (on a topic page)
//   T      = open the timesheet
//   Ctrl+Z = undo (see toast-and-undo.js)
// The one-letter keys don't work while you type in a box or while a window is open.
// ============================================================

document.addEventListener("keydown", (event) => {
  // Ctrl+K: search everything
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    if (document.querySelector("dialog[open]")) return;
    event.preventDefault();
    openSearchPalette();
    return;
  }

  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingIn(event.target)) return;
  if (document.querySelector("dialog[open]") || openMenuElement) return;

  const key = event.key.toLowerCase();
  if (key === "n" && currentPage !== "timesheet") {
    event.preventDefault();
    if (openTopic) openTicketDialog(null);
    else createTopic();
  } else if (key === "/" && openTopic) {
    event.preventDefault();
    byId("search").focus();
  } else if (key === "t" && currentPage !== "timesheet") {
    event.preventDefault();
    openTimesheetPage();
  }
});
