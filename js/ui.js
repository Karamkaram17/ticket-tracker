// Shared UI pieces: theme toggle, summary cards, toast + undo, choice dialog

// ---------- theme (light / dark), remembered in this browser ----------
function paintThemeButtons() {
  const dark = document.documentElement.dataset.bsTheme === "dark";
  document.querySelectorAll(".theme-toggle").forEach((b) => {
    b.textContent = dark ? "☀ Light" : "☾ Dark";
  });
}
document.querySelectorAll(".theme-toggle").forEach((b) =>
  b.addEventListener("click", () => {
    const root = document.documentElement;
    const next = root.dataset.bsTheme === "dark" ? "light" : "dark";
    root.dataset.bsTheme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    paintThemeButtons();
  }),
);
paintThemeButtons();

// ---------- summary card ----------
function statCard(label, value, sub, { hl = false, valueCls = "" } = {}) {
  return `
    <div class="card stat ${hl ? "border-primary bg-primary-subtle" : ""}">
      <div class="card-body">
        <div class="stat-label">${label}</div>
        <div class="stat-value ${valueCls}">${value}</div>
        <div class="stat-sub">${sub}</div>
      </div>
    </div>`;
}

// ---------- toast + undo ----------
let toastTimer = null;
let undoFn = null;

function toast(msg, onUndo) {
  $("toastMsg").textContent = msg;
  undoFn = onUndo || null;
  $("toastUndo").hidden = !undoFn;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => {
      $("toast").hidden = true;
      undoFn = null;
    },
    onUndo ? 8000 : 2500,
  );
}

function runUndo() {
  const f = undoFn;
  undoFn = null;
  $("toast").hidden = true;
  if (f) f();
}
$("toastUndo").onclick = runUndo;
document.addEventListener("keydown", (e) => {
  if (
    undoFn &&
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === "z" &&
    !e.target.closest("input, textarea, select, [contenteditable=true]")
  ) {
    e.preventDefault();
    runUndo();
  }
});

// Runs fn (a change to db), saves, and offers to undo it. fn may return the toast text.
function withUndo(label, fn) {
  const snap = JSON.stringify(db);
  const msg = fn() || label;
  save();
  toast(msg, () => {
    db = normalizeDb(JSON.parse(snap));
    save();
    route(false);
    toast("Undone");
  });
}

// ---------- form dialogs (ticket, log): resolve true on Save (the form is valid), false on Cancel / Esc ----------
function openForm(dlg, focusEl) {
  dlg.returnValue = "";
  dlg.showModal();
  if (focusEl) focusEl.focus();
  return new Promise((resolve) =>
    dlg.addEventListener("close", () => resolve(dlg.returnValue === "save"), {
      once: true,
    }),
  );
}
document.querySelectorAll("dialog [data-close]").forEach((b) => {
  b.onclick = () => b.closest("dialog").close("");
});

// ---------- choice dialog: options are [value, label, hint?]; resolves to the value or null ----------
function choose(message, options) {
  const dlg = $("dlg");
  $("dlgMsg").textContent = message;
  $("dlgBtns").innerHTML =
    options
      .map(
        ([value, label, hint], i) => `
          <button value="${esc(value)}" class="btn ${i === 0 ? "btn-primary" : "btn-outline-secondary"} text-start">
            ${esc(label)}${hint ? `<small class="d-block opacity-75">${esc(hint)}</small>` : ""}
          </button>`,
      )
      .join("") + `<button value="" class="btn btn-link">Cancel</button>`;
  dlg.returnValue = "";
  dlg.showModal();
  return new Promise((resolve) =>
    dlg.addEventListener("close", () => resolve(dlg.returnValue || null), {
      once: true,
    }),
  );
}
