// Ticket maths. All amounts except "dev" (your estimate in days) are Mantis Days.

function isDone(t) {
  return t.status === "done";
}
// Done and In UAT tickets are finished from a dev point of view: no rest, read-only
function isClosed(t) {
  return t.status === "done" || t.status === "uat";
}
function md(t, rate = state.rate) {
  return r2(t.dev * rate);
}
// Logged time, start and end all come from the daily logs
function loggedOf(t) {
  return r2(t.logs.reduce((a, l) => a + l.md, 0));
}
function startOf(t) {
  return t.logs.reduce((a, l) => (!a || l.date < a ? l.date : a), "");
}
function endOf(t) {
  return t.logs.reduce((a, l) => (l.date > a ? l.date : a), "");
}
function sortLogs(t) {
  t.logs.sort((a, b) => a.date.localeCompare(b.date));
}
function restOf(t, rate = state.rate) {
  return isClosed(t) ? 0 : r2(Math.max(0, md(t, rate) - loggedOf(t)));
}
function saved(t, rate = state.rate) {
  return r2(md(t, rate) - loggedOf(t) - restOf(t, rate));
}
function savedDays(t) {
  return state.rate ? saved(t) / state.rate : 0;
}
function mantisUrl(id, base = state.mantisBase) {
  return id && base ? base + id : "";
}

function totals(topic = state) {
  const ts = topic.tickets;
  const rate = topic.rate;
  const s = {
    n: ts.length,
    done: ts.filter(isDone).length,
    uat: ts.filter((t) => t.status === "uat").length,
    closed: ts.filter(isClosed).length,
    blocked: ts.filter((t) => t.status === "blocked").length,
    dev: 0,
    md: 0,
    logged: 0,
    rest: 0,
    saved: 0,
  };
  ts.forEach((t) => {
    s.dev += t.dev;
    s.md += md(t, rate);
    s.logged += loggedOf(t);
    s.rest += restOf(t, rate);
    s.saved += saved(t, rate);
  });
  s.devRemaining = rate ? s.rest / rate : 0;
  s.loggedDev = rate ? s.logged / rate : 0;
  s.savedDev = rate ? s.saved / rate : 0;
  return s;
}
