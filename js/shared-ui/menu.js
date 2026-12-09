// ============================================================
// MENUS
// A small list of choices that opens next to a button
// (the "⋯" buttons, the status labels, the backup button).
//
// openMenu(button, items) — each item is one of:
//   { label, icon, action }         a choice; action runs when you pick it
//       optional: danger (red), disabled, checked (✓), hint (small grey text),
//                 status (a coloured dot for that status id)
//   "divider"                       a thin line
//   { note: "text" }                grey text that can't be clicked
//
// Keyboard: ↑ / ↓ to move, Enter to pick, Esc to close.
// ============================================================

let openMenuElement = null; // the menu that is open (only one at a time)
let openMenuButton = null; // the button that opened it

function openMenu(button, items) {
  // Clicking the same button again closes its menu
  const wasOpenHere = openMenuButton === button;
  closeMenu(false);
  if (wasOpenHere) return;

  const menu = document.createElement("div");
  menu.className = "dropdown-menu show app-menu";
  menu.setAttribute("role", "menu");
  menu.innerHTML = items.map(menuItemHtml).join("");
  document.body.appendChild(menu);
  placeMenuNextTo(button, menu);

  menu.addEventListener("click", (event) => {
    const choice = event.target.closest("[data-menu-index]");
    if (!choice || choice.disabled) return;
    const item = items[Number(choice.dataset.menuIndex)];
    closeMenu(true);
    item.action();
  });
  menu.addEventListener("keydown", onMenuKey);

  openMenuElement = menu;
  openMenuButton = button;
  button.setAttribute("aria-expanded", "true");
  focusMenuItem(0);
}

// returnFocus: put the keyboard focus back on the button that opened the menu
function closeMenu(returnFocus = false) {
  if (!openMenuElement) return;
  openMenuElement.remove();
  openMenuButton.setAttribute("aria-expanded", "false");
  if (returnFocus && document.body.contains(openMenuButton)) openMenuButton.focus();
  openMenuElement = null;
  openMenuButton = null;
}

function menuItemHtml(item, index) {
  if (item === "divider") return `<hr class="dropdown-divider" />`;
  if (item.note) return `<div class="dropdown-item-text small text-body-secondary menu-note">${item.note}</div>`;

  const colour = item.danger ? "text-danger" : "";
  const before = item.status ? `<span class="status-dot dot-${item.status}"></span>` : item.icon ? icon(item.icon) : `<span class="icon"></span>`;
  const hint = item.hint ? `<small class="text-body-secondary ms-3">${escapeHtml(item.hint)}</small>` : "";
  const tick = item.checked ? icon("check") : "";
  return `
    <button type="button" class="dropdown-item ${colour}" role="menuitem" data-menu-index="${index}" ${item.disabled ? "disabled" : ""}>
      ${before}<span class="flex-grow-1">${escapeHtml(item.label)}</span>${hint}${tick}
    </button>`;
}

// Under the button, lined up with its left edge
// (or its right edge when there is no room on the right).
// Above the button when there is no room below.
function placeMenuNextTo(button, menu) {
  const box = button.getBoundingClientRect();
  const gap = 4;
  const fitsOnTheRight = box.left + menu.offsetWidth <= window.innerWidth - 8;
  let left = fitsOnTheRight ? box.left : box.right - menu.offsetWidth;
  left = Math.max(8, left);
  let top = box.bottom + gap;
  if (top + menu.offsetHeight > window.innerHeight - 8) top = Math.max(8, box.top - menu.offsetHeight - gap);
  menu.style.left = left + "px";
  menu.style.top = top + "px";
}

// ---------- Keyboard ----------
function menuChoices() {
  return [...openMenuElement.querySelectorAll("[data-menu-index]:not(:disabled)")];
}

function focusMenuItem(position) {
  const choices = menuChoices();
  if (!choices.length) return;
  const wrapped = (position + choices.length) % choices.length; // past the end → back to the start
  choices[wrapped].focus();
}

function onMenuKey(event) {
  const choices = menuChoices();
  const current = choices.indexOf(document.activeElement);
  if (event.key === "ArrowDown") focusMenuItem(current + 1);
  else if (event.key === "ArrowUp") focusMenuItem(current - 1);
  else if (event.key === "Home") focusMenuItem(0);
  else if (event.key === "End") focusMenuItem(choices.length - 1);
  else if (event.key === "Escape") closeMenu(true);
  else if (event.key === "Tab") closeMenu(false);
  else return;
  event.preventDefault();
}

// ---------- Close the menu when you click elsewhere, scroll or resize ----------
document.addEventListener("mousedown", (event) => {
  if (!openMenuElement) return;
  if (openMenuElement.contains(event.target) || openMenuButton.contains(event.target)) return;
  closeMenu(false);
});
window.addEventListener("resize", () => closeMenu(false));
window.addEventListener(
  "scroll",
  (event) => {
    if (openMenuElement && !openMenuElement.contains(event.target)) closeMenu(false);
  },
  true,
);
