// ============================================================
// MANTIS HELPERS
// Mantis is the website where the tickets live.
// ============================================================

// Keeps only the ticket number.
// Also works with a pasted link: "https://…/view.php?id=5689" → "5689"
function mantisNumber(value) {
  const text = String(value ?? "");
  const numberInLink = text.match(/id=(\d+)/);
  if (numberInLink) return numberInLink[1];
  return text.replace(/\D/g, ""); // remove everything that is not a digit
}

// The ticket number at the start of a title (at least 3 digits).
// "5689 - title" → "5689",  "#5689 title" → "5689",  "title" → ""
function numberAtStart(title) {
  const found = String(title).match(/^\s*#?(\d{3,})\b/);
  return found ? found[1] : "";
}

// The full link to a ticket in Mantis, or "" when the number or the prefix is missing.
// The prefix is the open topic's "Mantis URL prefix" unless another one is given.
function mantisLink(number, prefix = openTopic.mantisBase) {
  if (!number || !prefix) return "";
  return prefix + number;
}
