// ============================================================
// THEME BUTTON
// The ☾ / ☀ button in the top bar. Your choice is remembered in this browser.
// ============================================================

function isDarkTheme() {
  return document.documentElement.dataset.bsTheme === "dark";
}

// The button shows the theme you can switch TO
function paintThemeButtons() {
  const goingTo = isDarkTheme() ? "light" : "dark";
  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.innerHTML = icon(goingTo === "light" ? "sun" : "moon");
    button.title = `Switch to the ${goingTo} theme`;
    button.setAttribute("aria-label", button.title);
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
