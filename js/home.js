// Home page: totals of all topics, topic cards (open, reorder, archive, rename, delete)

function topicCard(tp, i, list) {
  const s = totals(tp);
  const pct = s.n ? Math.round((s.closed / s.n) * 100) : 0;
  const actions = tp.archived
    ? `<button class="icon-btn" data-act="archive" title="Unarchive">↺</button>`
    : `<button class="icon-btn" data-act="moveLeft" title="Move left" ${i === 0 ? "disabled" : ""}>‹</button>
       <button class="icon-btn" data-act="moveRight" title="Move right" ${i === list.length - 1 ? "disabled" : ""}>›</button>
       <button class="icon-btn" data-act="archive" title="Archive">⊟</button>`;
  const mini = (label, value) =>
    `<div><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`;
  return `
    <div class="card topic" data-topic="${tp.id}" tabindex="0" title="Open">
      <div class="card-body d-flex flex-column gap-3">
        <div class="d-flex align-items-start gap-2">
          <h2 class="h6 mb-0 flex-grow-1 text-break">${esc(tp.title)}</h2>
          <div class="d-flex flex-wrap justify-content-end">
            ${actions}
            <button class="icon-btn" data-act="renameTopic" title="Rename">✎</button>
            <button class="icon-btn danger" data-act="delTopic" title="Delete topic">✕</button>
          </div>
        </div>
        <div class="topic-stats">
          ${mini("Tickets", s.n)}
          ${mini("MD remaining", fmt(s.rest))}
          ${mini("Days remaining", fmt(s.devRemaining))}
        </div>
        <div class="progress" style="height: 6px" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar bg-success" style="width: ${pct}%"></div>
        </div>
        <div class="small text-body-secondary">
          ${s.done} of ${s.n} done${s.uat ? ` · ${s.uat} in UAT` : ""}${s.blocked ? ` · <span class="text-danger">${s.blocked} blocked</span>` : ""}
          · logged ${fmt(s.logged)} MD · saved <span class="${cls(s.saved)}">${fmtSigned(s.saved)}</span> MD
          (<span class="${cls(s.saved)}">${fmtSigned(s.savedDev)}</span> days)
        </div>
      </div>
    </div>`;
}

function homeTotals(topics) {
  const g = {
    n: 0,
    done: 0,
    uat: 0,
    closed: 0,
    blocked: 0,
    rest: 0,
    devRemaining: 0,
    logged: 0,
    saved: 0,
    savedDev: 0,
  };
  topics.forEach((tp) => {
    const s = totals(tp);
    Object.keys(g).forEach((k) => (g[k] += s[k]));
  });
  return g;
}

function renderHome() {
  const active = db.topics.filter((t) => !t.archived);
  const archived = db.topics.filter((t) => t.archived);
  const g = homeTotals(active);

  const sum = $("homeSummary");
  sum.hidden = !active.length;
  sum.innerHTML = [
    statCard("Topics", active.length, `${archived.length} archived`),
    statCard(
      "Tickets",
      g.n,
      `${g.done} done${g.uat ? ` · ${g.uat} in UAT` : ""} · ${g.n - g.closed} open${g.blocked ? ` · ${g.blocked} blocked` : ""}`,
    ),
    statCard("Days remaining", fmt(g.devRemaining), "all active topics", {
      hl: true,
    }),
    statCard("Mantis Days remaining", fmt(g.rest), "all active topics", {
      hl: true,
    }),
    statCard("Logged", fmt(g.logged), "Mantis Days"),
    statCard(
      "Saved time",
      fmtSigned(g.saved),
      `Mantis Days · ${fmtSigned(g.savedDev)} days`,
      {
        valueCls: cls(g.saved),
      },
    ),
  ].join("");

  $("topics").innerHTML = active.length
    ? active.map(topicCard).join("")
    : `<div class="card card-body text-center text-body-secondary py-5" style="grid-column: 1 / -1; border-style: dashed">${
        archived.length
          ? "All topics are archived — open “Archived topics” below to bring one back."
          : "No topics yet — click “+ New topic” (e.g. “Hazardous Ticket Tracker”)."
      }</div>`;
  $("archived").hidden = !archived.length;
  $("archivedCount").textContent = archived.length;
  $("archivedTopics").innerHTML = archived.map(topicCard).join("");
}

function moveTopic(tp, dir) {
  const active = db.topics.filter((t) => !t.archived);
  const other = active[active.indexOf(tp) + dir];
  if (!other) return;
  const a = db.topics.indexOf(tp);
  const b = db.topics.indexOf(other);
  [db.topics[a], db.topics[b]] = [db.topics[b], db.topics[a]];
  save();
  renderHome();
}

function onTopicClick(e) {
  const card = e.target.closest("[data-topic]");
  if (!card) return;
  const tp = db.topics.find((t) => t.id === card.dataset.topic);
  const btn = e.target.closest("[data-act]");
  const act = btn ? btn.dataset.act : null;

  if (act === "moveLeft" || act === "moveRight") {
    moveTopic(tp, act === "moveLeft" ? -1 : 1);
    const again = document.querySelector(
      `[data-topic="${tp.id}"] [data-act="${act}"]`,
    );
    if (again && !again.disabled) again.focus();
  } else if (act === "archive") {
    withUndo("", () => {
      tp.archived = !tp.archived;
      return `${tp.archived ? "Archived" : "Unarchived"} "${tp.title}"`;
    });
    renderHome();
  } else if (act === "renameTopic") {
    const name = prompt("Topic name:", tp.title);
    if (name && name.trim()) {
      tp.title = name.trim();
      save();
      renderHome();
    }
  } else if (act === "delTopic") {
    if (
      !confirm(
        `Delete topic "${tp.title}" and its ${tp.tickets.length} tickets?`,
      )
    )
      return;
    withUndo(`Deleted topic "${tp.title}"`, () => {
      db.topics = db.topics.filter((t) => t.id !== tp.id);
    });
    renderHome();
  } else if (!act) {
    location.hash = "topic=" + tp.id;
  }
}

["topics", "archivedTopics"].forEach((id) => {
  $(id).addEventListener("click", onTopicClick);
  $(id).addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".topic"))
      location.hash = "topic=" + e.target.dataset.topic;
  });
});

$("newTopicBtn").onclick = () => {
  const name = prompt("Topic name (e.g. Hazardous Ticket Tracker):");
  if (!name || !name.trim()) return;
  const last = db.topics[db.topics.length - 1];
  const tp = {
    id: uid(),
    title: name.trim(),
    rate: last ? last.rate : DEFAULTS.rate,
    mantisBase: last ? last.mantisBase : DEFAULTS.mantisBase,
    archived: false,
    tickets: [],
  };
  db.topics.push(tp);
  save();
  location.hash = "topic=" + tp.id;
};

$("exportAllBtn").onclick = exportAll;

$("copyAllBtn").onclick = async () => {
  const active = db.topics.filter((t) => !t.archived);
  if (!active.length) return toast("Nothing to copy");
  const lines = [`Status on ${today()}`, ""];
  active.forEach((tp) => {
    const s = totals(tp);
    lines.push(
      `- **${tp.title}**: ${s.done}/${s.n} done` +
        (s.blocked ? `, ${s.blocked} blocked` : "") +
        ` · ${fmt(s.devRemaining)} days remaining (${fmt(s.rest)} MD) · saved ${fmtSigned(s.saved)} MD (${fmtSigned(s.savedDev)} days)`,
    );
  });
  toast(
    (await copyText(lines.join("\n"))) ? "Summary copied" : "Could not copy",
  );
};
