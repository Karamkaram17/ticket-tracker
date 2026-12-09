// Import from a JSON file (full export, auto-save file or single topic export).
// One hidden file input is shared by the home page and the topic page.

let importMode = "home";

$("importAllBtn").onclick = () => {
  importMode = "home";
  $("importFile").click();
};
$("importBtn").onclick = () => {
  importMode = "topic";
  $("importFile").click();
};

$("importFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const topics = topicsFromFile(JSON.parse(await file.text()));
    if (importMode === "home") await importTopics(topics);
    else await importIntoTopic(topics);
  } catch (err) {
    alert("Import failed: " + err.message);
  }
};

// Same ticket = same id, or same Mantis number
function mergeTickets(target, tickets) {
  let added = 0;
  let updated = 0;
  tickets.forEach((src) => {
    const i = target.tickets.findIndex(
      (t) => t.id === src.id || (src.mantis && t.mantis === src.mantis),
    );
    if (i >= 0) {
      target.tickets[i] = { ...src, id: target.tickets[i].id };
      updated++;
    } else {
      target.tickets.push(src);
      added++;
    }
  });
  return { added, updated };
}

async function importTopics(topics) {
  const n = topics.reduce((a, t) => a + t.tickets.length, 0);
  const existing = new Map(db.topics.map((t) => [t.id, t]));
  const clash = topics.filter((t) => existing.has(t.id));
  const mode = clash.length
    ? await choose(
        `The file has ${topics.length} topic(s) with ${n} tickets.\n` +
          `${clash.length} already exist here: ${clash.map((t) => `“${t.title}”`).join(", ")}.\n` +
          `What should happen to those?`,
        [
          [
            "merge",
            "Merge tickets",
            "Update matching tickets (same id or Mantis #), add new ones",
          ],
          ["replace", "Replace them", "Use the file's version"],
          ["copy", "Import as copies", "Keep both versions"],
          ["skip", "Skip them", "Only add the new topics"],
        ],
      )
    : await choose(`Add ${topics.length} topic(s) with ${n} tickets?`, [
        ["add", "Add"],
      ]);
  if (!mode) return;

  withUndo("", () => {
    let added = 0;
    let merged = 0;
    topics.forEach((t) => {
      const cur = existing.get(t.id);
      if (!cur) {
        db.topics.push(t);
        added++;
      } else if (mode === "replace") {
        db.topics[db.topics.indexOf(cur)] = t;
        merged++;
      } else if (mode === "merge") {
        mergeTickets(cur, t.tickets);
        merged++;
      } else if (mode === "copy") {
        db.topics.push({ ...t, id: uid(), title: t.title + " (copy)" });
        added++;
      }
    });
    return (
      `Imported: ${added} topic(s) added` +
      (merged ? `, ${merged} updated` : "")
    );
  });
  renderHome();
}

async function importIntoTopic(topics) {
  let src = topics[0];
  if (topics.length > 1) {
    const pick = await choose(
      `The file has ${topics.length} topics. Which one should be imported into “${state.title}”?`,
      topics.map((t, i) => [String(i), t.title, `${t.tickets.length} tickets`]),
    );
    if (pick == null) return;
    src = topics[+pick];
  }
  const mode = await choose(
    `Import ${src.tickets.length} tickets from “${src.title}” into “${state.title}”?`,
    [
      [
        "merge",
        "Merge",
        "Update matching tickets (same id or Mantis #), add new ones",
      ],
      [
        "replace",
        "Replace all tickets",
        "Also takes the file's rate and Mantis URL",
      ],
    ],
  );
  if (!mode) return;

  withUndo("", () => {
    if (mode === "replace") {
      state.tickets = src.tickets;
      state.rate = src.rate;
      state.mantisBase = src.mantisBase;
      return `Replaced with ${src.tickets.length} tickets`;
    }
    const r = mergeTickets(state, src.tickets);
    return `Imported: ${r.added} added, ${r.updated} updated`;
  });
  render();
}
