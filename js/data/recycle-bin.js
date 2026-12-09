// ============================================================
// RECYCLE BIN
// Deleted tickets and topics are not thrown away: they go to the
// bin (appData.trash), where you can restore them, or delete them
// for good. Nothing leaves the bin by itself.
//
// One entry: { id, kind, deletedAt, fromTopicId, fromTopicTitle, item }
//   kind = "ticket" or "topic",  item = a copy of the deleted ticket or topic
//   fromTopicId / fromTopicTitle = where a ticket was (to put it back there)
// ============================================================

// Puts a ticket or a topic in the bin. Newest first.
// Call this inside changeWithUndo(), so the delete can still be undone.
function putInBin(kind, item, fromTopic = null) {
  appData.trash.unshift({
    id: newId(),
    kind,
    deletedAt: Date.now(),
    fromTopicId: fromTopic ? fromTopic.id : "",
    fromTopicTitle: fromTopic ? fromTopic.title : "",
    item: JSON.parse(JSON.stringify(item)), // a copy, so later changes can't touch it
  });
}

function removeFromBin(entry) {
  appData.trash = appData.trash.filter((e) => e.id !== entry.id);
}

// Puts a topic back, at the end of the list
function restoreTopic(entry) {
  const topic = entry.item;
  if (appData.topics.some((t) => t.id === topic.id)) topic.id = newId();
  appData.topics.push(topic);
  removeFromBin(entry);
}

// Puts a ticket back at the end of a topic
function restoreTicketInto(entry, topic) {
  const ticket = entry.item;
  if (topic.tickets.some((t) => t.id === ticket.id)) ticket.id = newId();
  topic.tickets.push(ticket);
  removeFromBin(entry);
}

// The topic a binned ticket came from, if it still exists
function homeTopicOf(entry) {
  return appData.topics.find((topic) => topic.id === entry.fromTopicId) || null;
}
