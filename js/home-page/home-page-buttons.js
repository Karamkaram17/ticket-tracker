// ============================================================
// HOME PAGE BUTTONS
// What happens when you click on the home page.
// ("+ New topic" is in dialogs/topic-dialog.js)
// ============================================================

// ---------- The "⋯" menu of a topic card ----------
function openTopicCardMenu(button, topic) {
  const activeTopics = appData.topics.filter((t) => !t.archived);
  const position = activeTopics.indexOf(topic);

  const items = [
    { label: "Open", icon: "arrow-right", action: () => openTopicPage(topic.id) },
    { label: "Settings…", icon: "settings", hint: "name, rate, link", action: () => editTopicSettings(topic) },
    "divider",
  ];
  if (topic.archived) {
    items.push({ label: "Unarchive", icon: "unarchive", action: () => archiveOrUnarchiveTopic(topic) });
  } else {
    items.push(
      { label: "Move left", icon: "chevron-left", disabled: position === 0, action: () => moveTopic(topic, -1) },
      { label: "Move right", icon: "chevron-right", disabled: position === activeTopics.length - 1, action: () => moveTopic(topic, 1) },
      { label: "Archive", icon: "archive", hint: "hide from totals", action: () => archiveOrUnarchiveTopic(topic) },
    );
  }
  items.push("divider", { label: "Delete topic…", icon: "trash", danger: true, action: () => deleteTopic(topic) });
  openMenu(button, items);
}

// direction: -1 = left, 1 = right. Archived topics are skipped.
function moveTopic(topic, direction) {
  const activeTopics = appData.topics.filter((t) => !t.archived);
  const neighbour = activeTopics[activeTopics.indexOf(topic) + direction];
  if (!neighbour) return;

  // Swap the two topics
  const a = appData.topics.indexOf(topic);
  const b = appData.topics.indexOf(neighbour);
  [appData.topics[a], appData.topics[b]] = [appData.topics[b], appData.topics[a]];
  saveData();
  drawHomePage();

  // Keep the keyboard focus on the same card, so you can move it again
  const menuButton = document.querySelector(`[data-topic="${topic.id}"] [data-act="menu"]`);
  if (menuButton) menuButton.focus();
}

function archiveOrUnarchiveTopic(topic) {
  changeWithUndo("", () => {
    topic.archived = !topic.archived;
    return `${topic.archived ? "Archived" : "Unarchived"} “${topic.title}”`;
  });
  drawHomePage();
}

async function deleteTopic(topic) {
  const count = topic.tickets.length;
  const question = `Delete the topic “${topic.title}” and its ${count} ticket${count === 1 ? "" : "s"}?\n\nIt goes to the recycle bin, where you can restore it.`;
  if (!(await askToDelete(question, "Delete topic"))) return;
  changeWithUndo(`Moved the topic “${topic.title}” to the recycle bin`, () => {
    putInBin("topic", topic);
    appData.topics = appData.topics.filter((t) => t.id !== topic.id);
  });
  drawHomePage();
}

// ---------- The "⋯" menu at the top of the home page ----------
function openHomeMenu(button) {
  openMenu(button, [
    { label: "Copy summary", icon: "clipboard", hint: "for mails / Teams", action: copyAllTopicsSummary },
    "divider",
    { label: "Export all topics", icon: "download", hint: ".json", action: exportEverything },
    { label: "Import from a file…", icon: "upload", hint: ".json", action: () => startImport("home") },
    "divider",
    { label: "Recycle bin", icon: "trash", hint: binHint(), action: openBinDialog },
  ]);
}

// "3 items" next to "Recycle bin" in the menu
function binHint() {
  const count = appData.trash.length;
  return count ? `${count} item${count === 1 ? "" : "s"}` : "empty";
}

// ---------- Connect the buttons ----------
function onTopicCardClick(event) {
  const button = event.target.closest('[data-act="menu"]');
  if (!button) return;
  const card = button.closest("[data-topic]");
  const topic = appData.topics.find((t) => t.id === card.dataset.topic);
  openTopicCardMenu(button, topic);
}

for (const listId of ["topics", "archivedTopics"]) {
  byId(listId).addEventListener("click", onTopicCardClick);
}

// "Create your first topic" (shown when there are no topics)
byId("topics").addEventListener("click", (event) => {
  if (event.target.closest('[data-act="newTopic"]')) createTopic();
});

byId("newTopicBtn").onclick = createTopic;
byId("homeMenuBtn").onclick = (event) => openHomeMenu(event.currentTarget);
