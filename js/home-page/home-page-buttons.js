// ============================================================
// HOME PAGE BUTTONS
// What happens when you click on the home page.
// ============================================================

// Opens a topic's page (start-app.js sees the new address and shows it)
function openTopicPage(topicId) {
  location.hash = "topic=" + topicId;
}

// ---------- "+ New topic" ----------
function createTopic() {
  const name = prompt("Topic name (e.g. Hazardous Ticket Tracker):");
  if (!name || !name.trim()) return;

  // A new topic copies the rate and Mantis link of the last topic
  const lastTopic = appData.topics[appData.topics.length - 1];
  const topic = {
    id: newId(),
    title: name.trim(),
    rate: lastTopic ? lastTopic.rate : DEFAULTS.rate,
    mantisBase: lastTopic ? lastTopic.mantisBase : DEFAULTS.mantisBase,
    archived: false,
    tickets: [],
  };
  appData.topics.push(topic);
  saveData();
  openTopicPage(topic.id);
}

// ---------- Buttons on a topic card ----------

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
}

// Moves the topic, then puts the focus back on the same button (for keyboard users)
function moveTopicAndKeepFocus(topic, buttonAction) {
  moveTopic(topic, buttonAction === "moveLeft" ? -1 : 1);
  const sameButton = document.querySelector(`[data-topic="${topic.id}"] [data-act="${buttonAction}"]`);
  if (sameButton && !sameButton.disabled) sameButton.focus();
}

function archiveOrUnarchiveTopic(topic) {
  changeWithUndo("", () => {
    topic.archived = !topic.archived;
    return `${topic.archived ? "Archived" : "Unarchived"} "${topic.title}"`;
  });
  drawHomePage();
}

function renameTopic(topic) {
  const name = prompt("Topic name:", topic.title);
  if (name && name.trim()) {
    topic.title = name.trim();
    saveData();
    drawHomePage();
  }
}

function deleteTopic(topic) {
  if (!confirm(`Delete topic "${topic.title}" and its ${topic.tickets.length} tickets?`)) return;
  changeWithUndo(`Deleted topic "${topic.title}"`, () => {
    appData.topics = appData.topics.filter((t) => t.id !== topic.id);
  });
  drawHomePage();
}

// One click handler for all cards: it finds which card and which button was clicked
function onTopicCardClick(event) {
  const card = event.target.closest("[data-topic]");
  if (!card) return;
  const topic = appData.topics.find((t) => t.id === card.dataset.topic);
  const button = event.target.closest("[data-act]");
  const action = button ? button.dataset.act : null;

  if (action === "moveLeft" || action === "moveRight") moveTopicAndKeepFocus(topic, action);
  else if (action === "archive") archiveOrUnarchiveTopic(topic);
  else if (action === "renameTopic") renameTopic(topic);
  else if (action === "delTopic") deleteTopic(topic);
  else if (!action) openTopicPage(topic.id); // a click on the card itself opens it
}

// Enter on a focused card opens it
function onTopicCardKey(event) {
  if (event.key === "Enter" && event.target.matches(".topic")) {
    openTopicPage(event.target.dataset.topic);
  }
}

// ---------- Connect the buttons ----------
for (const listId of ["topics", "archivedTopics"]) {
  byId(listId).addEventListener("click", onTopicCardClick);
  byId(listId).addEventListener("keydown", onTopicCardKey);
}
byId("newTopicBtn").onclick = createTopic;
byId("exportAllBtn").onclick = exportEverything;
// "Copy summary" and "Import" are connected in the import-export folder
