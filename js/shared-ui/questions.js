// ============================================================
// QUESTIONS
// Pop-up windows that wait for your answer:
// form dialogs, questions with buttons, "are you sure?", messages.
// ============================================================

// ---------- Form dialogs (topic, ticket, log) ----------
// Opens a form dialog and puts the cursor in firstField.
// Gives true when you press Save (and the form is filled in correctly),
// false when you press Cancel or Esc.
function openFormDialog(dialog, firstField) {
  closeMenu(false);
  dialog.returnValue = "";
  dialog.showModal();
  if (firstField) {
    firstField.focus();
    if (firstField.select) firstField.select();
  }
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "save"), { once: true });
  });
}

// ---------- Question with buttons ----------
// Shows a question with one button per choice, plus Cancel.
// Each choice is [value, label, hint]; hint is an optional small text under the label.
// Gives the value of the chosen button, or null for Cancel / Esc.
function askChoice(question, choices, { withCancel = true } = {}) {
  closeMenu(false);
  const dialog = byId("dlg");
  const cancelButton = withCancel ? `<button value="" class="btn btn-link">Cancel</button>` : "";
  byId("dlgMsg").textContent = question;
  byId("dlgBtns").innerHTML = choices.map(choiceButtonHtml).join("") + cancelButton;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue || null), { once: true });
  });
}

// The first choice is blue (the main one), the others are grey
function choiceButtonHtml([value, label, hint], position) {
  const colour = position === 0 ? "btn-primary" : "btn-outline-secondary";
  const hintHtml = hint ? `<small class="d-block opacity-75">${escapeHtml(hint)}</small>` : "";
  return `
    <button value="${escapeHtml(value)}" class="btn ${colour} text-start">
      ${escapeHtml(label)}${hintHtml}
    </button>`;
}

// ---------- "Are you sure?" before deleting ----------
// A red Delete button, and Cancel has the focus so a stray Enter doesn't delete.
// Gives true when you press Delete.
async function askToDelete(question, deleteLabel) {
  const answer = askChoice(question, [["delete", deleteLabel]]);
  const buttons = byId("dlgBtns");
  buttons.querySelector('[value="delete"]').className = "btn btn-danger text-start";
  buttons.querySelector('[value=""]').focus();
  return !!(await answer);
}

// ---------- A message with an OK button ----------
async function showMessage(message) {
  await askChoice(message, [["ok", "OK"]], { withCancel: false });
}

// ---------- Connect the Cancel buttons of the form dialogs ----------
document.querySelectorAll("dialog [data-close]").forEach((button) => {
  button.onclick = () => button.closest("dialog").close("");
});
