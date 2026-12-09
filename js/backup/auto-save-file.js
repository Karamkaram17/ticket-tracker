// ============================================================
// AUTO-SAVE FILE
// Optional: keeps a copy of all data in a .json file on your disk,
// rewritten after every change. Only works in Chrome and Edge.
// ============================================================

const autoSave = {
  isSupported: "showSaveFilePicker" in window, // does this browser allow it?
  file: null, // the linked file
  canWrite: false, // did the browser give us permission to write?
  error: null, // text of the last problem
  timer: null, // waits a moment after a change before writing
  fileChecked: false, // did we look whether the file has newer data? (see backup/restore.js)
};

// ---------- When was the last backup? ----------

// The time of the last backup (0 = never)
function lastBackupTime() {
  try {
    return toNumber(localStorage.getItem(LAST_BACKUP_KEY)) || 0;
  } catch (error) {
    return 0;
  }
}

function rememberBackupTime() {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()));
  } catch (ignored) {}
}

// ---------- Start, link, resume, stop ----------

// When the page opens: find the file we used last time, if any
async function startAutoSave() {
  if (autoSave.isSupported) {
    try {
      autoSave.file = (await getRememberedFile()) || null;
      if (autoSave.file) {
        const permission = await autoSave.file.queryPermission({ mode: "readwrite" });
        autoSave.canWrite = permission === "granted";
        if (!autoSave.canWrite) resumeOnFirstClick();
      }
    } catch (error) {
      console.warn("Could not restore the auto-save file", error);
    }
  }
  drawBackupStatus();
  // Still allowed to use the file: look right away whether it has newer data
  if (autoSave.file && autoSave.canWrite) await checkFileBeforeWriting();
}

// The first time only: offer the file's data when it is newer than this browser's
async function checkFileBeforeWriting() {
  if (autoSave.fileChecked) return;
  autoSave.fileChecked = true;
  await offerNewerFileData();
}

// After a reload, the browser wants your permission again before we may write the file.
// It only lets us ask right after you click something, so the first click anywhere
// on the page asks for it ("Allow editing ticket-tracker.json?").
function resumeOnFirstClick() {
  document.addEventListener(
    "click",
    () => {
      if (autoSave.file && !autoSave.canWrite) resumeAutoSave();
    },
    { once: true, capture: true },
  );
}

// "Auto-save to a file…": you pick a file, and we write to it from now on
async function linkAutoSaveFile() {
  let file;
  try {
    file = await window.showSaveFilePicker({
      suggestedName: "ticket-tracker.json",
      types: [{ description: "JSON", accept: { "application/json": [".json"] } }],
    });
  } catch (error) {
    // AbortError = you closed the file picker: nothing to report
    if (error.name !== "AbortError") {
      showMessage(
        `Auto-save could not start:\n${error.message}\n\n` +
          "Auto-save needs Chrome or Edge, with ticket-tracker.html opened directly in the browser " +
          "(not inside an editor's preview).",
      );
    }
    return;
  }

  autoSave.file = file;
  autoSave.canWrite = true;
  autoSave.error = null;
  autoSave.fileChecked = false; // a file you pick may already hold data: look before writing
  try {
    await rememberFile(file);
  } catch (error) {
    autoSave.error = "the file can't be remembered after a reload";
  }
  // The message comes first: if the file's data is loaded next, its "Undo" message must stay on screen
  showToast(`Auto-saving to ${file.name}`);
  await writeAutoSaveFile();
}

// "Resume": after a reload the browser asks for permission again
async function resumeAutoSave() {
  try {
    const permission = await autoSave.file.requestPermission({ mode: "readwrite" });
    autoSave.canWrite = permission === "granted";
  } catch (error) {
    autoSave.error = error.message;
  }
  if (autoSave.canWrite) {
    showToast(`Auto-saving to ${autoSave.file.name} again`);
    await writeAutoSaveFile();
  } else {
    drawBackupStatus();
  }
}

// "Stop": forget the file
async function stopAutoSave() {
  autoSave.file = null;
  autoSave.canWrite = false;
  autoSave.error = null;
  try {
    await forgetFile();
  } catch (ignored) {}
  drawBackupStatus();
}

// ---------- Writing the file ----------

// Called after every save. Waits 0.6 seconds, so many quick changes give only one write.
function scheduleAutoSave() {
  if (!autoSave.file || !autoSave.canWrite) return;
  clearTimeout(autoSave.timer);
  autoSave.timer = setTimeout(writeAutoSaveFile, 600);
}

async function writeAutoSaveFile() {
  if (!autoSave.file || !autoSave.canWrite) return;
  // Never overwrite newer data in the file without asking (see backup/restore.js)
  await checkFileBeforeWriting();
  try {
    const writer = await autoSave.file.createWritable();
    await writer.write(JSON.stringify(appData, null, 2));
    await writer.close();
    autoSave.error = null;
    rememberBackupTime();
  } catch (error) {
    autoSave.error = error.message;
    if (error.name === "NotAllowedError") autoSave.canWrite = false;
    showToast(`Auto-save failed: ${error.message}`);
  }
  drawBackupStatus();
}
