// ============================================================
// TOPIC SETTINGS
// The rate, the Mantis URL prefix, renaming the title,
// "Clear all" and "Export" of the open topic.
// ============================================================

// ---------- "1 Day = … Mantis days" ----------
byId("rate").addEventListener("input", (event) => {
  const rate = toNumber(event.target.value);
  if (rate <= 0) return; // ignore 0, empty or half-typed numbers
  openTopic.rate = rate;
  saveData();
  drawTopicPage();
});

// ---------- "Mantis URL prefix" ----------
byId("base").addEventListener("input", (event) => {
  openTopic.mantisBase = event.target.value.trim();
  saveData();
  drawTopicPage();
});

// ---------- Rename the title ----------
// Click ✎ or double-click the title. Enter or clicking away saves, Esc cancels.
const titleElement = byId("title");

function startTitleEdit() {
  titleElement.contentEditable = "true";
  titleElement.classList.add("border", "border-primary", "bg-body");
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
  titleElement.classList.remove("border", "border-primary", "bg-body");
  if (keepChanges) {
    openTopic.title = titleElement.textContent.trim() || DEFAULTS.title;
    saveData();
  }
  titleElement.textContent = openTopic.title;
  document.title = openTopic.title;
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

// ---------- "Clear all": delete every ticket of this topic ----------
byId("clearBtn").onclick = () => {
  if (!openTopic.tickets.length) return;
  if (!confirm(`Delete all ${openTopic.tickets.length} tickets of "${openTopic.title}"?`)) return;
  changeWithUndo(`Deleted all tickets of "${openTopic.title}"`, () => {
    openTopic.tickets = [];
  });
  drawTopicPage();
};

// ---------- "Export": download this topic as a .json file ----------
byId("exportBtn").onclick = () => downloadJson(openTopic, fileNameFrom(openTopic.title));
