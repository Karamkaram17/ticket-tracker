// Apply the saved theme (or the system one) before the page paints
(function () {
  let t = null;
  try {
    t = localStorage.getItem("z-ticket-tracker-theme");
  } catch (e) {}
  if (t !== "light" && t !== "dark")
    t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.bsTheme = t;
})();
