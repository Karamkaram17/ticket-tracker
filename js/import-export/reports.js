// ============================================================
// REPORTS
//   - Home page "⋯ → Copy summary": a short status of every topic
//   - Topic page "Copy summary": a Markdown table (for mails / Teams)
//   - Topic page "CSV": a file for Excel, simple or detailed
// The topic reports use the tickets shown (search / filter / sort applied).
// ============================================================

// ---------- Home page: "Copy summary" ----------
async function copyAllTopicsSummary() {
  const activeTopics = appData.topics.filter((topic) => !topic.archived);
  if (!activeTopics.length) return showToast("Nothing to copy");

  const lines = [`Status on ${today()}`, ""];
  for (const topic of activeTopics) {
    const totals = topicTotals(topic);
    let line = `- **${topic.title}**: ${totals.done}/${totals.count} done`;
    if (totals.blocked) line += `, ${totals.blocked} blocked`;
    line += ` · ${formatNumber(totals.daysRemaining)} days remaining (${formatNumber(totals.rest)} MD)`;
    line += ` · saved ${formatSigned(totals.saved)} MD (${formatSigned(totals.savedDays)} days)`;
    lines.push(line);
  }

  const worked = await copyText(lines.join("\n"));
  showToast(worked ? "Summary copied" : "Could not copy");
}

// ---------- Topic page: "Copy summary" (Markdown table) ----------
async function copyTopicSummary() {
  const tickets = visibleTickets();
  const totals = topicTotals();

  let headline = `**${totals.done}/${totals.count} done**`;
  if (totals.blocked) headline += ` · ${totals.blocked} blocked`;
  headline += ` · Days remaining: ${formatNumber(totals.daysRemaining)} of ${formatNumber(totals.days)}`;
  headline += ` · Mantis Days remaining: ${formatNumber(totals.rest)}`;
  headline += ` · Logged: ${formatNumber(totals.logged)} MD · Saved: ${formatSigned(totals.saved)} MD`;

  const lines = [
    `## ${openTopic.title}`,
    "",
    headline,
    "",
    usesJira()
      ? "| Status | Ticket | Mantis | Jira | Days | Logged MD | Rest MD | Saved MD | Start | End | Notes |"
      : "| Status | Ticket | Mantis | Days | Logged MD | Rest MD | Saved MD | Start | End | Notes |",
    usesJira() ? "|---|---|---|---|--:|--:|--:|--:|---|---|---|" : "|---|---|---|--:|--:|--:|--:|---|---|---|",
    ...tickets.map(markdownRow),
  ];

  const worked = await copyText(lines.join("\n"));
  showToast(worked ? `Summary copied (${tickets.length} tickets)` : "Could not copy");
}

function markdownRow(ticket) {
  const cells = [
    statusLabel(ticket.status),
    markdownCell(ticket.ticket),
    markdownMantisLink(ticket),
    ...(usesJira() ? [markdownJiraLink(ticket)] : []),
    formatNumber(ticket.dev),
    formatNumber(loggedOf(ticket)),
    formatNumber(restOf(ticket)),
    formatSigned(savedOf(ticket)),
    startDateOf(ticket),
    endDateOf(ticket),
    markdownCell(ticket.notes),
  ];
  return `| ${cells.join(" | ")} |`;
}

