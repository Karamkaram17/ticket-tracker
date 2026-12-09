// ============================================================
// PAGE HELPERS
// Small tools for working with the page.
// ============================================================

// Finds an element on the page by its id.
// Example: byId("addBtn") is the "+ Add ticket" button.
function byId(id) {
  return document.getElementById(id);
}

// Makes text safe to put inside HTML.
// Example: "<b>hi</b>" is shown as that text, instead of making "hi" bold.
function escapeHtml(text) {
  const safeVersions = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return String(text).replace(/[&<>"']/g, (char) => safeVersions[char]);
}
