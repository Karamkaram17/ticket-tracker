// ============================================================
// SEARCH EVERYTHING (Ctrl+K)
// A window that searches every ticket of every topic: title, Mantis #,
// Jira key, topic, tags, status, notes and log notes.
//   Enter            → open the ticket (its topic, with the ticket unfolded)
//   Ctrl+Enter / Log → log time on it straight away
//   ↑ / ↓            → move through the results,  Esc → close
// The timesheet also uses this window to pick a ticket to log time on ("pick" mode:
// every ticket, the most recently logged first).
// ============================================================

const MAX_RESULTS = 30;

const palette = {
  results: [], // [{ topic, ticket }, ...]
  position: 0, // the highlighted result
  mode: "open", // "open" (normal) or "pick" (choose a ticket for the timesheet)
  whenPicked: null, // in "pick" mode: called with the chosen { topic, ticket } or null
};

// The ticket to unfold and show after its topic page opens (see start-app.js)
let ticketToShow = null;

// ---------- Open the window ----------
function openSearchPalette() {
  openPalette("open", "Search all tickets: title, Mantis #, Jira, tag, notes…");
}

// For the timesheet: gives the chosen { topic, ticket }, or null
function pickTicket(placeholder) {
  return new Promise((resolve) => {
    palette.whenPicked = resolve;
    openPalette("pick", placeholder);
  });
}

function openPalette(mode, placeholder) {
  closeMenu(false);
  palette.mode = mode;
  byId("paletteInput").value = "";
  byId("paletteInput").placeholder = placeholder;
  byId("paletteHelp").textContent =
    mode === "pick" ? "↑ ↓ to move · Enter to choose · Esc to close" : "↑ ↓ to move · Enter to open · Ctrl+Enter to log time · Esc to close";
  findResults();
  byId("searchDlg").showModal();
  byId("paletteInput").focus();
}

// ---------- Finding ----------
function findResults() {
  const words = byId("paletteInput").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = [];
  for (const topic of appData.topics) {
    for (const ticket of topic.tickets) {
      let score;
      if (palette.mode === "pick") score = words.length ? matchScore(topic, ticket, words) : 1; // every ticket
      else score = words.length ? matchScore(topic, ticket, words) : recentScore(topic, ticket);
      if (score > 0) found.push({ topic, ticket, score });
    }
  }
  if (palette.mode === "pick") {
    // Picking a ticket to log time on: by last log date, newest first.
    // Tickets without any log come last (the newest created first).
    found.sort(
      (a, b) =>
        endDateOf(b.ticket).localeCompare(endDateOf(a.ticket)) || (b.ticket.created || "").localeCompare(a.ticket.created || ""),
    );
    palette.results = found;
  } else {
    // Best first; when equal, the most recently worked on first
    found.sort((a, b) => b.score - a.score || endDateOf(b.ticket).localeCompare(endDateOf(a.ticket)));
    palette.results = found.slice(0, MAX_RESULTS);
  }
  palette.position = 0;
  drawResults(words.length > 0);
}

// 0 = no match. Higher = better: an exact Mantis # or Jira key beats a word in the title,
// which beats a word somewhere in the notes.
function matchScore(topic, ticket, words) {
  const title = ticket.ticket.toLowerCase();
  const places = [title, ticket.mantis, ticket.jira || "", topic.title, statusLabel(ticket.status), ticket.notes];
  places.push(...(ticket.tags || []), ...ticket.logs.map((log) => log.note));
  const everything = places.join(" ").toLowerCase();
  if (!words.every((word) => everything.includes(word))) return 0;

  const query = words.join(" ");
  let score = 1;
  if (query === ticket.mantis || query === (ticket.jira || "").toLowerCase()) score += 100;
  if (title.includes(query)) score += 50;
  score += words.filter((word) => title.includes(word)).length * 10;
  if (!topic.archived) score += 5;
  if (!isClosed(ticket)) score += 3;
  return score;
}

// With nothing typed: the open tickets of active topics (recent ones come first)
function recentScore(topic, ticket) {
  if (topic.archived || isClosed(ticket)) return 0;
  return 1;
}

// ---------- Drawing ----------
function drawResults(hasQuery) {
  const list = byId("paletteList");
  if (!palette.results.length) {
    list.innerHTML = `<p class="text-body-secondary text-center py-4 mb-0">${hasQuery ? "No ticket matches." : "No tickets."}</p>`;
    return;
  }
  let heading = "";
  if (palette.mode === "pick") heading = `<div class="palette-heading">All tickets, last logged first</div>`;
  else if (!hasQuery) heading = `<div class="palette-heading">Open tickets, most recent first</div>`;
  list.innerHTML = heading + palette.results.map(resultHtml).join("");
  highlightResult();
}