// "|" would break the table, and a new line would end the row
function markdownCell(text) {
  return String(text).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

// "[#5689](https://…)" when there is a link, "#5689" without, "" without a number
function markdownMantisLink(ticket) {
  if (!ticket.mantis) return "";
  const link = mantisLink(ticket.mantis);
  return link ? `[#${ticket.mantis}](${link})` : `#${ticket.mantis}`;
}

// "[PROJ-123](https://…)" when there is a link, "PROJ-123" without, "" without a key
function markdownJiraLink(ticket) {
  if (!ticket.jira) return "";
  const link = jiraLink(ticket.jira);
  return link ? `[${ticket.jira}](${link})` : ticket.jira;
}

// ---------- Topic page: "CSV" (for Excel) ----------
// Excel expects "1,5" and ";" in some countries (e.g. France), "1.5" and "," in others.
// We ask the browser which style this computer uses.
const usesDecimalComma = (1.5).toLocaleString().includes(",");
const CSV_DECIMAL = usesDecimalComma ? "," : ".";
const CSV_SEPARATOR = usesDecimalComma ? ";" : ",";

// Asks which kind of CSV you want, then downloads it
async function chooseAndDownloadCsv() {
  const count = visibleTickets().length;
  const choice = await askChoice(`Download the ${count} ticket${count === 1 ? "" : "s"} shown as CSV (Excel)`, [
    ["simple", "Simple", "One row per ticket, with its totals"],
    ["detailed", "Detailed", "One row per daily log: date, Mantis Days and note (for timesheets)"],
  ]);
  if (choice === "simple") downloadSimpleCsv();
  else if (choice === "detailed") downloadDetailedCsv();
}

// Simple: one row per ticket
function downloadSimpleCsv() {
  const header = [
    ...ticketCsvHeader(),
    "Logged",
    "Rest",
    "Saved",
    "Saved Days",
    "Logs",
    "Created",
    "Start",
    "End",
    "Notes",
  ];
  const rows = visibleTickets().map((ticket) => [
    ...ticketCsvCells(ticket),
    csvNumber(loggedOf(ticket)),
    csvNumber(restOf(ticket)),
    csvNumber(savedOf(ticket)),
    csvNumber(savedDaysOf(ticket)),
    ticket.logs.length,
    ticket.created,
    startDateOf(ticket),
    endDateOf(ticket),
    csvText(ticket.notes),
  ]);
  downloadCsv([header, ...rows], fileNameFrom(openTopic.title) + ".csv");
}

// Detailed: one row per daily log. A ticket without logs still gets one row.
// Adding up the "Logged" column gives the time logged.
function downloadDetailedCsv() {
  const header = [...ticketCsvHeader(), "Date", "Logged", "Log note"];
  const rows = [];
  for (const ticket of visibleTickets()) {
    if (!ticket.logs.length) {
      rows.push([...ticketCsvCells(ticket), "", "", ""]);
    }
    for (const log of ticket.logs) {
      rows.push([...ticketCsvCells(ticket), log.date, csvNumber(log.md), csvText(log.note)]);
    }
  }
  downloadCsv([header, ...rows], fileNameFrom(openTopic.title) + "-detailed.csv");
}

// The first columns, the same in both kinds of CSV.
// The Jira columns are only there when the topic uses Jira.
function ticketCsvHeader() {
  const jiraColumns = usesJira() ? ["Jira", "Jira URL"] : [];
  return ["Status", "Ticket", "Mantis", "Mantis URL", ...jiraColumns, "Tags", "Days", "Mantis Days"];
}

function ticketCsvCells(ticket) {
  const jiraCells = usesJira() ? [csvText(ticket.jira), csvText(jiraLink(ticket.jira))] : [];
  return [
    csvText(statusLabel(ticket.status)),
    csvText(ticket.ticket),
    csvText(ticket.mantis),
    csvText(mantisLink(ticket.mantis)),
    ...jiraCells,
    csvText((ticket.tags || []).join(", ")),
    csvNumber(ticket.dev),
    csvNumber(mantisDaysOf(ticket)),
  ];
}

function downloadCsv(rows, fileName) {
  const lines = rows.map((cells) => cells.join(CSV_SEPARATOR));
  // This invisible mark at the start tells Excel the file is UTF-8 (so accents show correctly)
  const UTF8_MARK = "﻿";
  downloadFile(UTF8_MARK + lines.join("\r\n"), fileName, "text/csv;charset=utf-8");
}

function csvNumber(number) {
  return String(round2(number)).replace(".", CSV_DECIMAL);
}

function csvText(value) {
  let text = String(value ?? "");
  // Text starting with = + or @ would be run by Excel as a formula: add a ' in front
  if (/^[=+@]/.test(text)) text = "'" + text;
  // Text with quotes, separators or new lines goes between quotes
  if (/[";,\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

// ---------- Connect the buttons ----------
byId("copySummaryBtn").onclick = copyTopicSummary;
byId("csvBtn").onclick = chooseAndDownloadCsv;
