// Topic page interactions: ticket / log dialogs, reordering, row buttons,
// search / sort, settings, title rename, clear / export

// ---------- ticket dialog (create / edit) ----------
const tf = {
  ticket: $("tfTicket"),
  mantis: $("tfMantis"),
  dev: $("tfDev"),
  status: $("tfStatus"),
  notes: $("tfNotes"),
};
tf.status.innerHTML = STATUSES.map(
  (s) => `<option value="${s.id}">${s.label}</option>`,
).join("");

// Fill the Mantis # from the ticket text, unless it was typed by hand
let autoMantis = "";
tf.ticket.addEventListener("input", () => {
  const m = mantisId(tf.mantis.value);
  if (!m || m === autoMantis) {
    autoMantis = leadingNum(tf.ticket.value);
    tf.mantis.value = autoMantis;
  }
});

// Resolves the saved ticket (or null). t = null creates a new one at the end of the topic.
async function ticketDialog(t) {
  $("ticketDlgTitle").textContent = t ? "Edit ticket" : "New ticket";
  tf.ticket.value = t ? t.ticket : "";
  tf.mantis.value = t ? t.mantis : "";
  tf.dev.value = t ? t.dev : 1;
  tf.status.value = t ? t.status : "todo";
  tf.notes.value = t ? t.notes : "";
  autoMantis = leadingNum(tf.ticket.value);
  if (!(await openForm($("ticketDlg"), tf.ticket))) return null;

  const values = {
    ticket: tf.ticket.value.trim(),
    mantis: mantisId(tf.mantis.value),
    dev: Math.max(0, num(tf.dev.value)),
    status: STATUS_IDS.includes(tf.status.value) ? tf.status.value : "todo",
    notes: tf.notes.value.trim(),
  };
  let target = t;
  withUndo("", () => {
    if (!target) {
      target = { id: uid(), created: today(), logs: [] };
      state.tickets.push(target);
    }
    Object.assign(target, values);
    return `${t ? "Saved" : "Added"} "${values.ticket}"`;
  });
  if (!t) view = { ...freshView(), open: view.open }; // make sure the new row is visible
  render();
  return target;
}

// ---------- log dialog (add / edit one daily log) ----------
const lf = { date: $("lfDate"), md: $("lfMd"), note: $("lfNote") };

// l = null adds a new log
async function logDialog(t, l) {
  $("logDlgTitle").textContent = l ? "Edit log" : "Log time";
  $("logDlgTicket").textContent =
    (t.mantis ? `#${t.mantis} · ` : "") + t.ticket;
  lf.date.value = l ? l.date : today();
  lf.md.value = l ? l.md : "";
  lf.note.value = l ? l.note : "";
  if (!(await openForm($("logDlg"), lf.md))) return;

  const values = {
    date: dateStr(lf.date.value) || today(),
    md: r2(num(lf.md.value)),
    note: lf.note.value.trim(),
  };
  withUndo("", () => {
    if (l) Object.assign(l, values);
    else t.logs.push({ id: uid(), ...values });
    sortLogs(t);
    if (t.status === "todo") t.status = "progress";
    return l
      ? `Saved the log of ${values.date}`
      : `Logged ${fmt(values.md)} MD on ${values.date}`;
  });
  render();
}

// Asks before deleting: red Delete button, and Cancel focused so a stray Enter doesn't delete
async function confirmDelete(message, label) {
  const answer = choose(message, [["delete", label]]);
  const btns = $("dlgBtns");
  btns.querySelector('[value="delete"]').className =
    "btn btn-danger text-start";
  btns.querySelector('[value=""]').focus();
  return !!(await answer);
}

async function deleteLog(t, l) {
  const ok = await confirmDelete(
    `Delete this log of "${t.ticket}"?\n\n${l.date} · ${fmt(l.md)} Mantis Days` +
      (l.note ? `\n${l.note}` : ""),
    "Delete log",
  );
  if (!ok) return;
  withUndo(`Deleted the ${fmt(l.md)} MD log of ${l.date}`, () => {
    t.logs = t.logs.filter((x) => x.id !== l.id);
  });
  render();
}

