// ============================================================
// TAG HELPERS
// Tags are short words you stick on a ticket, like "bug" or "extraction".
// A ticket keeps them in ticket.tags: ["bug", "extraction"].
// Each tag always gets the same colour (worked out from its letters).
// ============================================================

const TAG_COLOURS = 6; // tag-colour-0 … tag-colour-5 in base.css

// "bug, Extraction ,bug" → ["bug", "Extraction"]  (no empty tags, no doubles)
function cleanTags(value) {
  const list = Array.isArray(value) ? value : String(value ?? "").split(",");
  const tags = [];
  const seen = new Set();
  for (const raw of list) {
    const tag = String(raw).trim().replace(/\s+/g, " ").slice(0, 30);
    const sameTag = tag.toLowerCase();
    if (tag && !seen.has(sameTag)) {
      seen.add(sameTag);
      tags.push(tag);
    }
  }
  return tags;
}

// Is this tag on the ticket? (big or small letters don't matter)
function hasTag(ticket, tag) {
  return (ticket.tags || []).some((t) => t.toLowerCase() === tag.toLowerCase());
}

// Every tag used in these tickets, with how many tickets have it, A → Z
// [{ tag: "bug", count: 3 }, ...]
function tagCounts(tickets) {
  const counts = new Map();
  for (const ticket of tickets) {
    for (const tag of ticket.tags || []) {
      const key = tag.toLowerCase();
      const entry = counts.get(key) || { tag, count: 0 };
      entry.count++;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((a, b) => a.tag.localeCompare(b.tag));
}

// Every tag used anywhere, A → Z (for the suggestions in the ticket window)
function allTags() {
  return tagCounts(appData.topics.flatMap((topic) => topic.tickets)).map((entry) => entry.tag);
}

// The same tag always gets the same colour number (0 to 5)
function tagColour(tag) {
  let sum = 0;
  for (const char of tag.toLowerCase()) sum += char.charCodeAt(0);
  return sum % TAG_COLOURS;
}

// A small coloured label. With clickable = true it is a button that filters by the tag.
function tagPillHtml(tag, clickable = false) {
  const classes = `tag-pill tag-colour-${tagColour(tag)}`;
  if (!clickable) return `<span class="${classes}">${escapeHtml(tag)}</span>`;
  return `<button type="button" class="${classes}" data-act="tag" data-tag="${escapeHtml(tag)}" title="Show only “${escapeHtml(tag)}”">${escapeHtml(tag)}</button>`;
}

function tagPillsHtml(tags, clickable = false) {
  if (!tags || !tags.length) return "";
  return `<span class="tag-pills">${tags.map((tag) => tagPillHtml(tag, clickable)).join("")}</span>`;
}
