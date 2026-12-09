// ============================================================
// IMPORT A FILE
// Reads a .json file: a full export, an auto-save file, or the export of
// one topic. The home page and the topic page share one hidden file picker
// (the <input type="file"> at the top of ticket-tracker.html).
// ============================================================

// What the picked file is for:
//   "home"    = add its topics,  "topic" = add its tickets to the open topic,
//   "restore" = replace everything with it (see backup/restore.js)
let importInto = "home";

// ---------- Ask what to do with the topics of the file (home page) ----------
async function importTopics(topics) {
  const ticketCount = topics.reduce((sum, topic) => sum + topic.tickets.length, 0);
  const existingById = new Map(appData.topics.map((topic) => [topic.id, topic]));
  const alreadyHere = topics.filter((topic) => existingById.has(topic.id));

  let choice;
  if (alreadyHere.length) {
    const names = alreadyHere.map((topic) => `“${topic.title}”`).join(", ");
    choice = await askChoice(
      `The file has ${topics.length} topic(s) with ${ticketCount} tickets.\n` +
        `${alreadyHere.length} already exist here: ${names}.\n` +
        `What should happen to those?`,
      [
        ["merge", "Merge tickets", "Update matching tickets (same Mantis # and Jira key), add new ones"],
        ["replace", "Replace them", "Use the file's version"],
        ["copy", "Import as copies", "Keep both versions"],
        ["skip", "Skip them", "Only add the new topics"],
      ],
    );
  } else {
    choice = await askChoice(`Add ${topics.length} topic(s) with ${ticketCount} tickets?`, [["add", "Add"]]);
  }
  if (!choice) return;

  changeWithUndo("", () => {
    let added = 0;
    let updated = 0;
    for (const topic of topics) {
      const existing = existingById.get(topic.id);
      if (!existing) {
        // A new topic: just add it
        appData.topics.push(topic);
        added++;
      } else if (choice === "replace") {
        appData.topics[appData.topics.indexOf(existing)] = topic;
        updated++;
      } else if (choice === "merge") {
        mergeTickets(existing, topic.tickets);
        updated++;
      } else if (choice === "copy") {
        appData.topics.push({ ...topic, id: newId(), title: topic.title + " (copy)" });
        added++;
      }
      // "skip": do nothing
    }
    return `Imported: ${added} topic(s) added` + (updated ? `, ${updated} updated` : "");
  });
  drawHomePage();
}

// ---------- Import the tickets of a file into the open topic ----------
async function importIntoOpenTopic(topics) {
  // The file has several topics: ask which one
  let source = topics[0];
  if (topics.length > 1) {
    const picked = await askChoice(
      `The file has ${topics.length} topics. Which one should be imported into “${openTopic.title}”?`,
      topics.map((topic, index) => [String(index), topic.title, `${topic.tickets.length} tickets`]),
    );
    if (picked == null) return;
    source = topics[Number(picked)];
  }

  const choice = await askChoice(`Import ${source.tickets.length} tickets from “${source.title}” into “${openTopic.title}”?`, [
    ["merge", "Merge", "Update matching tickets (same Mantis # and Jira key), add new ones"],
    ["replace", "Replace all tickets", "Also takes the file's rate and Mantis / Jira links"],
  ]);
  if (!choice) return;

  changeWithUndo("", () => {
    if (choice === "replace") {
      openTopic.tickets = source.tickets;
      openTopic.rate = source.rate;
      openTopic.mantisBase = source.mantisBase;
      openTopic.jiraEnabled = source.jiraEnabled;
      openTopic.jiraBase = source.jiraBase;
      return `Replaced with ${source.tickets.length} tickets`;
    }
    const result = mergeTickets(openTopic, source.tickets);
    return `Imported: ${result.added} added, ${result.updated} updated`;
  });
  drawTopicPage();
}

// ---------- Merge ----------
// A ticket of the file replaces the topic's ticket with the same id, or with the same
// Mantis # and Jira key (see isSameWork in data/ticket-math.js).
// Other tickets of the file are added at the end.
function mergeTickets(topic, newTickets) {
  let added = 0;
  let updated = 0;
  for (const newTicket of newTickets) {
    const position = topic.tickets.findIndex(
      (ticket) => ticket.id === newTicket.id || isSameWork(ticket, newTicket),
    );
    if (position >= 0) {
      // Keep our id, take everything else from the file
      topic.tickets[position] = { ...newTicket, id: topic.tickets[position].id };
      updated++;
    } else {
      topic.tickets.push(newTicket);
      added++;
    }
  }
  return { added, updated };
}

// ---------- Open the file picker ----------
// where: "home", "topic" or "restore" (see importInto above)
// Called from the "⋯" menus and the backup menu.
function startImport(where) {
  importInto = where;
  byId("importFile").click();
}

// ---------- Read the file you picked ----------

byId("importFile").onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = ""; // so picking the same file again still works
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (importInto === "restore") return await restoreFromFileData(parsed, file.name);
    const topics = topicsFromFile(parsed);
    if (importInto === "home") await importTopics(topics);
    else await importIntoOpenTopic(topics);
  } catch (error) {
    showMessage(`${importInto === "restore" ? "Restore" : "Import"} failed: ${error.message}`);
  }
};
