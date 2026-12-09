// ============================================================
// BACKUP STATUS
// The small button in the top bar that says how safe your data is:
//   "Auto-saved · 2 min ago"   everything is fine (grey)
//   "Backup: 9 days ago"       time to make a backup (yellow)
// Click it for the backup choices.
// Also: "Export all" (download every topic in one file).
// ============================================================

const ONE_DAY = 86400000; // in milliseconds

// Works out what to tell you: { text, details, needsAttention }
function backupSituation() {
  const lastTime = lastBackupTime();
  const when = lastTime ? timeAgo(lastTime) : "never";
  const fileName = autoSave.file ? escapeHtml(autoSave.file.name) : "";
  const hasTickets = appData.topics.some((topic) => topic.tickets.length);
  const isOld = hasTickets && (!lastTime || Date.now() - lastTime > 7 * ONE_DAY);

  let situation;
  if (autoSave.file && autoSave.canWrite) {
    situation = {
      text: `Auto-saved · ${when}`,
      details: `Auto-saving to <b>${fileName}</b> after every change · last written ${when}.`,
      needsAttention: false,
    };
  } else if (autoSave.file) {
    situation = {
      text: "Auto-save paused",
      details:
        `Auto-save to <b>${fileName}</b> is paused — the browser needs your permission again ` +
        `(it asks after each reload). Click <b>Resume</b>, or just click anywhere on the page.`,
      needsAttention: true,
    };
  } else {
    situation = {
      text: `Backup: ${when}`,
      details:
        `Your data is kept in this browser. Last full backup: <b>${when}</b>.<br />` +
        `Tip: an auto-save file is rewritten after every change.`,
      needsAttention: isOld,
    };
  }

  if (autoSave.error) {
    situation.details += `<br /><span class="text-danger">Last write failed: ${escapeHtml(autoSave.error)}</span>`;
    situation.needsAttention = true;
  }
  return situation;
}

function drawBackupStatus() {
  const situation = backupSituation();
  const button = byId("backupStatus");
  button.classList.toggle("needs-attention", situation.needsAttention);
  button.innerHTML = `${icon(situation.needsAttention ? "alert" : "save")}<span>${situation.text}</span>`;
  button.title = situation.needsAttention ? "Your data needs a backup — click for options" : "Backup options";
}

function openBackupMenu(button) {
  const situation = backupSituation();
  const items = [{ note: situation.details }, "divider"];
  if (autoSave.file && !autoSave.canWrite) {
    items.push({ label: "Resume auto-save", icon: "check", action: resumeAutoSave });
  }
  if (autoSave.file && autoSave.canWrite) {
    items.push({ label: "Save to the file now", icon: "save", action: writeAutoSaveFile });
  }
  if (autoSave.file) {
    items.push({ label: "Stop auto-save", icon: "x", action: stopAutoSave });
  } else if (autoSave.isSupported) {
    items.push({ label: "Auto-save to a file…", icon: "save", action: linkAutoSaveFile });
  } else {
    items.push({ note: "Auto-save to a file needs Chrome or Edge." });
  }
  items.push({ label: "Export all now", icon: "download", hint: ".json", action: exportEverything });
  items.push("divider");
  if (autoSave.file) {
    items.push({ label: "Restore from the auto-save file", icon: "unarchive", action: restoreFromAutoSaveFile });
  }
  items.push({ label: "Restore everything from a file…", icon: "upload", hint: ".json", action: startRestoreFromFile });
  openMenu(button, items);
}

// Downloads every topic in one file
function exportEverything() {
  downloadJson(appData, "ticket-tracker-all");
  rememberBackupTime();
  drawBackupStatus();
}

// ---------- Connect the buttons ----------
byId("backupStatus").addEventListener("click", (event) => openBackupMenu(event.currentTarget));

// "Export all now" in the red save-error bar
document.addEventListener("click", (event) => {
  if (event.target.closest('[data-bk="export"]')) exportEverything();
});
