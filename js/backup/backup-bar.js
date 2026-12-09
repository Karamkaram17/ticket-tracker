// ============================================================
// BACKUP BAR
// The bar that says when the last backup was, with its buttons.
// It turns yellow when something needs your attention.
// Also: "Export all" (download every topic in one file).
// ============================================================

const ONE_DAY = 86400000; // in milliseconds

function drawBackupBar() {
  const lastTime = lastBackupTime();
  const when = lastTime ? timeAgo(lastTime) : "never";
  const hasTickets = appData.topics.some((topic) => topic.tickets.length);
  const isOld = hasTickets && (!lastTime || Date.now() - lastTime > 7 * ONE_DAY);
  const fileName = autoSave.file ? `<b>${escapeHtml(autoSave.file.name)}</b>` : "";

  let html;
  let needsAttention = !!autoSave.error;

  if (autoSave.file && autoSave.canWrite) {
    // Auto-save is working
    html = `💾 Auto-saving to ${fileName} · last written ${when}. ${backupButton("unlink", "Stop")}`;
  } else if (autoSave.file) {
    // Auto-save is linked, but the browser wants permission again
    needsAttention = true;
    html =
      `Auto-save to ${fileName} is paused — the browser needs your permission again. ` +
      `${backupButton("resume", "Resume", true)} ${backupButton("unlink", "Stop")}`;
  } else {
    // No auto-save: remind about backups
    needsAttention = needsAttention || isOld;
    html = `Last full backup: <b>${when}</b>.`;
    if (autoSave.isSupported) {
      html += ` ${backupButton("link", "Auto-save to a file…", false, "Pick a .json file (e.g. in C:\\tickets) that is rewritten after every change")}`;
    }
    html += ` ${backupButton("export", "Export all now")}`;
  }

  if (autoSave.error) html += ` <span>Last write failed: ${escapeHtml(autoSave.error)}</span>`;

  // There is one bar on each page
  document.querySelectorAll(".backup-bar").forEach((bar) => {
    bar.innerHTML = html;
    bar.classList.toggle("alert-warning", needsAttention);
    bar.classList.toggle("alert-secondary", !needsAttention);
    // On a topic page, the bar is only shown when something needs attention
    if (bar.classList.contains("topic-bar")) bar.hidden = !needsAttention;
  });
}

// A button inside the bar. "action" says what it does (see the click handler below).
function backupButton(action, text, isMain = false, tooltip = "") {
  const colour = isMain ? "btn-primary" : "btn-outline-secondary";
  return `<button class="btn btn-sm ${colour}" data-bk="${action}" title="${tooltip}">${text}</button>`;
}

// Downloads every topic in one file
function exportEverything() {
  downloadJson(appData, "ticket-tracker-all");
  rememberBackupTime();
  drawBackupBar();
}

// ---------- Connect the buttons (in the bars and in the red save-error bar) ----------
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-bk]");
  if (!button) return;
  const action = button.dataset.bk;
  if (action === "link") linkAutoSaveFile();
  else if (action === "resume") resumeAutoSave();
  else if (action === "unlink") stopAutoSave();
  else if (action === "export") exportEverything();
});
