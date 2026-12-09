// Shared constants and small helpers (no app state here)

const $ = (id) => document.getElementById(id);

// Own keys, separate from the old single-file tracker (theme-init.js repeats THEME_KEY)
const LOCAL_STORAGE_KEY = "z-ticket-tracker-data";
const LAST_BACKUP_KEY = "z-ticket-tracker-last-backup";
const THEME_KEY = "z-ticket-tracker-theme";
const IDB_NAME = "z-ticket-tracker";
const DEFAULTS = {
  title: "Ticket Tracker",
  rate: 0.8,
  mantisBase: "https://mantis.coexya.eu/cma-cgm/view.php?id=",
};
const STATUSES = [
  { id: "todo", label: "To do" },
  { id: "progress", label: "In progress" },
  { id: "blocked", label: "Blocked" },
  { id: "waiting", label: "Waiting BA" },
  { id: "uat", label: "In UAT" },
  { id: "done", label: "Done" },
];
const STATUS_IDS = STATUSES.map((s) => s.id);
const statusLabel = (id) =>
  (STATUSES.find((s) => s.id === id) || STATUSES[0]).label;

function uid() {
  return Math.random().toString(36).slice(2, 10);
}
// Ids end up in HTML attributes and CSS selectors: only allow safe characters
function cleanId(v) {
  v = String(v ?? "");
  return /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : uid();
}
function num(v) {
  const n = parseFloat(String(v).replace(",", "."));
  return isFinite(n) ? n : 0;
}
function r2(n) {
  return Math.round(n * 100) / 100;
}
function fmt(n) {
  return r2(n).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}
function fmtSigned(n) {
  n = r2(n);
  return (n > 0 ? "+" : "") + fmt(n);
}
// Green when time was saved, red when over the estimate
function cls(n) {
  n = r2(n);
  return n > 0 ? "text-success" : n < 0 ? "text-danger" : "";
}
function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function slug(s) {
  return (
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "topic"
  );
}

// ---- dates ----
const pad = (n) => String(n).padStart(2, "0");
function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function today() {
  return isoDate(new Date());
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
}
function dateStr(v) {
  v = String(v ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
}
function ago(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 90) return "just now";
  if (s < 5400) return Math.round(s / 60) + " min ago";
  if (s < 129600) return Math.round(s / 3600) + " h ago";
  return Math.round(s / 86400) + " days ago";
}

// ---- Mantis ----
// Keep only the Mantis number (also accepts a pasted full URL)
function mantisId(v) {
  v = String(v ?? "");
  const fromUrl = v.match(/id=(\d+)/);
  return fromUrl ? fromUrl[1] : v.replace(/\D/g, "");
}
// "5689 - title" / "#5689 title" → "5689"
function leadingNum(s) {
  const m = String(s).match(/^\s*#?(\d{3,})\b/);
  return m ? m[1] : "";
}

// ---- files & clipboard ----
function downloadFile(content, name, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  const stamp = `${isoDate(d)}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  a.download = name.replace(/(\.\w+)$/, `-${stamp}$1`);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function downloadJson(obj, name) {
  downloadFile(
    JSON.stringify(obj, null, 2),
    name + ".json",
    "application/json",
  );
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}
