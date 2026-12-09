// Topic page rendering: tickets table, summary cards, search / filter / sort view

const tbody = $("rows");
const rowOf = (id) => tbody.querySelector(`tr[data-id="${id}"]`);

const SORTS = {
  status: (a, b) => STATUS_IDS.indexOf(a.status) - STATUS_IDS.indexOf(b.status),
  ticket: (a, b) =>
    a.ticket.localeCompare(b.ticket, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  mantis: (a, b) => num(a.mantis) - num(b.mantis),
  dev: (a, b) => a.dev - b.dev,
  md: (a, b) => md(a) - md(b),
  logged: (a, b) => loggedOf(a) - loggedOf(b),
  rest: (a, b) => restOf(a) - restOf(b),
  saved: (a, b) => saved(a) - saved(b),
  savedDays: (a, b) => saved(a) - saved(b),
  start: (a, b) => startOf(a).localeCompare(startOf(b)),
  end: (a, b) => endOf(a).localeCompare(endOf(b)),
};

function isCustomView() {
  return !!(view.q.trim() || view.status !== "all" || view.sortKey);
}

function visibleTickets() {
  const q = view.q.trim().toLowerCase();
  let list = state.tickets.filter((t) => {
    if (view.status === "open" && isClosed(t)) return false;
    if (
      view.status !== "all" &&
      view.status !== "open" &&
      t.status !== view.status
    )
      return false;
    return (
      !q ||
      [
        t.ticket,
        t.mantis,
        t.notes,
        statusLabel(t.status),
        ...t.logs.map((l) => l.note),
      ].some((v) => String(v).toLowerCase().includes(q))
    );
  });
  if (view.sortKey) {
    const cmp = SORTS[view.sortKey];
    list = list.slice().sort((a, b) => view.sortDir * cmp(a, b));
  }
  return list;
}

// ---------- rows ----------
// "locked" (Done / In UAT) can't be deleted; "done" adds the strike-through
function rowClass(t) {
  return (
    `st-${t.status}` +
    (isClosed(t) ? " locked" : "") +
    (isDone(t) ? " done" : "")
  );
}
function dragTitle() {
  if (isCustomView()) return "Clear search, filter and sort to reorder";
  return "Drag (or focus and press ↑ / ↓) to reorder";
}
function notesTitle(t) {
  const n = t.logs.length;
  const head = `Notes & daily logs (${n} log${n === 1 ? "" : "s"})`;
  return t.notes ? head + ":\n" + t.notes : head;
}
function logCountLabel(t) {
  return t.logs.length ? `${t.logs.length}×` : "";
}
// dd/mm for the table, the full date in the tooltip
function shortDate(d) {
  return d
    ? `<span title="${d}">${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}</span>`
    : "–";
}

const STATUS_BADGE = {
  todo: "text-bg-secondary",
  progress: "text-bg-primary",
  blocked: "text-bg-danger",
  waiting: "text-bg-warning",
  uat: "text-bg-info",
  done: "text-bg-success",
};

// The table is read-only: tickets and logs are created / changed in dialogs
function rowHtml(t) {
  const url = mantisUrl(t.mantis);
  const open = view.open.has(t.id);
  const closed = isClosed(t);
  return `
    <tr data-id="${t.id}" class="${rowClass(t)}">
      <td class="drag" tabindex="0" title="${dragTitle(t)}">⠿</td>
      <td><span class="badge ${STATUS_BADGE[t.status]}">${statusLabel(t.status)}</span></td>
      <td class="ticket-cell" title="Double-click to edit">${esc(t.ticket)}</td>
      <td class="text-nowrap">
        ${t.mantis ? `#${esc(t.mantis)}` : `<span class="text-body-secondary">–</span>`}
        <a class="icon-btn link" href="${esc(url)}" target="_blank" rel="noopener" title="Open in Mantis" ${url ? "" : "hidden"}>↗</a>
        <button class="icon-btn link" data-act="copy" title="Copy link" ${url ? "" : "hidden"}>⧉</button>
      </td>
      <td class="text-end">${fmt(t.dev)}</td>
      <td class="text-end text-body-secondary">${fmt(md(t))}</td>
      <td class="text-end text-nowrap">
        ${fmt(loggedOf(t))}
        <button class="icon-btn log-btn" data-act="log" title="Log time">+</button>
        <small class="d-block text-body-secondary log-count">${logCountLabel(t)}</small>
      </td>
      <td class="text-end rest">${fmt(restOf(t))}</td>
      <td class="text-end ${cls(saved(t))}">${fmtSigned(saved(t))}</td>
      <td class="text-end ${cls(saved(t))}">${fmtSigned(savedDays(t))}</td>
      <td class="text-nowrap">${shortDate(startOf(t))}</td>
      <td class="text-nowrap">${shortDate(endOf(t))}</td>
      <td class="text-end text-nowrap">
        <button class="icon-btn" data-act="edit" title="Edit ticket">✎</button>
        <button class="icon-btn notes-btn ${t.notes ? "has-notes" : ""}" data-act="details" aria-expanded="${open}" title="${esc(notesTitle(t))}">≡</button>
        <button class="icon-btn" data-act="move" title="Move to another topic">⇄</button>
        <button class="icon-btn danger" data-act="del" ${closed ? 'disabled title="Set the status back to delete"' : 'title="Delete ticket"'}>✕</button>
      </td>
    </tr>${open ? detailsHtml(t) : ""}`;
}

function logRowHtml(l) {
  return `
    <tr data-log="${l.id}">
      <td class="text-nowrap">${l.date}</td>
      <td class="text-end">${fmt(l.md)}</td>
      <td class="log-note">${esc(l.note)}</td>
      <td class="text-end text-nowrap">
        <button class="icon-btn" data-act="editLog" title="Edit this log">✎</button>
        <button class="icon-btn danger" data-act="delLog" title="Delete this log">✕</button>
      </td>
    </tr>`;
}

function detailsHtml(t) {
  const span = t.logs.length
    ? `${fmt(loggedOf(t))} Mantis Days in ${t.logs.length} log(s) · start ${startOf(t)} · end ${endOf(t)}`
    : "No time logged yet";
  return `
    <tr class="details" data-details="${t.id}">
      <td></td>
      <td colspan="12">
        <div class="d-flex flex-wrap gap-4 py-1 small">
          <div class="flex-grow-1" style="min-width: 240px; max-width: 420px">
            <div class="text-body-secondary mb-1">Notes</div>
            <div class="notes-text">${t.notes ? esc(t.notes) : '<span class="text-body-secondary">–</span>'}</div>
            <div class="text-body-secondary mt-2">Created ${t.created || "–"}</div>
          </div>
          <div class="flex-grow-1" style="min-width: 420px">
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="text-body-secondary me-auto">Daily logs — ${span}</span>
              <button class="btn btn-sm btn-primary py-0" data-act="log">+ Log time</button>
            </div>
            <table class="table table-sm mb-0 logs">
              <thead><tr><th style="width: 110px">Date</th><th class="text-end" style="width: 100px">Mantis Days</th><th>Note</th><th style="width: 70px"></th></tr></thead>
              <tbody>${t.logs.map(logRowHtml).join("")}</tbody>
            </table>
          </div>
        </div>
      </td>
    </tr>`;
}

// ---------- full render ----------
function render() {
  $("title").textContent = state.title;
  document.title = state.title;
  if (document.activeElement !== $("rate")) $("rate").value = state.rate;
  if (document.activeElement !== $("base")) $("base").value = state.mantisBase;
  if ($("search").value !== view.q) $("search").value = view.q;
  renderStatusFilter();
  document.querySelectorAll("th[data-sort]").forEach((th) => {
    const on = th.dataset.sort === view.sortKey;
    th.classList.toggle("asc", on && view.sortDir === 1);
    th.classList.toggle("desc", on && view.sortDir === -1);
    th.title = "Sort (click again to reverse, a third time to clear)";
  });

  const list = visibleTickets();
  const empty = (text) =>
    `<tr><td colspan="13" class="text-center text-body-secondary py-4">${text}</td></tr>`;
  if (!state.tickets.length)
    tbody.innerHTML = empty(
      "No tickets yet — click “+ Add ticket” or Import a file.",
    );
  else if (!list.length)
    tbody.innerHTML = empty("No tickets match the search / filter.");
  else tbody.innerHTML = list.map(rowHtml).join("");
  renderViewInfo(list);
  renderSummary(list);
}

function renderStatusFilter() {
  const counts = {};
  state.tickets.forEach(
    (t) => (counts[t.status] = (counts[t.status] || 0) + 1),
  );
  const open = state.tickets.filter((t) => !isClosed(t)).length;
  $("statusFilter").innerHTML = [
    ["all", `All statuses (${state.tickets.length})`],
    ["open", `Open — not done / UAT (${open})`],
    ...STATUSES.map((s) => [s.id, `${s.label} (${counts[s.id] || 0})`]),
  ]
    .map(
      ([v, l]) =>
        `<option value="${v}" ${v === view.status ? "selected" : ""}>${l}</option>`,
    )
    .join("");
}

function renderViewInfo(list) {
  $("viewInfo").innerHTML = isCustomView()
    ? `Showing ${list.length} of ${state.tickets.length} · reordering is off
       <button class="btn btn-sm btn-link py-0" id="clearView">Clear</button>`
    : "";
}

function renderSummary(list = visibleTickets()) {
  const s = totals();
  const weekStart = daysAgo(6);
  const doneWeek = state.tickets.filter(
    (t) => isDone(t) && endOf(t) >= weekStart,
  );
  const mdWeek = doneWeek.reduce((a, t) => a + md(t), 0);
  $("summary").innerHTML = [
    statCard(
      "Tickets",
      s.n,
      `${s.done} done${s.uat ? ` · ${s.uat} in UAT` : ""} · ${s.n - s.closed} open${s.blocked ? ` · <span class="text-danger">${s.blocked} blocked</span>` : ""}`,
    ),
    statCard(
      "Days remaining",
      fmt(s.devRemaining),
      `of ${fmt(s.dev)} days total`,
      { hl: true },
    ),
    statCard(
      "Mantis Days remaining",
      fmt(s.rest),
      `of ${fmt(s.md)} Mantis Days total`,
      { hl: true },
    ),
    statCard("Logged", fmt(s.logged), `Mantis Days · ${fmt(s.loggedDev)} days`),
    statCard("Rest", fmt(s.rest), `Mantis Days · ${fmt(s.devRemaining)} days`),
    statCard(
      "Saved time",
      fmtSigned(s.saved),
      `Mantis Days · ${fmtSigned(s.savedDev)} days`,
      {
        valueCls: cls(s.saved),
      },
    ),
    statCard(
      "Done last 7 days",
      doneWeek.length,
      `${fmt(mdWeek)} Mantis Days closed`,
    ),
  ].join("");

  const v = totals({ tickets: list, rate: state.rate });
  const label =
    list.length === s.n
      ? `Total (${s.n} tickets)`
      : `Total (${list.length} of ${s.n} tickets shown)`;
  $("foot").innerHTML = `
    <tr><td></td><td></td><td>${label}</td><td></td>
      <td class="text-end">${fmt(v.dev)}</td><td class="text-end">${fmt(v.md)}</td>
      <td class="text-end">${fmt(v.logged)}</td><td class="text-end">${fmt(v.rest)}</td>
      <td class="text-end ${cls(v.saved)}">${fmtSigned(v.saved)}</td>
      <td class="text-end ${cls(v.saved)}">${fmtSigned(v.savedDev)}</td><td></td><td></td><td></td></tr>`;
}