async function deleteTicket(t) {
  const n = t.logs.length;
  const ok = await confirmDelete(
    `Delete this ticket?\n\n${t.mantis ? `#${t.mantis} · ` : ""}${t.ticket}` +
      `\n${statusLabel(t.status)} · ${fmt(t.dev)} days` +
      (n
        ? ` · ${n} log${n === 1 ? "" : "s"} (${fmt(loggedOf(t))} Mantis Days)`
        : ""),
    "Delete ticket",
  );
  if (!ok) return;
  withUndo(`Deleted "${t.ticket || "ticket"}"`, () => {
    state.tickets = state.tickets.filter((x) => x.id !== t.id);
  });
  render();
}

// ---------- reordering: drag the ⠿ handle, or Alt+↑/↓ (↑/↓ on the handle) ----------
let dragId = null;
const clearDropMarks = () =>
  tbody
    .querySelectorAll(".drop-before, .drop-after")
    .forEach((r) => r.classList.remove("drop-before", "drop-after"));

tbody.addEventListener("mousedown", (e) => {
  const tr = e.target.closest("tr[data-id]");
  if (tr) tr.draggable = !!e.target.closest(".drag") && !isCustomView();
});
tbody.addEventListener("dragstart", (e) => {
  const tr = e.target.closest("tr[data-id]");
  if (!tr) return;
  if (isCustomView()) {
    e.preventDefault();
    return;
  }
  dragId = tr.dataset.id;
  tr.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", dragId);
});
tbody.addEventListener("dragover", (e) => {
  if (!dragId) return;
  const tr = e.target.closest("tr[data-id]");
  if (!tr) return;
  e.preventDefault();
  clearDropMarks();
  if (tr.dataset.id === dragId) return;
  const r = tr.getBoundingClientRect();
  tr.classList.add(
    e.clientY < r.top + r.height / 2 ? "drop-before" : "drop-after",
  );
});
tbody.addEventListener("drop", (e) => {
  e.preventDefault();
  const tr = e.target.closest("tr[data-id]");
  if (!dragId || !tr || tr.dataset.id === dragId) return;
  const after = tr.classList.contains("drop-after");
  const from = state.tickets.findIndex((x) => x.id === dragId);
  const [moved] = state.tickets.splice(from, 1);
  let to = state.tickets.findIndex((x) => x.id === tr.dataset.id);
  if (after) to++;
  state.tickets.splice(to, 0, moved);
  save();
  render();
});
tbody.addEventListener("dragend", () => {
  dragId = null;
  clearDropMarks();
  tbody.querySelectorAll("tr[data-id]").forEach((r) => {
    r.classList.remove("dragging");
    r.draggable = false;
  });
});

tbody.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
  const onHandle = e.target.classList.contains("drag");
  if (!onHandle && !e.altKey) return;
  const tr = e.target.closest("tr[data-id]");
  if (!tr) return;
  e.preventDefault();
  moveTicket(tr.dataset.id, e.key === "ArrowUp" ? -1 : 1);
});

function moveTicket(id, dir) {
  const i = state.tickets.findIndex((x) => x.id === id);
  if (isCustomView()) return toast("Clear search, filter and sort to reorder");
  const j = i + dir;
  if (j < 0 || j >= state.tickets.length) return;
  [state.tickets[i], state.tickets[j]] = [state.tickets[j], state.tickets[i]];
  save();
  render();
  const el = rowOf(id).querySelector(".drag");
  if (el) el.focus();
}

// ---------- row buttons: copy link, log time, notes & logs, move, delete ----------
tbody.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const tr = btn.closest("tr[data-id], tr[data-details]");
  const id = tr.dataset.id || tr.dataset.details;
  const t = state.tickets.find((x) => x.id === id);
  const act = btn.dataset.act;

  if (act === "copy") {
    const ok = await copyText(mantisUrl(t.mantis));
    btn.textContent = ok ? "✓" : "✕";
    btn.classList.toggle("copied", ok);
    setTimeout(() => {
      btn.textContent = "⧉";
      btn.classList.remove("copied");
    }, 1200);
  } else if (act === "details") {
    if (view.open.has(t.id)) view.open.delete(t.id);
    else view.open.add(t.id);
    render();
  } else if (act === "edit") {
    await ticketDialog(t);
  } else if (act === "log") {
    await logDialog(t, null);
  } else if (act === "editLog" || act === "delLog") {
    const logId = btn.closest("tr[data-log]").dataset.log;
    const l = t.logs.find((x) => x.id === logId);
    if (act === "editLog") await logDialog(t, l);
    else await deleteLog(t, l);
  } else if (act === "move") {
    await moveToTopic(t);
  } else if (act === "del") {
    await deleteTicket(t);
  }
});

