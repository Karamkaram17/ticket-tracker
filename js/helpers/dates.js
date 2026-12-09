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

// A date some days later (or earlier, with a negative number): addDays("2026-12-09", 1) → "2026-12-10"
function addDays(dateText, numberOfDays) {
  const date = textToDate(dateText);
  date.setDate(date.getDate() + numberOfDays);
  return dateToText(date);
}

// The Monday of that date's week: "2026-12-09" (a Wednesday) → "2026-12-07"
function mondayOf(dateText) {
  const dayNumber = textToDate(dateText).getDay(); // 0 = Sunday, 1 = Monday, …
  const daysSinceMonday = (dayNumber + 6) % 7;
  return addDays(dateText, -daysSinceMonday);
}

// Is it a Saturday or a Sunday?
function isWeekend(dateText) {
  const dayNumber = textToDate(dateText).getDay();
  return dayNumber === 0 || dayNumber === 6;
}

// Keeps a date only if it looks like "2026-12-09". Anything else gives "".
function cleanDate(value) {
  const text = String(value ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

// ---------- Dates for people to read ----------
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const FULL_MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-12" → "December 2026"
function formatMonth(yearAndMonth) {
  const [year, month] = yearAndMonth.split("-").map(Number);
  return `${FULL_MONTH_NAMES[month - 1]} ${year}`;
}

// "2026-12-09" → a JavaScript date
function textToDate(text) {
  const [year, month, day] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// "2026-12-09" → "09 Dec". The year is added when it is not this year: "09 Dec 25"
function formatShortDate(text) {
  if (!text) return "";
  const date = textToDate(text);
  let result = `${twoDigits(date.getDate())} ${MONTH_NAMES[date.getMonth()]}`;
  if (date.getFullYear() !== new Date().getFullYear()) result += ` ${String(date.getFullYear()).slice(2)}`;
  return result;
}

// "2026-12-09" → "09 Dec 2026"
function formatDayMonthYear(text) {
  if (!text) return "";
  const date = textToDate(text);
  return `${twoDigits(date.getDate())} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

// "2026-12-09" → "Wed 09 Dec 2026"
function formatLongDate(text) {
  if (!text) return "";
  const date = textToDate(text);
  return `${DAY_NAMES[date.getDay()]} ${twoDigits(date.getDate())} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

// How long ago a moment was: "just now", "5 min ago", "3 h ago", "2 days ago"
function timeAgo(timestamp) {
  const seconds = (Date.now() - timestamp) / 1000;
  if (seconds < 90) return "just now";
  if (seconds < 5400) return Math.round(seconds / 60) + " min ago";
  if (seconds < 129600) return Math.round(seconds / 3600) + " h ago";
  return Math.round(seconds / 86400) + " days ago";
}
