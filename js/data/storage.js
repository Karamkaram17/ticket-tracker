// ============================================================
// STORAGE
// Reads and saves all data in this browser (localStorage).
// ============================================================

// Reads the saved data. Gives empty data when there is nothing saved yet.
function loadData() {
  let savedText = null;
  try {
    savedText = localStorage.getItem(STORAGE_KEY);
    if (savedText) return cleanAllData(JSON.parse(savedText));
  } catch (error) {
    console.warn("Could not read saved data", error);
    loadProblem = error;
    // Keep the unreadable data aside, so the next save can't wipe it
    if (savedText) {
      try {
        localStorage.setItem(STORAGE_KEY + "-unreadable", savedText);
      } catch (ignored) {}
    }
  }
  return { topics: [] };
}

// Saves all data. Call this after every change.
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    if (!loadProblem) showSaveError(null);
  } catch (error) {
    console.warn("Could not save", error);
    showSaveError(`Could not save in this browser (${error.message}). Export now so you don't lose your changes.`);
  }
  // Also write the auto-save file on disk, if one is linked
  scheduleAutoSave();
}

// Shows (or hides, with null) the red bar at the top of the page
function showSaveError(message) {
  byId("saveError").hidden = !message;
  byId("saveErrorMsg").textContent = message || "";
}
