// ============================================================
// TOPIC HEADER
// The top of a topic page: renaming the title, "+ Add ticket",
// the settings link, and the "⋯" menu (settings, export, import, delete all).
// ============================================================

// ---------- Rename the title ----------
// Click ✎ or double-click the title. Enter or clicking away saves, Esc cancels.
const titleElement = byId("title");

function startTitleEdit() {
  titleElement.contentEditable = "true";
  titleElement.classList.add("editing");
  titleElement.focus();
  // Select the whole title, so typing replaces it
  const range = document.createRange();
  range.selectNodeContents(titleElement);
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

// keepChanges: true = save the new title, false = go back to the old one
function endTitleEdit(keepChanges) {
  if (titleElement.contentEditable !== "true") return; // not editing
  titleElement.contentEditable = "false";
  titleElement.classList.remove("editing");
  const newTitle = titleElement.textContent.trim();
  if (keepChanges && newTitle && newTitle !== openTopic.title) {
    const oldTitle = openTopic.title;
    changeWithUndo("", () => {
      openTopic.title = newTitle;
      return `Renamed “${oldTitle}” to “${newTitle}”`;
    });
  }
  drawTopicTitle();
}

byId("editTitle").onclick = startTitleEdit;
titleElement.addEventListener("dblclick", startTitleEdit);
titleElement.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    endTitleEdit(true);
  } else if (event.key === "Escape") {
    endTitleEdit(false);
  }
});
titleElement.addEventListener("blur", () => endTitleEdit(true));

// ---------- The "⋯" menu ----------
function openTopicMenu(button) {
  const count = openTopic.tickets.length;
  openMenu(button, [
    { label: "Topic settings…", icon: "settings", hint: "name, rate, link", action: () => editTopicSettings(openTopic) },
    "divider",
    { label: "Export this topic", icon: "download", hint: ".json", action: exportOpenTopic },
    { label: "Import tickets from a file…", icon: "upload", hint: ".json", action: () => startImport("topic") },
    "divider",
    { label: "Delete all tickets…", icon: "trash", danger: true, disabled: !count, action: deleteAllTickets },
  ]);
}

// Download this topic as a .json file
function exportOpenTopic() {
  downloadJson(openTopic, fileNameFrom(openTopic.title));
}

async function deleteAllTickets() {
  const count = openTopic.tickets.length;
  if (!count) return;
  const question = `Delete all ${count} tickets of “${openTopic.title}”?\n\nThe topic itself stays.`;
  if (!(await askToDelete(question, `Delete ${count} tickets`))) return;
  changeWithUndo(`Deleted all tickets of “${openTopic.title}”`, () => {
    openTopic.tickets = [];
  });
  drawTopicPage();
}

// ---------- Connect the buttons ----------
byId("addBtn").onclick = () => openTicketDialog(null);
byId("topicMenuBtn").onclick = (event) => openTopicMenu(event.currentTarget);
byId("topicMeta").addEventListener("click", (event) => {
  if (event.target.closest('[data-act="settings"]')) editTopicSettings(openTopic);
});
