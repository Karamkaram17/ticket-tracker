// ============================================================
// RECYCLE BIN WINDOW
// Home page → ⋯ → Recycle bin: everything you deleted, newest first.
// Restore puts it back; "Delete for good" really removes it.
// (The data side is in data/recycle-bin.js.)
// ============================================================

function openBinDialog() {
  closeMenu(false);
  drawBin();
  byId("binDlg").showModal();
}

function drawBin() {
  const entries = appData.trash;
  byId("binCount").textContent = entries.length ? `${entries.length} item${entries.length === 1 ? "" : "s"}` : "";
  byId("binEmpty").disabled = !entries.length;
  byId("binList").innerHTML = entries.length
    ? entries.map(binEntryHtml).join("")
    : `<p class="text-body-secondary text-center py-4 mb-0">The recycle bin is empty.</p>`;
}

// One deleted thing: what it was, where it came from, when it was deleted, and its buttons
function binEntryHtml(entry) {
  const when = `deleted ${timeAgo(entry.deletedAt)}`;
  let title;
  let details;
  if (entry.kind === "topic") {
    const count = entry.item.tickets.length;
    title = `${icon("archive")} ${escapeHtml(entry.item.title)}`;
    details = `Topic with ${count} ticket${count === 1 ? "" : "s"} · ${when}`;
  } else {
    const ticket = entry.item;
    const number = ticket.mantis ? `#${escapeHtml(ticket.mantis)} · ` : "";
    title = `<span class="status-dot dot-${ticket.status}" title="${statusLabel(ticket.status)}"></span> ${escapeHtml(ticket.ticket)}`;
    details = `${number}from “${escapeHtml(entry.fromTopicTitle)}” · ${formatNumber(loggedOf(ticket))} MD logged · ${when}`;
  }
  return `
    <div class="bin-entry" data-entry="${entry.id}">
      <div class="min-w-0 me-auto">
        <div class="text-truncate">${title}</div>
        <div class="small text-body-secondary">${details}</div>
      </div>
      <button type="button" class="btn btn-sm btn-outline-primary" data-bin-act="restore">${icon("unarchive")}Restore</button>
      <button type="button" class="icon-btn danger" data-bin-act="forget" title="Delete for good" aria-label="Delete for good">${icon("trash")}</button>
    </div>`;
}

// ---------- Restore ----------
async function restoreFromBin(entry) {
  if (entry.kind === "topic") {
    changeWithUndo("", () => {
      restoreTopic(entry);
      return `Restored the topic “${entry.item.title}”`;
    });
    return;
  }

  // A ticket goes back to its topic. If that topic is gone, you choose one.
  let topic = homeTopicOf(entry);
  if (!topic) {
    if (!appData.topics.length) return showMessage("Create a topic first: the ticket's topic doesn't exist any more.");
    const topicId = await askChoice(
      `“${entry.item.ticket}” came from “${entry.fromTopicTitle}”, which doesn't exist any more. Put it back in which topic?`,
      appData.topics.map((t) => [t.id, t.title, `${t.tickets.length} tickets`]),
    );
    if (!topicId) return;
    topic = appData.topics.find((t) => t.id === topicId);
  }
  changeWithUndo("", () => {
    restoreTicketInto(entry, topic);
    return `Restored “${entry.item.ticket}” in “${topic.title}”`;
  });
}

// ---------- Delete for good ----------
async function forgetFromBin(entry) {
  const name = entry.kind === "topic" ? entry.item.title : entry.item.ticket;
  if (!(await askToDelete(`Delete “${name}” for good?\n\nIt can't be restored afterwards.`, "Delete for good"))) return;
  changeWithUndo("", () => {
    removeFromBin(entry);
    return `Deleted “${name}” for good`;
  });
}

async function emptyBin() {
  const count = appData.trash.length;
  if (!count) return;
  const question = `Empty the recycle bin?\n\nThe ${count} item${count === 1 ? "" : "s"} in it will be deleted for good.`;
  if (!(await askToDelete(question, "Empty the bin"))) return;
  changeWithUndo("", () => {
    appData.trash = [];
    return "Emptied the recycle bin";
  });
}

// After an action: draw the page and the bin again, and show the bin (a question may have hidden it)
async function afterBinAction(action) {
  byId("binDlg").close();
  await action();
  redrawPage();
  openBinDialog();
}

// ---------- Connect the buttons ----------
byId("binList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-bin-act]");
  if (!button) return;
  const entry = appData.trash.find((e) => e.id === button.closest("[data-entry]").dataset.entry);
  if (!entry) return;
  if (button.dataset.binAct === "restore") afterBinAction(() => restoreFromBin(entry));
  else afterBinAction(() => forgetFromBin(entry));
});
byId("binEmpty").onclick = () => afterBinAction(emptyBin);
