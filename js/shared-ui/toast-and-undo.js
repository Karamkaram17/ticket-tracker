// ============================================================
// TOAST AND UNDO
// The little message at the bottom of the screen ("toast"),
// with an "Undo" button after a change.
// ============================================================

let toastTimer = null; // hides the toast after a few seconds
let undoAction = null; // what the Undo button does (null = nothing to undo)

// Shows a message. When onUndo is given, an Undo button is shown too.
function showToast(message, onUndo) {
  byId("toastMsg").textContent = message;
  undoAction = onUndo || null;
  byId("toastUndo").hidden = !undoAction;
  byId("toast").hidden = false;

  // Messages with Undo stay longer (8 seconds), others 2.5 seconds
  clearTimeout(toastTimer);
  const showFor = onUndo ? 8000 : 2500;
  toastTimer = setTimeout(() => {
    byId("toast").hidden = true;
    undoAction = null;
  }, showFor);
}

function undoLastChange() {
  const action = undoAction;
  undoAction = null;
  byId("toast").hidden = true;
  if (action) action();
}

// Makes a change to the data, saves it, and shows a message with an Undo button.
//   message = text of the message
//   change  = a function that changes appData. It may give back a better message.
function changeWithUndo(message, change) {
  const dataBefore = JSON.stringify(appData);
  const resultMessage = change() || message;
  saveData();

  showToast(resultMessage, () => {
    appData = cleanAllData(JSON.parse(dataBefore));
    saveData();
    showCurrentPage(false);
    showToast("Undone");
  });
}

// True when you are typing in a box (then Ctrl+Z should undo your typing instead)
function isTypingIn(element) {
  return !!element.closest("input, textarea, select, [contenteditable=true]");
}

// ---------- Connect the Undo button and Ctrl+Z ----------
byId("toastUndo").onclick = undoLastChange;

document.addEventListener("keydown", (event) => {
  const pressedCtrlZ = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z";
  if (undoAction && pressedCtrlZ && !isTypingIn(event.target)) {
    event.preventDefault();
    undoLastChange();
  }
});
