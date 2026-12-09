// ============================================================
// FILE MEMORY
// Remembers which file on your disk is the auto-save file, even after
// the page is closed. localStorage can only keep text, so we use the
// browser's other storage (IndexedDB), which can keep a file link.
// ============================================================

// Opens the storage box and runs one action on it.
//   mode   = "readonly" or "readwrite"
//   action = a function that gets the box and gives back a request
function useFileMemory(mode, action) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(FILE_MEMORY_NAME, 1);
    // The first time, create the box (called "kv")
    opening.onupgradeneeded = () => opening.result.createObjectStore("kv");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const transaction = opening.result.transaction("kv", mode);
      const request = action(transaction.objectStore("kv"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
    };
  });
}

// The remembered auto-save file (or undefined)
function getRememberedFile() {
  return useFileMemory("readonly", (box) => box.get("backupFile"));
}

function rememberFile(fileHandle) {
  return useFileMemory("readwrite", (box) => box.put(fileHandle, "backupFile"));
}

function forgetFile() {
  return useFileMemory("readwrite", (box) => box.delete("backupFile"));
}
