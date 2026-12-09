// ============================================================
// TOPIC DIALOG
// The window to create a topic, or change a topic's settings:
// its name, its rate (1 Day = … Mantis Days), its Mantis link,
// and (if the topic uses Jira too) its Jira link.
// ============================================================

// The boxes of the form
const topicForm = {
  title: byId("pfTitle"),
  rate: byId("pfRate"),
  mantisBase: byId("pfBase"),
  jiraEnabled: byId("pfJira"),
  jiraBase: byId("pfJiraBase"),
};

// Shows what the links will look like, while you type the prefixes.
// The Jira prefix box only shows when "Use Jira links too" is on.
function showLinkExamples() {
  const mantisPrefix = topicForm.mantisBase.value.trim();
  byId("pfBaseHint").textContent = mantisPrefix
    ? `A ticket link will look like: ${mantisPrefix}5689`
    : "Leave empty if these tickets are not in Mantis.";

  const jiraPrefix = topicForm.jiraBase.value.trim();
  byId("pfJiraBox").hidden = !topicForm.jiraEnabled.checked;
  byId("pfJiraHint").textContent = jiraPrefix
    ? `A Jira link will look like: ${jiraPrefix}PROJ-123`
    : "The start of a Jira link: the ticket key (PROJ-123) goes after it.";
}
topicForm.mantisBase.addEventListener("input", showLinkExamples);
topicForm.jiraBase.addEventListener("input", showLinkExamples);
topicForm.jiraEnabled.addEventListener("change", () => {
  showLinkExamples();
  if (topicForm.jiraEnabled.checked) topicForm.jiraBase.focus();
});

// Opens the dialog, filled with "start" values.
// Gives { title, rate, mantisBase, jiraEnabled, jiraBase }, or null when you cancel.
async function askTopicDetails(dialogTitle, saveLabel, start) {
  byId("topicDlgTitle").textContent = dialogTitle;
  byId("topicDlgSave").textContent = saveLabel;
  topicForm.title.value = start.title;
  topicForm.rate.value = start.rate;
  topicForm.mantisBase.value = start.mantisBase;
  topicForm.jiraEnabled.checked = !!start.jiraEnabled;
  topicForm.jiraBase.value = start.jiraBase || "";
  showLinkExamples();

  const pressedSave = await openFormDialog(byId("topicDlg"), topicForm.title);
  if (!pressedSave) return null;

  return {
    title: topicForm.title.value.trim(),
    rate: toNumber(topicForm.rate.value) || start.rate,
    mantisBase: topicForm.mantisBase.value.trim(),
    jiraEnabled: topicForm.jiraEnabled.checked,
    jiraBase: topicForm.jiraBase.value.trim(),
  };
}

// ---------- "+ New topic" ----------
async function createTopic() {
  // A new topic starts with the rate and the Mantis / Jira links of the last topic
  const lastTopic = appData.topics[appData.topics.length - 1] || DEFAULTS;
  const details = await askTopicDetails("New topic", "Create topic", {
    title: "",
    rate: lastTopic.rate,
    mantisBase: lastTopic.mantisBase,
    jiraEnabled: lastTopic.jiraEnabled,
    jiraBase: lastTopic.jiraBase,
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
