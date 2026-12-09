// ============================================================
// TEXT HELPERS
// Ids and file names.
// ============================================================

// A new random id of 8 letters and digits. Example: "k3j9x0aa"
function newId() {
  return Math.random().toString(36).slice(2, 10);
}

// Ids are put inside the HTML, so they may only use letters, digits, "_" and "-".
// A missing or strange id is replaced by a new one.
function safeId(value) {
  const text = String(value ?? "");
  const isSafe = /^[A-Za-z0-9_-]{1,40}$/.test(text);
  return isSafe ? text : newId();
}

// Turns a title into a file name. Example: "My Topic!" → "my-topic"
function fileNameFrom(title) {
  const name = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // anything that is not a letter or digit → "-"
    .replace(/^-|-$/g, ""); // no "-" at the start or the end
  return name || "topic";
}