// Double-click a ticket's text to edit it
tbody.addEventListener("dblclick", (e) => {
  const td = e.target.closest(".ticket-cell");
  if (!td) return;
  const t = state.tickets.find((x) => x.id === td.parentElement.dataset.id);
  if (t) ticketDialog(t);
});

// Move a ticket to the end of another topic. It keeps its Days estimate, so its
// Mantis Days follow the target topic's rate.
async function moveToTopic(t) {
  const others = db.topics.filter((tp) => tp.id !== state.id);
  if (!others.length) return toast("Create another topic first");
  const label = t.ticket || (t.mantis ? `#${t.mantis}` : "this ticket");
  const targetId = await choose(
    `Move “${label}” to which topic?`,
    others.map((tp) => {
      const dup = t.mantis && tp.tickets.some((x) => x.mantis === t.mantis);
      const hint =
        `${tp.tickets.length} tickets · 1 Day = ${tp.rate} Mantis days` +
        (tp.archived ? " · archived" : "") +
        (dup ? ` · already has #${t.mantis}` : "");
      return [tp.id, tp.title, hint];
    }),
  );
  if (!targetId) return;
  const target = db.topics.find((tp) => tp.id === targetId);
  withUndo("", () => {
    state.tickets = state.tickets.filter((x) => x.id !== t.id);
    const moved = { ...t };
    if (target.tickets.some((x) => x.id === moved.id)) moved.id = uid();
    target.tickets.push(moved);
    view.open.delete(t.id);
    return `Moved "${label}" to "${target.title}"`;
  });
  render();
}

// ---------- search / filter / sort ----------
$("search").addEventListener("input", (e) => {
  view.q = e.target.value;
  render();
});
$("statusFilter").addEventListener("change", (e) => {
  view.status = e.target.value;
  render();
});
document.querySelector("#topicView thead").addEventListener("click", (e) => {
  const th = e.target.closest("th[data-sort]");
  if (!th) return;
  const k = th.dataset.sort;
  if (view.sortKey !== k) {
    view.sortKey = k;
    view.sortDir = 1;
  } else if (view.sortDir === 1) view.sortDir = -1;
  else view.sortKey = null;
  render();
});
$("viewInfo").addEventListener("click", (e) => {
  if (e.target.id !== "clearView") return;
  view = { ...freshView(), open: view.open };
  render();
});

// ---------- add ticket ----------
$("addBtn").onclick = () => ticketDialog(null);

// ---------- topic settings ----------
$("rate").addEventListener("input", (e) => {
  const r = num(e.target.value);
  if (r <= 0) return;
  state.rate = r;
  save();
  render();
});
$("base").addEventListener("input", (e) => {
  state.mantisBase = e.target.value.trim();
  save();
  render();
});

// ---------- title rename (click ✎ or double-click the title; Enter saves, Esc cancels) ----------
const titleEl = $("title");
function startTitleEdit() {
  titleEl.contentEditable = "true";
  titleEl.classList.add("border", "border-primary", "bg-body");
  titleEl.focus();
  const range = document.createRange();
  range.selectNodeContents(titleEl);
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}
function endTitleEdit(keep) {
  if (titleEl.contentEditable !== "true") return;
  titleEl.contentEditable = "false";
  titleEl.classList.remove("border", "border-primary", "bg-body");
  if (keep) {
    state.title = titleEl.textContent.trim() || DEFAULTS.title;
    save();
  }
  titleEl.textContent = state.title;
  document.title = state.title;
}
$("editTitle").onclick = startTitleEdit;
titleEl.addEventListener("dblclick", startTitleEdit);
titleEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    endTitleEdit(true);
  } else if (e.key === "Escape") endTitleEdit(false);
});
titleEl.addEventListener("blur", () => endTitleEdit(true));

// ---------- clear all / export ----------
$("clearBtn").onclick = () => {
  if (!state.tickets.length) return;
  if (
    !confirm(`Delete all ${state.tickets.length} tickets of "${state.title}"?`)
  )
    return;
  withUndo(`Deleted all tickets of "${state.title}"`, () => {
    state.tickets = [];
  });
  render();
};

$("exportBtn").onclick = () => downloadJson(state, slug(state.title));
