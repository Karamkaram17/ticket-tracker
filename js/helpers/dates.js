// ============================================================
// DATE HELPERS
// Dates are kept as text: "2026-12-09" (year-month-day).
// ============================================================

// 7 → "07"
function twoDigits(number) {
  return String(number).padStart(2, "0");
}

// A JavaScript date → "2026-12-09"
function dateToText(date) {
  const year = date.getFullYear();
  const month = twoDigits(date.getMonth() + 1); // months start at 0 in JavaScript
  const day = twoDigits(date.getDate());
  return `${year}-${month}-${day}`;
}

// Today's date, like "2026-12-09"
function today() {
  return dateToText(new Date());
}

// The date of some days ago. Example: daysAgo(6)
function daysAgo(numberOfDays) {
  const date = new Date();
  date.setDate(date.getDate() - numberOfDays);
  return dateToText(date);
}

// Keeps a date only if it looks like "2026-12-09". Anything else gives "".
function cleanDate(value) {
  const text = String(value ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

// How long ago a moment was: "just now", "5 min ago", "3 h ago", "2 days ago"
function timeAgo(timestamp) {
  const seconds = (Date.now() - timestamp) / 1000;
  if (seconds < 90) return "just now";
  if (seconds < 5400) return Math.round(seconds / 60) + " min ago";
  if (seconds < 129600) return Math.round(seconds / 3600) + " h ago";
  return Math.round(seconds / 86400) + " days ago";
}
