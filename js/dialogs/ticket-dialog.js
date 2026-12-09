// ============================================================
// TICKET DIALOG
// The window to add a new ticket to the open topic, or to edit one.
// The Jira key box only shows when the topic uses Jira.
// ============================================================

// The boxes of the form
const ticketForm = {
  title: byId("tfTicket"),
  mantis: byId("tfMantis"),
  jira: byId("tfJira"),
  tags: byId("tfTags"),
  days: byId("tfDev"),
  status: byId("tfStatus"),
  notes: byId("tfNotes"),
};

// Fill the status list once
ticketForm.status.innerHTML = STATUSES.map((status) => `<option value="${status.id}">${status.label}</option>`).join("");

// ---------- Fill in the Mantis # and Jira key from the title ----------
// Typing "5689 - title" puts 5689 in the Mantis # box, and
// typing "PROJ-123 title" puts PROJ-123 in the Jira key box,
// unless you typed something different in that box yourself.
let autoFilledMantis = "";
let autoFilledJira = "";

ticketForm.title.addEventListener("input", () => {
  const typedMantis = mantisNumber(ticketForm.mantis.value);
  if (!typedMantis || typedMantis === autoFilledMantis) {
    autoFilledMantis = numberAtStart(ticketForm.title.value);
    ticketForm.mantis.value = autoFilledMantis;
  }
  if (usesJira()) {
    const typedJira = jiraKey(ticketForm.jira.value);
    if (!typedJira || typedJira === autoFilledJira) {
      autoFilledJira = jiraKeyAtStart(ticketForm.title.value);
      ticketForm.jira.value = autoFilledJira;
    }
  }
});

// ---------- Tags: type them (with commas), or click a tag you used before ----------
// The suggestions are the tags of all your tickets; the ones already in the box are highlighted.
function drawTagSuggestions() {
  const typed = cleanTags(ticketForm.tags.value).map((tag) => tag.toLowerCase());
  const suggestions = allTags();
  byId("tfTagSuggestions").innerHTML = suggestions.length
    ? suggestions
        .map((tag) => {
          const isIn = typed.includes(tag.toLowerCase());
          return `<button type="button" class="tag-pill tag-colour-${tagColour(tag)} ${isIn ? "is-in" : ""}" data-suggest="${escapeHtml(tag)}"
            title="${isIn ? "Remove" : "Add"} “${escapeHtml(tag)}”">${isIn ? "✓ " : "+ "}${escapeHtml(tag)}</button>`;
        })
        .join("")
    : "";
}

// Clicking a suggestion adds the tag to the box, or takes it out again
function toggleTagInBox(tag) {
  const tags = cleanTags(ticketForm.tags.value);
  const without = tags.filter((t) => t.toLowerCase() !== tag.toLowerCase());
  const newTags = without.length === tags.length ? [...tags, tag] : without;
  ticketForm.tags.value = newTags.join(", ");
  drawTagSuggestions();
}

ticketForm.tags.addEventListener("input", drawTagSuggestions);
byId("tfTagSuggestions").addEventListener("click", (event) => {
  const button = event.target.closest("[data-suggest]");
  if (button) toggleTagInBox(button.dataset.suggest);
});

// ---------- Show the estimate in Mantis Days too ----------
function showEstimateInMantisDays() {
  const days = toNumber(ticketForm.days.value);
  byId("tfDevHint").textContent = `= ${formatNumber(days * openTopic.rate)} Mantis Days`;
}
ticketForm.days.addEventListener("input", showEstimateInMantisDays);

// ---------- Open the dialog ----------
// ticket = the ticket to edit, or null for a new ticket (added at the end)
async function openTicketDialog(ticket) {
  const isNew = !ticket;

  byId("ticketDlgTitle").textContent = isNew ? "New ticket" : "Edit ticket";
  byId("ticketDlgSave").textContent = isNew ? "Add ticket" : "Save";
  byId("tfJiraBox").hidden = !usesJira();
  byId("tfTicketHint").textContent = usesJira()
    ? "A number at the start fills in the Mantis #, a key like PROJ-123 the Jira key."
    : "A number at the start fills in the Mantis #.";
  ticketForm.title.value = isNew ? "" : ticket.ticket;
  ticketForm.mantis.value = isNew ? "" : ticket.mantis;
  ticketForm.jira.value = isNew ? "" : ticket.jira || "";
  ticketForm.tags.value = isNew ? "" : (ticket.tags || []).join(", ");
  drawTagSuggestions();
  ticketForm.days.value = isNew ? 1 : ticket.dev;
  ticketForm.status.value = isNew ? "todo" : ticket.status;
  ticketForm.notes.value = isNew ? "" : ticket.notes;
  autoFilledMantis = numberAtStart(ticketForm.title.value);
  autoFilledJira = jiraKeyAtStart(ticketForm.title.value);
  showEstimateInMantisDays();

  const pressedSave = await openFormDialog(byId("ticketDlg"), ticketForm.title);
  if (!pressedSave) return;

  // When the topic doesn't use Jira, the box is hidden: keep the key the ticket already had
  const oldJira = isNew ? "" : ticket.jira || "";
  const values = {
    ticket: ticketForm.title.value.trim(),
    mantis: mantisNumber(ticketForm.mantis.value),
    jira: usesJira() ? jiraKey(ticketForm.jira.value) : oldJira,
    tags: cleanTags(ticketForm.tags.value),
    dev: Math.max(0, toNumber(ticketForm.days.value)),
    status: STATUS_IDS.includes(ticketForm.status.value) ? ticketForm.status.value : "todo",
    notes: ticketForm.notes.value.trim(),
  };

  changeWithUndo("", () => {
    let target = ticket;
    if (isNew) {
      target = { id: newId(), created: today(), logs: [] };
      openTopic.tickets.push(target);
    }
    Object.assign(target, values);
    return `${isNew ? "Added" : "Saved"} “${values.ticket}”`;
  });

  // Make sure the new ticket is visible: clear the search, filter and sort
  if (isNew) clearSearchFilterSort();
  drawTopicPage();
}
