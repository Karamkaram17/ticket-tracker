// ============================================================
// TOPIC HEADER
// The top of a topic page: "+ Add ticket" and the "⋯" menu
// (topic settings, export, import, delete all tickets).
// The topic's name, rate and Mantis link are only changed in
// ⋯ → Topic settings (see dialogs/topic-dialog.js).
// ============================================================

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
  const question = `Delete all ${count} tickets of “${openTopic.title}”?\n\nThey go to the recycle bin. The topic itself stays.`;
  if (!(await askToDelete(question, `Delete ${count} tickets`))) return;
  changeWithUndo(`Moved all tickets of “${openTopic.title}” to the recycle bin`, () => {
    for (const ticket of openTopic.tickets) putInBin("ticket", ticket, openTopic);
    openTopic.tickets = [];
  });
  drawTopicPage();
}

// ---------- Connect the buttons ----------
byId("addBtn").onclick = () => openTicketDialog(null);
byId("topicMenuBtn").onclick = (event) => openTopicMenu(event.currentTarget);
