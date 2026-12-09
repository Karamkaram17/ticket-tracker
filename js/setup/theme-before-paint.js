// ============================================================
// THEME BEFORE PAINT
// This file runs first, before the page is drawn, so the page
// never flashes in the wrong colours.
// It uses the theme you picked last time, or else your computer's
// own light / dark setting.
// ============================================================

(function () {
  let theme = null;

  try {
    // Same name as THEME_KEY in settings.js (that file is not loaded yet)
    theme = localStorage.getItem("z-ticket-tracker-theme");
  } catch (error) {
    // The browser blocks storage: we just use the computer's setting
  }

  if (theme !== "light" && theme !== "dark") {
    const computerIsDark = matchMedia("(prefers-color-scheme: dark)").matches;
    theme = computerIsDark ? "dark" : "light";
  }

  document.documentElement.dataset.bsTheme = theme;
})();
