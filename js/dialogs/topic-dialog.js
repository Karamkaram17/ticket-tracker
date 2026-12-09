// ============================================================
// TOPIC DIALOG
// The window to create a topic, or change a topic's settings:
// its name, its rate (1 Day = … Mantis Days) and its Mantis link.
// ============================================================

// The boxes of the form
const topicForm = {
  title: byId("pfTitle"),
  rate: byId("pfRate"),
  mantisBase: byId("pfBase"),
};

// Shows what a Mantis link will look like, while you type the prefix
function showLinkExample() {
  const prefix = topicForm.mantisBase.value.trim();
  byId("pfBaseHint").textContent = prefix
    ? `A ticket link will look like: ${prefix}5689`
    : "Leave empty if these tickets are not in Mantis.";
}
topicForm.mantisBase.addEventListener("input", showLinkExample);

// Opens the dialog, filled with "start" values.
// Gives { title, rate, mantisBase }, or null when you cancel.
async function askTopicDetails(dialogTitle, saveLabel, start) {
  byId("topicDlgTitle").textContent = dialogTitle;
  byId("topicDlgSave").textContent = saveLabel;
  topicForm.title.value = start.title;
  topicForm.rate.value = start.rate;
  topicForm.mantisBase.value = start.mantisBase;
  showLinkExample();

  const pressedSave = await openFormDialog(byId("topicDlg"), topicForm.title);
  if (!pressedSave) return null;

  return {
    title: topicForm.title.value.trim(),
    rate: toNumber(topicForm.rate.value) || start.rate,
    mantisBase: topicForm.mantisBase.value.trim(),
  };
}

// ---------- "+ New topic" ----------
async function createTopic() {
  // A new topic starts with the rate and Mantis link of the last topic
  const lastTopic = appData.topics[appData.topics.length - 1];
  const details = await askTopicDetails("New topic", "Create topic", {
    title: "",
    rate: lastTopic ? lastTopic.rate : DEFAULTS.rate,
    mantisBase: lastTopic ? lastTopic.mantisBase : DEFAULTS.mantisBase,
  });
  if (!details) return;

  const topic = { id: newId(), ...details, archived: false, tickets: [] };
  appData.topics.push(topic);
  saveData();
  openTopicPage(topic.id);
}

// ---------- "Settings…" of a topic ----------
async function editTopicSettings(topic) {
  const details = await askTopicDetails("Topic settings", "Save", topic);
  if (!details) return;
  changeWithUndo("", () => {
    Object.assign(topic, details);
    return `Saved the settings of “${topic.title}”`;
  });
  redrawPage();
}
