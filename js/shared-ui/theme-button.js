// ============================================================
// THEME BUTTON
// The "☾ Dark" / "☀ Light" buttons. Your choice is remembered in this browser.
// ============================================================

function isDarkTheme() {
  return document.documentElement.dataset.bsTheme === "dark";
}

// The button shows the theme you can switch TO
function paintThemeButtons() {
  const text = isDarkTheme() ? "☀ Light" : "☾ Dark";
  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.textContent = text;
  });
}

function switchTheme() {
  const newTheme = isDarkTheme() ? "light" : "dark";
  document.documentElement.dataset.bsTheme = newTheme;
  try {
    localStorage.setItem(THEME_KEY, newTheme);
  } catch (ignored) {}
  paintThemeButtons();
}

// ---------- Connect the buttons ----------
document.querySelectorAll(".theme-toggle").forEach((button) => {
  button.addEventListener("click", switchTheme);
});
paintThemeButtons();
