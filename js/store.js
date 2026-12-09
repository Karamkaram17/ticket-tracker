// App state and persistence in localStorage (plus validating imported data)

let loadError = null;
let db = load(); // { topics: [topic, ...] }
let state = null; // the topic currently open
let view = freshView(); // search / filter / sort / open details of the open topic

function freshView() {
  return { q: "", status: "all", sortKey: null, sortDir: 1, open: new Set() };
}

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) return normalizeDb(JSON.parse(raw));
  } catch (e) {
    console.warn("Could not read saved data", e);
    loadError = e;
    // Keep the unreadable data aside so the next save can't wipe it
    if (raw)
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY + "-unreadable", raw);
      } catch (e2) {}
  }
  return { topics: [] };
}

function save() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db));
    if (!loadError) setSaveError(null);
  } catch (e) {
    console.warn("Could not save", e);
    setSaveError(
      `Could not save in this browser (${e.message}). Export now so you don't lose your changes.`,
    );
  }
  scheduleFileWrite();
}

function setSaveError(msg) {
  $("saveError").hidden = !msg;
  $("saveErrorMsg").textContent = msg || "";
}

// ---------- normalizing data read from storage or a file ----------
function normalizeDb(d) {
  if (!d || !Array.isArray(d.topics))
    throw new Error("Invalid data: expected { topics: [...] }");
  const seen = new Set();
  return {
    topics: d.topics.map((t) => {
      const tp = normalizeTopic(t);
      if (seen.has(tp.id)) tp.id = uid();
      seen.add(tp.id);
      return tp;
    }),
  };
}

function normalizeTopic(d) {
  if (!d || !Array.isArray(d.tickets))
    throw new Error("Invalid data: expected { tickets: [...] }");
  const seen = new Set();
  return {
    id: cleanId(d.id),
    title: d.title ? String(d.title) : DEFAULTS.title,
    rate: num(d.rate) || DEFAULTS.rate,
    mantisBase:
      d.mantisBase != null ? String(d.mantisBase) : DEFAULTS.mantisBase,
    archived: !!d.archived,
    tickets: d.tickets.map((t) => {
      const tk = normalizeTicket(t);
      if (seen.has(tk.id)) tk.id = uid();
      seen.add(tk.id);
      return tk;
    }),
  };
}

function normalizeTicket(t) {
  t = t || {};
  const tk = {
    id: cleanId(t.id),
    ticket: String(t.ticket ?? ""),
    mantis: mantisId(t.mantis),
    dev: num(t.dev),
    status: STATUS_IDS.includes(t.status) ? t.status : "todo",
    notes: String(t.notes ?? ""),
    created: dateStr(t.created),
    logs: Array.isArray(t.logs) ? normalizeLogs(t.logs) : migratedLogs(t),
  };
  sortLogs(tk);
  return tk;
}

// A daily log: time spent on a ticket on one day, in Mantis Days
function normalizeLogs(logs) {
  const seen = new Set();
  return logs
    .map((l) => {
      l = l || {};
      const log = {
        id: cleanId(l.id),
        date: dateStr(l.date),
        md: num(l.md),
        note: String(l.note ?? ""),
      };
      if (seen.has(log.id)) log.id = uid();
      seen.add(log.id);
      return log;
    })
    .filter((l) => l.date);
}

// Files from before daily logs had one "logged" total: keep it as a single log
// on the old start date.
function migratedLogs(t) {
  const logged = num(t.logged);
  if (logged <= 0) return [];
  return [
    {
      id: uid(),
      date:
        dateStr(t.started) ||
        dateStr(t.doneAt) ||
        dateStr(t.created) ||
        today(),
      md: logged,
      note: "Total logged before daily logs",
    },
  ];
}

// Accepts a full export ({topics}) or a single topic ({tickets})
function topicsFromFile(d) {
  if (d && Array.isArray(d.topics)) return normalizeDb(d).topics;
  return [normalizeTopic(d)];
}
