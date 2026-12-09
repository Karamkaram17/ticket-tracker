// Backups: optional auto-save to a .json file on disk (Chrome / Edge), the
// "last backup" reminder bar, and Export all.

const fb = {
  supported: "showSaveFilePicker" in window,
  handle: null, // FileSystemFileHandle, remembered in IndexedDB
  ok: false, // write permission granted
  error: null,
  timer: null,
};

// Tiny IndexedDB key/value store (localStorage can't hold file handles)
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(IDB_NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("kv");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("kv", mode);
      const req = fn(tx.objectStore("kv"));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    };
  });
}

function lastBackup() {
  try {
    return num(localStorage.getItem(LAST_BACKUP_KEY)) || 0;
  } catch (e) {
    return 0;
  }
}
function markBackup() {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()));
  } catch (e) {}
}

async function initBackup() {
  if (fb.supported) {
    try {
      fb.handle = (await idb("readonly", (s) => s.get("backupFile"))) || null;
      if (fb.handle)
        fb.ok =
          (await fb.handle.queryPermission({ mode: "readwrite" })) ===
          "granted";
    } catch (e) {
      console.warn("Could not restore the auto-save file", e);
    }
  }
  renderBackupBar();
}

async function linkBackupFile() {
  let h;
  try {
    h = await window.showSaveFilePicker({
      suggestedName: "ticket-tracker.json",
      types: [
        { description: "JSON", accept: { "application/json": [".json"] } },
      ],
    });
  } catch (e) {
    if (e.name !== "AbortError") {
      fb.error = e.message;
      renderBackupBar();
    }
    return;
  }
  fb.handle = h;
  fb.ok = true;
  fb.error = null;
  try {
    await idb("readwrite", (s) => s.put(h, "backupFile"));
  } catch (e) {
    fb.error = "the file can't be remembered after a reload";
  }
  await writeBackupFile();
  if (fb.ok) toast(`Auto-saving to ${h.name}`);
}

async function resumeBackup() {
  try {
    fb.ok =
      (await fb.handle.requestPermission({ mode: "readwrite" })) === "granted";
  } catch (e) {
    fb.error = e.message;
  }
  if (fb.ok) await writeBackupFile();
  else renderBackupBar();
}

async function unlinkBackupFile() {
  fb.handle = null;
  fb.ok = false;
  fb.error = null;
  try {
    await idb("readwrite", (s) => s.delete("backupFile"));
  } catch (e) {}
  renderBackupBar();
}

function scheduleFileWrite() {
  if (!fb.handle || !fb.ok) return;
  clearTimeout(fb.timer);
  fb.timer = setTimeout(writeBackupFile, 600);
}

async function writeBackupFile() {
  if (!fb.handle || !fb.ok) return;
  try {
    const w = await fb.handle.createWritable();
    await w.write(JSON.stringify(db, null, 2));
    await w.close();
    fb.error = null;
    markBackup();
  } catch (e) {
    fb.error = e.message;
    if (e.name === "NotAllowedError") fb.ok = false;
  }
  renderBackupBar();
}

function renderBackupBar() {
  const last = lastBackup();
  const when = last ? ago(last) : "never";
  const hasData = db.topics.some((t) => t.tickets.length);
  const stale = hasData && (!last || Date.now() - last > 7 * 86400000);
  const name = fb.handle ? `<b>${esc(fb.handle.name)}</b>` : "";
  const btn = (act, text, primary, title = "") =>
    `<button class="btn btn-sm ${primary ? "btn-primary" : "btn-outline-secondary"}" data-bk="${act}" title="${title}">${text}</button>`;
  let html;
  let warn = !!fb.error;
  if (fb.handle && fb.ok) {
    html = `💾 Auto-saving to ${name} · last written ${when}. ${btn("unlink", "Stop")}`;
  } else if (fb.handle) {
    warn = true;
    html = `Auto-save to ${name} is paused — the browser needs your permission again. ${btn("resume", "Resume", true)} ${btn("unlink", "Stop")}`;
  } else {
    warn = warn || stale;
    html =
      `Last full backup: <b>${when}</b>.` +
      (fb.supported
        ? ` ${btn("link", "Auto-save to a file…", false, "Pick a .json file (e.g. in C:\\tickets) that is rewritten after every change")}`
        : "") +
      ` ${btn("export", "Export all now")}`;
  }
  if (fb.error) html += ` <span>Last write failed: ${esc(fb.error)}</span>`;
  document.querySelectorAll(".backup-bar").forEach((bar) => {
    bar.innerHTML = html;
    bar.classList.toggle("alert-warning", warn);
    bar.classList.toggle("alert-secondary", !warn);
    // On a topic page only show it when something needs attention
    if (bar.classList.contains("topic-bar")) bar.hidden = !warn;
  });
}

function exportAll() {
  downloadJson(db, "ticket-tracker-all");
  markBackup();
  renderBackupBar();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-bk]");
  if (!b) return;
  const act = b.dataset.bk;
  if (act === "link") linkBackupFile();
  else if (act === "resume") resumeBackup();
  else if (act === "unlink") unlinkBackupFile();
  else if (act === "export") exportAll();
});