function resultHtml({ topic, ticket }, index) {
  let details = escapeHtml(topic.title);
  if (usesJira(topic) && ticket.jira) details = `${escapeHtml(ticket.jira)} · ` + details;
  if (ticket.mantis) details = `#${escapeHtml(ticket.mantis)} · ` + details;
  if (topic.archived) details += " (archived)";
  const lastLog = endDateOf(ticket);
  details += lastLog ? ` · last log ${formatShortDate(lastLog)}` : " · no time logged yet";
  const logButton =
    palette.mode === "open"
      ? `<button type="button" class="btn btn-sm btn-outline-primary log-btn" data-palette-log title="Log time (Ctrl+Enter)">${icon("clock")}Log</button>`
      : "";
  return `
    <div class="palette-result" role="option" data-index="${index}">
      <span class="status-dot dot-${ticket.status}" title="${statusLabel(ticket.status)}"></span>
      <div class="min-w-0 me-auto">
        <div class="text-truncate fw-medium">${escapeHtml(ticket.ticket)}</div>
        <div class="small text-body-secondary text-truncate">${details} ${tagPillsHtml(ticket.tags)}</div>
      </div>
      ${logButton}
    </div>`;
}

// Marks the highlighted result and keeps it in sight
function highlightResult() {
  byId("paletteList").querySelectorAll(".palette-result").forEach((row, index) => {
    const isOn = index === palette.position;
    row.classList.toggle("active", isOn);
    row.setAttribute("aria-selected", isOn);
    if (isOn) row.scrollIntoView({ block: "nearest" });
  });
}

// ---------- Choosing ----------
// how: "open", "log" or "pick"
function chooseResult(index, how) {
  const result = palette.results[index];
  if (!result) return;
  if (palette.mode === "pick") {
    finishPick(result);
    return;
  }
  byId("searchDlg").close();
  if (how === "log") openLogDialog(result.ticket, null, result.topic);
  else showTicket(result.topic.id, result.ticket.id);
}

function finishPick(result) {
  const resolve = palette.whenPicked;
  palette.whenPicked = null;
  byId("searchDlg").close();
  if (resolve) resolve(result);
}

// Opens a topic page with one ticket unfolded, scrolled into view and flashing
function showTicket(topicId, ticketId) {
  ticketToShow = ticketId;
  if (openTopic && openTopic.id === topicId) showWaitingTicket();
  else openTopicPage(topicId); // start-app.js calls showWaitingTicket() once the page is drawn
}

function showWaitingTicket() {
  const ticketId = ticketToShow;
  ticketToShow = null;
  if (!ticketId || !openTopic) return;
  clearSearchFilterSort();
  tableView.expanded.add(ticketId);
  drawTopicPage();
  const row = rowOfTicket(ticketId);
  if (!row) return;
  row.scrollIntoView({ block: "center" });
  row.classList.add("flash");
}

// ---------- Connect the keys and clicks ----------
byId("paletteInput").addEventListener("input", findResults);

byId("paletteInput").addEventListener("keydown", (event) => {
  const count = palette.results.length;
  if (event.key === "ArrowDown" && count) {
    palette.position = (palette.position + 1) % count;
    highlightResult();
  } else if (event.key === "ArrowUp" && count) {
    palette.position = (palette.position - 1 + count) % count;
    highlightResult();
  } else if (event.key === "Enter") {
    chooseResult(palette.position, event.ctrlKey || event.metaKey ? "log" : "open");
  } else {
    return;
  }
  event.preventDefault();
});

byId("paletteList").addEventListener("click", (event) => {
  const row = event.target.closest(".palette-result");
  if (!row) return;
  const how = event.target.closest("[data-palette-log]") ? "log" : "open";
  chooseResult(Number(row.dataset.index), how);
});

byId("paletteList").addEventListener("mousemove", (event) => {
  const row = event.target.closest(".palette-result");
  if (row && Number(row.dataset.index) !== palette.position) {
    palette.position = Number(row.dataset.index);
    highlightResult();
  }
});

// Closed without choosing (Esc, or a click outside): a waiting timesheet gets "nothing"
byId("searchDlg").addEventListener("close", () => {
  if (palette.whenPicked) finishPick(null);
});

// A click on the dark area around the window closes it
byId("searchDlg").addEventListener("click", (event) => {
  if (event.target === byId("searchDlg")) byId("searchDlg").close();
});

byId("searchBtn").onclick = openSearchPalette;
