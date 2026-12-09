// ============================================================
// FILES AND CLIPBOARD
// Downloading files and copying text.
// ============================================================

// Downloads text as a file.
// The date and time are added to the name: "topic.json" → "topic-2026-12-09_18-30-05.json"
function downloadFile(content, fileName, fileType) {
  const blob = new Blob([content], { type: fileType });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName.replace(/(\.\w+)$/, `-${dateAndTimeNow()}$1`);
  link.click();
  // Free the memory a moment later
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// "2026-12-09_18-30-05"
function dateAndTimeNow() {
  const now = new Date();
  const hours = twoDigits(now.getHours());
  const minutes = twoDigits(now.getMinutes());
  const seconds = twoDigits(now.getSeconds());
  return `${dateToText(now)}_${hours}-${minutes}-${seconds}`;
}

// Downloads data as a nicely spaced .json file
function downloadJson(data, name) {
  downloadFile(JSON.stringify(data, null, 2), name + ".json", "application/json");
}

// Copies text so you can paste it somewhere else.
// Gives true when it worked.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older way, for browsers that block the clipboard (for example on a local file)
    const hiddenBox = document.createElement("textarea");
    hiddenBox.value = text;
    hiddenBox.style.position = "fixed";
    hiddenBox.style.opacity = "0";
    document.body.appendChild(hiddenBox);
    hiddenBox.select();
    const worked = document.execCommand("copy");
    hiddenBox.remove();
    return worked;
  }
}
