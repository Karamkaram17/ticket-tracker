// ============================================================
// KEYBOARD SHORTCUTS
//   N  = new ticket (on a topic page) or new topic (on the home page)
//   /  = jump to the search box (on a topic page)
//   Ctrl+Z = undo (see toast-and-undo.js)
// They don't work while you type in a box or while a window is open.
// ============================================================

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingIn(event.target)) return;
  if (document.querySelector("dialog[open]") || openMenuElement) return;

  if (event.key === "n" || event.key === "N") {
    event.preventDefault();
    if (openTopic) openTicketDialog(null);
    else createTopic();
  } else if (event.key === "/" && openTopic) {
    event.preventDefault();
    byId("search").focus();
  }
});
