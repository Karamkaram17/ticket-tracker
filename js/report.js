// Reports for the open topic: Markdown summary (clipboard) and CSV download.
// Both use the tickets currently shown (search / filter / sort applied).

$("copySummaryBtn").onclick = async () => {
  const list = visibleTickets();
  const s = totals();
  const cell = (v) => String(v).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  const lines = [
    `## ${state.title}`,
    "",
    `**${s.done}/${s.n} done**` +
      (s.blocked ? ` · ${s.blocked} blocked` : "") +
      ` · Days remaining: ${fmt(s.devRemaining)} of ${fmt(s.dev)}` +
      ` · Mantis Days remaining: ${fmt(s.rest)} · Logged: ${fmt(s.logged)} MD · Saved: ${fmtSigned(s.saved)} MD`,
    "",
    "| Status | Ticket | Mantis | Days | Logged MD | Rest MD | Saved MD | Start | End | Notes |",
    "|---|---|---|--:|--:|--:|--:|---|---|---|",
    ...list.map((t) => {
      const url = mantisUrl(t.mantis);
      const m = t.mantis
        ? url
          ? `[#${t.mantis}](${url})`
          : `#${t.mantis}`
        : "";
      return `| ${statusLabel(t.status)} | ${cell(t.ticket)} | ${m} | ${fmt(t.dev)} | ${fmt(loggedOf(t))} | ${fmt(restOf(t))} | ${fmtSigned(saved(t))} | ${startOf(t)} | ${endOf(t)} | ${cell(t.notes)} |`;
    }),
  ];
  toast(
    (await copyText(lines.join("\n")))
      ? `Summary copied (${list.length} tickets)`
      : "Could not copy",
  );
};

$("csvBtn").onclick = () => {
  // Match Excel's regional settings: "1,5" + ";" in e.g. French, "1.5" + "," otherwise
  const dec = (1.5).toLocaleString().includes(",") ? "," : ".";
  const sep = dec === "," ? ";" : ",";
  const n = (v) => String(r2(v)).replace(".", dec);
  const q = (v) => {
    v = String(v ?? "");
    if (/^[=+@]/.test(v)) v = "'" + v; // don't let Excel run it as a formula
    return /[";,\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const rows = [
    [
      "Status",
      "Ticket",
      "Mantis",
      "Mantis URL",
      "Days",
      "Mantis Days",
      "Logged",
      "Rest",
      "Saved",
      "Saved Days",
      "Logs",
      "Created",
      "Start",
      "End",
      "Notes",
    ],
    ...visibleTickets().map((t) => [
      q(statusLabel(t.status)),
      q(t.ticket),
      q(t.mantis),
      q(mantisUrl(t.mantis)),
      n(t.dev),
      n(md(t)),
      n(loggedOf(t)),
      n(restOf(t)),
      n(saved(t)),
      n(savedDays(t)),
      t.logs.length,
      t.created,
      startOf(t),
      endOf(t),
      q(t.notes),
    ]),
  ];
  downloadFile(
    "\ufeff" + rows.map((r) => r.join(sep)).join("\r\n"),
    slug(state.title) + ".csv",
    "text/csv;charset=utf-8",
  );
};
