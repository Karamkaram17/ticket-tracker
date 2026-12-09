// ============================================================
// RESTORE
// Bringing back all your data from the auto-save file or another file.
//
//   - Before auto-save writes the file for the first time after the page
//     opens, it looks inside: when the file holds NEWER data than this
//     browser (saved from another computer, or the browser's data was
//     wiped), you choose which one to keep, instead of losing the file's.
//   - Backup menu → "Restore from the auto-save file"
//   - Backup menu → "Restore everything from a file…" (an export or an auto-save file)
// Restoring replaces everything, and can be undone.
// ============================================================

// "4 topics, 20 tickets"
function dataSummary(data) {
  const ticketCount = data.topics.reduce((sum, topic) => sum + topic.tickets.length, 0);
  return `${data.topics.length} topic${data.topics.length === 1 ? "" : "s"}, ${ticketCount} ticket${ticketCount === 1 ? "" : "s"}`;
}

// "Wed 09 Dec 2026 at 18:30", or "unknown" for old files without a save time
function savedAtText(timestamp) {
  if (!timestamp) return "unknown";
  const date = new Date(timestamp);
  return `${formatLongDate(dateToText(date))} at ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

// Replaces all data (with Undo) and draws the page again
function replaceAllData(newData, message) {
  changeWithUndo(message, () => {
    appData = newData;
  });
  redrawPage();
}

// Asks before replacing everything with "newData" (where = "the file x.json")
async function askToRestore(newData, where) {
  const question =
    `Replace ALL your data with ${where}?\n\n` +
    `In the file: ${dataSummary(newData)}, saved ${savedAtText(newData.savedAt)}\n` +
    `In this browser now: ${dataSummary(appData)}, saved ${savedAtText(appData.savedAt)}\n\n` +
    `You can undo this right after.`;
  const answer = await askChoice(question, [["replace", "Replace everything", "with the data of the file"]]);
  if (answer === "replace") replaceAllData(newData, `Restored ${dataSummary(newData)} from ${where}`);
}

// ---------- The auto-save file ----------

// The data inside the auto-save file, cleaned. null when it is empty or unreadable.
async function readAutoSaveFile() {
  try {
    const text = await (await autoSave.file.getFile()).text();
    if (!text.trim()) return null;
    return cleanAllData(JSON.parse(text));
  } catch (error) {
    console.warn("Could not read the auto-save file", error);
    return null;
  }
}

// Called once, before the first write: is the file newer than this browser?
async function offerNewerFileData() {
  const fileData = await readAutoSaveFile();
  if (!fileData || !fileData.topics.length) return;
  const browserIsEmpty = !appData.topics.length;
  const fileIsNewer = fileData.savedAt > appData.savedAt;
  if (!fileIsNewer && !browserIsEmpty) return;

  const reason = browserIsEmpty ? "This browser has no data, but the auto-save file has." : "The auto-save file has newer data than this browser.";
  const answer = await askChoice(
    `${reason}\n\n` +
      `File ${autoSave.file.name}: ${dataSummary(fileData)}, saved ${savedAtText(fileData.savedAt)}\n` +
      `This browser: ${dataSummary(appData)}, saved ${savedAtText(appData.savedAt)}`,
    [
      ["file", "Load the file's data", "Replaces what this browser has (you can undo)"],
      ["browser", "Keep this browser's data", "The file will be overwritten with it"],
    ],
    { withCancel: false },
  );
  if (answer === "file") replaceAllData(fileData, `Loaded the data of ${autoSave.file.name}`);
}

// Backup menu → "Restore from the auto-save file"
async function restoreFromAutoSaveFile() {
  if (!autoSave.canWrite) await resumeAutoSave(); // asks the browser for permission first
  if (!autoSave.canWrite) return;
  const fileData = await readAutoSaveFile();
  if (!fileData) return showMessage(`The auto-save file ${autoSave.file.name} is empty or can't be read.`);
  await askToRestore(fileData, `the auto-save file ${autoSave.file.name}`);
}

// ---------- Any file (an export, or an auto-save file) ----------

// Backup menu → "Restore everything from a file…" (the file picker is in import-export/import-file.js)
function startRestoreFromFile() {
  startImport("restore");
}

// Called with the contents of the picked file
async function restoreFromFileData(parsed, fileName) {
  if (!parsed || !Array.isArray(parsed.topics)) {
    return showMessage(
      `${fileName} is not a full backup (it has no list of topics).\n\nTo add a single topic, use Import instead.`,
    );
  }
  await askToRestore(cleanAllData(parsed), `the file ${fileName}`);
}
