// ============================================================
// NUMBER HELPERS
// ============================================================

// Turns anything into a number. "1,5" and "1.5" both give 1.5.
// Anything that is not a number gives 0.
function toNumber(value) {
  const number = parseFloat(String(value).replace(",", "."));
  return isFinite(number) ? number : 0;
}

// Rounds to 2 decimals. Example: 1.23456 → 1.23
// ("|| 0" turns -0 into 0, so we never show "-0.0")
function round2(number) {
  return Math.round(number * 100) / 100 || 0;
}

// A number ready to show on screen, with 1 or 2 decimals,
// written the way your computer likes it. Example: 2 → "2.0", 1.25 → "1.25"
function formatNumber(number) {
  return round2(number).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}

// Same as formatNumber, but positive numbers get a "+". Example: 0.5 → "+0.5"
function formatSigned(number) {
  number = round2(number);
  const plus = number > 0 ? "+" : "";
  return plus + formatNumber(number);
}

// Colour for a "saved" number:
// green when time was saved, red when we went over the estimate.
function savedColorClass(number) {
  number = round2(number);
  if (number > 0) return "text-success";
  if (number < 0) return "text-danger";
  return "";
}
