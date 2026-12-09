// ============================================================
// REORDER TICKETS
// Change the order of the tickets:
//   - drag the ⠿ handle with the mouse, or
//   - press Alt+↑ / Alt+↓ on a row (or just ↑ / ↓ on a focused ⠿ handle).
// Not possible while a search, a filter or a sort is on.
// ============================================================

let draggedTicketId = null;

// ---------- With the keyboard ----------
// direction: -1 = up, 1 = down
function moveTicketUpOrDown(ticketId, direction) {
  const from = openTopic.tickets.findIndex((t) => t.id === ticketId);
  if (isCustomView()) return showToast("Clear search, filter and sort to reorder");
  const to = from + direction;
  if (to < 0 || to >= openTopic.tickets.length) return;

  // Swap the two tickets
  const tickets = openTopic.tickets;
  [tickets[from], tickets[to]] = [tickets[to], tickets[from]];
  saveData();
  drawTopicPage();

  // Keep the focus on the moved ticket's handle, so you can press again
  const handle = rowOfTicket(ticketId).querySelector(".drag");
  if (handle) handle.focus();
}

ticketRows.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  const isOnHandle = event.target.classList.contains("drag");
  if (!isOnHandle && !event.altKey) return;
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  event.preventDefault();
  moveTicketUpOrDown(row.dataset.id, event.key === "ArrowUp" ? -1 : 1);
});

// ---------- With the mouse (drag and drop) ----------

// A row can only be dragged by its ⠿ handle
ticketRows.addEventListener("mousedown", (event) => {
  const row = event.target.closest("tr[data-id]");
  if (row) row.draggable = !!event.target.closest(".drag") && !isCustomView();
});

ticketRows.addEventListener("dragstart", (event) => {
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  if (isCustomView()) {
    event.preventDefault();
    return;
  }
  draggedTicketId = row.dataset.id;
  row.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", draggedTicketId);
});

// While dragging: show a blue line above or below the row under the mouse
ticketRows.addEventListener("dragover", (event) => {
  if (!draggedTicketId) return;
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  event.preventDefault();
  clearDropLines();
  if (row.dataset.id === draggedTicketId) return;
  const box = row.getBoundingClientRect();
  const isUpperHalf = event.clientY < box.top + box.height / 2;
  row.classList.add(isUpperHalf ? "drop-before" : "drop-after");
});

// Dropped: put the dragged ticket above or below that row
ticketRows.addEventListener("drop", (event) => {
  event.preventDefault();
  const row = event.target.closest("tr[data-id]");
  if (!draggedTicketId || !row || row.dataset.id === draggedTicketId) return;
  const putAfter = row.classList.contains("drop-after");

  const tickets = openTopic.tickets;
  const from = tickets.findIndex((t) => t.id === draggedTicketId);
  const [movedTicket] = tickets.splice(from, 1);
  let to = tickets.findIndex((t) => t.id === row.dataset.id);
  if (putAfter) to++;
  tickets.splice(to, 0, movedTicket);

  saveData();
  drawTopicPage();
});

// Dragging is over (dropped or cancelled): clean up
ticketRows.addEventListener("dragend", () => {
  draggedTicketId = null;
  clearDropLines();
  ticketRows.querySelectorAll("tr[data-id]").forEach((row) => {
    row.classList.remove("dragging");
    row.draggable = false;
  });
});

function clearDropLines() {
  ticketRows.querySelectorAll(".drop-before, .drop-after").forEach((row) => {
    row.classList.remove("drop-before", "drop-after");
  });
}
