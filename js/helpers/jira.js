// ============================================================
// JIRA HELPERS
// Some topics also have their tickets in Jira. Jira is only used for
// the link (time is always logged in Mantis). A topic can switch Jira
// links on in its settings.
// A Jira key usually looks like "PROJ-123", but any ticket number is
// accepted (for example just "123" when the link prefix ends with "PROJ-").
// ============================================================

const JIRA_KEY_PATTERN = /([A-Za-z][A-Za-z0-9_]*-\d+)/;

// The Jira ticket number, as you typed it (in capitals, without spaces).
// A pasted link is cut down to the key:
//   "https://…/browse/proj-123"           → "PROJ-123"
//   "https://…/board?selectedIssue=AB-7"  → "AB-7"
//   "proj-123" → "PROJ-123",   "123" → "123"
function jiraKey(value) {
  const text = String(value ?? "").trim();
  if (/^https?:\/\//i.test(text)) return keyFromJiraLink(text);
  return text.replace(/\s+/g, "").toUpperCase();
}

// The key inside a pasted Jira link
function keyFromJiraLink(link) {
  const afterBrowse = link.match(/(?:\/browse\/|selectedIssue=)([^/?#&\s]+)/i);
  if (afterBrowse) return afterBrowse[1].toUpperCase();
  const anyKey = link.match(JIRA_KEY_PATTERN);
  if (anyKey) return anyKey[1].toUpperCase();
  // Last resort: the last part of the link ("…/issues/123" → "123")
  const lastPart = link.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  return (lastPart || "").toUpperCase();
}

// The Jira key at the start of a title: "PROJ-123 Fix login" → "PROJ-123", "5689 - title" → ""
function jiraKeyAtStart(title) {
  const found = String(title).match(/^\s*([A-Za-z][A-Za-z0-9_]*-\d+)\b/);
  return found ? found[1].toUpperCase() : "";
}

// Does this topic show Jira links?
function usesJira(topic = openTopic) {
  return !!topic.jiraEnabled;
}

// The full link to a ticket in Jira, or "" when Jira is off, or the key or prefix is missing
function jiraLink(key, topic = openTopic) {
  if (!usesJira(topic) || !key || !topic.jiraBase) return "";
  return topic.jiraBase + key;
}
