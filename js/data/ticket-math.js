// ============================================================
// TICKET MATHS
//
//   Days        = your estimate, in normal days ("dev")
//   Mantis Days = Days × the topic's rate (for example 1 Day = 0.8 Mantis Days)
//   Logged      = all daily logs added up, in Mantis Days
//   Rest        = Mantis Days − Logged (never below 0). 0 once the ticket is closed.
//   Saved       = Mantis Days − Logged − Rest
//                 (more than 0 = faster than the estimate, less than 0 = slower)
//
// "rate" is the rate of the open topic, unless another one is given.
// ============================================================

// ---------- Status checks ----------

function isDone(ticket) {
  return ticket.status === "done";
}

function isInUat(ticket) {
  return ticket.status === "uat";
}

function isBlocked(ticket) {
  return ticket.status === "blocked";
}

// "Closed" = Done or In UAT: no work left, and the ticket can't be deleted
function isClosed(ticket) {
  return isDone(ticket) || isInUat(ticket);
}

// ---------- One ticket ----------

function mantisDaysOf(ticket, rate = openTopic.rate) {
  return round2(ticket.dev * rate);
}

function loggedOf(ticket) {
  let total = 0;
  for (const log of ticket.logs) total += log.md;
  return round2(total);
}

function restOf(ticket, rate = openTopic.rate) {
  if (isClosed(ticket)) return 0;
  const rest = mantisDaysOf(ticket, rate) - loggedOf(ticket);
  return round2(Math.max(0, rest));
}

function savedOf(ticket, rate = openTopic.rate) {
  return round2(mantisDaysOf(ticket, rate) - loggedOf(ticket) - restOf(ticket, rate));
}

// Saved, but in normal days instead of Mantis Days
function savedDaysOf(ticket) {
  if (!openTopic.rate) return 0;
  return savedOf(ticket) / openTopic.rate;
}

// The first day time was logged ("" when there are no logs)
function startDateOf(ticket) {
  let first = "";
  for (const log of ticket.logs) {
    if (!first || log.date < first) first = log.date;
  }
  return first;
}

// The last day time was logged ("" when there are no logs)
function endDateOf(ticket) {
  let last = "";
  for (const log of ticket.logs) {
    if (log.date > last) last = log.date;
  }
  return last;
}

// Mantis Days logged on one ticket on one day.
// skipLog: a log to leave out (the one you are editing)
function loggedOnDate(ticket, date, skipLog = null) {
  let total = 0;
  for (const log of ticket.logs) {
    if (log.date === date && log !== skipLog) total += log.md;
  }
  return round2(total);
}

// Mantis Days logged on one day, on every ticket of every topic
function loggedOnDay(date, skipLog = null) {
  let total = 0;
  for (const topic of appData.topics) {
    for (const ticket of topic.tickets) total += loggedOnDate(ticket, date, skipLog);
  }
  return round2(total);
}

// Do two tickets point at the same work? True when they have the same
// Mantis number AND the same Jira key (two tickets may share a Mantis
// number when they are different Jira tickets).
// Tickets with neither a Mantis number nor a Jira key never match.
function isSameWork(a, b) {
  const hasNumber = !!(a.mantis || a.jira);
  return hasNumber && a.mantis === b.mantis && (a.jira || "") === (b.jira || "");
}

// Puts the logs in date order, oldest first
function sortLogsByDate(ticket) {
  ticket.logs.sort((a, b) => a.date.localeCompare(b.date));
}

// ---------- A whole topic ----------

// All the numbers of a topic added up
function topicTotals(topic = openTopic) {
  const tickets = topic.tickets;
  const rate = topic.rate;

  const totals = {
    count: tickets.length,
    done: tickets.filter(isDone).length,
    inUat: tickets.filter(isInUat).length,
    closed: tickets.filter(isClosed).length,
    blocked: tickets.filter(isBlocked).length,
    days: 0, // estimates, in days
    mantisDays: 0, // estimates, in Mantis Days
    logged: 0,
    rest: 0,
    saved: 0,
  };

  for (const ticket of tickets) {
    totals.days += ticket.dev;
    totals.mantisDays += mantisDaysOf(ticket, rate);
    totals.logged += loggedOf(ticket);
    totals.rest += restOf(ticket, rate);
    totals.saved += savedOf(ticket, rate);
  }

  // The same numbers in normal days
  totals.daysRemaining = rate ? totals.rest / rate : 0;
  totals.loggedDays = rate ? totals.logged / rate : 0;
  totals.savedDays = rate ? totals.saved / rate : 0;

  return totals;
}
