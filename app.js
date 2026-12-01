/* ===== Application script section 1 ===== */
(function propertyOSSpatialX() {
  "use strict";
  document.addEventListener("click", function (event) {
    const trigger = event.target.closest('[data-action="scroll-customization"]');
    if (!trigger) return;
    const target =
      document.getElementById("customizationStudio") ||
      document.querySelector("#more .custom-grid");
    if (target) {
      target.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    }
  });
  // Add helpful shortcut affordance without changing the existing command-palette implementation.
  document.addEventListener("keydown", function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      const palette = document.getElementById("commandPaletteTrigger");
      if (palette && !event.defaultPrevented) {
        /* Existing palette shortcut remains the source of truth. */
      }
    }
  });
  // Prevent ambient motion from running when the document is hidden; CSS remains the fallback.
  document.addEventListener("visibilitychange", function () {
    document.documentElement.dataset.spxHidden = document.hidden ? "true" : "false";
  });
})();

/* ===== Application script section 2 ===== */
/*
  PROPERTYOS COMPONENT MAP (single-file build)
  1. App shell + navigation / dashboard
  2. Property, tenant, lease and payment workflows
  3. Wallet, pass studio, documents and reporting
  4. Customization Studio + appearance preferences
  5. Local data, persistence and export/print helpers
  6. Progressive enhancements: spatial effects, window manager,
     notifications, sounds/media, launch screen and mobile gestures

  Maintenance note: keep new feature code in a named, scoped IIFE and
  avoid embedding a literal HTML script-closing tag in this script; escape its slash in
  HTML template strings so the browser does not terminate this script early.
*/
/* ============================================================
   PropertyOS — Application
   ============================================================ */

const STORAGE_KEY = "propertyOS_wallet_v2";
const SNAPSHOT_KEY = "propertyOS_recovery_snapshots_v1";

const INITIAL_DATA = {
  settings: {
    workspace: "Lotus Property Group",
    theme: "system",
    logoUrl: "",
    accent: "#0071e3",
    defaultElecRate: 8,
    currencyCode: "INR",
    dateFormat: "DD MMM YYYY",
    defaultRent: 0,
    defaultDeposit: 0,
    defaultWater: 0,
    lateFee: 0,
    graceDays: 5,
    invoicePrefix: "INV",
    paymentInstructions: "",
    defaultUpi: "",
    spatialStudio: {
      accent: "#2997ff",
      glow: 65,
      depth: 70,
      speed: 6,
      style: "glass",
      background: "image",
      motion: "float",
      preset: "ocean",
      backgroundImage: "",
    },
    savedSpatialThemes: [],
  },
  properties: [
    {
      id: "p1",
      name: "Sunrise Apartments",
      type: "Apartment",
      address: "Indiranagar, Bengaluru",
      units: 18,
      image: "",
      logo: "SA",
    },
    {
      id: "p2",
      name: "Cedar Villa",
      type: "Villa",
      address: "Jubilee Hills, Hyderabad",
      units: 1,
      image: "",
      logo: "CV",
    },
    {
      id: "p3",
      name: "Harbor View",
      type: "Apartment",
      address: "Bandra West, Mumbai",
      units: 24,
      image: "",
      logo: "HV",
    },
  ],
  leases: [],
  maintenance: [],
  expenses: [],
  documents: [],
  workflows: [
    {
      id: "wf-rent",
      name: "Rent due reminder",
      description: "Prepare a reminder before the rent due date",
      trigger: "3 days before due date",
      channel: "WhatsApp draft",
      enabled: true,
    },
    {
      id: "wf-overdue",
      name: "Overdue follow-up",
      description: "Flag unpaid balances for review",
      trigger: "1 day after due date",
      channel: "In-app queue",
      enabled: true,
    },
    {
      id: "wf-lease",
      name: "Lease renewal alert",
      description: "Surface leases approaching expiry",
      trigger: "30 days before expiry",
      channel: "Workspace alert",
      enabled: true,
    },
    {
      id: "wf-maint",
      name: "Maintenance escalation",
      description: "Highlight urgent or overdue requests",
      trigger: "When priority is urgent",
      channel: "Operations queue",
      enabled: false,
    },
  ],
  automationLog: [],
  tenants: [
    {
      id: "t1",
      name: "Raja Kumar",
      property: "Sunrise Apartments",
      unit: "Room 01",
      rent: 2000,
      deposit: 5000,
      elecPrev: 1200,
      elecCurr: 1256,
      elecRate: 8,
      water: 200,
      paidAmount: 0,
      upi: "bhimupo2025@ybl",
      phone: "9876543210",
      status: "RENT DUE",
      skin: "amber",
    },
    {
      id: "t2",
      name: "Aarav Sharma",
      property: "Cedar Villa",
      unit: "Suite 08",
      rent: 12500,
      deposit: 25000,
      elecPrev: 500,
      elecCurr: 600,
      elecRate: 8,
      water: 300,
      paidAmount: 13600,
      upi: "aarav@oksbi",
      phone: "9876543211",
      status: "PAID RECEIPT",
      skin: "emerald",
    },
    {
      id: "t3",
      name: "Priya Verma",
      property: "Harbor View",
      unit: "Flat 2A",
      rent: 8500,
      deposit: 15000,
      elecPrev: 200,
      elecCurr: 275,
      elecRate: 8,
      water: 250,
      paidAmount: 0,
      upi: "priya@icici",
      phone: "9876543212",
      status: "RENT DUE",
      skin: "blue",
    },
  ],
  payments: [
    {
      id: "rcpt-1041",
      tenantId: "t2",
      amount: 13600,
      date: "2026-10-05",
      method: "UPI",
      invoiceId: "",
      reference: "",
    },
  ],
  invoices: [],
  deposits: [],
  auditLog: [],
  archiveBin: [],
};
const SKINS = [
  "blue",
  "amber",
  "emerald",
  "titanium",
  "violet",
  "rose",
  "teal",
  "midnight",
  "copper",
  "ruby",
  "lavender",
  "ocean",
  "sunset",
  "forest",
  "sapphire",
];

/* ---------- Data ---------- */
function validDB(d) {
  return !!d && typeof d === "object" && Array.isArray(d.tenants) && Array.isArray(d.payments);
}
function normalize(d) {
  d.settings = {
    workspace: "Lotus Property Group",
    theme: "system",
    logoUrl: "",
    accent: "#0071e3",
    defaultElecRate: 8,
    currencyCode: "INR",
    dateFormat: "DD MMM YYYY",
    defaultRent: 0,
    defaultDeposit: 0,
    defaultWater: 0,
    lateFee: 0,
    graceDays: 5,
    invoicePrefix: "INV",
    paymentInstructions: "",
    defaultUpi: "",
    spatialStudio: {
      accent: "#2997ff",
      glow: 65,
      depth: 70,
      speed: 6,
      style: "glass",
      background: "image",
      motion: "float",
      preset: "ocean",
      backgroundImage: "",
    },
    savedSpatialThemes: [],
    ...(d.settings || {}),
  };
  d.settings.spatialStudio = {
    accent: "#2997ff",
    glow: 65,
    depth: 70,
    speed: 6,
    style: "glass",
    background: "image",
    motion: "float",
    preset: "ocean",
    backgroundImage: "",
    ...(d.settings.spatialStudio || {}),
  };
  d.settings.savedSpatialThemes = Array.isArray(d.settings.savedSpatialThemes)
    ? d.settings.savedSpatialThemes
    : [];
  d.properties = Array.isArray(d.properties)
    ? d.properties
    : Array.isArray(d.tenants)
      ? [...new Set(d.tenants.map((t) => String(t.property || "Property")))].map((name, i) => ({
          id: "migrated-p-" + i,
          name,
          type: "Other",
          address: "",
          units: 0,
          image: "",
          logo: "",
        }))
      : [];
  d.leases = Array.isArray(d.leases) ? d.leases : [];
  d.maintenance = Array.isArray(d.maintenance) ? d.maintenance : [];
  d.expenses = Array.isArray(d.expenses) ? d.expenses : [];
  d.documents = Array.isArray(d.documents) ? d.documents : [];
  d.workflows = Array.isArray(d.workflows) ? d.workflows : structuredClone(INITIAL_DATA.workflows);
  d.automationLog = Array.isArray(d.automationLog) ? d.automationLog : [];
  d.invoices = Array.isArray(d.invoices) ? d.invoices : [];
  d.deposits = Array.isArray(d.deposits) ? d.deposits : [];
  d.auditLog = Array.isArray(d.auditLog) ? d.auditLog : [];
  d.archiveBin = Array.isArray(d.archiveBin)
    ? d.archiveBin.filter(
        (a) => a && typeof a === "object" && a.record && typeof a.collection === "string",
      )
    : [];
  d.properties = d.properties.map((x, i) => ({
    id: String(x.id || "p-" + i),
    name: String(x.name || "Property"),
    type: String(x.type || "Other"),
    address: String(x.address || ""),
    units: Math.max(0, Number(x.units) || 0),
    image: String(x.image || ""),
    logo: String(x.logo || ""),
    gallery: Array.isArray(x.gallery) ? x.gallery : [],
  }));
  d.leases = d.leases.map((x, i) => ({
    id: String(x.id || "lease-" + i),
    tenantId: String(x.tenantId || ""),
    start: String(x.start || ""),
    end: String(x.end || ""),
    rent: Math.max(0, Number(x.rent) || 0),
    status: String(x.status || "Active"),
  }));
  d.maintenance = d.maintenance.map((x, i) => ({
    id: String(x.id || "mt-" + i),
    property: String(x.property || ""),
    unit: String(x.unit || ""),
    issue: String(x.issue || ""),
    priority: String(x.priority || "Normal"),
    status: String(x.status || "Open"),
    vendor: String(x.vendor || ""),
    date: String(x.date || new Date().toISOString().slice(0, 10)),
    cost: Math.max(0, Number(x.cost) || 0),
    beforePhoto: x.beforePhoto || "",
    afterPhoto: x.afterPhoto || "",
  }));
  d.expenses = d.expenses.map((x, i) => ({
    id: String(x.id || "ex-" + i),
    property: String(x.property || ""),
    category: String(x.category || "Other"),
    amount: Math.max(0, Number(x.amount) || 0),
    date: String(x.date || ""),
    note: String(x.note || ""),
  }));
  d.documents = d.documents.map((x, i) => ({
    id: String(x.id || "doc-" + i),
    title: String(x.title || "Document"),
    type: String(x.type || "Other"),
    related: String(x.related || ""),
    ref: String(x.ref || ""),
    date: String(x.date || new Date().toISOString().slice(0, 10)),
  }));
  d.workflows = d.workflows.map((x, i) => ({
    id: String(x.id || "wf-" + i),
    name: String(x.name || "Workflow"),
    description: String(x.description || ""),
    trigger: String(x.trigger || "Manual"),
    channel: String(x.channel || "In-app"),
    enabled: x.enabled !== false,
  }));
  d.automationLog = d.automationLog.slice(0, 100).map((x) => ({
    id: String(x.id || Date.now()),
    message: String(x.message || "Activity"),
    date: String(x.date || new Date().toISOString()),
  }));
  d.tenants = d.tenants.map((t, i) => ({
    id: String(t.id ?? "t-" + i + "-" + Date.now()),
    name: String(t.name || "Unnamed tenant"),
    property: String(t.property || "Property"),
    unit: String(t.unit || "Unit"),
    rent: +t.rent || 0,
    deposit: +t.deposit || 0,
    elecPrev: +t.elecPrev || 0,
    elecCurr: +t.elecCurr || 0,
    elecRate: +t.elecRate || 0,
    water: +t.water || 0,
    paidAmount: +t.paidAmount || 0,
    upi: String(t.upi || ""),
    phone: String(t.phone || ""),
    status: String(t.status || "RENT DUE"),
    skin: SKINS.includes(t.skin) ? t.skin : "blue",
  }));
  d.payments = d.payments.map((p, i) => ({
    id: String(p.id || "rcpt-" + (1000 + i)),
    tenantId: String(p.tenantId),
    amount: Math.max(0, +p.amount || 0),
    date: String(p.date || ""),
    method: String(p.method || "UPI"),
    invoiceId: String(p.invoiceId || ""),
    reference: String(p.reference || ""),
    allocations: Array.isArray(p.allocations)
      ? p.allocations
          .filter((a) => a && a.invoiceId && Number(a.amount) > 0)
          .map((a) => ({
            invoiceId: String(a.invoiceId),
            amount: Math.max(0, Number(a.amount) || 0),
          }))
      : undefined,
  }));
  d.invoices = d.invoices.map((x, i) => ({
    id: String(x.id || "inv-" + i),
    tenantId: String(x.tenantId || ""),
    period: String(x.period || ""),
    issueDate: String(x.issueDate || ""),
    dueDate: String(x.dueDate || ""),
    rent: Math.max(0, Number(x.rent) || 0),
    electricity: Math.max(0, Number(x.electricity) || 0),
    water: Math.max(0, Number(x.water) || 0),
    lateFee: Math.max(0, Number(x.lateFee) || 0),
    total: Math.max(0, Number(x.total) || 0),
  }));
  d.deposits = d.deposits.map((x, i) => ({
    id: String(x.id || "dep-" + i),
    tenantId: String(x.tenantId || ""),
    type: ["received", "refund", "deduction"].includes(x.type) ? x.type : "received",
    amount: Math.max(0, Number(x.amount) || 0),
    date: String(x.date || ""),
    note: String(x.note || ""),
  }));
  d.auditLog = d.auditLog.slice(0, 1000).map((x, i) => ({
    id: String(x.id || "audit-" + i),
    message: String(x.message || "Record updated"),
    date: String(x.date || new Date().toISOString()),
    details: x.details && typeof x.details === "object" ? x.details : undefined,
  }));
  return d;
}
// Existing-but-invalid storage is a recovery condition, never a reason to overwrite it.
let dbLoadWarning = false;
function loadDB() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    dbLoadWarning = true;
    return normalize(structuredClone(INITIAL_DATA));
  }
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      if (validDB(parsed)) return normalize(parsed);
    } catch (e) {
      console.error("Saved workspace could not be loaded; original data was preserved.", e);
    }
    dbLoadWarning = true;
    return normalize(structuredClone(INITIAL_DATA));
  }
  return normalize(structuredClone(INITIAL_DATA));
}
let db = loadDB();
// Keep the last known durable state so a failed write cannot leave the UI showing
// changes that will disappear on reload. localStorage writes are atomic per key.
let lastPersistedDB = structuredClone(db);
let persistenceFailurePending = false;
const PERSISTENCE_ERROR =
  "Could not save: browser storage may be full or blocked. Export a backup and free storage space.";
function persist() {
  let serialized;
  try {
    serialized = JSON.stringify(db);
    localStorage.setItem(STORAGE_KEY, serialized);
    lastPersistedDB = structuredClone(db);
    return true;
  } catch (e) {
    console.error("Workspace persistence failed", e);
    db = structuredClone(lastPersistedDB);
    persistenceFailurePending = true;
    toast(PERSISTENCE_ERROR);
    // Keep the failure message authoritative over a success toast emitted by a
    // legacy caller in the same synchronous action, then clear the one-shot flag.
    setTimeout(() => {
      persistenceFailurePending = false;
    }, 0);
    return false;
  }
}

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const safeImage = (url) => {
  const value = String(url || "").trim();
  if (/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};
const formatMoney = (n) => {
  const currency = ["INR", "USD", "GBP", "EUR"].includes(db?.settings?.currencyCode)
    ? db.settings.currencyCode
    : "INR";
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);
};
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const fmtDate = (iso) => {
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d)) return iso;
  const f = db?.settings?.dateFormat || "DD MMM YYYY";
  if (f === "DD/MM/YYYY")
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  if (f === "MM/DD/YYYY")
    return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
  if (f === "YYYY-MM-DD")
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const byId = (id) =>
  db.tenants.find((t) => t.id === id) ||
  db.archiveBin.find((a) => a.collection === "tenants" && a.record && a.record.id === id)?.record;
const initials = (n) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
const AV = ["#0071e3", "#248a3d", "#bf4800", "#8944ab", "#c4262e", "#007d8a"];
const avatar = (n) =>
  `<span class="avatar" style="background:${AV[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % AV.length]}">${esc(initials(n))}</span>`;

/* ---------- Audit / Snapshots ---------- */
function auditFinancial(message, details = {}) {
  db.auditLog.unshift({
    id: "audit-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    message: String(message),
    date: new Date().toISOString(),
    details: details && Object.keys(details).length ? structuredClone(details) : undefined,
  });
  db.auditLog = db.auditLog.slice(0, 1000);
}
function readSnapshots() {
  try {
    const v = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || "[]");
    return Array.isArray(v)
      ? v.filter((x) => x && typeof x.payload === "string" && typeof x.checksum === "string")
      : [];
  } catch {
    return [];
  }
}
function writeSnapshots(list) {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list.slice(0, 5)));
    return true;
  } catch (e) {
    toast("Could not save a local snapshot. Export a JSON backup instead.");
    return false;
  }
}
function makeSnapshot(reason = "Manual snapshot") {
  const payload = JSON.stringify(db);
  const snap = {
    id: "snap-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    createdAt: new Date().toISOString(),
    reason,
    payload,
    checksum: backupChecksum(payload),
    counts: backupCounts(db),
  };
  const list = readSnapshots();
  list.unshift(snap);
  if (!writeSnapshots(list)) return false;
  auditFinancial("Recovery snapshot created: " + reason, { action: "snapshot-created" });
  persist();
  renderAuditCenter();
  renderSnapshotList();
  return true;
}
function renderSnapshotList() {
  const root = $("#snapshotRows");
  if (!root) return;
  const list = readSnapshots();
  const status = $("#snapshotStatus");
  if (status)
    status.textContent = list.length
      ? `${list.length} local snapshot(s) · newest ${new Date(list[0].createdAt).toLocaleString()}`
      : "No local snapshots yet.";
  root.innerHTML = list.length
    ? list
        .map(
          (x) =>
            `<div class="row"><span class="tile" style="background:#248a3d">✓</span><div class="row-main"><p class="row-title">${esc(x.reason || "Recovery snapshot")}</p><p class="row-sub">${esc(new Date(x.createdAt).toLocaleString())} · ${esc(
              Object.entries(x.counts || {})
                .map(([k, v]) => k + ": " + v)
                .join(" · "),
            )}</p></div><button class="btn btn-tint btn-sm" data-action="restore-snapshot" data-id="${esc(x.id)}">Restore</button><button class="btn btn-gray btn-sm" data-action="download-snapshot" data-id="${esc(x.id)}">Download</button></div>`,
        )
        .join("")
    : `<div class="row"><div class="row-main"><p class="row-title">No snapshots saved</p><p class="row-sub">Create one before a major edit or reset.</p></div></div>`;
}
function renderAuditCenter() {
  const root = $("#auditHistoryRows");
  if (!root) return;
  const q = ($("#auditSearch")?.value || "").trim().toLowerCase();
  const rows = (db.auditLog || [])
    .filter(
      (a) =>
        !q ||
        [a.message, a.date, JSON.stringify(a.details || {})].join(" ").toLowerCase().includes(q),
    )
    .slice(0, 150);
  root.innerHTML = rows.length
    ? rows
        .map(
          (a) =>
            `<div class="row"><span class="tile" style="background:#636366">${icon("history")}</span><div class="row-main"><p class="row-title">${esc(a.message)}</p><p class="row-sub">${esc(new Date(a.date).toLocaleString())}${a.details ? " · " + esc(JSON.stringify(a.details).slice(0, 220)) : ""}</p></div></div>`,
        )
        .join("")
    : `<div class="row"><div class="row-main"><p class="row-title">No matching history</p><p class="row-sub">Changes recorded by supported workflows appear here.</p></div></div>`;
}
function restoreSnapshot(id) {
  const snap = readSnapshots().find((x) => x.id === id);
  if (!snap) return toast("Snapshot not found.");
  if (backupChecksum(snap.payload) !== snap.checksum)
    return toast("Snapshot checksum failed. Nothing changed.");
  let parsed;
  try {
    parsed = JSON.parse(snap.payload);
    validateBackupData(parsed);
  } catch (e) {
    return toast("Snapshot rejected: " + (e.message || "invalid data"));
  }
  if (
    !confirm(
      `Restore snapshot from ${new Date(snap.createdAt).toLocaleString()}?\n\nThis replaces the current workspace. A safety snapshot will be created first.`,
    )
  )
    return;
  if (!makeSnapshot("Pre-restore safety snapshot")) return;
  const previous = db;
  db = normalize(parsed);
  auditFinancial("Workspace restored from recovery snapshot.");
  if (!persist()) {
    db = previous;
    render();
    renderAuditCenter();
    renderSnapshotList();
    return;
  }
  render();
  renderAuditCenter();
  renderSnapshotList();
  toast("Snapshot restored and validated.");
}
function downloadSnapshot(id) {
  const snap = readSnapshots().find((x) => x.id === id);
  if (!snap) return toast("Snapshot not found.");
  const envelope = {
    format: "PropertyOSBackup",
    version: 1,
    createdAt: snap.createdAt,
    checksum: backupChecksum(snap.payload),
    counts: snap.counts,
    data: JSON.parse(snap.payload),
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(envelope, null, 2)], { type: "application/json" }),
  );
  a.download = `propertyos-snapshot-${snap.createdAt.slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportAuditCSV() {
  const rows = [...(db.auditLog || [])];
  const quote = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const csv = [
    ["Date", "Event", "Details"].map(quote).join(","),
    ...rows.map((a) => [a.date, a.message, JSON.stringify(a.details || {})].map(quote).join(",")),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `propertyos-audit-${todayISO()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Audit history exported.");
}
function backupChecksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
function backupCounts(d) {
  return {
    tenants: (d.tenants || []).length,
    properties: (d.properties || []).length,
    invoices: (d.invoices || []).length,
    payments: (d.payments || []).length,
    expenses: (d.expenses || []).length,
    deposits: (d.deposits || []).length,
    leases: (d.leases || []).length,
    maintenance: (d.maintenance || []).length,
  };
}
function validateBackupData(d) {
  if (!validDB(d)) throw new Error("Missing tenant or payment arrays");
  const arrays = [
    "tenants",
    "payments",
    "properties",
    "invoices",
    "expenses",
    "deposits",
    "leases",
    "maintenance",
    "documents",
    "archiveBin",
    "auditLog",
    "workflows",
    "automationLog",
  ];
  for (const key of arrays)
    if (d[key] !== undefined && !Array.isArray(d[key]))
      throw new Error("Invalid " + key + " collection");
  for (const t of d.tenants)
    if (
      !t ||
      typeof t.id !== "string" ||
      !t.id.trim() ||
      typeof t.name !== "string" ||
      !t.name.trim()
    )
      throw new Error("Invalid tenant record");
  const assertUniqueIds = (items, label) => {
    const ids = new Set();
    for (const item of items || []) {
      if (!item || typeof item.id !== "string" || !item.id.trim())
        throw new Error("Invalid " + label + " record");
      if (ids.has(item.id)) throw new Error("Duplicate " + label + " ID: " + item.id);
      ids.add(item.id);
    }
  };
  assertUniqueIds(d.tenants, "tenant");
  assertUniqueIds(d.payments, "payment");
  assertUniqueIds(d.invoices || [], "invoice");
  assertUniqueIds(d.properties || [], "property");
  assertUniqueIds(d.deposits || [], "deposit");
  assertUniqueIds(d.leases || [], "lease");
  const tenantIds = new Set([
    ...(d.tenants || []).map((x) => x.id),
    ...(d.archiveBin || [])
      .filter((x) => x.collection === "tenants" && x.record)
      .map((x) => String(x.record.id || "")),
  ]);
  const invoiceIds = new Set((d.invoices || []).map((x) => x.id));
  for (const p of d.payments) {
    if (!p || !p.id || !Number.isFinite(Number(p.amount)) || Number(p.amount) < 0)
      throw new Error("Invalid payment record");
    if (p.tenantId && !tenantIds.has(String(p.tenantId)))
      throw new Error("Payment references an unknown tenant");
    const allocations = Array.isArray(p.allocations) ? p.allocations : [];
    let allocated = 0;
    for (const a of allocations) {
      if (
        !a ||
        !invoiceIds.has(String(a.invoiceId)) ||
        !Number.isFinite(Number(a.amount)) ||
        Number(a.amount) <= 0
      )
        throw new Error("Invalid payment allocation");
      allocated += Number(a.amount);
    }
    if (allocated > Number(p.amount) + 0.009)
      throw new Error("Payment allocations exceed the receipt amount");
    if (p.invoiceId && !invoiceIds.has(String(p.invoiceId)))
      throw new Error("Payment references an unknown invoice");
  }
  for (const i of d.invoices || []) {
    if (!i || !i.id || !Number.isFinite(Number(i.total)) || Number(i.total) < 0)
      throw new Error("Invalid invoice record");
    if (i.tenantId && !tenantIds.has(String(i.tenantId)))
      throw new Error("Invoice references an unknown tenant");
  }
  for (const e of d.expenses || [])
    if (!e || !Number.isFinite(Number(e.amount)) || Number(e.amount) < 0)
      throw new Error("Invalid expense record");
  for (const dpt of d.deposits || [])
    if (
      !dpt ||
      !Number.isFinite(Number(dpt.amount)) ||
      Number(dpt.amount) < 0 ||
      !tenantIds.has(String(dpt.tenantId || ""))
    )
      throw new Error("Invalid deposit record");
  const counts = backupCounts(d);
  if (
    counts.tenants > 10000 ||
    counts.payments > 100000 ||
    counts.invoices > 100000 ||
    counts.expenses > 100000 ||
    counts.properties > 10000 ||
    counts.deposits > 100000 ||
    counts.leases > 100000 ||
    counts.maintenance > 100000
  )
    throw new Error("Backup exceeds record limits");
  return counts;
}
function exportJSON() {
  try {
    const data = JSON.parse(JSON.stringify(db));
    const counts = validateBackupData(data);
    const payload = JSON.stringify(data);
    const envelope = {
      format: "PropertyOSBackup",
      version: 1,
      createdAt: new Date().toISOString(),
      checksum: backupChecksum(payload),
      counts,
      data,
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(envelope, null, 2)], { type: "application/json" }),
    );
    a.download = `propertyos-backup-${todayISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const title = $("#backupStatusTitle"),
      detail = $("#backupStatusText");
    if (title) title.textContent = "Backup exported and validated";
    if (detail)
      detail.textContent = `${counts.tenants} tenants · ${counts.payments} payments · ${counts.invoices} invoices · Checksum ${envelope.checksum}`;
    db.settings.lastBackupAt = new Date().toISOString();
    persist();
    refreshBackupStatus(true);
    toast("Verified backup exported.");
  } catch (err) {
    toast("Backup was not exported: " + (err.message || "data validation failed"));
  }
}
function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  if (file.size > 10 * 1024 * 1024) {
    toast("Backup is too large (max 10 MB).");
    e.target.value = "";
    return;
  }
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      let data,
        legacy = false,
        counts;
      if (parsed && parsed.format === "PropertyOSBackup") {
        if (parsed.version !== 1 || !parsed.data || typeof parsed.checksum !== "string")
          throw new Error("Unsupported backup version");
        const payload = JSON.stringify(parsed.data);
        if (backupChecksum(payload) !== parsed.checksum) throw new Error("Checksum mismatch");
        data = parsed.data;
        counts = validateBackupData(data);
        if (parsed.counts && JSON.stringify(parsed.counts) !== JSON.stringify(backupCounts(data)))
          throw new Error("Record counts mismatch");
      } else {
        data = parsed;
        legacy = true;
        counts = validateBackupData(data);
      }
      const restored = normalize(JSON.parse(JSON.stringify(data)));
      const summary = `${counts.tenants} tenants, ${counts.properties} properties, ${counts.invoices} invoices, ${counts.payments} payments.`;
      if (
        !confirm(
          `Backup validation passed.\n\n${summary}${legacy ? "\n\nOlder backup without a checksum." : "\n\nChecksum verified."}\n\nRestoring replaces current data. Continue?`,
        )
      )
        return;
      const previous = db;
      db = restored;
      if (!persist()) {
        db = previous;
        return;
      }
      render();
      const title = $("#backupStatusTitle"),
        detail = $("#backupStatusText");
      if (title)
        title.textContent = legacy ? "Legacy backup restored" : "Backup validated and restored";
      if (detail) detail.textContent = summary;
      toast("Backup restored.");
    } catch (err) {
      const title = $("#backupStatusTitle"),
        detail = $("#backupStatusText");
      if (title) title.textContent = "Backup validation failed";
      if (detail)
        detail.textContent =
          err.message === "Checksum mismatch"
            ? "The file appears corrupted. Current data was not changed."
            : "Not a valid supported PropertyOS backup.";
      toast("Backup rejected.");
    } finally {
      e.target.value = "";
    }
  };
  reader.readAsText(file);
}
function resetDemo() {
  if (
    !confirm("Reset all data to the demo state? A local recovery snapshot will be created first.")
  )
    return;
  if (!makeSnapshot("Before reset to demo data")) return;
  const previous = db;
  db = normalize(structuredClone(INITIAL_DATA));
  auditFinancial("Demo data restored.");
  if (!persist()) {
    db = previous;
    render();
    return;
  }
  sentIds.clear();
  Object.keys(flipped).forEach((k) => delete flipped[k]);
  render();
  toast("Demo data restored.");
}

/* ---------- Invoice / Payment math ---------- */
function paymentAllocations(p) {
  if (Array.isArray(p.allocations)) return p.allocations;
  return p.invoiceId ? [{ invoiceId: p.invoiceId, amount: Number(p.amount) || 0 }] : [];
}
function allocatedPaymentAmount(p) {
  return paymentAllocations(p).reduce((s, a) => s + Math.max(0, Number(a.amount) || 0), 0);
}
function unallocatedPaymentAmount(p) {
  return Math.max(0, (Number(p.amount) || 0) - allocatedPaymentAmount(p));
}
function invoicePaid(inv) {
  return db.payments.reduce(
    (sum, p) =>
      sum +
      paymentAllocations(p)
        .filter((a) => a.invoiceId === inv.id)
        .reduce((n, a) => n + Math.max(0, Number(a.amount) || 0), 0),
    0,
  );
}
function invoiceBalance(inv) {
  return Math.max(0, inv.total - invoicePaid(inv));
}
function invoiceStatus(inv) {
  const paid = invoicePaid(inv);
  if (paid >= inv.total) return "Paid";
  if (paid > 0) return "Partially paid";
  if (inv.dueDate && inv.dueDate < todayISO()) return "Overdue";
  return "Unpaid";
}
function calc(t) {
  const elec = Math.max(0, t.elecCurr - t.elecPrev) * t.elecRate;
  const legacyGross = Math.max(0, Number(t.rent) || 0) + elec + Math.max(0, Number(t.water) || 0);
  const tenantInvoices = db.invoices.filter((i) => i.tenantId === t.id);
  if (tenantInvoices.length) {
    const gross = tenantInvoices.reduce((s, i) => s + Math.max(0, Number(i.total) || 0), 0);
    const invoiceIds = new Set(tenantInvoices.map((i) => i.id));
    const paid = db.payments
      .filter((p) => p.tenantId === t.id)
      .reduce(
        (sum, p) =>
          sum +
          paymentAllocations(p)
            .filter((a) => invoiceIds.has(a.invoiceId))
            .reduce((n, a) => n + Math.max(0, Number(a.amount) || 0), 0),
        0,
      );
    return { elec, gross, paid, net: Math.max(0, gross - paid) };
  }
  const paid = Math.max(0, Number(t.paidAmount) || 0);
  return { elec, gross: legacyGross, paid, net: Math.max(0, legacyGross - paid) };
}
const STATUS = {
  "PAID RECEIPT": ["Paid", "green"],
  "PARTIALLY PAID": ["Partially paid", "orange"],
  "RENT DUE": ["Rent due", "orange"],
  OVERDUE: ["Overdue", "red"],
};
function statusKey(t) {
  const c = calc(t);
  if (c.net <= 0 && c.gross > 0) return "PAID RECEIPT";
  if (t.status === "OVERDUE") return "OVERDUE";
  return c.paid > 0 ? "PARTIALLY PAID" : "RENT DUE";
}
const statusMeta = (key) => {
  const m = STATUS[key] || STATUS["RENT DUE"];
  return { label: m[0], tone: m[1] };
};
const tag = (key) => {
  const m = statusMeta(key);
  return `<span class="tag ${m.tone}">${m.label}</span>`;
};

function upiLink(t, amount) {
  if (!t.upi || !(amount > 0)) return "";
  return `upi://pay?pa=${encodeURIComponent(t.upi)}&pn=${encodeURIComponent(t.name)}&am=${amount}&cu=INR`;
}
function sanitizePhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.length === 10) return "91" + d;
  if (d.length === 12 && d.startsWith("91")) return d;
  return null;
}

/* ---------- Icons ---------- */
const ICONS = {
  history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.5 9.8V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.8"/><path d="M10 20v-5.2h4V20"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  wallet:
    '<rect x="2.8" y="5" width="18.4" height="14" rx="3.2"/><path d="M2.8 10h18.4"/><path d="M6.5 15h3.5"/>',
  people:
    '<circle cx="9" cy="8" r="3.2"/><path d="M3.2 19.5c.3-3.2 2.7-5.2 5.8-5.2s5.5 2 5.8 5.2"/><circle cx="17.2" cy="9.2" r="2.4"/><path d="M16.6 14.2c2.6-.2 4.3 1.4 4.6 4.3"/>',
  rupee: '<path d="M7 5.5h10M7 9.5h10M7.5 5.5c4.2 0 6 1.7 6 4s-2 4-6 4H7l7 5.5"/>',
  sliders:
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  send: '<path d="M20.5 3.5 10.2 13.8"/><path d="M20.5 3.5 14 20.5l-3.8-6.7L3.5 10z"/>',
  layers:
    '<rect x="3.5" y="8" width="13" height="12" rx="3"/><path d="M7.5 8v-.8A3.2 3.2 0 0 1 10.7 4h6.1A3.2 3.2 0 0 1 20 7.2v6.1a3.2 3.2 0 0 1-3.2 3.2h-.3"/>',
  ellipsis:
    '<circle cx="5.5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  folder:
    '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:
    '<path d="M3 3l18 18"/><path d="M10.6 5.2A9.8 9.8 0 0 1 12 5c5 0 8.5 4.3 9.5 7-.4 1.1-1.2 2.5-2.4 3.7M6.6 6.7C4.4 8.2 3.1 10.4 2.5 12c1 2.7 4.5 7 9.5 7 1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.4l2.1 1.2M17.7 15.4l2.1 1.2M4.2 16.6l2.1-1.2M17.7 8.6l2.1-1.2"/>',
  chevL: '<path d="m15 6-6 6 6 6"/>',
  flip: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L19.5 9"/><path d="M19.5 4.5V9H15"/><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1L4.5 15"/><path d="M4.5 19.5V15H9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m7.8 12.4 2.9 2.9 5.5-6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.2 4.2"/>',
  contrast:
    '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  archive:
    '<rect x="3" y="5" width="18" height="4" rx="1"/><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M9 13h6"/>',
  alert:
    '<path d="M10.3 4.4 2.9 17.2A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.8L13.7 4.4a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/>',
  tool: '<path d="M14.5 6.5a4.5 4.5 0 0 0-5.9 5.9L3.5 17.5a2.1 2.1 0 0 0 3 3l5.1-5.1a4.5 4.5 0 0 0 5.9-5.9l-2.8 2.8-3-3z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  chart:
    '<rect x="4" y="11" width="3.6" height="9" rx="1"/><rect x="10.2" y="4" width="3.6" height="16" rx="1"/><rect x="16.4" y="8" width="3.6" height="12" rx="1"/>',
  briefcase:
    '<rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3 13h18"/>',
  sparkle:
    '<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 10.9 10.1 9z"/><path d="M19 3v3M17.5 4.5h3"/>',
  bolt: '<path d="M13 3 5.5 13.2h5.2L10 21l8-10.5h-5.4z"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1" fill="currentColor" stroke="none"/><circle cx="4.8" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.8" cy="17.5" r="1" fill="currentColor" stroke="none"/>',
  doc: '<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h4M9 13h6M9 16.5h6"/>',
};
const icon = (n, c = "") =>
  `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ""}</svg>`;

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  // A success message must never mask a failed durable write in the same action.
  if (persistenceFailurePending && msg !== PERSISTENCE_ERROR) {
    msg = PERSISTENCE_ERROR;
    persistenceFailurePending = false;
  }
  const t = $("#toast");
  if (!t) {
    console.warn(msg);
    return;
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3600);
}

/* ---------- Navigation ---------- */
const SUB_PAGES = [
  "studio",
  "batch",
  "settings",
  "properties",
  "operations",
  "reports",
  "automation",
];
let titleObserver;
function switchTab(id) {
  if (!document.getElementById(id) || !document.getElementById(id).classList.contains("page"))
    id = "overview";
  $$(".page").forEach((p) => p.classList.toggle("active", p.id === id));
  $$("[data-nav]").forEach((b) => {
    const covers = (b.dataset.covers || b.dataset.tab).split(" ");
    if (covers.includes(id)) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  const workspaceLabel = db?.settings?.workspace || "PropertyOS Workspace";
  const systemWorkspace = document.getElementById("systemWorkspace");
  if (systemWorkspace) systemWorkspace.textContent = workspaceLabel;
  const page = document.getElementById(id);
  $("#barTitle").textContent = page.dataset.title;
  document.title = `${page.dataset.title} – PropertyOS`;
  document.body.dataset.sub = SUB_PAGES.includes(id) ? "1" : "0";
  window.scrollTo(0, 0);
  watchTitle(page);
  if (document.readyState === "complete") {
    try {
      history.replaceState(null, "", "#" + id);
    } catch (e) {}
  }
  if (id === "wallet") requestAnimationFrame(() => layoutWalletFan());
}
function watchTitle(page) {
  titleObserver?.disconnect();
  const bar = $("#bar"),
    h = $(".large-title", page);
  bar.classList.remove("scrolled");
  if (!h) return;
  titleObserver = new IntersectionObserver(
    ([e]) => bar.classList.toggle("scrolled", !e.isIntersecting),
    { rootMargin: "-60px 0px 0px 0px" },
  );
  titleObserver.observe(h);
}

/* ---------- Theme (delegates to the unified visual preferences) ---------- */
function applyTheme() {
  const V = window.PropertyOSVisual,
    t = V ? V.get().theme : db.settings.theme || "system";
  $$("#themeSeg button").forEach((b) =>
    b.setAttribute("aria-checked", String(b.dataset.value === t)),
  );
}
function setTheme(v) {
  db.settings.theme = v;
  persist();
  if (window.PropertyOSVisual) window.PropertyOSVisual.set({ theme: v }, { save: true });
  applyTheme();
}
function quickTheme() {
  const V = window.PropertyOSVisual,
    dark = V ? V.effectiveDark() : matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(dark ? "light" : "dark");
}

/* ============================================================
   SVG COVER ART (offline-safe, deterministic)
   ============================================================ */
const COVER_ART_CACHE = new Map();
function coverArt(type, i) {
  const key =
    (/villa|house|bungalow/i.test(type || "") ? "v" : "b") + ((((Number(i) || 0) % 5) + 5) % 5);
  if (COVER_ART_CACHE.has(key)) return COVER_ART_CACHE.get(key);
  const P = [
    ["#1b2a4e", "#d9663e", "#f4b860"],
    ["#0f2744", "#3b82c4", "#9bd0f5"],
    ["#2a1b3d", "#c2527a", "#f0a287"],
    ["#10303a", "#2f8f83", "#a6e3c8"],
    ["#1c2331", "#6b7fd7", "#c3c9f5"],
  ];
  const n = Number(key.slice(1)),
    [c1, c2, c3] = P[n],
    villa = key[0] === "v";
  let seed = (n + 11) * 7919;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let lit = "",
    dark = "",
    shapes = "";
  const win = (x, y, w, h) => {
    const d = `M${x} ${y}h${w}v${h}h-${w}z`;
    if (rnd() > 0.38) lit += d;
    else dark += d;
  };
  if (villa) {
    shapes +=
      '<path d="M92 214h296v88H92zM172 166h196v52H172z" fill="#0a111f"/><path d="M84 208h312v8H84zM164 160h212v8H164z" fill="#05080f"/><rect x="30" y="306" width="420" height="46" fill="url(#pool)"/>';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) win(106 + c * 46, 228 + r * 34, 34, 24);
    for (let c = 0; c < 4; c++) win(186 + c * 42, 176, 30, 30);
    [
      [470, 228],
      [58, 244],
    ].forEach(([x, y]) => {
      shapes += `<path d="M${x} 306Q${x + 7} ${y + 40} ${x} ${y}" stroke="#05080f" stroke-width="5" fill="none"/>`;
      [-55, -20, 15, 50].forEach((a) => {
        shapes += `<ellipse cx="${x}" cy="${y}" rx="30" ry="6" fill="#05080f" transform="rotate(${a} ${x} ${y})"/>`;
      });
    });
  } else {
    [
      [34, 96, 170],
      [136, 86, 224],
      [232, 110, 190],
      [352, 92, 238],
      [452, 100, 158],
    ].forEach(([x, w, h], k) => {
      const y = 302 - h;
      shapes += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${k % 2 ? "#0b1324" : "#0e182c"}"/>`;
      for (let r = 0; r < Math.floor((h - 14) / 28); r++)
        for (let c = 0; c < Math.floor((w - 8) / 20); c++)
          win(x + 9 + c * 20, y + 12 + r * 28, 11, 16);
    });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".62" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient><radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c3}" stop-opacity=".95"/><stop offset="1" stop-color="${c3}" stop-opacity="0"/></radialGradient><linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c3}" stop-opacity=".55"/><stop offset="1" stop-color="${c1}" stop-opacity=".9"/></linearGradient></defs><rect width="600" height="400" fill="url(#sky)"/><circle cx="${villa ? 470 : 300}" cy="290" r="170" fill="url(#sun)"/><rect y="302" width="600" height="98" fill="#070c17"/>${shapes}<path d="${dark}" fill="#1a2640" opacity=".9"/><path d="${lit}" fill="#ffd58a" opacity=".85"/></svg>`;
  const uri = "data:image/svg+xml," + encodeURIComponent(svg);
  COVER_ART_CACHE.set(key, uri);
  return uri;
}

/* ============================================================
   SPATIAL DECK (Overview)
   ============================================================ */
let spatialSelected = 0;
let spatialSpread = false;
let spatialFlippedId = "";
let spatialBgDraft = "";

function studioSettings() {
  return (
    db.settings.spatialStudio ||
    (db.settings.spatialStudio = {
      accent: "#2997ff",
      glow: 65,
      depth: 70,
      speed: 6,
      style: "glass",
      background: "image",
      motion: "float",
    })
  );
}
function applySpatialStudio() {
  const st = studioSettings(),
    stage = $("#spatialStage");
  if (!stage) return;
  stage.dataset.bg = st.background || "image";
  stage.dataset.cardStyle = st.style || "glass";
  stage.dataset.motion = st.motion || "float";
  const backdrop = stage.querySelector(".spatial-backdrop"),
    custom = safeImage(st.backgroundImage || "");
  if (backdrop) {
    if ((st.background || "image") === "image" && custom) {
      backdrop.style.backgroundImage = `linear-gradient(180deg,rgba(4,13,28,.42),rgba(4,13,28,.68)),url("${custom.replace(/"/g, "%22")}")`;
    } else {
      /* Remove any previous inline image so the selected environment can take effect. */
      backdrop.style.removeProperty("background-image");
    }
  }
  const glow = Math.max(0, Math.min(100, Number(st.glow ?? 65)));
  const depth = Math.max(0, Math.min(100, Number(st.depth ?? 70)));
  const speed = Math.max(3, Math.min(14, Number(st.speed ?? 6)));
  document.documentElement.style.setProperty("--spatial-glow", String(glow));
  document.documentElement.style.setProperty("--spatial-glow-percent", glow + "%");
  document.documentElement.style.setProperty(
    "--spatial-glow-soft-percent",
    Math.round(glow * 0.35) + "%",
  );
  document.documentElement.style.setProperty("--spatial-depth", String(depth));
  document.documentElement.style.setProperty(
    "--spatial-depth-shadow",
    Math.round(12 + depth * 0.32) + "px",
  );
  document.documentElement.style.setProperty(
    "--spatial-float-offset",
    "-" + Math.round(depth / 10) + "px",
  );
  document.documentElement.style.setProperty("--spatial-speed", String(speed));
  document.documentElement.style.setProperty("--spatial-accent", st.accent || "#2997ff");
}
function renderSpatialDeck() {
  const deck = $("#spatialDeck"),
    stage = $("#spatialStage");
  if (!deck || !stage) return;
  const props = db.properties || [];
  stage.classList.toggle("is-spread", spatialSpread);
  const toggle = $("#spatialSpread");
  if (toggle) {
    toggle.textContent = spatialSpread ? "Stack cards" : "Spread cards";
    toggle.setAttribute("aria-pressed", String(spatialSpread));
  }
  const count = $("#spatialCount");
  if (count) count.textContent = plural(props.length, "property card", "property cards");
  const position = $("#spatialPosition");
  if (position)
    position.textContent = String(
      Math.min(spatialSelected + 1, Math.max(1, Math.min(props.length, 7))),
    ).padStart(2, "0");
  if (!props.length) {
    deck.innerHTML =
      '<div class="spatial-empty"><div><b>Your first property is waiting</b><p>Add a property and its card will appear here, floating in your portfolio.</p><button class="btn btn-primary" data-action="tab" data-tab="properties">＋ Add a property</button></div></div>';
    return;
  }
  const shown = props.slice(0, 7),
    n = shown.length;
  deck.innerHTML = shown
    .map((p, i) => {
      const tenantCount = db.tenants.filter(
        (t) => String(t.property || "").toLowerCase() === String(p.name || "").toLowerCase(),
      ).length;
      const image = safeImage(p.image) || coverArt(p.type, i);
      const status = String(p.status || "")
        .toLowerCase()
        .includes("maint")
        ? "Maintenance"
        : tenantCount
          ? "Occupied"
          : "Available";
      const statusClass =
        status === "Occupied" ? "occupied" : status === "Maintenance" ? "maintenance" : "";
      const center = i === spatialSelected;
      const offsets = [
        { x: 0, y: 0, z: 80, r: 0, s: 1 },
        { x: -125, y: 13, z: 35, r: -6, s: 0.94 },
        { x: 130, y: 10, z: 25, r: 6, s: 0.92 },
        { x: -225, y: 28, z: 0, r: -10, s: 0.84 },
        { x: 225, y: 25, z: -8, r: 9, s: 0.82 },
        { x: -285, y: 48, z: -25, r: -12, s: 0.74 },
        { x: 285, y: 45, z: -30, r: 11, s: 0.72 },
      ];
      const o = offsets[i] || offsets[0],
        rel = i - spatialSelected;
      const spreadX = (i - (n - 1) / 2) * Math.min(150, 560 / Math.max(1, n - 1)),
        spreadY = Math.abs(i - spatialSelected) * 7;
      const style = `--x:${o.x}px;--y:${o.y}px;--z:${o.z}px;--rot:${o.r}deg;--scale:${o.s};--delay:${i * -0.65}s;--spread-x:${spreadX}px;--spread-y:${spreadY}px;--spread-z:${center ? 65 : 0}px;--spread-rot:${(i - (n - 1) / 2) * 2.5}deg;z-index:${center ? 15 : 10 - Math.abs(rel)}`;
      const rent = db.tenants
        .filter(
          (t) => String(t.property || "").toLowerCase() === String(p.name || "").toLowerCase(),
        )
        .reduce((s, t) => s + Math.max(0, Number(t.rent) || 0), 0);
      const flipped = spatialFlippedId === p.id;
      return `<article tabindex="0" role="group" class="spatial-card${center ? " is-selected" : ""}${flipped ? " is-flipped" : ""}" draggable="true" style="${style}" data-property-id="${esc(p.id)}" data-action="spatial-card" data-index="${i}" aria-label="${esc(p.name)} property card">
      <div class="spatial-card-inner">
        <div class="spatial-face front" style="background-image:linear-gradient(180deg,rgba(0,0,0,.02),rgba(0,0,0,.08)),url('${esc(image).replace(/'/g, "%27")}')">
          <span class="sp-card-top"><span class="sp-card-brand">${esc(p.logo || db.settings.workspace || "PropertyOS")}</span><span class="spatial-status ${statusClass}">${status}</span></span>
          <span class="sp-card-index">${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}</span>
          <span class="sp-card-bottom"><h3>${esc(p.name)}</h3><p class="sp-address">⌖ ${esc(p.address || p.type || "Location not added")}</p><span class="sp-meta"><span>${Math.max(0, Number(p.units) || 0)} units</span><span>${tenantCount} tenants</span><span class="sp-rent">${formatMoney(rent)} <small>/mo</small></span></span></span>
          <button type="button" class="sp-card-flip" data-action="spatial-flip" data-id="${esc(p.id)}" aria-label="Flip card">↻ Flip</button>
        </div>
        <div class="spatial-face back">
          <span class="sp-back-eyebrow">PROPERTY PROFILE</span>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.address || p.type || "Location not added")}</p>
          <div class="sp-back-stats">
            <span><b>${Math.max(0, Number(p.units) || 0)}</b><small>Total units</small></span>
            <span><b>${tenantCount}</b><small>Linked tenants</small></span>
            <span><b>${formatMoney(rent)}</b><small>Monthly rent</small></span>
          </div>
          <p style="opacity:.8;font-size:11px">${esc(p.type || "Residential property")} · ${status}</p>
          <button type="button" class="sp-card-flip sp-card-unflip" data-action="spatial-flip" data-id="${esc(p.id)}" aria-label="Flip card back">↻ Return to cover</button>
        </div>
      </div>
    </article>`;
    })
    .join("");
  if (window.matchMedia && window.matchMedia("(max-width:760px)").matches) {
    $$(".spatial-card", deck).forEach((card, i) => {
      const rel = i - spatialSelected;
      card.style.setProperty("--x", `${rel * 12}px`);
      card.style.setProperty("--y", `${Math.abs(rel) * 8}px`);
      card.style.setProperty("--z", `${-Math.abs(rel) * 12}px`);
      card.style.setProperty("--rot", `${rel * 3}deg`);
      card.style.setProperty("--scale", `${Math.max(0.78, 1 - Math.abs(rel) * 0.055)}`);
    });
  }
}
function selectSpatialCard(index) {
  const count = (db.properties || []).length;
  if (!count) return;
  spatialSelected =
    (((Number(index) || 0) % Math.min(count, 7)) + Math.min(count, 7)) % Math.min(count, 7);
  renderSpatialDeck();
}
function moveSpatialSelection(delta) {
  const count = Math.min((db.properties || []).length, 7);
  if (!count) return;
  selectSpatialCard((spatialSelected + delta + count) % count);
}
function toggleSpatialFlip(id) {
  spatialFlippedId = spatialFlippedId === id ? "" : id;
  renderSpatialDeck();
}

/* Drag & drop reorder */
let spatialDragId = "";
document.addEventListener("dragstart", (e) => {
  const card = e.target.closest(".spatial-card");
  if (!card) return;
  spatialDragId = card.dataset.propertyId || "";
  card.classList.add("is-dragging");
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", spatialDragId);
  }
});
document.addEventListener("dragover", (e) => {
  const card = e.target.closest(".spatial-card");
  if (!card || !spatialDragId) return;
  e.preventDefault();
  card.classList.add("drop-target");
  if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
});
document.addEventListener("dragleave", (e) => {
  const card = e.target.closest(".spatial-card");
  if (card) card.classList.remove("drop-target");
});
document.addEventListener("drop", (e) => {
  const target = e.target.closest(".spatial-card");
  if (!target || !spatialDragId) return;
  e.preventDefault();
  const from = db.properties.findIndex((p) => p.id === spatialDragId),
    to = db.properties.findIndex((p) => p.id === target.dataset.propertyId);
  if (from >= 0 && to >= 0 && from !== to) {
    const [item] = db.properties.splice(from, 1);
    db.properties.splice(to, 0, item);
    spatialSelected = to;
    persist();
    renderSpatialDeck();
    renderProperties();
    toast("Property card order updated.");
  }
  spatialDragId = "";
  $$(".spatial-card").forEach((c) => c.classList.remove("drop-target", "is-dragging"));
});
document.addEventListener("dragend", () => {
  spatialDragId = "";
  $$(".spatial-card").forEach((c) => c.classList.remove("drop-target", "is-dragging"));
});

/* ============================================================
   SPATIAL WALLET STUDIO
   ============================================================ */
function spatialThemeSnapshot() {
  const st = studioSettings();
  return {
    accent: st.accent || "#2997ff",
    glow: Number(st.glow ?? 65),
    depth: Number(st.depth ?? 70),
    speed: Number(st.speed ?? 6),
    style: st.style || "glass",
    preset: st.preset || "ocean",
    motion: st.motion || "float",
    background: st.background || "image",
    backgroundImage: st.backgroundImage || "",
  };
}
function savedSpatialThemes() {
  if (!Array.isArray(db.settings.savedSpatialThemes)) db.settings.savedSpatialThemes = [];
  return db.settings.savedSpatialThemes;
}
function renderSpatialThemeGallery() {
  const sel = $("#savedThemeSelect");
  if (!sel) return;
  const themes = savedSpatialThemes(),
    previous = sel.value;
  sel.innerHTML =
    '<option value="">Current unsaved look</option>' +
    themes.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("");
  if (themes.some((t) => t.id === previous)) sel.value = previous;
  const chosen = themes.find((t) => t.id === sel.value);
  if (chosen && $("#savedThemeName")) $("#savedThemeName").value = chosen.name;
}
function setSpatialThemeControls(t) {
  const v = t.settings || t;
  const set = (id, val) => {
    const el = $(id);
    if (el && val !== undefined && val !== null) el.value = val;
  };
  set("#spStudioAccent", v.accent);
  set("#spStudioGlow", v.glow);
  set("#spStudioDepth", v.depth);
  set("#spStudioSpeed", v.speed);
  set("#spStudioStyle", v.style);
  set("#spStudioPreset", v.preset);
  set("#spStudioMotion", v.motion);
  set("#spStudioBackground", v.background);
  set("#spStudioBgUrl", /^https?:\/\//i.test(v.backgroundImage || "") ? v.backgroundImage : "");
  const st = studioSettings();
  Object.assign(st, {
    accent: v.accent,
    glow: Number(v.glow),
    depth: Number(v.depth),
    speed: Number(v.speed),
    style: v.style,
    preset: v.preset,
    motion: v.motion,
    background: v.background,
    backgroundImage: v.backgroundImage || "",
  });
  applySpatialStudio();
  updateSpatialStudioPreview();
}
function previewSavedSpatialTheme() {
  const id = $("#savedThemeSelect")?.value,
    theme = savedSpatialThemes().find((t) => t.id === id);
  if (!theme) return toast("Choose a saved theme to preview.");
  setSpatialThemeControls(theme);
  if ($("#themeGalleryStatus"))
    $("#themeGalleryStatus").textContent =
      `Previewing "${theme.name}". Save appearance to keep this active look.`;
  toast(`Previewing ${theme.name}.`);
}
function saveNamedSpatialTheme() {
  const name = $("#savedThemeName")?.value.trim().slice(0, 40);
  if (!name) return toast("Enter a name for this theme first.");
  const themes = savedSpatialThemes(),
    existing = themes.find((t) => t.name.toLowerCase() === name.toLowerCase());
  const item = {
    id: existing?.id || "theme-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    settings: spatialThemeSnapshot(),
    updatedAt: new Date().toISOString(),
  };
  if (existing) Object.assign(existing, item);
  else themes.push(item);
  persist();
  renderSpatialThemeGallery();
  $("#savedThemeSelect").value = item.id;
  if ($("#themeGalleryStatus"))
    $("#themeGalleryStatus").textContent =
      `Saved "${name}". Property-specific identities are unchanged.`;
  toast(`Theme "${name}" saved.`);
}
function duplicateSpatialTheme() {
  const id = $("#savedThemeSelect")?.value,
    source = savedSpatialThemes().find((t) => t.id === id);
  if (!source) return toast("Choose a saved theme to duplicate.");
  const name = (($("#savedThemeName")?.value.trim() || source.name) + " Copy").slice(0, 40);
  const copy = {
    id: "theme-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    settings: { ...source.settings },
    updatedAt: new Date().toISOString(),
  };
  savedSpatialThemes().push(copy);
  persist();
  renderSpatialThemeGallery();
  $("#savedThemeSelect").value = copy.id;
  $("#savedThemeName").value = name;
  if ($("#themeGalleryStatus"))
    $("#themeGalleryStatus").textContent = `Duplicated "${source.name}" as "${name}".`;
  toast("Theme duplicated.");
}
function deleteSpatialTheme() {
  const id = $("#savedThemeSelect")?.value,
    theme = savedSpatialThemes().find((t) => t.id === id);
  if (!theme) return toast("Choose a saved theme to delete.");
  if (!confirm(`Delete the saved theme "${theme.name}"? This does not delete properties.`)) return;
  db.settings.savedSpatialThemes = savedSpatialThemes().filter((t) => t.id !== id);
  persist();
  renderSpatialThemeGallery();
  if ($("#savedThemeName")) $("#savedThemeName").value = "";
  if ($("#themeGalleryStatus"))
    $("#themeGalleryStatus").textContent = "Theme deleted. Your current appearance is unchanged.";
  toast("Saved theme deleted.");
}
function populateSpatialStudio() {
  const select = $("#spStudioProperty");
  if (!select) return;
  const props = db.properties || [];
  select.innerHTML = props
    .map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`)
    .join("");
  if (props.length) {
    if (!props.some((p) => p.id === select.value))
      select.value = props[Math.min(spatialSelected, props.length - 1)].id;
    loadSpatialPropertyStudio();
  }
  const st = studioSettings();
  $("#spStudioAccent").value = st.accent || "#2997ff";
  $("#spStudioGlow").value = st.glow ?? 65;
  $("#spStudioDepth").value = st.depth ?? 70;
  $("#spStudioSpeed").value = st.speed ?? 6;
  $("#spStudioStyle").value = st.style || "glass";
  $("#spStudioPreset").value = st.preset || "ocean";
  $("#spStudioMotion").value = st.motion || "float";
  $("#spStudioBackground").value = st.background || "image";
  if ($("#spStudioBgUrl"))
    $("#spStudioBgUrl").value = /^https?:\/\//i.test(st.backgroundImage || "")
      ? st.backgroundImage
      : "";
  spatialBgDraft = "";
  applySpatialStudio();
  updateSpatialStudioPreview();
  renderSpatialThemeGallery();
}
function loadSpatialPropertyStudio() {
  const p = db.properties.find((x) => x.id === $("#spStudioProperty")?.value);
  if (!p) return;
  $("#spStudioLogo").value = p.logo || "";
  $("#spStudioImageUrl").value = /^https?:\/\//i.test(p.image || "") ? p.image : "";
  $("#spStudioUpload").value = "";
}
function updateSpatialStudioPreview() {
  const accent = $("#spStudioAccent")?.value || "#2997ff",
    glow = $("#spStudioGlow")?.value || 65,
    depth = $("#spStudioDepth")?.value || 70,
    speed = $("#spStudioSpeed")?.value || 6;
  const prev = $("#spStudioPreview");
  if (prev) {
    prev.style.boxShadow = `0 0 ${Math.round(Number(glow) * 0.35)}px ${accent}88`;
    prev.style.borderColor = accent;
  }
  const g = $("#spStudioGlowValue"),
    d = $("#spStudioDepthValue"),
    s = $("#spStudioSpeedValue");
  if (g) g.textContent = glow + "%";
  if (d) d.textContent = depth + "%";
  if (s) s.textContent = speed + " sec";
}
function applySpatialPreset(name) {
  const presets = {
    ocean: { accent: "#2997ff", style: "glass", background: "image" },
    aurora: { accent: "#a78bfa", style: "blur", background: "gradient" },
    forest: { accent: "#34d399", style: "glass", background: "gradient" },
    champagne: { accent: "#d6b46a", style: "solid", background: "image" },
    graphite: { accent: "#a1a1aa", style: "solid", background: "solid" },
    rose: { accent: "#fb7185", style: "blur", background: "gradient" },
  };
  const p = presets[name];
  if (!p) return;
  $("#spStudioAccent").value = p.accent;
  $("#spStudioStyle").value = p.style;
  $("#spStudioBackground").value = p.background;
  updateSpatialStudioPreview();
  const st = studioSettings();
  st.accent = p.accent;
  st.style = p.style;
  st.background = p.background;
  st.preset = name;
  applySpatialStudio();
}
function openSpatialStudio() {
  populateSpatialStudio();
  $("#spatialStudioBackdrop")?.classList.add("is-open");
  document.body.style.overflow = "hidden";
  $("#spStudioProperty")?.focus();
}
function closeSpatialStudio() {
  spatialBgDraft = "";
  $("#spatialStudioBackdrop")?.classList.remove("is-open");
  document.body.style.overflow = "";
  applySpatialStudio();
}
function saveSpatialStudio() {
  const p = db.properties.find((x) => x.id === $("#spStudioProperty").value);
  if (p) {
    p.logo = $("#spStudioLogo").value.trim();
    const url = $("#spStudioImageUrl").value.trim();
    if (url) p.image = safeImage(url);
    else if (/^https?:\/\//i.test(p.image || "")) p.image = "";
  }
  const st = studioSettings();
  st.accent = $("#spStudioAccent").value;
  st.glow = Number($("#spStudioGlow").value);
  st.depth = Number($("#spStudioDepth").value);
  st.speed = Number($("#spStudioSpeed").value);
  st.style = $("#spStudioStyle").value;
  st.preset = $("#spStudioPreset").value;
  st.motion = $("#spStudioMotion").value;
  st.background = $("#spStudioBackground").value;
  const bgUrl = safeImage($("#spStudioBgUrl")?.value.trim() || "");
  st.backgroundImage = spatialBgDraft || bgUrl || st.backgroundImage || "";
  spatialBgDraft = "";
  persist();
  applySpatialStudio();
  renderSpatialDeck();
  renderProperties();
  renderWallet();
  closeSpatialStudio();
  toast("Spatial appearance saved.");
}
function resetSpatialStudio() {
  db.settings.spatialStudio = {
    accent: "#2997ff",
    glow: 65,
    depth: 70,
    speed: 6,
    style: "glass",
    preset: "ocean",
    motion: "float",
    background: "image",
    backgroundImage: "",
  };
  spatialBgDraft = "";
  populateSpatialStudio();
  applySpatialStudio();
  renderSpatialDeck();
  toast("Spatial appearance reset.");
}
function uploadSpatialCover(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Choose an image file.");
  if (file.size > 1200 * 1024) return toast("Please choose an image under 1.2 MB.");
  const reader = new FileReader();
  reader.onload = () => {
    const p = db.properties.find((x) => x.id === $("#spStudioProperty").value);
    if (!p) return;
    p.image = String(reader.result || "");
    $("#spStudioImageUrl").value = "";
    renderSpatialDeck();
    toast("Cover preview updated. Save appearance to keep it.");
  };
  reader.onerror = () => toast("Could not read that image file.");
  reader.readAsDataURL(file);
}
function uploadSpatialBackground(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Choose an image file.");
  if (file.size > 1200 * 1024) return toast("Choose a background image under 1.2 MB.");
  const reader = new FileReader();
  reader.onload = () => {
    spatialBgDraft = String(reader.result || "");
    if ($("#spStudioBgUrl")) $("#spStudioBgUrl").value = "";
    const stage = $("#spatialStage"),
      backdrop = stage?.querySelector(".spatial-backdrop");
    if (backdrop)
      backdrop.style.backgroundImage = `linear-gradient(180deg,rgba(4,13,28,.42),rgba(4,13,28,.68)),url("${spatialBgDraft}")`;
    toast("Background preview updated. Save appearance to keep it.");
  };
  reader.onerror = () => toast("Could not read that background image.");
  reader.readAsDataURL(file);
}

/* ============================================================
   WALLET
   ============================================================ */
let stackExpanded = false;
let walletQuery = "";
let walletView = "passes";
let selectedPassId = "";
const flipped = {};

function drawQR(el, text, size) {
  if (!el) return;
  el.innerHTML = "";
  if (!text) {
    el.innerHTML = icon("checkCircle", "big-check");
    return;
  }
  if (typeof QRCode === "undefined") {
    el.innerHTML = '<span class="qr-off">QR needs internet</span>';
    return;
  }
  new QRCode(el, {
    text,
    width: size,
    height: size,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.M,
  });
}
function passFace(d, withQr) {
  return `<div class="pass">
    <div class="pass-top">
      <div class="pass-brand"><span class="pass-logo">${db.settings.logoUrl ? `<img src="${esc(safeImage(db.settings.logoUrl))}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px">` : icon("home")}</span><div><b>${esc(db.settings.workspace || "PropertyOS")}</b><span class="sub">${esc(d.property)}</span></div></div>
      <span class="pass-pill">${esc(d.statusLabel)}</span>
    </div>
    <div class="pass-mid"><p class="pass-label">Net payable</p><p class="pass-amount">${formatMoney(d.net)}</p></div>
    <div class="pass-bot">
      <div><p class="pass-name">${esc(d.name)}</p><p class="pass-unit">${esc(d.unit)}</p></div>
      ${withQr ? `<div class="qr-tile"><div class="qr-slot" id="studioQr"></div></div>` : `<span class="pass-hint">${icon("flip")}Flip for QR</span>`}
    </div>
  </div>`;
}
function passWrapHTML(t) {
  const c = calc(t),
    key = statusKey(t),
    settled = c.net <= 0;
  const prop = db.properties.find((p) => p.name.toLowerCase() === t.property.toLowerCase());
  const cover = safeImage(prop?.image || "");
  const coverStyle = cover
    ? ` style="background-image:linear-gradient(145deg,rgba(0,0,0,.13),rgba(0,0,0,.4)),url('${esc(cover).replace(/'/g, "%27")}');background-size:cover;background-position:center"`
    : "";
  return `<div class="pass-wrap" tabindex="0" role="group" data-action="pass" data-id="${esc(t.id)}" aria-label="${esc(t.name)}, ${esc(t.unit)}, ${formatMoney(c.net)} due">
    <div class="flipper">
      <div class="face skin skin-${t.skin} front"${coverStyle}>${passFace({ property: t.property, statusLabel: statusMeta(key).label, net: c.net, name: t.name, unit: t.unit }, false)}</div>
      <div class="face back">
        <div class="back-info">
          <p class="pass-label">${settled ? "Paid in full" : "Pay with UPI"}</p>
          <p class="back-amount">${formatMoney(c.net)}</p>
          <p class="vpa">${esc(t.upi || "No UPI ID added")}</p>
          <div class="back-actions">
            <button class="btn btn-primary btn-sm" data-action="pay-upi" data-id="${esc(t.id)}" ${settled || !t.upi ? "disabled" : ""}>Pay with UPI</button>
            <button class="btn btn-ghost btn-sm" data-action="remind" data-id="${esc(t.id)}" ${settled ? "disabled" : ""}>Send reminder</button>
          </div>
        </div>
        <div class="qr-tile"><div class="qr-slot"></div></div>
      </div>
    </div>
    <span class="glare" aria-hidden="true"></span>
  </div>`;
}
function applyFlip(wrap, on) {
  if (!wrap) return;
  const f = wrap.querySelector(".flipper");
  if (!f) return;
  f.classList.toggle("is-flipped", !!on);
  f.classList.remove("is-spinning-180", "is-spinning-360", "is-spinning");
  const front = wrap.querySelector(".front");
  const back = wrap.querySelector(".back");
  if (front) front.inert = !!on;
  if (back) back.inert = !on;
}
function walletTenants() {
  if (!walletQuery) return db.tenants;
  return db.tenants.filter((t) =>
    [t.name, t.unit, t.property].join(" ").toLowerCase().includes(walletQuery),
  );
}
function renderWallet() {
  const fan = $("#walletFan"),
    list = walletTenants();
  if (selectedPassId && !db.tenants.some((t) => t.id === selectedPassId)) selectedPassId = "";
  // Balance hero
  const totalOutstanding = db.tenants.reduce((s, t) => s + calc(t).net, 0);
  const totalPaid = db.payments.reduce((s, p) => s + Math.max(0, Number(p.amount) || 0), 0);
  const balEl = $("#walletBalanceAmount"),
    hintEl = $("#walletBalanceHint"),
    folderCount = $("#walletFolderCount");
  if (folderCount) folderCount.textContent = plural(db.tenants.length, "pass", "passes");
  if (balEl) {
    if (window.PropertyOSFX) window.PropertyOSFX.count(balEl, totalOutstanding);
    else balEl.textContent = formatMoney(totalOutstanding);
  }
  if (hintEl)
    hintEl.textContent =
      totalOutstanding > 0
        ? `${plural(db.tenants.filter((t) => calc(t).net > 0).length, "tenant")} with a balance · ${formatMoney(totalPaid)} collected all-time`
        : `All clear · ${formatMoney(totalPaid)} collected all-time`;
  if (!list.length) {
    fan.style.minHeight = "auto";
    fan.classList.add("is-open");
    fan.innerHTML = `<div class="group" style="margin:0"><div class="empty">${icon("wallet")}<b>${db.tenants.length ? "No passes match" : "No passes yet"}</b><span>${db.tenants.length ? "Try a different search." : "Add a tenant to create their first rent pass."}</span></div></div>`;
    renderPassHistory();
    return;
  }
  fan.innerHTML = list.map(passWrapHTML).join("");
  $$(".pass-wrap", fan).forEach((w, i) => {
    w.style.setProperty("--stack-i", String(i));
    w.dataset.base = `${list[i].name}, ${list[i].unit}, ${formatMoney(calc(list[i]).net)} due`;
    const net = calc(list[i]).net;
    drawQR($(".back .qr-slot", w), upiLink(list[i], net), 108);
    applyFlip(w, !!flipped[list[i].id]);
  });
  layoutWalletFan();
  renderPassHistory();
}
function layoutWalletFan() {
  const fan = $("#walletFan"),
    wraps = $$(".pass-wrap", fan),
    n = wraps.length;
  if (!n) return;
  const H = 240,
    strip = 34,
    gap = 16;
  fan.classList.toggle("is-open", !!stackExpanded);
  wraps.forEach((w, i) => {
    if (stackExpanded) w.style.top = i * (H + gap) + "px";
    else w.style.top = "auto";
    w.style.setProperty("--stack-i", String(i));
    w.setAttribute(
      "aria-label",
      (w.dataset.base || "Rent pass") + (stackExpanded ? "; expanded" : "; floating stack"),
    );
  });
  fan.style.minHeight = (stackExpanded ? (n - 1) * (H + gap) + H : (n - 1) * strip + H) + "px";
  const btn = $("#stackToggle");
  if (btn) {
    const label = stackExpanded ? "Stack passes" : "Show all passes";
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.setAttribute("aria-expanded", String(stackExpanded));
    btn.classList.toggle("is-on", stackExpanded);
  }
}
window.getWalletFx = function getWalletFx() {
  try {
    const raw = localStorage.getItem("propertyOS_wallet_fx_v1");
    if (raw) {
      const o = JSON.parse(raw);
      return { mode: o.mode || "flip180", sound: o.sound !== false };
    }
  } catch (e) {}
  return { mode: "flip180", sound: true };
};
window.saveWalletFx = function saveWalletFx(partial) {
  const cur = getWalletFx();
  const next = Object.assign({}, cur, partial || {});
  try {
    localStorage.setItem("propertyOS_wallet_fx_v1", JSON.stringify(next));
  } catch (e) {}
  return next;
};
window.walletSound = function walletSound(kind) {
  const fx = getWalletFx();
  if (!fx.sound) return;
  try {
    if (window.PropertyOSFX && typeof PropertyOSFX.sound === "function") {
      PropertyOSFX.sound(kind);
      return;
    }
  } catch (e) {}
};
function setStack(on) {
  stackExpanded = on;
  const fan = $("#walletFan");
  const fx = getWalletFx();
  if (!on) {
    Object.keys(flipped).forEach((k) => delete flipped[k]);
    $$(".pass-wrap").forEach((w) => {
      applyFlip(w, false);
      const f = w.querySelector(".flipper");
      if (f) {
        f.classList.remove("is-spinning", "is-spinning-180", "is-spinning-360");
        f.style.animationDelay = "";
      }
    });
    fan?.classList.remove("is-opening");
    walletSound("stack");
  }
  layoutWalletFan();
  renderPassHistory();
  if (on) {
    walletSound("unpack");
    fan?.classList.add("is-opening");
    const wraps = $$(".pass-wrap", fan);
    if (!wraps.length) {
      fan?.classList.remove("is-opening");
      return;
    }
    // classic = no auto-flip
    if (fx.mode === "classic") {
      wraps.forEach((w, i) => {
        const f = w.querySelector(".flipper");
        if (f) {
          f.classList.remove("is-flipped", "is-spinning-180", "is-spinning-360");
        }
      });
      setTimeout(() => fan?.classList.remove("is-opening"), 520);
      return;
    }
    const use360 = fx.mode === "flip360";
    const spinClass = use360 ? "is-spinning-360" : "is-spinning-180";
    wraps.forEach((w, i) => {
      const f = w.querySelector(".flipper");
      if (!f) return;
      const id = w.dataset.id;
      let finished = false;
      f.style.animation = "";
      f.classList.remove("is-flipped", "is-spinning", "is-spinning-180", "is-spinning-360");
      void f.offsetWidth;
      f.style.animationDelay = i * 40 + "ms";
      f.classList.add(spinClass);
      flipped[id] = !use360;
      const done = (ev) => {
        if (finished) return;
        if (ev && ev.target && ev.target !== f) return;
        finished = true;
        if (!use360) {
          f.classList.add("is-flipped");
          const front = w.querySelector(".front");
          const back = w.querySelector(".back");
          if (front) front.inert = true;
          if (back) back.inert = false;
        } else {
          f.classList.remove("is-flipped");
          const front = w.querySelector(".front");
          const back = w.querySelector(".back");
          if (front) front.inert = false;
          if (back) back.inert = true;
        }
        f.classList.remove(spinClass);
        f.style.animationDelay = "";
        f.style.animation = "";
        f.removeEventListener("animationend", done);
        try {
          walletSound("tick");
        } catch (e) {}
        if (i === wraps.length - 1) fan?.classList.remove("is-opening");
      };
      f.addEventListener("animationend", done);
      setTimeout(() => done({ target: f }), 50 + i * 40 + 650);
    });
  }
}
function tapPass(wrap) {
  const id = wrap.dataset.id;
  selectedPassId = id;
  if (!stackExpanded) {
    setStack(true);
    return;
  }
  const f = wrap.querySelector(".flipper");
  if (f) {
    f.classList.remove("is-spinning-180", "is-spinning-360", "is-spinning");
    f.style.animation = "";
    f.style.animationDelay = "";
  }
  flipped[id] = !flipped[id];
  applyFlip(wrap, flipped[id]);
  try {
    walletSound(flipped[id] ? "flip" : "flipback");
  } catch (e) {}
  try {
    if (window.PropertyOSFX) PropertyOSFX.haptic(8);
  } catch (e) {}
  layoutWalletFan();
  renderPassHistory();
}
/* Pass history */
function passHistoryItems(t) {
  const items = [];
  db.payments
    .filter((p) => p.tenantId === t.id)
    .forEach((p) =>
      items.push({
        ts: p.date,
        icon: "check",
        tone: "green",
        title: "Payment received",
        amount: "+" + formatMoney(p.amount),
        sub: `${p.method} · ${fmtDate(p.date)}`,
        kind: "in",
      }),
    );
  db.invoices
    .filter((i) => i.tenantId === t.id)
    .forEach((i) =>
      items.push({
        ts: i.issueDate || i.dueDate,
        icon: "doc",
        tone: "orange",
        title: `Invoice ${i.period || ""}`.trim(),
        amount: formatMoney(i.total),
        sub: `${invoiceStatus(i)} · Due ${fmtDate(i.dueDate)}`,
        kind: "inv",
      }),
    );
  db.deposits
    .filter((d) => d.tenantId === t.id)
    .forEach((d) =>
      items.push({
        ts: d.date,
        icon: "wallet",
        tone: "",
        title:
          d.type === "received"
            ? "Deposit received"
            : d.type === "refund"
              ? "Deposit refunded"
              : "Deposit deduction",
        amount: formatMoney(d.amount),
        sub: fmtDate(d.date),
        kind: "dep",
      }),
    );
  return items
    .filter((x) => x.ts)
    .sort((a, b) => String(b.ts).localeCompare(String(a.ts)))
    .slice(0, 12);
}
function renderPassHistory() {
  const root = $("#passHistory");
  if (!root) return;
  const t = selectedPassId ? db.tenants.find((x) => x.id === selectedPassId) : null;
  if (!stackExpanded || !walletTenants().length) {
    root.innerHTML = "";
    return;
  }
  if (!t) {
    root.innerHTML = `<p class="hx-hint">Tap a pass to see its payment history.</p>`;
    return;
  }
  const items = passHistoryItems(t);
  root.innerHTML =
    `<div class="section-head"><h2>Payment history</h2><span class="hx-who">${esc(t.name)} · ${esc(t.unit)}</span></div>` +
    (items.length
      ? `<div class="hx-row" role="list">${items.map((x) => `<article class="hx-card" role="listitem"><span class="hx-icon ${x.tone}">${icon(x.icon)}</span><p class="hx-title">${esc(x.title)}</p><p class="hx-amt ${x.kind === "in" ? "in" : ""}">${esc(x.amount)}</p><p class="hx-sub">${esc(x.sub)}</p></article>`).join("")}</div>`
      : `<div class="group"><div class="empty">${icon("rupee")}<b>No payments yet</b><span>Receipts and invoices for ${esc(t.name)} will appear here.</span></div></div>`);
}
/* Receipts view */
function renderWalletReceipts() {
  const root = $("#walletReceipts");
  if (!root) return;
  const q = walletQuery,
    match = (t) => !q || [t?.name, t?.unit, t?.property].join(" ").toLowerCase().includes(q);
  const pays = [...db.payments]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .filter((p) => match(byId(p.tenantId)))
    .slice(0, 25);
  const open = db.invoices
    .filter((i) => invoiceBalance(i) > 0 && match(byId(i.tenantId)))
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
    .slice(0, 15);
  root.innerHTML =
    `<div class="section-head"><h2>Receipts</h2><button class="link" data-action="tab" data-tab="ledger">See all payments</button></div>` +
    `<div class="group">${
      pays.length
        ? pays
            .map((p) => {
              const t = byId(p.tenantId);
              return `<div class="row inset"><span class="tile" style="background:var(--green-fill)">${icon("check")}</span><div class="row-main"><p class="row-title">${esc(t ? t.name : "Unknown tenant")}</p><p class="row-sub">${esc(fmtDate(p.date))} · ${esc(p.method)} · ${esc(p.id)}</p></div><p class="money" style="color:var(--green)">+${formatMoney(p.amount)}</p></div>`;
            })
            .join("")
        : `<div class="empty">${icon("rupee")}<b>${q ? "No receipts match" : "No receipts yet"}</b></div>`
    }</div>` +
    `<div class="section-head"><h2>Open invoices</h2></div>` +
    `<div class="group">${
      open.length
        ? open
            .map((i) => {
              const t = byId(i.tenantId),
                s = invoiceStatus(i);
              return `<div class="row inset"><span class="tile" style="background:#bf4800">${icon("doc")}</span><div class="row-main"><p class="row-title">${esc(t ? t.name : "Unknown tenant")}</p><p class="row-sub">${esc(i.period)} · Due ${esc(fmtDate(i.dueDate))}</p></div><div class="row-trail"><p class="money">${formatMoney(invoiceBalance(i))}</p><span class="tag ${/overdue/i.test(s) ? "red" : "orange"}">${esc(s)}</span></div></div>`;
            })
            .join("")
        : `<div class="empty">${icon("checkCircle")}<b>No open invoices</b></div>`
    }</div>`;
}
function setWalletView(v) {
  walletView = v === "receipts" ? "receipts" : "passes";
  $("#walletPasses")?.toggleAttribute("hidden", walletView !== "passes");
  $("#walletReceipts")?.toggleAttribute("hidden", walletView !== "receipts");
  $$("#walletSeg button").forEach((b) =>
    b.setAttribute("aria-checked", String(b.dataset.view === walletView)),
  );
}

/* ============================================================
   TENANTS
   ============================================================ */
function renderTenants() {
  // Constellation
  const constellation = $("#tenantConstellation");
  const count = $("#tenantOrbitCount");
  if (count) count.textContent = plural(db.tenants.length, "tenant");
  if (constellation) {
    const scenes = ["🏡", "🌿", "🏙️", "✨", "🏘️", "🌇"];
    const labels = ["HOME COLLECTION", "CITY LIVING", "GARDEN SUITE", "SKYLINE RESIDENCE"];
    constellation.innerHTML = db.tenants.length
      ? db.tenants
          .map((t, i) => {
            const c = calc(t),
              due = Number(c.net) > 0;
            const inits = String(t.name || "T")
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0] || "")
              .join("")
              .toUpperCase();
            return `<article class="tenant-orbit-card" data-action="edit-tenant" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="Open tenant pass for ${esc(t.name)}">
        <div class="toc-art"><span class="toc-art-label">${labels[i % labels.length]}</span><span class="toc-scene" aria-hidden="true">${scenes[i % scenes.length]}</span></div>
        <div class="toc-body">
          <div class="toc-head"><span class="toc-avatar">${esc(inits)}</span><div style="min-width:0"><div class="toc-name">${esc(t.name)}</div><div class="toc-unit">${esc(t.unit)}, ${esc(t.property)}</div></div></div>
          <div class="toc-balance">${formatMoney(Math.abs(c.net))}</div>
          <div class="toc-foot"><i class="toc-dot ${due ? "due" : ""}"></i>${due ? "Balance to review" : c.net < 0 ? "Credit balance" : "All clear"}</div>
        </div>
      </article>`;
          })
          .join("")
      : `<div class="tenant-constellation-empty">Your constellation is waiting. Add a tenant to bring the first star into orbit.</div>`;
  }
  // Table
  const q = ($("#tenantSearch")?.value || "").trim().toLowerCase();
  const list = db.tenants.filter((t) =>
    [t.name, t.unit, t.property].some((s) => s.toLowerCase().includes(q)),
  );
  const rows = $("#tenantRows");
  if (rows) {
    rows.innerHTML = list.length
      ? list
          .map((t) => {
            const c = calc(t);
            return `<tr>
        <td><div class="cell-person">${avatar(t.name)}<div><b style="font-weight:600">${esc(t.name)}</b><small>${esc(t.unit)}, ${esc(t.property)}</small></div></div></td>
        <td class="hide-sm money" style="font-weight:500">${formatMoney(t.deposit)}</td>
        <td class="hide-sm" style="font-variant-numeric:tabular-nums">${t.elecPrev} to ${t.elecCurr}<small>Charge ${formatMoney(c.elec)}</small></td>
        <td class="num"><span class="money">${formatMoney(c.net)}</span><small>${tag(statusKey(t))}</small></td>
        <td class="num" style="white-space:nowrap">
          <button class="btn btn-gray btn-sm" data-action="edit-tenant" data-id="${esc(t.id)}">Edit</button>
          <button class="btn btn-tint btn-round" data-action="remind" data-id="${esc(t.id)}" aria-label="Prepare reminder" ${c.net <= 0 ? "disabled" : ""}>${icon("send")}</button>
          <button class="btn btn-gray btn-sm danger" data-action="delete-tenant" data-id="${esc(t.id)}">Delete</button>
        </td>
      </tr>`;
          })
          .join("")
      : `<tr><td colspan="5"><div class="empty"><b>${q ? "No matching tenants" : "No tenants yet"}</b><span>${q ? "Try a different name or unit." : "Add your first tenant to get started."}</span></div></td></tr>`;
  }
}

/* ============================================================
   LEDGER / PAYMENTS
   ============================================================ */
function renderLedger() {
  $("#ledgerRows").innerHTML = db.payments.length
    ? db.payments
        .map((p) => {
          const t = byId(p.tenantId);
          const allocations = paymentAllocations(p),
            remaining = unallocatedPaymentAmount(p);
          const allocationLabel = allocations.length
            ? allocations.map((a) => `${a.invoiceId}: ${formatMoney(a.amount)}`).join(" · ")
            : "Unallocated";
          return `<tr><td style="font-variant-numeric:tabular-nums;color:var(--label-2)">${esc(p.id)}${p.reference ? `<small>${esc(p.reference)}</small>` : ""}</td><td style="font-weight:600">${esc(t ? t.name : "Unknown tenant")}<small>${esc(allocationLabel)}</small></td><td>${fmtDate(p.date)}</td><td class="hide-sm">${esc(p.method)}</td><td class="num money" style="color:var(--green)">+${formatMoney(p.amount)}${remaining > 0.009 ? `<small>${formatMoney(remaining)} unallocated · <button class="link" data-action="allocate-payment" data-id="${esc(p.id)}">Allocate</button></small>` : ""}</td></tr>`;
        })
        .join("")
    : `<tr><td colspan="5"><div class="empty"><b>No payments yet</b><span>Recorded payments appear here.</span></div></td></tr>`;
  const sel = $("#payTenant"),
    prev = sel.value;
  sel.innerHTML = db.tenants
    .map((t) => `<option value="${esc(t.id)}">${esc(t.name)}, ${esc(t.unit)}</option>`)
    .join("");
  if (db.tenants.some((t) => t.id === prev)) sel.value = prev;
  const invSel = $("#payInvoice"),
    oldInv = invSel.value;
  invSel.innerHTML =
    `<option value="">Unallocated / advance</option>` +
    db.invoices
      .filter((i) => invoiceBalance(i) > 0)
      .map((i) => {
        const t = byId(i.tenantId);
        return `<option value="${esc(i.id)}" data-tenant="${esc(i.tenantId)}">${esc(i.id)} · ${esc(t?.name || "Unknown")} · ${esc(i.period)} · ${formatMoney(invoiceBalance(i))} due</option>`;
      })
      .join("");
  if (db.invoices.some((i) => i.id === oldInv && invoiceBalance(i) > 0)) invSel.value = oldInv;
  const depSel = $("#depositTenant"),
    oldDep = depSel.value;
  depSel.innerHTML = db.tenants
    .map((t) => `<option value="${esc(t.id)}">${esc(t.name)} — ${esc(t.unit)}</option>`)
    .join("");
  if (db.tenants.some((t) => t.id === oldDep)) depSel.value = oldDep;
  const invRows = $("#invoiceRows");
  invRows.innerHTML = db.invoices.length
    ? db.invoices
        .slice()
        .sort((a, b) => b.period.localeCompare(a.period) || b.issueDate.localeCompare(a.issueDate))
        .map((i) => {
          const t = byId(i.tenantId),
            paid = invoicePaid(i),
            bal = invoiceBalance(i),
            status = invoiceStatus(i);
          return `<tr><td><b>${esc(i.id)}</b></td><td>${esc(t?.name || "Unknown tenant")}<small>${esc(i.period)} · ${esc(t?.unit || "")}</small></td><td>${fmtDate(i.dueDate)}</td><td><span class="tag ${status === "Paid" ? "green" : status === "Overdue" ? "red" : status === "Partially paid" ? "orange" : ""}">${esc(status)}</span></td><td class="num money">${formatMoney(i.total)}</td><td class="num money">${formatMoney(paid)}</td><td class="num money">${formatMoney(bal)}</td><td><button class="btn btn-gray btn-sm" data-action="print-invoice" data-id="${esc(i.id)}">Receipt</button></td></tr>`;
        })
        .join("")
    : `<tr><td colspan="8"><div class="empty"><b>No invoices yet</b><span>Choose a billing period and generate invoices.</span></div></td></tr>`;
  const dr = $("#depositRows");
  dr.innerHTML = db.deposits.length
    ? db.deposits
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (d) =>
            `<tr><td>${fmtDate(d.date)}</td><td>${esc(byId(d.tenantId)?.name || "Unknown tenant")}</td><td>${esc({ received: "Received", refund: "Refund", deduction: "Deduction" }[d.type])}</td><td>${esc(d.note || "—")}</td><td class="num money">${d.type === "received" ? "+" : "−"}${formatMoney(d.amount)}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="5"><div class="empty"><b>No deposit transactions</b></div></td></tr>`;
  const audit = $("#financialAuditRows");
  audit.innerHTML = db.auditLog.length
    ? db.auditLog
        .slice(0, 30)
        .map(
          (a) =>
            `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--sep)"><div class="row-main"><p class="row-title">${esc(a.message)}</p><p class="row-sub">${esc(new Date(a.date).toLocaleString("en-IN"))}${a.details?.action ? " · " + esc(a.details.action) : ""}</p></div></div>`,
        )
        .join("")
    : `<div class="empty"><b>No financial changes yet</b></div>`;
}
function nextReceiptId() {
  const max = db.payments.reduce(
    (m, p) => Math.max(m, parseInt(String(p.id).replace(/\D/g, ""), 10) || 0),
    1040,
  );
  return "rcpt-" + (max + 1);
}
function recordPayment(e) {
  e.preventDefault();
  const t = byId($("#payTenant").value),
    amount = Math.round(Number($("#payAmount").value)),
    invoiceId = $("#payInvoice").value;
  if (!t) return toast("Add a tenant before recording a payment.");
  if (!(amount > 0)) return toast("Enter an amount greater than zero.");
  const inv = invoiceId ? db.invoices.find((i) => i.id === invoiceId) : null;
  if (invoiceId && !inv) return toast("Selected invoice was not found.");
  if (inv && inv.tenantId !== t.id)
    return toast("The selected invoice belongs to a different tenant.");
  if (inv && amount > invoiceBalance(inv))
    return toast(
      "Payment exceeds the invoice balance. Record the remainder as an unallocated advance.",
    );
  const method = $("#payMethod").value,
    reference = $("#payReference").value.trim(),
    date = todayISO();
  const dupes = db.payments.filter(
    (p) =>
      p.tenantId === t.id &&
      Number(p.amount) === amount &&
      (p.date === date ||
        (reference &&
          String(p.reference || "")
            .trim()
            .toLowerCase() === reference.toLowerCase())),
  );
  if (dupes.length) {
    const d = dupes[0];
    if (
      !confirm(
        `Possible duplicate payment detected.\n\nExisting receipt: ${d.id}\nAmount: ${formatMoney(d.amount)}\nDate: ${fmtDate(d.date)}\n\nRecord another payment anyway?`,
      )
    )
      return;
  }
  if (!inv && !db.invoices.some((i) => i.tenantId === t.id)) t.paidAmount += amount;
  const payment = {
    id: nextReceiptId(),
    tenantId: t.id,
    amount,
    date,
    method,
    invoiceId: inv ? inv.id : "",
    reference,
    allocations: inv ? [{ invoiceId: inv.id, amount }] : [],
  };
  db.payments.unshift(payment);
  auditFinancial(
    `Payment ${formatMoney(amount)} recorded for ${t.name}${inv ? " against " + inv.id : ""}.`,
  );
  if (!persist()) {
    render();
    return;
  }
  render();
  e.target.reset();
  toast("Payment saved and receipt recorded.");
}
function generateInvoices() {
  const period = $("#invoicePeriod").value,
    dueDate = $("#invoiceDueDate").value;
  if (!/^\d{4}-\d{2}$/.test(period) || !dueDate)
    return toast("Choose a billing period and due date.");
  const existing = new Set(db.invoices.filter((i) => i.period === period).map((i) => i.tenantId));
  const eligible = db.tenants.filter((t) => !existing.has(t.id));
  if (!eligible.length) return toast("Invoices already exist for every tenant in this period.");
  eligible.forEach((t) => {
    const c = calc(t),
      rent = Math.max(0, Number(t.rent) || 0),
      electricity = Math.max(0, Number(c.elec) || 0),
      water = Math.max(0, Number(t.water) || 0);
    const grace = Number(db.settings.graceDays || 0),
      daysLate = Math.floor(
        (new Date(todayISO() + "T00:00:00") - new Date(dueDate + "T00:00:00")) / 86400000,
      );
    const lateFee = daysLate > grace ? Math.max(0, Number(db.settings.lateFee) || 0) : 0;
    const total = rent + electricity + water + lateFee;
    const prefix =
      String(db.settings.invoicePrefix || "INV").replace(/[^a-zA-Z0-9-]/g, "") || "INV";
    const id = `${prefix}-${period.replace("-", "")}-${t.id}`;
    db.invoices.unshift({
      id,
      tenantId: t.id,
      period,
      issueDate: todayISO(),
      dueDate,
      rent,
      electricity,
      water,
      lateFee,
      total,
    });
  });
  auditFinancial(`${eligible.length} invoice(s) generated for ${period}.`);
  if (!persist()) {
    render();
    return;
  }
  render();
  toast(`${eligible.length} invoice(s) generated.`);
}
function recordDeposit(e) {
  e.preventDefault();
  const tenant = byId($("#depositTenant").value),
    amount = Math.round(Number($("#depositAmount").value)),
    date = $("#depositDate").value;
  if (!tenant) return toast("Select a tenant.");
  if (!(amount > 0) || !date) return toast("Enter a valid deposit amount and date.");
  const type = $("#depositType").value;
  if (type === "refund" || type === "deduction") {
    const held = db.deposits
      .filter((d) => d.tenantId === tenant.id)
      .reduce(
        (s, d) =>
          s +
          (d.type === "received"
            ? d.amount
            : d.type === "refund"
              ? -d.amount
              : d.type === "deduction"
                ? -d.amount
                : 0),
        0,
      );
    if (amount > held)
      return toast(`This transaction exceeds the recorded deposit balance (${formatMoney(held)}).`);
  }
  db.deposits.unshift({
    id: "dep-" + Date.now(),
    tenantId: tenant.id,
    type,
    amount,
    date,
    note: $("#depositNote").value.trim(),
  });
  auditFinancial(`Security deposit ${type}: ${formatMoney(amount)} for ${tenant.name}.`);
  if (!persist()) {
    render();
    return;
  }
  render();
  e.target.reset();
  $("#depositDate").value = todayISO();
  toast("Deposit transaction recorded.");
}
function allocateExistingPayment(id) {
  const payment = db.payments.find((p) => p.id === id);
  if (!payment) return;
  const remaining = unallocatedPaymentAmount(payment);
  if (remaining <= 0.009) return toast("This receipt is fully allocated.");
  const options = db.invoices.filter(
    (i) => i.tenantId === payment.tenantId && invoiceBalance(i) > 0,
  );
  if (!options.length) return toast("Generate an invoice for this tenant before allocating.");
  const labels = options
    .map((i, n) => `${n + 1}. ${i.id} · ${i.period} · balance ${formatMoney(invoiceBalance(i))}`)
    .join("\n");
  const answer = prompt(
    `Allocate up to ${formatMoney(remaining)} from receipt ${payment.id}:\n${labels}`,
  );
  if (answer === null) return;
  const index = Number(answer) - 1,
    inv = options[index];
  if (!Number.isInteger(index) || !inv) return toast("Choose a valid invoice number.");
  const raw = prompt(
    `Amount to allocate to ${inv.id}.`,
    String(Math.min(remaining, invoiceBalance(inv))),
  );
  if (raw === null) return;
  const amount = Math.round(Number(raw) * 100) / 100;
  if (!(amount > 0) || amount > remaining + 0.009 || amount > invoiceBalance(inv) + 0.009)
    return toast("Invalid allocation amount.");
  payment.allocations = paymentAllocations(payment).map((a) => ({ ...a }));
  const existing = payment.allocations.find((a) => a.invoiceId === inv.id);
  if (existing) existing.amount += amount;
  else payment.allocations.push({ invoiceId: inv.id, amount });
  const left = unallocatedPaymentAmount(payment);
  payment.invoiceId =
    left <= 0.009 && payment.allocations.length === 1 ? payment.allocations[0].invoiceId : "";
  auditFinancial(`Receipt ${payment.id}: ${formatMoney(amount)} allocated to ${inv.id}.`);
  if (!persist()) {
    render();
    return;
  }
  render();
  toast(`Allocated ${formatMoney(amount)} to ${inv.id}.`);
}
function printInvoice(id) {
  const inv = db.invoices.find((i) => i.id === id);
  if (!inv) return;
  const t = byId(inv.tenantId),
    paid = invoicePaid(inv),
    bal = invoiceBalance(inv);
  const w = window.open("", "_blank", "width=720,height=800");
  if (!w) return toast("Allow pop-ups to print this invoice.");
  w.document
    .write(`<!doctype html><html><head><title>${esc(inv.id)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px Arial,sans-serif;max-width:700px;margin:40px auto;padding:20px;color:#222}h1{margin-bottom:4px}table{width:100%;border-collapse:collapse;margin:24px 0}td,th{padding:12px;border-bottom:1px solid #ddd;text-align:left}.num{text-align:right}.muted{color:#666}button{padding:10px 16px}

/* ============================================================
   PROPERTYOS SPATIAL REDESIGN — progressive enhancement layer
   Keeps the original component system and application logic intact.
   ============================================================ */
:root{
  --space-ink:#07101f;
  --space-blue:#2997ff;
  --space-cyan:#68e3ff;
  --space-violet:#9a7cff;
  --space-glass:color-mix(in srgb,var(--surface) 78%,transparent);
  --space-border:color-mix(in srgb,var(--blue-fill) 24%,var(--sep));
  --space-glow:0 0 0 1px color-mix(in srgb,var(--blue-fill) 13%,transparent),0 18px 55px rgba(20,92,190,.09);
  --space-pointer-x:50vw;
  --space-pointer-y:20vh;
}
html{scroll-behavior:smooth}
body{
  isolation:isolate;
  background:
    radial-gradient(ellipse at var(--space-pointer-x) var(--space-pointer-y),color-mix(in srgb,var(--blue-fill) 11%,transparent),transparent 36rem),
    radial-gradient(ellipse at 90% 2%,rgba(104,227,255,.09),transparent 34rem),
    radial-gradient(ellipse at 6% 68%,rgba(154,124,255,.07),transparent 32rem),var(--bg);
}
body::before,body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none}
body::before{
  opacity:.23;
  background-image:linear-gradient(color-mix(in srgb,var(--blue-fill) 9%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--blue-fill) 9%,transparent) 1px,transparent 1px);
  background-size:54px 54px;
  mask-image:linear-gradient(to bottom,black,transparent 82%);
}
body::after{
  opacity:.28;
  background:radial-gradient(ellipse at 50% 0%,transparent 25%,color-mix(in srgb,var(--bg) 34%,transparent) 100%);
}
.app{position:relative;isolation:isolate}
.sidebar{
  background:var(--space-glass);
  border-right-color:var(--space-border);
  box-shadow:12px 0 42px rgba(20,65,130,.035);
  backdrop-filter:blur(26px) saturate(155%);
  -webkit-backdrop-filter:blur(26px) saturate(155%);
}
.brand .apple-tile{box-shadow:0 0 0 1px rgba(255,255,255,.16) inset,0 5px 18px color-mix(in srgb,var(--blue-fill) 25%,transparent)}
.nav-item{border:1px solid transparent;transition:background .28s var(--ease),color .28s var(--ease),transform .28s var(--ease),box-shadow .28s var(--ease),border-color .28s var(--ease)}
.nav-item[aria-current="page"]{
  background:linear-gradient(105deg,color-mix(in srgb,var(--blue-fill) 17%,var(--surface)),color-mix(in srgb,var(--space-cyan) 7%,var(--surface)));
  border-color:color-mix(in srgb,var(--blue-fill) 22%,transparent);
  box-shadow:0 5px 20px color-mix(in srgb,var(--blue-fill) 9%,transparent),inset 3px 0 0 var(--blue-fill);
}
.nav-item[aria-current="page"]::after{content:"";position:absolute;right:10px;width:5px;height:5px;border-radius:50%;background:var(--space-cyan);box-shadow:0 0 12px var(--space-cyan)}
.bar{backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%)}
.bar.scrolled{background:color-mix(in srgb,var(--surface) 76%,transparent);border-bottom-color:var(--space-border);box-shadow:0 10px 35px rgba(15,48,96,.045)}
.content{position:relative}
.large-title{letter-spacing:-.055em;text-wrap:balance}
.date{text-transform:uppercase;letter-spacing:.12em;font-size:11px}
.stat,.group,.card,.property-card,.qa>button,.spatial-stage,.spatial-card,.tenant-orbit-card,.mv-card,.hx-card{
  border-color:color-mix(in srgb,var(--sep) 68%,var(--blue-fill) 8%);
  box-shadow:var(--shadow-card),0 0 0 1px rgba(255,255,255,.025) inset;
  transition:border-color .35s var(--ease),box-shadow .4s var(--ease),background-color .35s var(--ease),filter .35s var(--ease);
}
.stat,.group,.card,.property-card,.qa>button{position:relative}
.stat:hover,.group:hover,.card:hover,.property-card:hover,.qa>button:hover{
  border-color:color-mix(in srgb,var(--blue-fill) 32%,var(--sep));
  box-shadow:var(--shadow-pop),0 0 0 1px color-mix(in srgb,var(--blue-fill) 10%,transparent),0 0 32px color-mix(in srgb,var(--blue-fill) 7%,transparent);
}
.stat::after,.qa>button::after{
  content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;
  background:linear-gradient(125deg,transparent 15%,rgba(255,255,255,.13) 42%,transparent 64%);
  transform:translateX(-55%);transition:opacity .25s ease,transform .7s var(--ease);
}
.stat:hover::after,.qa>button:hover::after{opacity:1;transform:translateX(0)}
.btn,.icon-btn,.nav-item,[data-action],select,input,textarea{ -webkit-tap-highlight-color:transparent }
.btn{transition:transform .24s var(--ease),filter .24s ease,box-shadow .3s ease,background .24s ease}
.btn-primary{box-shadow:0 8px 22px color-mix(in srgb,var(--blue-fill) 23%,transparent),inset 0 1px rgba(255,255,255,.25)}
.btn-primary:hover{filter:brightness(1.06);box-shadow:0 12px 30px color-mix(in srgb,var(--blue-fill) 30%,transparent)}
button:focus-visible,[role="button"]:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--space-cyan);outline-offset:3px;box-shadow:0 0 0 5px color-mix(in srgb,var(--space-cyan) 18%,transparent)}
input,select,textarea{transition:border-color .2s ease,box-shadow .2s ease,background-color .2s ease}
input:focus,select:focus,textarea:focus{border-color:color-mix(in srgb,var(--blue-fill) 55%,var(--sep))!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--blue-fill) 11%,transparent)}
.page.active{animation:spacePageArrival .62s cubic-bezier(.16,1,.3,1)}
@keyframes spacePageArrival{0%{opacity:.25;transform:translate3d(0,16px,0) scale(.992);filter:blur(5px)}65%{filter:blur(0)}100%{opacity:1;transform:none}}
.spatial-enter{animation:spaceElementArrival .7s cubic-bezier(.16,1,.3,1) both;animation-delay:var(--space-delay,0ms)}
@keyframes spaceElementArrival{from{opacity:.35;transform:translate3d(0,18px,0) scale(.985);filter:blur(4px)}to{opacity:1;transform:translate3d(0,0,0) scale(1);filter:none}}
/* Ambient movement is CSS-only; no canvas or perpetual JavaScript animation. */
@keyframes spaceAurora{0%,100%{opacity:.24;transform:translate3d(0,0,0) scale(1)}50%{opacity:.42;transform:translate3d(0,-1.5%,0) scale(1.035)}}
body::after{animation:spaceAurora 18s ease-in-out infinite}
@media(max-width:800px){
  body::before{background-size:42px 42px;opacity:.13}
  .sidebar{backdrop-filter:blur(18px) saturate(140%);-webkit-backdrop-filter:blur(18px) saturate(140%)}
  .stat:hover,.group:hover,.card:hover,.property-card:hover,.qa>button:hover{box-shadow:var(--shadow-card)}
}
@media(hover:none),(pointer:coarse){
  body{background:radial-gradient(ellipse at 85% 0%,rgba(104,227,255,.07),transparent 26rem),var(--bg)}
  body::after{animation:none}
}
@media(prefers-reduced-motion:reduce){
  body::after{animation:none!important}
  .spatial-enter,.page.active{animation:none!important}
  .stat::after,.qa>button::after{display:none}
  *,*::before,*::after{scroll-behavior:auto!important}
}

</style></head><body><h1>${esc(db.settings.workspace || "PropertyOS")}</h1><p class="muted">Rent invoice / statement</p><hr><h2>${esc(inv.id)}</h2><p>Tenant: <b>${esc(t?.name || "Unknown")}</b> · ${esc(t?.unit || "")}</p><p>Billing period: ${esc(inv.period)} · Due: ${esc(fmtDate(inv.dueDate))}</p><table><tr><th>Charge</th><th class="num">Amount</th></tr><tr><td>Rent</td><td class="num">${formatMoney(inv.rent)}</td></tr><tr><td>Electricity</td><td class="num">${formatMoney(inv.electricity)}</td></tr><tr><td>Water / utilities</td><td class="num">${formatMoney(inv.water)}</td></tr><tr><td>Late fee</td><td class="num">${formatMoney(inv.lateFee)}</td></tr><tr><th>Total</th><th class="num">${formatMoney(inv.total)}</th></tr><tr><td>Payments allocated</td><td class="num">${formatMoney(paid)}</td></tr><tr><th>Balance due</th><th class="num">${formatMoney(bal)}</th></tr></table>${db.settings.paymentInstructions ? `<p><b>Payment instructions</b><br>${esc(db.settings.paymentInstructions).replace(/\n/g, "<br>")}</p>` : ""}${db.settings.defaultUpi ? `<p>Workspace UPI: <b>${esc(db.settings.defaultUpi)}</b></p>` : ""}<p class="muted">Generated with PropertyOS from the local workspace.</p><button onclick="window.print()">Print / Save PDF</button>




<script id="propertyos-customization-preview-v6">
(function(){
  const root=document.getElementById('customizationStudio');
  if(!root || root.dataset.previewV6==='1') return;
  root.dataset.previewV6='1';
  const $=id=>document.getElementById(id);
  const theme=$('visualTheme'), accent=$('visualAccent'), density=$('visualDensity'), font=$('visualFont'), radius=$('visualRadius');
  const themeOut=$('osPreviewTheme'), accentOut=$('osPreviewAccent'), densityOut=$('osPreviewDensity'), device=$('osPreviewDevice');
  const accentNames={'#0a84ff':'Blue','#5e5ce6':'Indigo','#bf5af2':'Purple','#ff375f':'Pink','#ff9f0a':'Orange','#30d158':'Green','#64d2ff':'Cyan','#8e8e93':'Graphite'};
  function update(){
    if(themeOut && theme) themeOut.textContent=({system:'Automatic theme',light:'Light theme',dark:'Dark theme'})[theme.value]||'Automatic theme';
    let c=accent?.value||'#0a84ff';
    const active=root.querySelector('.cc-swatch[aria-pressed="true"]');
    if(active?.dataset.accent) c=active.dataset.accent;
    const name=accentNames[c.toLowerCase()]||'Custom accent';
    if(accentOut) accentOut.textContent=name+' accent';
    if(densityOut && density) densityOut.textContent=({compact:'Compact layout',comfortable:'Comfortable layout',spacious:'Spacious layout'})[density.value]||'Comfortable layout';
    if(device) device.style.setProperty('--preview-accent',c);
    if(device && radius) device.style.borderRadius=radius.value==='sharp'?'7px':radius.value==='rounded'?'26px':'18px';
    if(device && font) device.style.fontFamily=font.value==='serif'?'Georgia,serif':font.value==='mono'?'ui-monospace,monospace':font.value==='rounded'?'system-ui,sans-serif':'inherit';
  }
  root.addEventListener('input',update);
  root.addEventListener('change',update);
  root.addEventListener('click',e=>{if(e.target.closest('.cc-swatch')) setTimeout(update,0)});
  update();
})();
<\/script>

</body></html>`);
  w.document.close();
}

/* ============================================================
   PASS STUDIO
   ============================================================ */
function populateStudioSelect() {
  const sel = $("#stTenant"),
    prev = sel.value;
  sel.innerHTML = db.tenants
    .map((t) => `<option value="${esc(t.id)}">${esc(t.name)}, ${esc(t.unit)}</option>`)
    .join("");
  sel.value = db.tenants.some((t) => t.id === prev) ? prev : (db.tenants[0]?.id ?? "");
  if (sel.value !== prev) studioLoad();
  else studioUpdate();
}
function studioTenant() {
  return byId($("#stTenant").value);
}
function studioLoad() {
  const t = studioTenant();
  if (!t) return;
  $("#stSkin").value = t.skin;
  $("#stStatus").value = statusKey(t);
  $("#stPrev").value = t.elecPrev;
  $("#stCurr").value = t.elecCurr;
  $("#stRate").value = t.elecRate;
  $("#stWater").value = t.water;
  studioUpdate();
}
function studioValues() {
  const t = studioTenant();
  if (!t) return {};
  const prev = +$("#stPrev").value || 0,
    curr = +$("#stCurr").value || 0,
    rate = +$("#stRate").value || 0,
    water = +$("#stWater").value || 0;
  const elec = Math.max(0, curr - prev) * rate;
  return {
    t,
    prev,
    curr,
    rate,
    water,
    elec,
    skin: $("#stSkin").value,
    status: $("#stStatus").value,
    net: Math.max(0, t.rent + elec + water - t.paidAmount),
  };
}
function studioUpdate() {
  const v = studioValues(),
    card = $("#studioPass");
  if (!v.t) {
    card.innerHTML = "";
    return;
  }
  $("#stElec").value = formatMoney(v.elec);
  card.className = `face skin skin-${v.skin} static`;
  card.innerHTML = passFace(
    {
      property: v.t.property,
      statusLabel: statusMeta(v.status).label,
      net: v.net,
      name: v.t.name,
      unit: v.t.unit,
    },
    true,
  );
  drawQR($("#studioQr"), upiLink(v.t, v.net), 76);
}
function studioApply() {
  const v = studioValues();
  if (!v.t) return;
  Object.assign(v.t, {
    skin: v.skin,
    status: v.status,
    elecPrev: v.prev,
    elecCurr: v.curr,
    elecRate: v.rate,
    water: v.water,
  });
  persist();
  render();
  toast("Pass updated.");
}
async function studioPNG() {
  const v = studioValues();
  if (!v.t) return;
  if (typeof html2canvas === "undefined") return toast("PNG export needs an internet connection.");
  try {
    const canvas = await html2canvas($("#studioPass"), {
      scale: 3,
      backgroundColor: null,
      useCORS: true,
    });
    const a = document.createElement("a");
    a.download = `rent-pass-${v.t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    toast("Pass saved as PNG.");
  } catch (e) {
    toast("Couldn't export the pass. Try again.");
  }
}
function studioWhatsApp() {
  const v = studioValues();
  if (!v.t) return;
  sendReminder(v.t, v.net);
  studioPNG();
}

/* ============================================================
   REMINDERS / QUEUE
   ============================================================ */
const sentIds = new Set();
function sendReminder(t, net) {
  if (!(net > 0)) return toast(`${t.name} has no balance due.`);
  const phone = sanitizePhone(t.phone);
  if (!phone) return toast(`Add a valid 10-digit mobile number for ${t.name}.`);
  const link = upiLink(t, net);
  const lines = [
    `*PropertyOS rent reminder*`,
    ``,
    `Hello *${t.name}*,`,
    `Your balance for *${t.unit}* is *${formatMoney(net)}*.`,
  ];
  if (t.upi) lines.push(``, `UPI ID: ${t.upi}`);
  if (link) lines.push(`Pay with UPI: ${link}`);
  const win = window.open(
    `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`,
    "_blank",
    "noopener",
  );
  if (!win) {
    toast("Allow pop-ups to open the WhatsApp draft.");
    return;
  }
  sentIds.add(t.id);
  renderQueue();
  logAutomation("WhatsApp reminder draft opened for " + t.name);
  renderAutomation();
  toast(`WhatsApp draft opened for ${t.name}.`);
}
const remind = (id) => {
  const t = byId(id);
  if (t) sendReminder(t, calc(t).net);
};
function payUPI(id) {
  const t = byId(id);
  if (!t) return;
  const link = upiLink(t, calc(t).net);
  if (!link) return toast("Nothing to pay for this tenant.");
  location.href = link;
  toast("Opening your UPI app.");
}
function renderQueue() {
  const q = db.tenants.filter((t) => calc(t).net > 0);
  const sent = q.filter((t) => sentIds.has(t.id)).length,
    left = q.length - sent;
  $("#queueSummary").textContent = q.length ? `${sent} of ${q.length} sent` : "Nothing to collect";
  $("#queueTotal").textContent = formatMoney(q.reduce((s, t) => s + calc(t).net, 0));
  $("#queueBar").style.width = q.length ? Math.round((sent / q.length) * 100) + "%" : "0%";
  const btn = $("#queueNext");
  btn.disabled = left === 0;
  btn.lastChild.textContent =
    left === 0 ? (q.length ? "All reminders sent" : "No reminders to send") : "Send next reminder";
  $("#queueList").innerHTML = q.length
    ? q
        .map(
          (t) =>
            `<div class="row inset">${avatar(t.name)}<div class="row-main"><p class="row-title">${esc(t.name)}</p><p class="row-sub">${esc(t.unit)}, ${esc(t.property)}</p></div><div class="row-trail"><p class="money">${formatMoney(calc(t).net)}</p></div>${sentIds.has(t.id) ? `<span class="tag green">Sent</span>` : `<button class="btn btn-tint btn-sm" data-action="remind" data-id="${esc(t.id)}">Send</button>`}</div>`,
        )
        .join("")
    : `<div class="empty">${icon("checkCircle")}<b>All caught up</b></div>`;
  $$(".queue-badge").forEach((b) => {
    b.textContent = left;
    b.hidden = left === 0;
  });
}
function sendNext() {
  const t = db.tenants.find((t) => calc(t).net > 0 && !sentIds.has(t.id));
  if (t) sendReminder(t, calc(t).net);
}

/* ============================================================
   NEW TENANT SHEET
   ============================================================ */
function openSheet(tenantId = null) {
  const form = $("#tenantForm");
  form.reset();
  form.dataset.editId = tenantId || "";
  const t = tenantId ? byId(tenantId) : null;
  $("#sheetTitle").textContent = t ? "Edit tenant" : "New tenant";
  form.querySelector('[type="submit"]').textContent = t ? "Save changes" : "Add tenant";
  if (t) {
    $("#nName").value = t.name;
    $("#nProp").value = t.property;
    $("#nUnit").value = t.unit;
    $("#nRent").value = t.rent;
    $("#nDeposit").value = t.deposit;
    $("#nUpi").value = t.upi;
    $("#nPhone").value = t.phone;
  } else {
    $("#nRent").value = Number(db.settings.defaultRent || 0) || "";
    $("#nDeposit").value = Number(db.settings.defaultDeposit || 0) || "";
    $("#nUpi").value = db.settings.defaultUpi || "";
  }
  $("#sheet").showModal();
}
function addTenant(e) {
  e.preventDefault();
  const upi = $("#nUpi").value.trim(),
    phone = $("#nPhone").value.trim();
  if (!/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(upi))
    return toast("Enter a valid UPI ID, like name@bank.");
  if (!sanitizePhone(phone)) return toast("Enter a valid 10-digit mobile number.");
  const values = {
    name: $("#nName").value.trim(),
    property: $("#nProp").value.trim(),
    unit: $("#nUnit").value.trim(),
    rent: Math.max(0, Number($("#nRent").value) || 0),
    deposit: Math.max(0, Number($("#nDeposit").value) || 0),
    upi,
    phone,
  };
  const editId = e.currentTarget.dataset.editId;
  if (editId) {
    const t = byId(editId);
    if (!t) return toast("Tenant record not found.");
    Object.assign(t, values);
    auditFinancial("Tenant updated: " + values.name);
  } else {
    const created = {
      id: `t-${Date.now()}`,
      ...values,
      rent: values.rent || Number(db.settings.defaultRent || 0),
      deposit: values.deposit || Number(db.settings.defaultDeposit || 0),
      elecPrev: 0,
      elecCurr: 0,
      elecRate: Number(db.settings.defaultElecRate ?? 8),
      water: Number(db.settings.defaultWater || 0),
      paidAmount: 0,
      status: "RENT DUE",
      skin: "blue",
    };
    db.tenants.push(created);
    auditFinancial("Tenant created: " + created.name);
  }
  persist();
  render();
  $("#sheet").close();
  if (!editId) switchTab("wallet");
  else switchTab("tenants");
  layoutWalletFan();
  toast(editId ? "Tenant details saved." : "Tenant added to Wallet.");
}
function deleteTenant(id) {
  archiveRecord("tenants", id, "tenant");
}
function archiveRecord(collection, id, label) {
  const item = (db[collection] || []).find((x) => x.id === id);
  if (!item) return;
  if (!confirm(`Archive this ${label}? It can be restored from Settings → Archive & recovery.`))
    return;
  db[collection] = db[collection].filter((x) => x.id !== id);
  db.archiveBin.unshift({
    id: "archive-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    collection,
    label,
    archivedAt: new Date().toISOString(),
    record: structuredClone(item),
  });
  db.archiveBin = db.archiveBin.slice(0, 500);
  auditFinancial(`${label} archived.`);
  persist();
  render();
  logAutomation(label + " archived");
  renderAutomation();
  toast(`${label} archived.`);
}
function restoreArchived(id) {
  const index = db.archiveBin.findIndex((a) => a.id === id);
  if (index < 0) return;
  const entry = db.archiveBin[index];
  if (!entry || !Array.isArray(db[entry.collection])) return toast("Cannot restore.");
  if (db[entry.collection].some((x) => x.id === entry.record?.id))
    return toast("A record with this ID already exists.");
  db[entry.collection].push(entry.record);
  db.archiveBin.splice(index, 1);
  auditFinancial(`${entry.label} restored.`);
  persist();
  render();
  toast("Record restored.");
}
function permanentlyDeleteArchived(id) {
  const entry = db.archiveBin.find((a) => a.id === id);
  if (!entry) return;
  if (!confirm(`Permanently delete this archived ${entry.label}? Cannot be undone.`)) return;
  if (!makeSnapshot("Before permanent deletion: " + entry.label)) return;
  db.archiveBin = db.archiveBin.filter((a) => a.id !== id);
  persist();
  renderArchiveBin();
  renderAuditCenter();
  toast("Deleted permanently.");
}
function renderArchiveBin() {
  const root = $("#archiveBinRows");
  if (!root) return;
  const entries = db.archiveBin
    .slice()
    .sort((a, b) => String(b.archivedAt).localeCompare(String(a.archivedAt)));
  root.innerHTML = entries.length
    ? entries
        .map((a) => {
          const r = a.record || {};
          const title =
            a.collection === "tenants"
              ? r.name
              : a.collection === "properties"
                ? r.name
                : a.collection === "maintenance"
                  ? r.issue
                  : a.collection === "documents"
                    ? r.title
                    : r.name || r.title || a.label || "Record";
          return `<div class="row"><span class="tile" style="background:#636366">${icon("archive")}</span><div class="row-main"><p class="row-title">${esc(title || a.label || "Archived record")}</p><p class="row-sub">${esc(a.collection)} · Archived ${esc(new Date(a.archivedAt).toLocaleString())}</p></div><button class="btn btn-tint btn-sm" data-action="restore-archive" data-id="${esc(a.id)}">Restore</button><button class="btn btn-gray btn-sm danger" data-action="purge-archive" data-id="${esc(a.id)}">Delete forever</button></div>`;
        })
        .join("")
    : `<div class="row"><div class="row-main"><p class="row-title">Archive is empty</p><p class="row-sub">Archived records will appear here.</p></div></div>`;
  const count = $("#archiveCount");
  if (count) count.textContent = String(entries.length);
}

/* ============================================================
   OVERVIEW / DASHBOARD / ACTIVITY
   ============================================================ */
const localISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function activityWhen(ts) {
  const d = new Date(String(ts || "").length <= 10 ? ts + "T12:00:00" : ts);
  if (!ts || isNaN(d)) return { time: 0, label: "" };
  const diff = Math.round(
    (new Date(todayISO() + "T00:00:00") - new Date(d.getFullYear(), d.getMonth(), d.getDate())) /
      86400000,
  );
  return {
    time: d.getTime(),
    label:
      diff <= 0
        ? "Today"
        : diff === 1
          ? "Yesterday"
          : diff < 7
            ? diff + "d ago"
            : fmtDate(localISO(d)),
  };
}
function renderActivity() {
  const root = $("#dashActivity");
  if (!root) return;
  const who = (id) => byId(id)?.name || "A tenant",
    ev = [];
  db.payments.forEach((p) =>
    ev.push({
      ts: p.date,
      icon: "check",
      title: `${who(p.tenantId)} paid ${formatMoney(p.amount)}`,
      sub: `${p.method} · Receipt ${p.id}`,
      tag: "Payment",
      tone: "",
    }),
  );
  db.invoices.forEach((x) => {
    const s = invoiceStatus(x);
    ev.push({
      ts: x.issueDate,
      icon: "doc",
      title: `Invoice for ${who(x.tenantId)}`,
      sub: `${x.period} · ${formatMoney(x.total)}`,
      tag: s,
      tone: s === "Paid" ? "" : /overdue/i.test(s) ? "urgent" : "warn",
    });
  });
  db.maintenance.forEach((m) =>
    ev.push({
      ts: m.date,
      icon: "tool",
      title: m.issue,
      sub: `${m.property}${m.unit ? " · " + m.unit : ""} · ${m.status}`,
      tag: m.priority,
      tone: m.priority === "Urgent" ? "urgent" : m.priority === "High" ? "warn" : "",
    }),
  );
  db.leases.forEach((l) =>
    ev.push({
      ts: l.start,
      icon: "calendar",
      title: `Lease for ${who(l.tenantId)}`,
      sub: `${fmtDate(l.start)} to ${fmtDate(l.end)} · ${formatMoney(l.rent)}`,
      tag: l.status,
      tone: "",
    }),
  );
  db.deposits.forEach((x) =>
    ev.push({
      ts: x.date,
      icon: "wallet",
      title: `Deposit ${x.type} · ${who(x.tenantId)}`,
      sub: `${formatMoney(x.amount)}${x.note ? " · " + x.note : ""}`,
      tag: "Deposit",
      tone: "",
    }),
  );
  db.expenses.forEach((x) =>
    ev.push({
      ts: x.date,
      icon: "rupee",
      title: `${x.category} expense`,
      sub: `${x.property}${x.note ? " · " + x.note : ""} · ${formatMoney(x.amount)}`,
      tag: "Expense",
      tone: "",
    }),
  );
  db.documents.forEach((x) =>
    ev.push({
      ts: x.date,
      icon: "doc",
      title: x.title,
      sub: `${x.type}${x.related ? " · " + x.related : ""}`,
      tag: "Document",
      tone: "",
    }),
  );
  const rows = ev
    .map((e) => ({ ...e, ...activityWhen(e.ts) }))
    .filter((e) => e.time)
    .sort((a, b) => b.time - a.time)
    .slice(0, 6);
  root.innerHTML = rows.length
    ? rows
        .map(
          (e) =>
            `<div class="dash-list-item"><span class="dash-list-icon">${icon(e.icon)}</span><div class="dash-list-copy"><b>${esc(e.title)}</b><span>${esc(e.sub)} · ${esc(e.label)}</span></div><span class="dash-list-tag ${e.tone}">${esc(e.tag)}</span></div>`,
        )
        .join("")
    : `<div class="dash-empty">Payments, invoices, maintenance and lease updates will appear here as you record them.</div>`;
}
function renderDashboard() {
  renderSpatialDeck();
  const today = new Date(),
    todayKey = todayISO(),
    period = $("#dashPeriod")?.value || "month";
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  let start =
    period === "quarter"
      ? new Date(today.getFullYear(), today.getMonth() - 2, 1)
      : period === "half"
        ? new Date(today.getFullYear(), today.getMonth() - 5, 1)
        : period === "ytd"
          ? new Date(today.getFullYear(), 0, 1)
          : monthStart;
  const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-01`;
  const inRange = (date) =>
    !!date && String(date).slice(0, 10) >= startKey && String(date).slice(0, 10) <= todayKey;
  const payments = db.payments.filter((p) => inRange(p.date)),
    expenses = db.expenses.filter((x) => inRange(x.date));
  const cashIn = payments.reduce((n, p) => n + Math.max(0, Number(p.amount) || 0), 0);
  const cashOut = expenses.reduce((n, x) => n + Math.max(0, Number(x.amount) || 0), 0);
  const net = cashIn - cashOut;
  const outstanding = db.tenants.reduce((n, t) => n + calc(t).net, 0);
  const label =
    period === "month"
      ? "This month"
      : period === "quarter"
        ? "Last 3 months"
        : period === "half"
          ? "Last 6 months"
          : "Year to date";
  const metrics = [
    ["Cash collected", formatMoney(cashIn), `${label} · ${plural(payments.length, "payment")}`],
    ["Recorded expenses", formatMoney(cashOut), `${plural(expenses.length, "expense")} in period`],
    [
      "Net cash flow",
      formatMoney(net),
      net < 0 ? "Expenses exceed receipts" : "Receipts less expenses",
    ],
    [
      "Open balances",
      formatMoney(outstanding),
      `${plural(db.tenants.filter((t) => calc(t).net > 0).length, "tenant")} with money due`,
    ],
  ];
  const mr = $("#dashMetrics");
  if (mr)
    mr.innerHTML = metrics
      .map(
        (m, i) =>
          `<div class="dash-metric"><div class="label">${m[0]}</div><div class="value" style="${i === 2 && net < 0 ? "color:var(--red)" : ""}">${m[1]}</div><div class="hint">${m[2]}</div></div>`,
      )
      .join("");
  // SFV chart
  const chart = $("#sfvCashChart"),
    summary = $("#sfvChartSummary");
  if (chart) {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1),
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const income = db.payments
        .filter((p) => String(p.date || "").slice(0, 7) === key)
        .reduce((n, p) => n + Math.max(0, Number(p.amount) || 0), 0);
      const expense = db.expenses
        .filter((x) => String(x.date || "").slice(0, 7) === key)
        .reduce((n, x) => n + Math.max(0, Number(x.amount) || 0), 0);
      months.push({
        key,
        label: d.toLocaleDateString("en-IN", { month: "short" }),
        income,
        expense,
      });
    }
    const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
    chart.innerHTML = months
      .map(
        (m) =>
          `<div class="sfv-month" title="${esc(m.key)}"><div class="sfv-bars"><div class="sfv-bar income" style="height:${m.income ? Math.max(3, (m.income / max) * 100) : 2}%"></div><div class="sfv-bar expense" style="height:${m.expense ? Math.max(3, (m.expense / max) * 100) : 2}%"></div></div><div class="sfv-month-label">${esc(m.label)}</div></div>`,
      )
      .join("");
    if (summary) {
      const inc = months.reduce((n, m) => n + m.income, 0),
        out = months.reduce((n, m) => n + m.expense, 0);
      summary.innerHTML = `<span>6-month income <b>${esc(formatMoney(inc))}</b></span><span>Net recorded flow <b>${esc(formatMoney(inc - out))}</b></span>`;
    }
  }
  // Collection ring
  const billed = db.tenants.reduce((n, t) => n + Math.max(0, Number(calc(t).gross) || 0), 0);
  const paid = db.tenants.reduce(
    (n, t) => n + Math.max(0, Math.min(Number(calc(t).paid) || 0, Number(calc(t).gross) || 0)),
    0,
  );
  const due = db.tenants.reduce((n, t) => n + Math.max(0, Number(calc(t).net) || 0), 0);
  const rate = billed ? Math.max(0, Math.min(100, Math.round((paid / billed) * 100))) : null;
  const ring = $("#sfvCollectionRing");
  if (ring) {
    ring.style.setProperty("--collection", `${rate || 0}%`);
    ring.setAttribute("aria-label", rate === null ? "No data" : `Rent collection ${rate} percent`);
  }
  if ($("#sfvCollectionRate"))
    $("#sfvCollectionRate").textContent = rate === null ? "—" : `${rate}%`;
  if ($("#sfvBilled")) $("#sfvBilled").textContent = formatMoney(billed);
  if ($("#sfvPaid")) $("#sfvPaid").textContent = formatMoney(paid);
  if ($("#sfvDue")) $("#sfvDue").textContent = formatMoney(due);
  // Money dates
  const dates = $("#sfvMoneyDates");
  if (dates) {
    const todayK = todayISO(),
      end = new Date();
    end.setDate(end.getDate() + 45);
    const endKey = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
    const invEvents = (db.invoices || [])
      .filter(
        (i) =>
          i.dueDate &&
          String(i.dueDate).slice(0, 10) >= todayK &&
          String(i.dueDate).slice(0, 10) <= endKey &&
          invoiceBalance(i) > 0,
      )
      .map((i) => ({
        date: String(i.dueDate).slice(0, 10),
        title: `Invoice ${i.id || ""}`.trim(),
        sub: byId(i.tenantId)?.name || "Tenant invoice",
        amount: invoiceBalance(i),
        kind: "Invoice",
      }));
    const leaseEvents = (db.leases || [])
      .filter(
        (l) =>
          l.status === "Active" &&
          l.end &&
          String(l.end).slice(0, 10) >= todayK &&
          String(l.end).slice(0, 10) <= endKey,
      )
      .map((l) => ({
        date: String(l.end).slice(0, 10),
        title: "Lease ending",
        sub: byId(l.tenantId)?.name || "Tenant lease",
        amount: null,
        kind: "Lease",
      }));
    const items = [...invEvents, ...leaseEvents]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
    dates.innerHTML = items.length
      ? items
          .map((e) => {
            const d = new Date(e.date + "T00:00:00");
            return `<div class="sfv-date-item"><div class="sfv-date-badge"><b>${d.getDate()}</b><span>${esc(d.toLocaleDateString("en-IN", { month: "short" }))}</span></div><div class="sfv-date-copy"><b>${esc(e.title)}</b><span>${esc(e.sub)} · ${esc(e.kind)}</span></div>${e.amount === null ? '<span class="sfv-date-amount">—</span>' : `<span class="sfv-date-amount">${esc(formatMoney(e.amount))}</span>`}</div>`;
          })
          .join("")
      : '<div class="sfv-empty">No unpaid invoices or active lease end dates in the next 45 days.</div>';
  }
  // Dashboard trend
  const trend = $("#dashTrend");
  if (trend) {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1),
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        lbl = d.toLocaleDateString("en-IN", { month: "short" });
      const income = db.payments
        .filter((p) => String(p.date || "").slice(0, 7) === key)
        .reduce((n, p) => n + Math.max(0, Number(p.amount) || 0), 0);
      const expense = db.expenses
        .filter((x) => String(x.date || "").slice(0, 7) === key)
        .reduce((n, x) => n + Math.max(0, Number(x.amount) || 0), 0);
      months.push({ key, label: lbl, income, expense });
    }
    const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
    trend.innerHTML = months
      .map((m) => {
        const ih = m.income ? Math.max(3, (m.income / max) * 100) : 0,
          eh = m.expense ? Math.max(3, (m.expense / max) * 100) : 0;
        return `<div class="dash-month" title="${esc(m.key)}"><div class="dash-month-total">${esc(formatMoney(m.income))}</div><div class="dash-bars"><div class="dash-bar income" style="height:${ih}%"></div><div class="dash-bar expense" style="height:${eh}%"></div></div><div class="dash-month-label">${esc(m.label)}</div></div>`;
      })
      .join("");
  }
  // Occupancy
  const totalUnits = db.properties.reduce((n, p) => n + Math.max(0, Number(p.units) || 0), 0);
  const occupiedUnits = new Set(
    db.tenants
      .map(
        (t) =>
          `${String(t.property || "")
            .trim()
            .toLowerCase()}|${String(t.unit || "")
            .trim()
            .toLowerCase()}`,
      )
      .filter((x) => !x.endsWith("|")),
  ).size;
  const occupied = Math.min(totalUnits, occupiedUnits),
    vacant = Math.max(0, totalUnits - occupied),
    oRate = totalUnits ? Math.round((occupied / totalUnits) * 100) : null;
  const occ = $("#dashOccupancy");
  if (occ)
    occ.innerHTML = totalUnits
      ? `<div class="occupancy-top"><div><div class="occupancy-number">${oRate}%</div><div class="occupancy-caption">Estimated occupancy</div></div><div style="text-align:right"><b>${occupied} / ${totalUnits}</b><div class="occupancy-caption">units occupied</div></div></div><div class="occupancy-track"><div class="occupancy-fill" style="width:${oRate}%"></div></div><div class="occupancy-breakdown"><div class="occupancy-chip"><b>${occupied}</b><span>Occupied units</span></div><div class="occupancy-chip"><b>${vacant}</b><span>Vacant units</span></div></div>`
      : `<div class="dash-empty">Add property unit counts to calculate occupancy.</div>`;
  // Leases
  const leases = $("#dashLeases");
  if (leases) {
    const day0 = new Date(todayKey + "T00:00:00");
    const soon = db.leases
      .filter((l) => l.status === "Active" && l.end)
      .map((l) => ({ ...l, days: Math.ceil((new Date(l.end + "T00:00:00") - day0) / 86400000) }))
      .filter((l) => l.days >= 0 && l.days <= 60)
      .sort((a, b) => a.days - b.days)
      .slice(0, 5);
    leases.innerHTML = soon.length
      ? soon
          .map((l) => {
            const t = byId(l.tenantId);
            return `<div class="dash-list-item"><span class="dash-list-icon">${icon("calendar")}</span><div class="dash-list-copy"><b>${esc(t?.name || "Tenant record unavailable")}</b><span>${esc(t?.property || "")} · Ends ${esc(fmtDate(l.end))}</span></div><span class="dash-list-tag ${l.days <= 14 ? "warn" : ""}">${l.days === 0 ? "Today" : l.days + "d"}</span></div>`;
          })
          .join("")
      : `<div class="dash-empty">No active leases ending in the next 60 days.</div>`;
  }
  // Maintenance
  const maint = $("#dashMaintenance");
  if (maint) {
    const items = db.maintenance
      .filter((m) => m.status !== "Completed")
      .sort(
        (a, b) =>
          (({ Urgent: 0, High: 1, Normal: 2, Low: 3 })[a.priority] ?? 4) -
          ({ Urgent: 0, High: 1, Normal: 2, Low: 3 }[b.priority] ?? 4),
      )
      .slice(0, 5);
    maint.innerHTML = items.length
      ? items
          .map(
            (m) =>
              `<div class="dash-list-item"><span class="dash-list-icon">${icon("tool")}</span><div class="dash-list-copy"><b>${esc(m.issue)}</b><span>${esc(m.property)}${m.unit ? " · " + esc(m.unit) : ""} · ${esc(m.status)}</span></div><span class="dash-list-tag ${m.priority === "Urgent" ? "urgent" : m.priority === "High" ? "warn" : ""}">${esc(m.priority)}</span></div>`,
          )
          .join("")
      : `<div class="dash-empty">All maintenance requests are complete.</div>`;
  }
  renderActivity();
  // Universe
  const setU = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setU(
    "universeProperties",
    (db.properties || []).length + " " + (db.properties.length === 1 ? "place" : "places"),
  );
  setU(
    "universeTenants",
    (db.tenants || []).length + " " + (db.tenants.length === 1 ? "resident" : "residents"),
  );
  setU(
    "universePayments",
    (db.payments || []).length + " " + (db.payments.length === 1 ? "receipt" : "receipts"),
  );
  const openTasks = (db.maintenance || []).filter((x) => x.status !== "Completed").length;
  setU("universeOperations", openTasks + " open " + (openTasks === 1 ? "task" : "tasks"));
}
function exportDashboardSummary() {
  const rows = [
    ["Metric", "Value"],
    ["Workspace", db.settings.workspace || "PropertyOS"],
    ["Report generated", todayISO()],
    ["Generated by", "PropertyOS"],
    ["Tenants", db.tenants.length],
    ["Properties", db.properties.length],
    ["Payments recorded", db.payments.length],
    ["Expenses recorded", db.expenses.length],
    ["Outstanding tenant balances", db.tenants.reduce((n, t) => n + calc(t).net, 0)],
    ["Open maintenance requests", db.maintenance.filter((m) => m.status !== "Completed").length],
    ["Active leases", db.leases.filter((l) => l.status === "Active").length],
  ];
  const q = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const csv = rows.map((r) => r.map(q).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = `propertyos-dashboard-summary-${todayISO()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Dashboard summary exported.");
}
function renderOverview() {
  const rows = db.tenants.map((t) => ({ t, ...calc(t) }));
  const billed = rows.reduce((s, r) => s + r.gross, 0);
  const collected = rows.reduce((s, r) => s + Math.min(r.paid, r.gross), 0);
  const outstanding = rows.reduce((s, r) => s + r.net, 0);
  const dues = rows.filter((r) => r.net > 0).sort((a, b) => b.net - a.net);
  const props = new Set(db.tenants.map((t) => t.property)).size;
  $("#ovDate").textContent = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  $("#workspaceName").textContent = db.settings.workspace;
  $("#ovStats").innerHTML = [
    ["Collected", formatMoney(collected), `${plural(db.payments.length, "receipt")} recorded`],
    [
      "Outstanding",
      formatMoney(outstanding),
      dues.length ? `${plural(dues.length, "tenant")} with a balance` : "Nothing outstanding",
    ],
    [
      "Collection rate",
      billed ? Math.round((collected / billed) * 100) + "%" : "–",
      `of ${formatMoney(billed)} billed`,
    ],
    ["Tenants", String(db.tenants.length), `across ${plural(props, "property", "properties")}`],
  ]
    .map(
      ([k, v, c]) =>
        `<div class="stat"><p class="k">${k}</p><p class="v">${v}</p><p class="c">${c}</p></div>`,
    )
    .join("");
  $("#ovDues").innerHTML = dues.length
    ? dues
        .map(
          (r) => `
    <div class="row inset">
      ${avatar(r.t.name)}
      <div class="row-main"><p class="row-title">${esc(r.t.name)}</p><p class="row-sub">${esc(r.t.unit)}, ${esc(r.t.property)}</p></div>
      <div class="row-trail"><p class="money">${formatMoney(r.net)}</p>${tag(statusKey(r.t))}</div>
      <button class="btn btn-tint btn-round" data-action="remind" data-id="${esc(r.t.id)}" aria-label="Send reminder">${icon("send")}</button>
    </div>`,
        )
        .join("")
    : `<div class="empty">${icon("checkCircle")}<b>Everyone is settled</b><span>No tenant has a balance this month.</span></div>`;
  const recent = db.payments.slice(0, 4);
  $("#ovRecent").innerHTML = recent.length
    ? recent
        .map((p) => {
          const t = byId(p.tenantId);
          return `<div class="row inset"><span class="tile" style="background:var(--green-fill)">${icon("check")}</span><div class="row-main"><p class="row-title">${esc(t ? t.name : "Unknown tenant")}</p><p class="row-sub">${fmtDate(p.date)}, ${esc(p.method)}</p></div><p class="money" style="color:var(--green)">+${formatMoney(p.amount)}</p></div>`;
        })
        .join("")
    : `<div class="empty">${icon("rupee")}<b>No payments yet</b><span>Recorded payments appear here.</span></div>`;
  renderDashboard();
}
function refreshBackupStatus(skipTitle) {
  const at = db.settings.lastBackupAt,
    days = at ? Math.max(0, Math.floor((Date.now() - new Date(at)) / 86400000)) : null;
  const hint = $("#qaBackupHint");
  if (hint) {
    hint.textContent = at
      ? days === 0
        ? "Last: today"
        : `Last: ${days}d ago`
      : "Not backed up yet";
    hint.closest("button")?.classList.toggle("needs", !at || days > 30);
  }
  const title = $("#backupStatusTitle");
  if (title && at && !skipTitle)
    title.textContent = "Last backup: " + fmtDate(localISO(new Date(at)));
}
function quickAction(kind) {
  const focusLater = (sel, centre) => {
    setTimeout(() => {
      const el = $(sel);
      if (!el) return;
      if (centre) el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.focus({ preventScroll: !!centre });
    }, 180);
  };
  switch (kind) {
    case "tenant":
      openSheet();
      break;
    case "payment":
      switchTab("ledger");
      focusLater("#payAmount");
      break;
    case "invoice":
      switchTab("ledger");
      focusLater("#invoicePeriod", true);
      break;
    case "property":
      switchTab("properties");
      focusLater("#prName");
      break;
    case "maintenance":
      switchTab("operations");
      focusLater("#mtIssue", true);
      break;
    case "backup":
      exportJSON();
      break;
  }
}

/* ============================================================
   PROPERTIES
   ============================================================ */
function renderProperties() {
  const root = $("#propertyCards");
  if (!root) return;
  root.innerHTML = db.properties.length
    ? db.properties
        .map((p, i) => {
          const count = db.tenants.filter(
            (t) => t.property.toLowerCase() === p.name.toLowerCase(),
          ).length;
          const image = safeImage(p.image);
          const bg = image
            ? `background-image:linear-gradient(180deg,#0001,#0008),url("${esc(image).replace(/"/g, "%22")}")`
            : `background-image:linear-gradient(180deg,#0005,#000c),url("${coverArt(p.type, i)}")`;
          return `<article class="property-card" style="${bg}" data-action="open-property-detail" data-id="${esc(p.id)}">
      <div class="property-card-content">
        <p>${esc(p.type)} · ${esc(p.logo || "PROPERTY")}</p>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.address)}</p>
        <div class="prop-meta"><span>${p.units} units</span><span>${count} linked tenants</span></div>
      </div>
    </article>`;
        })
        .join("")
    : `<div class="group module-empty" style="grid-column:1/-1">No properties yet. Add your first property above.</div>`;
}
function addProperty(e) {
  e.preventDefault();
  const name = $("#prName").value.trim(),
    address = $("#prAddress").value.trim();
  if (!name || !address) return toast("Add a property name and address.");
  if (db.properties.some((p) => p.name.toLowerCase() === name.toLowerCase()))
    return toast("A property with that name already exists.");
  db.properties.push({
    id: "p-" + Date.now(),
    name,
    type: $("#prType").value,
    address,
    units: Math.max(0, Number($("#prUnits").value) || 0),
    image: safeImage($("#prImage").value.trim()),
    logo: $("#prLogo").value.trim(),
    gallery: [],
  });
  persist();
  render();
  e.target.reset();
  logAutomation("Property added: " + name);
  renderAutomation();
  toast("Property added to portfolio.");
}
function editProperty(id) {
  const p = db.properties.find((x) => x.id === id);
  if (!p) return;
  const name = prompt("Property name", p.name);
  if (name === null) return;
  if (!name.trim()) return toast("Name cannot be empty.");
  const address = prompt("Address / location", p.address);
  if (address === null) return;
  const image = prompt("Cover image URL (blank removes image)", p.image || "");
  if (image === null) return;
  const units = prompt("Total units", String(p.units));
  if (units === null) return;
  const type = prompt("Property type", p.type);
  if (type === null) return;
  const logo = prompt("Logo text / initials", p.logo || "");
  if (logo === null) return;
  p.name = name.trim();
  p.address = address.trim();
  p.image = safeImage(image.trim());
  p.units = Math.max(0, Number(units) || 0);
  p.type = type.trim() || "Other";
  p.logo = logo.trim();
  persist();
  render();
  toast("Property updated.");
}
function openPropertyDetail(id) {
  const p = db.properties.find((x) => x.id === id);
  if (!p) return;
  p.gallery = Array.isArray(p.gallery) ? p.gallery : [];
  if (p.image && !p.gallery.some((ph) => ph.src === p.image))
    p.gallery.unshift({ src: p.image, caption: "Cover photo" });
  const tenants = db.tenants.filter(
    (t) =>
      String(t.property || "")
        .trim()
        .toLowerCase() ===
      String(p.name || "")
        .trim()
        .toLowerCase(),
  );
  const tenantIds = new Set(tenants.map((t) => t.id));
  const leases = db.leases.filter((l) => tenantIds.has(l.tenantId));
  const payments = db.payments.filter((x) => tenantIds.has(x.tenantId));
  const maintenance = db.maintenance.filter(
    (m) =>
      String(m.property || "")
        .trim()
        .toLowerCase() ===
      String(p.name || "")
        .trim()
        .toLowerCase(),
  );
  const rent = tenants.reduce((n, t) => n + Math.max(0, Number(t.rent) || 0), 0);
  const outstanding = db.invoices
    .filter((i) => tenantIds.has(i.tenantId))
    .reduce((n, i) => n + invoiceBalance(i), 0);
  const openMaint = maintenance.filter(
    (m) =>
      !String(m.status || "")
        .toLowerCase()
        .includes("complete"),
  );
  const image = safeImage(p.image) || coverArt(p.type, db.properties.indexOf(p));
  const row = (title, sub, amount = "") =>
    `<div class="pd-row"><i class="pd-dot"></i><div class="pd-row-main"><b>${esc(title)}</b><small>${esc(sub || "")}</small></div>${amount ? `<span class="pd-row-amount">${esc(amount)}</span>` : ""}</div>`;
  const empty = (msg) => `<p class="pd-empty">${esc(msg)}</p>`;
  const tenantHTML = tenants.length
    ? tenants
        .slice(0, 6)
        .map((t) =>
          row(
            t.name,
            `${t.unit || "Unit not set"} · ${t.phone || "Contact not added"}`,
            formatMoney(Number(t.rent) || 0),
          ),
        )
        .join("")
    : empty("No tenants linked yet.");
  const maintHTML = maintenance.length
    ? maintenance
        .slice()
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
        .slice(0, 5)
        .map((m) =>
          row(m.issue, `${m.status || "Open"} · ${m.date || "Date not set"}`, m.priority || ""),
        )
        .join("")
    : empty("No maintenance requests recorded.");
  const leaseHTML = leases.length
    ? leases
        .slice(0, 5)
        .map((l) =>
          row(
            byId(l.tenantId)?.name || "Tenant",
            `${l.status || "Lease"} · ${l.start || ""} → ${l.end || ""}`,
            formatMoney(Number(l.rent) || 0),
          ),
        )
        .join("")
    : empty("No lease records linked.");
  const financeHTML = payments.length
    ? payments
        .slice()
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
        .slice(0, 5)
        .map((x) =>
          row(
            byId(x.tenantId)?.name || "Tenant",
            `${x.date || ""} · ${x.method || "Payment"}`,
            formatMoney(Number(x.amount) || 0),
          ),
        )
        .join("")
    : empty("No payments recorded.");
  const galleryHTML = p.gallery.length
    ? p.gallery
        .map(
          (ph, i) =>
            `<article class="pg-item"><img class="pg-photo" src="${esc(safeImage(ph.src) || "")}" alt="${esc(ph.caption || "Photo " + (i + 1))}" loading="lazy" data-action="gallery-view" data-id="${esc(p.id)}" data-index="${i}"><div class="pg-caption">${esc(ph.caption || "Untitled")}${p.image === ph.src ? " · Cover" : ""}</div><div class="pg-item-actions"><button class="btn btn-ghost btn-sm" data-action="gallery-cover" data-id="${esc(p.id)}" data-index="${i}" ${p.image === ph.src ? "disabled" : ""}>${p.image === ph.src ? "Cover ✓" : "Set cover"}</button><button class="btn btn-ghost btn-sm" data-action="gallery-remove" data-id="${esc(p.id)}" data-index="${i}">Remove</button></div></article>`,
        )
        .join("")
    : `<div class="pg-empty">No extra photos yet. Upload room photos or add an image link to start your gallery.</div>`;
  $("#propertyDetailContent").innerHTML = `
    <div class="pd-hero" style="background-image:url('${esc(image).replace(/'/g, "%27")}')">
      <button class="pd-close" type="button" data-action="close-property-detail" aria-label="Close">×</button>
      <div class="pd-heading">
        <p class="pd-kicker">PROPERTYOS · PROPERTY PROFILE</p>
        <h2 id="pdTitle">${esc(p.name)}</h2>
        <p>${esc(p.address || "Location not added")} · ${esc(p.type || "Property")}</p>
      </div>
    </div>
    <section class="pg-section">
      <div class="pg-head">
        <div><h3>Property gallery</h3><p>Keep photos, room labels, and your cover together.</p></div>
        <div class="pg-tools">
          <button type="button" class="btn btn-ghost btn-sm" data-action="gallery-add-url" data-id="${esc(p.id)}">Add image URL</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="gallery-upload" data-id="${esc(p.id)}">＋ Upload photos</button>
          <input id="propertyGalleryFiles" type="file" accept="image/*" multiple hidden data-property-id="${esc(p.id)}">
        </div>
      </div>
      <div class="pg-grid">${galleryHTML}</div>
    </section>
    <div class="pd-body">
      <div class="pd-metrics">
        <div class="pd-metric"><small>Monthly rent listed</small><b>${formatMoney(rent)}</b></div>
        <div class="pd-metric"><small>Linked tenants</small><b>${tenants.length}</b></div>
        <div class="pd-metric"><small>Outstanding invoices</small><b>${formatMoney(outstanding)}</b></div>
        <div class="pd-metric"><small>Open maintenance</small><b>${openMaint.length}</b></div>
      </div>
      <div class="pd-section-grid">
        <section class="pd-section"><h3>Tenants</h3><div class="pd-list">${tenantHTML}</div></section>
        <section class="pd-section"><h3>Maintenance activity</h3><div class="pd-list">${maintHTML}</div></section>
        <section class="pd-section"><h3>Lease overview</h3><div class="pd-list">${leaseHTML}</div></section>
        <section class="pd-section"><h3>Recent payments</h3><div class="pd-list">${financeHTML}</div></section>
      </div>
    </div>
    <div class="pd-footer">
      <span>Figures are based on records currently stored in this workspace.</span>
      <div class="pd-footer-actions">
        <button class="btn btn-ghost btn-sm" data-action="edit-property" data-id="${esc(p.id)}">Edit details</button>
        <button class="btn btn-primary btn-sm" data-action="property-detail-tab" data-tab="operations">Open operations</button>
      </div>
    </div>`;
  const modal = $("#propertyDetailBackdrop");
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $("#propertyDetailPanel").focus();
}
function closePropertyDetail() {
  const modal = $("#propertyDetailBackdrop");
  if (!modal) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
function refreshPropertyGallery(id) {
  persist();
  const p = db.properties.find((x) => x.id === id);
  if (!p) return;
  const grid = $(".pg-grid");
  if (grid)
    grid.innerHTML =
      p.gallery
        .map(
          (ph, i) =>
            `<article class="pg-item"><img class="pg-photo" src="${esc(safeImage(ph.src) || "")}" alt="${esc(ph.caption || "Photo " + (i + 1))}" loading="lazy" data-action="gallery-view" data-id="${esc(p.id)}" data-index="${i}"><div class="pg-caption">${esc(ph.caption || "Untitled")}${p.image === ph.src ? " · Cover" : ""}</div><div class="pg-item-actions"><button class="btn btn-ghost btn-sm" data-action="gallery-cover" data-id="${esc(p.id)}" data-index="${i}" ${p.image === ph.src ? "disabled" : ""}>${p.image === ph.src ? "Cover ✓" : "Set cover"}</button><button class="btn btn-ghost btn-sm" data-action="gallery-remove" data-id="${esc(p.id)}" data-index="${i}">Remove</button></div></article>`,
        )
        .join("") || '<div class="pg-empty">No photos yet.</div>';
  const hero = $(".pd-hero");
  if (hero && p.image)
    hero.style.backgroundImage = `url("${safeImage(p.image).replace(/"/g, "%22")}")`;
  renderProperties();
}
function galleryAddUrl(id) {
  const p = db.properties.find((x) => x.id === id);
  if (!p) return;
  const url = prompt("Paste a direct image URL (https://…)");
  if (url === null) return;
  const src = safeImage(url.trim());
  if (!src || !/^https?:\/\//i.test(src))
    return toast("Please enter a valid http or https image URL.");
  const caption = prompt("Photo caption", "Property photo") || "Property photo";
  p.gallery = Array.isArray(p.gallery) ? p.gallery : [];
  p.gallery.push({ src, caption: caption.trim() });
  if (!p.image) p.image = src;
  refreshPropertyGallery(id);
  toast("Photo added to property gallery.");
}
function galleryUpload(id, input) {
  const p = db.properties.find((x) => x.id === id);
  if (!p || !input?.files?.length) return;
  const files = Array.from(input.files).filter((f) => f.type.startsWith("image/"));
  if (!files.length) {
    toast("Choose image files to upload.");
    return;
  }
  if (files.some((f) => f.size > 3 * 1024 * 1024)) {
    toast("Each image must be 3 MB or smaller.");
    input.value = "";
    return;
  }
  const read = files.map(
    (file) =>
      new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () =>
          resolve({
            src: String(r.result),
            caption: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          });
        r.onerror = reject;
        r.readAsDataURL(file);
      }),
  );
  Promise.all(read)
    .then((items) => {
      p.gallery = Array.isArray(p.gallery) ? p.gallery : [];
      p.gallery.push(...items);
      if (!p.image && items[0]) p.image = items[0].src;
      refreshPropertyGallery(id);
      toast(items.length + " photo(s) added.");
    })
    .catch(() => toast("One or more photos could not be read."))
    .finally(() => {
      input.value = "";
    });
}
function galleryLightbox(p, index) {
  const photo = (p.gallery || [])[index];
  if (!photo) return;
  let box = $("#propertyGalleryLightbox");
  if (!box) {
    box = document.createElement("div");
    box.id = "propertyGalleryLightbox";
    box.className = "pg-lightbox";
    box.innerHTML =
      '<button type="button" aria-label="Close">×</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(box);
    box.addEventListener("click", (e) => {
      if (e.target === box || e.target.closest("button")) box.classList.remove("open");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") box.classList.remove("open");
    });
  }
  box.querySelector("img").src = safeImage(photo.src);
  box.querySelector("img").alt = photo.caption || "Property photo";
  box.querySelector("figcaption").textContent = photo.caption || "Property photo";
  box.classList.add("open");
}

/* ============================================================
   OPERATIONS
   ============================================================ */
function logAutomation(message) {
  db.automationLog.unshift({ id: "act-" + Date.now(), message, date: new Date().toISOString() });
  db.automationLog = db.automationLog.slice(0, 100);
  persist();
}
function renderOperations() {
  const stats = $("#operationsStats");
  if (!stats) return;
  const active = db.leases.filter((l) => l.status === "Active").length,
    open = db.maintenance.filter((m) => m.status !== "Completed").length,
    expenses = db.expenses.reduce((a, e) => a + e.amount, 0),
    docs = db.documents.length;
  stats.innerHTML = [
    ["Active leases", active, "Lease register"],
    ["Open maintenance", open, "Requests to resolve"],
    ["Recorded expenses", formatMoney(expenses), plural(db.expenses.length, "entry")],
    ["Documents", docs, "References saved"],
  ]
    .map(
      (x) =>
        `<div class="module-card"><p>${x[0]}</p><div class="big">${x[1]}</div><p>${x[2]}</p></div>`,
    )
    .join("");
  $("#leaseCount").textContent = plural(db.leases.length, "lease");
  const ls = $("#leaseTenant"),
    prev = ls.value;
  ls.innerHTML = db.tenants
    .map((t) => `<option value="${esc(t.id)}">${esc(t.name)} · ${esc(t.unit)}</option>`)
    .join("");
  if (db.tenants.some((t) => t.id === prev)) ls.value = prev;
  $("#leaseRows").innerHTML = db.leases.length
    ? db.leases
        .map((l) => {
          const t = byId(l.tenantId);
          return `<tr><td>${esc(t?.name || "Removed tenant")}<small>${esc(t?.property || "")}</small></td><td>${esc(l.start)} – ${esc(l.end)}</td><td class="money">${formatMoney(l.rent)}</td><td>${l.status === "Active" ? '<span class="tag green">Active</span>' : `<span class="tag">${esc(l.status)}</span>`}</td><td><button class="btn btn-gray btn-sm" data-action="toggle-lease" data-id="${esc(l.id)}">${l.status === "Active" ? "End" : "Reactivate"}</button><button class="btn btn-gray btn-sm" data-action="delete-lease" data-id="${esc(l.id)}">×</button></td></tr>`;
        })
        .join("")
    : `<tr><td colspan="5"><div class="module-empty">No leases recorded.</div></td></tr>`;
  $("#maintenanceRows").innerHTML = db.maintenance.length
    ? db.maintenance
        .map(
          (m) =>
            `<tr><td><b>${esc(m.issue)}</b><small>${esc(m.property)}${m.unit ? " · " + esc(m.unit) : ""} · ${esc(m.date)}</small></td><td>${m.priority === "Urgent" ? '<span class="tag red">Urgent</span>' : m.priority === "High" ? '<span class="tag orange">High</span>' : `<span class="tag">${esc(m.priority)}</span>`}</td><td><select class="status-select" data-action="maintenance-status" data-id="${esc(m.id)}"><option ${m.status === "Open" ? "selected" : ""}>Open</option><option ${m.status === "In progress" ? "selected" : ""}>In progress</option><option ${m.status === "Waiting" ? "selected" : ""}>Waiting</option><option ${m.status === "Completed" ? "selected" : ""}>Completed</option></select></td><td>${esc(m.vendor || "Unassigned")}</td><td><button class="btn btn-gray btn-sm" data-action="delete-maintenance" data-id="${esc(m.id)}">Remove</button></td></tr>`,
        )
        .join("")
    : `<tr><td colspan="5"><div class="module-empty">No maintenance requests.</div></td></tr>`;
  renderMaintenanceVisualBoard();
  $("#expenseTotal").textContent = formatMoney(expenses);
  $("#expenseRows").innerHTML = db.expenses.length
    ? db.expenses
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (e) =>
            `<tr><td>${esc(e.date)}</td><td>${esc(e.property)}</td><td>${esc(e.category)}</td><td>${esc(e.note || "—")}</td><td class="num money">${formatMoney(e.amount)}</td><td><button class="btn btn-gray btn-sm" data-action="delete-expense" data-id="${esc(e.id)}">×</button></td></tr>`,
        )
        .join("")
    : `<tr><td colspan="6"><div class="module-empty">No expenses recorded.</div></td></tr>`;
  $("#documentRows").innerHTML = db.documents.length
    ? db.documents
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (d) =>
            `<div class="row"><span class="tile" style="background:#636366">${icon("download")}</span><div class="row-main"><p class="row-title">${esc(d.title)}</p><p class="row-sub">${esc(d.type)} · ${esc(d.related || "Unlinked")} · ${esc(d.date)}</p></div><button class="btn btn-gray btn-sm" data-action="delete-document" data-id="${esc(d.id)}">Remove</button></div>`,
        )
        .join("")
    : `<div class="module-empty">No documents in the register.</div>`;
}
function renderMaintenanceVisualBoard() {
  const board = document.getElementById("maintenanceVisualBoard");
  if (!board) return;
  const items = (db.maintenance || []).slice().sort((a, b) => {
    const rank = { Urgent: 0, High: 1, Normal: 2, Low: 3 };
    return (
      (rank[a.priority] ?? 4) - (rank[b.priority] ?? 4) ||
      String(b.date || "").localeCompare(String(a.date || ""))
    );
  });
  const pct = (m) =>
    m.status === "Completed"
      ? 100
      : m.status === "In progress"
        ? 55
        : m.status === "Waiting"
          ? 30
          : 12;
  board.innerHTML =
    `<div class="mv-head"><div><h3>Maintenance at a glance</h3><p>Visual progress, priority, and before/after evidence</p></div><span class="mv-count">${items.filter((m) => m.status !== "Completed").length} active · ${items.filter((m) => m.status === "Completed").length} completed</span></div>` +
    (items.length
      ? `<div class="mv-grid">${items
          .map((m, i) => {
            const status = m.status || "Open",
              priority = m.priority || "Normal";
            const photo = safeImage(m.afterPhoto || m.beforePhoto || "");
            const bg = photo
              ? `background-image:linear-gradient(0deg,rgba(0,0,0,.5),transparent),url("${photo}")`
              : `background-image:linear-gradient(125deg,${["#214b62,#6798a3", "#4a3b68,#9b7caa", "#66513a,#c19a68", "#234e46,#6ba99a"][i % 4]})`;
            return `<article class="mv-card"><div class="mv-cover" style="${bg}"><span class="mv-cover-label">${esc(m.property || "Property")}</span><span class="mv-priority ${priority.toLowerCase() === "urgent" ? "urgent" : priority.toLowerCase() === "high" ? "high" : ""}">${esc(priority)}</span></div><div class="mv-body"><p class="mv-title">${esc(m.issue || "Maintenance request")}</p><div class="mv-sub">${esc(m.unit ? m.unit + " · " : "")}${esc(m.date || "Date not set")} · ${esc(m.vendor || "Vendor unassigned")}</div><div class="mv-progress-line"><span>Work progress</span><b>${pct(m)}%</b></div><div class="mv-track"><span style="width:${pct(m)}%"></span></div><select class="mv-status" data-action="maintenance-status" data-id="${esc(m.id)}"><option ${status === "Open" ? "selected" : ""}>Open</option><option ${status === "In progress" ? "selected" : ""}>In progress</option><option ${status === "Waiting" ? "selected" : ""}>Waiting</option><option ${status === "Completed" ? "selected" : ""}>Completed</option></select><div class="mv-photos"><label class="mv-photo">${m.beforePhoto ? `<img src="${esc(m.beforePhoto)}" alt="Before">` : ""}<span>${m.beforePhoto ? "Before · Replace" : "＋ Add before photo"}</span><input type="file" accept="image/*" data-mv-photo="beforePhoto" data-id="${esc(m.id)}"></label><label class="mv-photo">${m.afterPhoto ? `<img src="${esc(m.afterPhoto)}" alt="After">` : ""}<span>${m.afterPhoto ? "After · Replace" : "＋ Add after photo"}</span><input type="file" accept="image/*" data-mv-photo="afterPhoto" data-id="${esc(m.id)}"></label></div></div></article>`;
          })
          .join("")}</div>`
      : `<div class="module-empty">No maintenance requests yet.</div>`);
}
function addLease(e) {
  e.preventDefault();
  const tenant = byId($("#leaseTenant").value),
    start = $("#leaseStart").value,
    end = $("#leaseEnd").value,
    rent = Number($("#leaseRent").value);
  if (!tenant) return toast("Add a tenant before creating a lease.");
  if (!start || !end || end < start || !(rent >= 0))
    return toast("Check the lease dates and rent.");
  db.leases.unshift({
    id: "lease-" + Date.now(),
    tenantId: tenant.id,
    start,
    end,
    rent,
    status: "Active",
  });
  persist();
  render();
  e.target.reset();
  logAutomation("Lease created for " + tenant.name);
  renderAutomation();
  toast("Lease saved.");
}
function addMaintenance(e) {
  e.preventDefault();
  const issue = $("#mtIssue").value.trim(),
    property = $("#mtProperty").value.trim();
  if (!issue || !property) return toast("Add the property and issue details.");
  db.maintenance.unshift({
    id: "mt-" + Date.now(),
    property,
    unit: $("#mtUnit").value.trim(),
    issue,
    priority: $("#mtPriority").value,
    status: "Open",
    vendor: $("#mtVendor").value.trim(),
    date: todayISO(),
    cost: 0,
    beforePhoto: "",
    afterPhoto: "",
  });
  persist();
  render();
  e.target.reset();
  logAutomation("Maintenance request: " + issue);
  renderAutomation();
  toast("Maintenance request created.");
}
function addExpense(e) {
  e.preventDefault();
  const amount = Number($("#exAmount").value),
    date = $("#exDate").value;
  if (!(amount > 0) || !date) return toast("Enter a valid amount and date.");
  db.expenses.unshift({
    id: "ex-" + Date.now(),
    property: $("#exProperty").value.trim(),
    category: $("#exCategory").value,
    amount,
    date,
    note: $("#exNote").value.trim(),
  });
  persist();
  render();
  e.target.reset();
  $("#exDate").value = todayISO();
  logAutomation("Expense recorded: " + formatMoney(amount));
  renderAutomation();
  toast("Expense recorded.");
}
function addDocument(e) {
  e.preventDefault();
  const title = $("#docTitle").value.trim();
  if (!title) return toast("Enter a document name.");
  db.documents.unshift({
    id: "doc-" + Date.now(),
    title,
    type: $("#docType").value,
    related: $("#docRelated").value.trim(),
    ref: $("#docRef").value.trim(),
    date: todayISO(),
  });
  persist();
  render();
  e.target.reset();
  toast("Document added to register.");
}
function changeMaintenanceStatus(el) {
  const m = db.maintenance.find((x) => x.id === el.dataset.id);
  if (!m) return;
  m.status = el.value;
  persist();
  render();
  toast("Maintenance status updated.");
}

/* ============================================================
   REPORTS
   ============================================================ */
function unifiedLedgerEntries() {
  const entries = [];
  (db.payments || []).forEach((p) => {
    const t = byId(p.tenantId);
    entries.push({
      date: p.date || "",
      type: "payment",
      ref: p.id || "Payment",
      party: t ? `${t.name} · ${t.property || ""} ${t.unit || ""}` : "Unknown tenant",
      classification: `Payment received · ${p.method || ""}`,
      amount: Number(p.amount) || 0,
      sign: 1,
    });
  });
  (db.expenses || []).forEach((x) =>
    entries.push({
      date: x.date || "",
      type: "expense",
      ref: x.id || "Expense",
      party: x.property || "Property expense",
      classification: `${x.category || "Expense"}${x.note ? " · " + x.note : ""}`,
      amount: Number(x.amount) || 0,
      sign: -1,
    }),
  );
  (db.deposits || []).forEach((d) => {
    const t = byId(d.tenantId);
    const received = d.type === "received";
    entries.push({
      date: d.date || "",
      type: "deposit",
      ref: d.id || "Deposit",
      party: t ? t.name : "Unknown tenant",
      classification: `Security deposit · ${{ received: "Received", refund: "Refund", deduction: "Deduction" }[d.type] || d.type}`,
      amount: Number(d.amount) || 0,
      sign: received ? 1 : -1,
    });
  });
  (db.invoices || []).forEach((i) => {
    const t = byId(i.tenantId);
    entries.push({
      date: i.issueDate || i.dueDate || "",
      type: "invoice",
      ref: i.id || "Invoice",
      party: t ? `${t.name} · ${t.property || ""} ${t.unit || ""}` : "Unknown tenant",
      classification: `Invoice charge · ${i.period || ""} · ${invoiceStatus(i)}`,
      amount: Number(i.total) || 0,
      sign: -1,
    });
  });
  return entries.sort(
    (a, b) =>
      String(b.date).localeCompare(String(a.date)) || String(a.ref).localeCompare(String(b.ref)),
  );
}
function renderUnifiedLedger() {
  const root = $("#unifiedLedgerRows");
  if (!root) return;
  const q = ($("#ledgerSearch")?.value || "").trim().toLowerCase(),
    type = $("#ledgerTypeFilter")?.value || "all";
  const all = unifiedLedgerEntries(),
    rows = all.filter(
      (x) =>
        (type === "all" || x.type === type) &&
        [x.ref, x.party, x.classification, x.date].some((v) => String(v).toLowerCase().includes(q)),
    );
  const count = $("#unifiedLedgerCount");
  if (count) count.textContent = `${rows.length} ${rows.length === 1 ? "entry" : "entries"}`;
  root.innerHTML = rows.length
    ? rows
        .map(
          (x) =>
            `<tr><td>${fmtDate(x.date)}</td><td><b>${esc(x.ref)}</b><small>${esc({ payment: "Payment", expense: "Expense", deposit: "Deposit", invoice: "Invoice" }[x.type])}</small></td><td>${esc(x.party)}</td><td>${esc(x.classification)}</td><td class="num money" style="color:${x.sign > 0 ? "var(--green)" : "var(--red)"}">${x.sign > 0 ? "+" : "−"}${formatMoney(x.amount)}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="5"><div class="module-empty">No matching ledger entries.</div></td></tr>`;
}
function exportLedgerCSV() {
  const rows = unifiedLedgerEntries();
  const quote = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const csv = [
    ["Date", "Type", "Reference", "Tenant / property", "Classification", "Amount", "Direction"],
    ...rows.map((x) => [
      x.date,
      x.type,
      x.ref,
      x.party,
      x.classification,
      x.amount,
      x.sign > 0 ? "Inflow" : "Outflow",
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = `propertyos-financial-ledger-${todayISO()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${rows.length} ledger entries exported.`);
}
function potentialDuplicatePayments() {
  // Group first so unrelated payments are never compared. Cap warnings to keep the UI responsive.
  const groups = new Map(),
    pairs = [],
    seen = new Set(),
    LIMIT = 2000;
  for (const p of db.payments) {
    const amount = Number(p.amount);
    if (!Number.isFinite(amount) || amount < 0) continue;
    const key = `${p.tenantId}\u0000${amount}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  for (const group of groups.values()) {
    for (let i = 0; i < group.length && pairs.length < LIMIT; i++)
      for (let j = i + 1; j < group.length && pairs.length < LIMIT; j++) {
        const a = group[i],
          b = group[j],
          ra = String(a.reference || "")
            .trim()
            .toLowerCase(),
          rb = String(b.reference || "")
            .trim()
            .toLowerCase();
        const sameRef = !!ra && ra === rb,
          sameDate = !!a.date && a.date === b.date;
        if (sameRef || sameDate) {
          const key = [a.id, b.id].sort().join("|");
          if (!seen.has(key)) {
            seen.add(key);
            pairs.push({
              a,
              b,
              reason: sameRef ? "Same reference" : "Same tenant, amount and date",
            });
          }
        }
      }
    if (pairs.length >= LIMIT) break;
  }
  return pairs;
}
function renderPaymentIntegrity() {
  const dup = potentialDuplicatePayments(),
    count = $("#duplicatePaymentCount"),
    root = $("#paymentIntegrityRows");
  if (count) count.textContent = `${dup.length} potential duplicate${dup.length === 1 ? "" : "s"}`;
  if (root)
    root.innerHTML = dup.length
      ? dup
          .slice(0, 20)
          .map(
            ({ a, b, reason }) =>
              `<div class="row" style="padding:9px 0;border-bottom:1px solid var(--sep)"><span class="tile" style="background:#bf4800">!</span><div class="row-main"><p class="row-title">${esc(byId(a.tenantId)?.name || "Unknown tenant")} · ${formatMoney(a.amount)}</p><p class="row-sub">${esc(a.id)} (${fmtDate(a.date)}) and ${esc(b.id)} (${fmtDate(b.date)}) · ${esc(reason)}</p></div></div>`,
          )
          .join("")
      : `<div class="row"><span class="tile" style="background:#248a3d">✓</span><div class="row-main"><p class="row-title">No obvious duplicate receipts detected</p><p class="row-sub">This is a heuristic warning, not proof of duplication.</p></div></div>`;
  const tb = $("#tenantBalanceRows");
  if (tb)
    tb.innerHTML = db.tenants.length
      ? db.tenants
          .map((t) => {
            const invs = db.invoices.filter((i) => i.tenantId === t.id),
              billed = invs.reduce((n, i) => n + i.total, 0),
              paid = invs.reduce((n, i) => n + invoicePaid(i), 0),
              due = invs.reduce((n, i) => n + invoiceBalance(i), 0),
              overdue = invs.some((i) => i.dueDate < todayISO() && invoiceBalance(i) > 0);
            const status = !invs.length
              ? "No invoices"
              : due <= 0.009
                ? "Paid"
                : overdue
                  ? "Overdue"
                  : paid > 0
                    ? "Partially paid"
                    : "Unpaid";
            return `<tr><td>${esc(t.name)}<small>${esc(t.property)} · ${esc(t.unit)}</small></td><td>${invs.length}</td><td class="num money">${formatMoney(billed)}</td><td class="num money">${formatMoney(paid)}</td><td class="num money">${formatMoney(due)}</td><td><span class="tag ${status === "Paid" ? "green" : status === "Overdue" ? "red" : status === "Partially paid" ? "orange" : ""}">${status}</span></td></tr>`;
          })
          .join("")
      : `<tr><td colspan="6"><div class="module-empty">No tenant records.</div></td></tr>`;
}
function parseCSVLine(line) {
  const out = [];
  let cur = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (c === "," && !quoted) {
      out.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  out.push(cur.trim());
  return out;
}
function reconcileCSV(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const lines = String(reader.result || "")
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .filter((x) => x.trim());
      if (lines.length < 2) throw new Error("CSV has no rows.");
      const headers = parseCSVLine(lines[0]).map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const find = (keys) => headers.findIndex((h) => keys.includes(h));
      const di = find(["date", "transactiondate", "valuedate", "posteddate"]),
        ai = find(["amount", "transactionamount", "credit", "deposit"]),
        ri = find(["reference", "ref", "upiid", "narration", "description"]);
      if (di < 0 || ai < 0) throw new Error("CSV needs Date and Amount columns.");
      const used = new Set();
      const rows = lines
        .slice(1)
        .map((line, idx) => {
          const cols = parseCSVLine(line),
            rawAmount = String(cols[ai] || "").replace(/[₹$£€,\s]/g, ""),
            signedAmount = Number(rawAmount),
            amount = signedAmount;
          const date = String(cols[di] || "").trim(),
            reference = ri >= 0 ? String(cols[ri] || "").trim() : "";
          // Negative amounts are commonly debits/outflows; never turn them into receipt matches.
          if (!Number.isFinite(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date))
            return null;
          const exactRef = db.payments.find(
            (p) =>
              !used.has(p.id) &&
              reference &&
              String(p.reference || "")
                .trim()
                .toLowerCase() === reference.toLowerCase() &&
              Math.abs(Number(p.amount) - amount) < 0.01,
          );
          const exactDate = db.payments.find(
            (p) => !used.has(p.id) && p.date === date && Math.abs(Number(p.amount) - amount) < 0.01,
          );
          const match = exactRef || exactDate;
          if (match) used.add(match.id);
          return {
            date,
            amount,
            reference,
            match,
            status: exactRef
              ? "Reference + amount match"
              : exactDate
                ? "Date + amount match"
                : "No exact match",
          };
        })
        .filter(Boolean);
      if (!rows.length) throw new Error("No valid rows.");
      const root = $("#reconcileResults"),
        tb = $("#reconcileRows"),
        status = $("#reconcileStatus");
      tb.innerHTML = rows
        .map(
          (r) =>
            `<tr><td>${esc(r.date)}</td><td>${esc(r.reference || "—")}</td><td class="num money">${formatMoney(r.amount)}</td><td><span class="tag ${r.match ? "green" : "orange"}">${esc(r.status)}</span></td><td>${r.match ? esc(r.match.id) : "—"}</td></tr>`,
        )
        .join("");
      root.style.display = "";
      status.textContent = `${rows.length} rows · ${rows.filter((r) => r.match).length} matches · ${rows.filter((r) => !r.match).length} unmatched.`;
    } catch (err) {
      toast("Could not compare CSV: " + err.message);
    } finally {
      e.target.value = "";
    }
  };
  reader.readAsText(file);
}
function renderReports() {
  const stats = $("#reportStats");
  if (!stats) return;
  const billed = db.invoices.length
    ? db.invoices.reduce((a, i) => a + i.total, 0)
    : db.tenants.reduce((a, t) => a + calc(t).gross, 0);
  const paid = db.invoices.length
    ? db.invoices.reduce((sum, inv) => sum + invoicePaid(inv), 0)
    : db.payments.reduce((a, p) => a + p.amount, 0);
  const balance = db.invoices.length
    ? db.invoices.reduce((a, i) => a + invoiceBalance(i), 0)
    : db.tenants.reduce((a, t) => a + calc(t).net, 0);
  const expense = db.expenses.reduce((a, e) => a + e.amount, 0);
  const depositHeld = db.deposits.reduce(
    (a, d) =>
      a +
      (d.type === "received"
        ? d.amount
        : d.type === "refund" || d.type === "deduction"
          ? -d.amount
          : 0),
    0,
  );
  stats.innerHTML = [
    [
      "Invoiced",
      formatMoney(billed),
      db.invoices.length ? plural(db.invoices.length, "invoice") : "Legacy snapshot",
    ],
    [
      "Allocated payments",
      formatMoney(paid),
      plural(
        db.payments.reduce((n, p) => n + paymentAllocations(p).length, 0),
        "allocation",
      ),
    ],
    ["Invoice balance due", formatMoney(balance), "Outstanding on invoices"],
    ["Expenses / deposits", formatMoney(expense), "Deposit liability: " + formatMoney(depositHeld)],
  ]
    .map(
      (x) =>
        `<div class="module-card"><p>${x[0]}</p><div class="big">${x[1]}</div><p>${x[2]}</p></div>`,
    )
    .join("");
  const month = todayISO().slice(0, 7),
    cashIn = db.payments
      .filter((p) => String(p.date || "").slice(0, 7) === month)
      .reduce((a, p) => a + p.amount, 0),
    monthExpenses = db.expenses
      .filter((e) => String(e.date || "").slice(0, 7) === month)
      .reduce((a, e) => a + e.amount, 0),
    netCash = cashIn - monthExpenses;
  const overdue = db.invoices.filter((i) => i.dueDate < todayISO() && invoiceBalance(i) > 0),
    overdueAmount = overdue.reduce((a, i) => a + invoiceBalance(i), 0),
    openMaint = db.maintenance.filter((m) => m.status !== "Completed").length;
  const soonLeases = db.leases.filter(
    (l) =>
      l.status === "Active" &&
      l.end &&
      (new Date(l.end + "T00:00:00") - new Date(todayISO() + "T00:00:00")) / 86400000 >= 0 &&
      (new Date(l.end + "T00:00:00") - new Date(todayISO() + "T00:00:00")) / 86400000 <= 30,
  ).length;
  const collectionRate = db.invoices.length
    ? Math.round(
        (db.invoices.reduce((a, i) => a + Math.min(i.total, invoicePaid(i)), 0) /
          Math.max(
            1,
            db.invoices.reduce((a, i) => a + i.total, 0),
          )) *
          100,
      )
    : null;
  const pulse = $("#financialPulse");
  if (pulse)
    pulse.innerHTML = [
      ["Cash recorded this month", formatMoney(cashIn), month],
      ["Expenses this month", formatMoney(monthExpenses), month],
      ["Net recorded cash flow", formatMoney(netCash), "Receipts less expenses"],
      [
        "Invoice collection rate",
        collectionRate === null ? "—" : collectionRate + "%",
        collectionRate === null ? "Generate invoices" : "Paid against totals",
      ],
    ]
      .map(
        (x, i) =>
          `<div class="module-card"><p>${x[0]}</p><div class="big" style="${i === 2 && netCash < 0 ? "color:var(--red)" : ""}">${x[1]}</div><p>${x[2]}</p></div>`,
      )
      .join("");
  const attention = $("#financialAttention");
  if (attention)
    attention.innerHTML = `<div class="row"><span class="tile" style="background:${overdue.length ? "#d70015" : "#248a3d"}">${icon(overdue.length ? "alert" : "checkCircle")}</span><div class="row-main"><p class="row-title">${overdue.length ? plural(overdue.length, "overdue invoice") : "No overdue invoices"}</p><p class="row-sub">Outstanding: ${formatMoney(overdueAmount)}</p></div></div>`;
  $("#reportRows").innerHTML = db.tenants.length
    ? db.tenants
        .map((t) => {
          const c = calc(t);
          return `<tr><td>${esc(t.name)}</td><td>${esc(t.property)}<small>${esc(t.unit)}</small></td><td>${tag(statusKey(t))}</td><td class="num money">${formatMoney(c.gross)}</td><td class="num money">${formatMoney(c.paid)}</td><td class="num money">${formatMoney(c.net)}</td></tr>`;
        })
        .join("")
    : `<tr><td colspan="6"><div class="module-empty">No tenant records.</div></td></tr>`;
  renderUnifiedLedger();
  renderPaymentIntegrity();
  renderAuditCenter();
}

/* ============================================================
   AUTOMATION
   ============================================================ */
function renderAutomation() {
  const root = $("#workflowRows");
  if (!root) return;
  const enabled = db.workflows.filter((w) => w.enabled).length;
  $("#automationStats").innerHTML = [
    ["Workflow rules", db.workflows.length, "Saved in this workspace"],
    ["Enabled rules", enabled, "Configuration only"],
    ["Recent activity", db.automationLog.length, "Local entries"],
    ["Delivery mode", "Manual review", "No background sending"],
  ]
    .map(
      (x) =>
        `<div class="module-card"><p>${x[0]}</p><div class="big">${x[1]}</div><p>${x[2]}</p></div>`,
    )
    .join("");
  root.innerHTML = db.workflows
    .map(
      (w) =>
        `<div class="workflow-row"><div class="workflow-copy"><b>${esc(w.name)}</b><small>${esc(w.description)} · Trigger: ${esc(w.trigger)} · ${esc(w.channel)}</small></div><label><input class="switch" type="checkbox" data-action="workflow-toggle" data-id="${esc(w.id)}" ${w.enabled ? "checked" : ""} aria-label="Enable ${esc(w.name)}"></label></div>`,
    )
    .join("");
  $("#automationLog").innerHTML = db.automationLog.length
    ? db.automationLog
        .slice(0, 20)
        .map(
          (a) =>
            `<div class="row"><span class="tile" style="background:#636366">${icon("check")}</span><div class="row-main"><p class="row-title">${esc(a.message)}</p><p class="row-sub">${esc(new Date(a.date).toLocaleString("en-IN"))}</p></div></div>`,
        )
        .join("")
    : `<div class="module-empty">No activity yet.</div>`;
}

/* ============================================================
   SETTINGS
   ============================================================ */
function applyWorkspaceBranding() {
  const s = db.settings || {},
    name = String(s.workspace || "PropertyOS Workspace"),
    logo = s.logoUrl ? safeImage(s.logoUrl) : "";
  const workspace = document.getElementById("workspaceName");
  if (workspace) workspace.textContent = name;
  const preview = document.getElementById("brandPreviewName");
  if (preview) preview.textContent = name;
  const tile = document.getElementById("brandLogoPreview");
  if (tile)
    tile.innerHTML = logo
      ? `<img src="${esc(logo)}" alt="Workspace logo">`
      : esc(name.trim().slice(0, 1).toUpperCase() || "P");
  document
    .querySelectorAll(".sidebar .brand .apple-tile,.system-brand .apple-tile")
    .forEach((el) => {
      el.innerHTML = logo
        ? `<img src="${esc(logo)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
        : '<i class="apple-mark" aria-hidden="true"></i>';
    });
  const profile = s.profile || {},
    nameEl = document.querySelector(".profile .who b"),
    roleEl = document.querySelector(".profile .who small"),
    avatar = document.querySelector(".profile .avatar");
  if (nameEl) nameEl.textContent = profile.name || "Ananya Iyer";
  if (roleEl) roleEl.textContent = profile.role || "Workspace admin";
  if (avatar) {
    const initials = (profile.name || "Ananya Iyer")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => x[0] || "")
      .join("")
      .toUpperCase();
    avatar.textContent = initials || "U";
  }
  document.documentElement.style.setProperty("--blue-fill", safeAccent(s.accent));
  document.documentElement.style.setProperty("--accent", safeAccent(s.accent));
}
function safeAccent(value) {
  return /^#[0-9a-f]{6}$/i.test(String(value || "")) ? value : "#0071e3";
}
function fillPropertySettings() {
  const select = $("#settingsPropertySelect");
  if (!select) return;
  const current = select.value;
  select.innerHTML =
    '<option value="">Choose a property…</option>' +
    db.properties.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
  const selected =
    db.properties.find((p) => p.id === (current || select.value)) || db.properties[0];
  if (selected) {
    select.value = selected.id;
    loadPropertySettings(selected.id);
  }
}
function loadPropertySettings(id) {
  const p = db.properties.find((x) => x.id === id);
  if (!p) return;
  const fields = {
    settingsPropertyName: p.name || "",
    settingsPropertyType: p.type || "Other",
    settingsPropertyAddress: p.address || "",
    settingsPropertyUnits: p.units ?? 0,
    settingsPropertyImage: p.image || "",
    settingsPropertyLogo: p.logo || "",
  };
  for (const [key, value] of Object.entries(fields)) {
    const el = $("#" + key);
    if (el) el.value = String(value);
  }
}
function savePropertySettings(e) {
  e.preventDefault();
  const id = $("#settingsPropertySelect").value,
    p = db.properties.find((x) => x.id === id);
  if (!p) return toast("Choose a property first.");
  const name = $("#settingsPropertyName").value.trim(),
    address = $("#settingsPropertyAddress").value.trim(),
    unitsRaw = $("#settingsPropertyUnits").value,
    units = Number(unitsRaw),
    imageRaw = $("#settingsPropertyImage").value.trim();
  if (
    !name ||
    !address ||
    unitsRaw === "" ||
    !Number.isInteger(units) ||
    units < 0 ||
    units > 100000
  )
    return toast("Enter a property name, address and a whole-number unit count from 0 to 100,000.");
  if (db.properties.some((x) => x.id !== id && x.name.trim().toLowerCase() === name.toLowerCase()))
    return toast("Another property already uses that name.");
  const previous = p.name;
  p.name = name;
  p.type = $("#settingsPropertyType").value;
  p.address = address;
  p.units = units;
  p.image = safeImage(imageRaw);
  p.logo = $("#settingsPropertyLogo").value.trim().slice(0, 48);
  if (previous !== name)
    db.tenants.forEach((t) => {
      if (
        String(t.property || "")
          .trim()
          .toLowerCase() === previous.trim().toLowerCase()
      )
        t.property = name;
    });
  persist();
  render();
  fillPropertySettings();
  toast("Property details saved.");
}
function saveUserProfile(e) {
  e.preventDefault();
  const name = $("#profileName").value.trim(),
    email = $("#profileEmail").value.trim(),
    phone = $("#profilePhone").value.trim();
  if (!name) return toast("Enter the user's name.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return toast("Enter a valid email address or leave it blank.");
  db.settings.profile = { name, role: $("#profileRole").value.trim().slice(0, 80), email, phone };
  persist();
  applyWorkspaceBranding();
  toast("User details saved.");
}
function resetBranding() {
  if (!confirm("Reset the workspace name, logo and accent to defaults?")) return;
  Object.assign(db.settings, { workspace: "Lotus Property Group", logoUrl: "", accent: "#0071e3" });
  persist();
  fillSettingsForm();
  applyWorkspaceBranding();
  render();
  toast("Branding reset.");
}
function fillSettingsForm() {
  const s = db.settings;
  const fields = {
    currencyCode: s.currencyCode || "INR",
    dateFormat: s.dateFormat || "DD MMM YYYY",
    defaultRent: s.defaultRent ?? 0,
    defaultDeposit: s.defaultDeposit ?? 0,
    defaultElecRate: s.defaultElecRate ?? 8,
    defaultWater: s.defaultWater ?? 0,
    lateFee: s.lateFee ?? 0,
    graceDays: s.graceDays ?? 5,
    invoicePrefix: s.invoicePrefix || "INV",
    paymentInstructions: s.paymentInstructions || "",
    defaultUpi: s.defaultUpi || "",
  };
  for (const [id, value] of Object.entries(fields)) {
    const el = $("#" + id);
    if (el) el.value = String(value);
  }
  const bn = $("#brandName"),
    bl = $("#brandLogo"),
    ba = $("#brandAccent");
  if (bn) bn.value = s.workspace || "";
  if (bl) bl.value = s.logoUrl || "";
  if (ba) ba.value = s.accent || "#0071e3";
  const profile = s.profile || {};
  const profileFields = {
    profileName: profile.name || "Ananya Iyer",
    profileRole: profile.role || "Workspace admin",
    profileEmail: profile.email || "",
    profilePhone: profile.phone || "",
  };
  for (const [id, value] of Object.entries(profileFields)) {
    const el = $("#" + id);
    if (el) el.value = value;
  }
  fillPropertySettings();
  applyWorkspaceBranding();
}
function saveRecordSettings() {
  const numberFields = {
    defaultRent: "#defaultRent",
    defaultDeposit: "#defaultDeposit",
    defaultElecRate: "#defaultElecRate",
    defaultWater: "#defaultWater",
    lateFee: "#lateFee",
    graceDays: "#graceDays",
  };
  const values = {};
  for (const [key, selector] of Object.entries(numberFields)) {
    const raw = $(selector).value,
      n = Number(raw);
    if (raw === "" || !Number.isFinite(n) || n < 0)
      return toast("Please enter valid non-negative values for all financial defaults.");
    values[key] = n;
  }
  if (values.graceDays > 90 || !Number.isInteger(values.graceDays))
    return toast("Grace period must be a whole number between 0 and 90 days.");
  const prefix =
    $("#invoicePrefix")
      .value.trim()
      .replace(/[^a-zA-Z0-9-]/g, "")
      .slice(0, 12) || "INV";
  const upi = $("#defaultUpi").value.trim();
  if (upi && !/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(upi))
    return toast("Enter a valid workspace UPI ID or leave it blank.");
  Object.assign(db.settings, values, {
    currencyCode: $("#currencyCode").value,
    dateFormat: $("#dateFormat").value,
    invoicePrefix: prefix,
    paymentInstructions: $("#paymentInstructions").value.trim(),
    defaultUpi: upi,
  });
  persist();
  render();
  fillSettingsForm();
  toast("Preferences saved.");
}
function resetPreferences() {
  if (
    !confirm(
      "Reset workspace preferences to defaults? This will not delete tenants, properties or payment records.",
    )
  )
    return;
  Object.assign(db.settings, {
    currencyCode: "INR",
    dateFormat: "DD MMM YYYY",
    defaultRent: 0,
    defaultDeposit: 0,
    defaultElecRate: 8,
    defaultWater: 0,
    lateFee: 0,
    graceDays: 5,
    invoicePrefix: "INV",
    paymentInstructions: "",
    defaultUpi: "",
    accent: "#0071e3",
    theme: "system",
  });
  if (window.PropertyOSVisual)
    window.PropertyOSVisual.set({ theme: "system", accent: "#0a84ff" }, { save: true });
  persist();
  applyTheme();
  render();
  fillSettingsForm();
  toast("Preferences reset.");
}
function saveBrand(e) {
  e.preventDefault();
  db.settings.workspace = $("#brandName").value.trim() || "PropertyOS Workspace";
  db.settings.logoUrl = safeImage($("#brandLogo").value.trim());
  db.settings.accent = safeAccent($("#brandAccent").value);
  if (window.PropertyOSVisual)
    window.PropertyOSVisual.set({ accent: db.settings.accent }, { save: true });
  persist();
  applyWorkspaceBranding();
  render();
  toast("Workspace branding saved.");
}

/* ============================================================
   RENDER / WIRING
   ============================================================ */
function render() {
  applyTheme();
  applyWorkspaceBranding();
  renderOverview();
  renderWallet();
  renderWalletReceipts();
  refreshBackupStatus();
  renderTenants();
  renderLedger();
  populateStudioSelect();
  renderQueue();
  renderProperties();
  renderOperations();
  renderReports();
  renderAutomation();
  renderArchiveBin();
  renderSnapshotList();
  renderAuditCenter();
  setWalletView(walletView);
  requestAnimationFrame(() => layoutWalletFan());
}

/* ---------- Global click handler ---------- */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const { action, id, tab, value } = el.dataset;
  switch (action) {
    case "tab":
      switchTab(tab);
      break;
    case "new-tenant":
      openSheet();
      break;
    case "new-maintenance":
      quickAction("maintenance");
      break;
    case "edit-tenant":
      openSheet(id);
      break;
    case "delete-tenant":
      deleteTenant(id);
      break;
    case "restore-archive":
      restoreArchived(id);
      break;
    case "purge-archive":
      permanentlyDeleteArchived(id);
      break;
    case "manage-tenants":
      switchTab("tenants");
      break;
    case "save-record-settings":
      saveRecordSettings();
      break;
    case "reset-preferences":
      resetPreferences();
      break;
    case "close-sheet":
      $("#sheet").close();
      break;
    case "toggle-stack":
      setStack(!stackExpanded);
      break;
    case "spatial-card":
      if (!e.target.closest("[data-action='spatial-flip']")) selectSpatialCard(el.dataset.index);
      break;
    case "spatial-flip":
      e.stopPropagation();
      toggleSpatialFlip(id);
      break;
    case "spatial-spread":
      spatialSpread = !spatialSpread;
      renderSpatialDeck();
      break;
    case "open-spatial-studio":
      openSpatialStudio();
      break;
    case "close-spatial-studio":
      closeSpatialStudio();
      break;
    case "save-spatial-studio":
      saveSpatialStudio();
      break;
    case "reset-spatial-studio":
      resetSpatialStudio();
      break;
    case "theme-preview":
      previewSavedSpatialTheme();
      break;
    case "theme-save":
      saveNamedSpatialTheme();
      break;
    case "theme-duplicate":
      duplicateSpatialTheme();
      break;
    case "theme-delete":
      deleteSpatialTheme();
      break;
    case "clear-spatial-background":
      spatialBgDraft = "";
      if ($("#spStudioBgUrl")) $("#spStudioBgUrl").value = "";
      studioSettings().backgroundImage = "";
      applySpatialStudio();
      toast("Background cleared.");
      break;
    case "pass":
      tapPass(el);
      break;
    case "quick":
      quickAction(el.dataset.go);
      break;
    case "wallet-view":
      setWalletView(el.dataset.view);
      break;
    case "replay-launch":
      window.PropertyOSLaunch && window.PropertyOSLaunch.show();
      break;
    case "remind":
      remind(id);
      break;
    case "pay-upi":
      payUPI(id);
      break;
    case "queue-next":
      sendNext();
      break;
    case "studio-png":
      studioPNG();
      break;
    case "studio-whatsapp":
      studioWhatsApp();
      break;
    case "studio-apply":
      studioApply();
      break;
    case "export":
      exportJSON();
      break;
    case "export-dashboard":
      exportDashboardSummary();
      break;
    case "export-ledger-csv":
      exportLedgerCSV();
      break;
    case "create-snapshot":
      if (makeSnapshot("Manual recovery snapshot")) toast("Snapshot created.");
      break;
    case "refresh-snapshots":
      renderSnapshotList();
      renderAuditCenter();
      toast("Refreshed.");
      break;
    case "restore-snapshot":
      restoreSnapshot(id);
      break;
    case "download-snapshot":
      downloadSnapshot(id);
      break;
    case "export-audit":
      exportAuditCSV();
      break;
    case "reset":
      resetDemo();
      break;
    case "theme":
      setTheme(value);
      break;
    case "quick-theme":
      quickTheme();
      break;
    case "edit-property":
      e.stopPropagation();
      editProperty(id);
      break;
    case "delete-property":
      deleteItem("properties", id, "property");
      break;
    case "open-property-detail":
      e.stopPropagation();
      openPropertyDetail(id);
      break;
    case "close-property-detail":
      closePropertyDetail();
      break;
    case "property-detail-tab":
      closePropertyDetail();
      switchTab(el.dataset.tab);
      break;
    case "gallery-upload":
      e.stopPropagation();
      {
        const input = $("#propertyGalleryFiles");
        if (input) {
          input.dataset.propertyId = id;
          input.click();
        }
      }
      break;
    case "gallery-add-url":
      e.stopPropagation();
      galleryAddUrl(id);
      break;
    case "gallery-view":
      e.stopPropagation();
      galleryLightbox(
        db.properties.find((x) => x.id === id),
        Number(el.dataset.index),
      );
      break;
    case "gallery-cover":
      {
        const p = db.properties.find((x) => x.id === id),
          ph = p?.gallery?.[Number(el.dataset.index)];
        if (p && ph) {
          p.image = ph.src;
          refreshPropertyGallery(id);
          toast("Property cover updated.");
        }
      }
      break;
    case "gallery-remove":
      {
        const p = db.properties.find((x) => x.id === id),
          i = Number(el.dataset.index);
        if (p && Array.isArray(p.gallery)) {
          const ph = p.gallery[i];
          if (ph && confirm("Remove this photo?")) {
            p.gallery.splice(i, 1);
            if (p.image === ph.src) p.image = p.gallery[0]?.src || "";
            refreshPropertyGallery(id);
            toast("Photo removed.");
          }
        }
      }
      break;
    case "toggle-lease":
      {
        const l = db.leases.find((x) => x.id === id);
        if (l) {
          l.status = l.status === "Active" ? "Ended" : "Active";
          persist();
          render();
        }
      }
      break;
    case "delete-lease":
      deleteItem("leases", id, "lease");
      break;
    case "delete-maintenance":
      deleteItem("maintenance", id, "maintenance request");
      break;
    case "delete-expense":
      deleteItem("expenses", id, "expense");
      break;
    case "delete-document":
      deleteItem("documents", id, "document");
      break;
    case "generate-invoices":
      generateInvoices();
      break;
    case "print-invoice":
      printInvoice(id);
      break;
    case "allocate-payment":
      allocateExistingPayment(id);
      break;
    case "clear-activity":
      if (confirm("Clear the local automation activity log?")) {
        db.automationLog = [];
        persist();
        renderAutomation();
        toast("Activity cleared.");
      }
      break;
  }
});
function deleteItem(collection, id, label) {
  archiveRecord(collection, id, label);
}

/* ---------- Change handler ---------- */
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.matches('[data-action="workflow-toggle"]')) {
    const w = db.workflows.find((x) => x.id === el.dataset.id);
    if (w) {
      w.enabled = el.checked;
      persist();
      logAutomation((w.enabled ? "Enabled" : "Disabled") + " workflow: " + w.name);
      renderAutomation();
      toast("Workflow setting saved.");
    }
  }
  if (el.matches('[data-action="maintenance-status"]')) changeMaintenanceStatus(el);
  if (el.matches("input[data-mv-photo]")) handleMaintenancePhoto(el);
});
async function handleMaintenancePhoto(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  if (!file.type.startsWith("image/")) {
    toast("Please choose an image file.");
    input.value = "";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    toast("Please choose an image under 2 MB.");
    input.value = "";
    return;
  }
  const item = db.maintenance.find((m) => m.id === input.dataset.id);
  if (!item) return;
  try {
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    item[input.dataset.mvPhoto] = data;
    persist();
    render();
    toast("Maintenance photo saved.");
  } catch {
    toast("Could not read this image.");
  } finally {
    input.value = "";
  }
}

/* ---------- Keyboard ---------- */
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".pass-wrap")) {
    e.preventDefault();
    tapPass(e.target);
  }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".spatial-card")) {
    e.preventDefault();
    selectSpatialCard(e.target.dataset.index);
  }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".tenant-orbit-card")) {
    e.preventDefault();
    e.target.click();
  }
  if (e.target.matches?.(".spatial-card") && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    moveSpatialSelection(e.key === "ArrowRight" ? 1 : -1);
  }
  if (e.key === "Escape") {
    closeSpatialStudio();
    closePropertyDetail();
  }
});

/* ---------- Spatial parallax ---------- */
const spatialStageEl = document.getElementById("spatialStage");
if (spatialStageEl) {
  spatialStageEl.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = spatialStageEl.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    spatialStageEl.style.setProperty("--pointer-x", `${x * 10}px`);
    spatialStageEl.style.setProperty("--pointer-y", `${y * 7}px`);
  });
  spatialStageEl.addEventListener("pointerleave", () => {
    spatialStageEl.style.setProperty("--pointer-x", "0px");
    spatialStageEl.style.setProperty("--pointer-y", "0px");
  });
}
/* Swipe / arrow keys for deck */
const spatialDeckEl = document.getElementById("spatialDeck");
document.getElementById("spatialPrev")?.addEventListener("click", () => moveSpatialSelection(-1));
document.getElementById("spatialNext")?.addEventListener("click", () => moveSpatialSelection(1));
if (spatialDeckEl) {
  let sx = 0;
  spatialDeckEl.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 1) sx = e.touches[0].clientX;
    },
    { passive: true },
  );
  spatialDeckEl.addEventListener(
    "touchend",
    (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 55) moveSpatialSelection(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
}

/* ---------- Boot ---------- */
window.addEventListener("DOMContentLoaded", () => {
  $$("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
  fillSettingsForm();
  applySpatialStudio();
  // Form bindings
  $("#payForm")?.addEventListener("submit", recordPayment);
  $("#depositForm")?.addEventListener("submit", recordDeposit);
  $("#tenantForm")?.addEventListener("submit", addTenant);
  $("#propertyForm")?.addEventListener("submit", addProperty);
  $("#leaseForm")?.addEventListener("submit", addLease);
  $("#maintenanceForm")?.addEventListener("submit", addMaintenance);
  $("#expenseForm")?.addEventListener("submit", addExpense);
  $("#documentForm")?.addEventListener("submit", addDocument);
  $("#brandForm")?.addEventListener("submit", saveBrand);
  $("#userProfileForm")?.addEventListener("submit", saveUserProfile);
  $("#propertySettingsForm")?.addEventListener("submit", savePropertySettings);
  $("#settingsPropertySelect")?.addEventListener("change", (e) =>
    loadPropertySettings(e.target.value),
  );
  $("#brandReset")?.addEventListener("click", resetBranding);
  $("#propertySettingsOpen")?.addEventListener("click", () => window.switchTab("properties"));
  $("#brandLogo")?.addEventListener("input", () => {
    const v = safeImage($("#brandLogo").value);
    const tile = $("#brandLogoPreview");
    if (tile)
      tile.innerHTML = v
        ? `<img src="${esc(v)}" alt="Workspace logo preview">`
        : esc(($("#brandName").value.trim()[0] || "P").toUpperCase());
  });
  $("#brandName")?.addEventListener("input", () => {
    const n = $("#brandName").value.trim() || "PropertyOS";
    const el = $("#brandPreviewName");
    if (el) el.textContent = n;
    const tile = $("#brandLogoPreview");
    if (tile && !safeImage($("#brandLogo").value)) tile.textContent = n[0].toUpperCase();
  });
  $("#brandLogoFile")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1500000) {
      toast("Choose a logo smaller than 1.5 MB.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (
        typeof reader.result !== "string" ||
        !/^data:image\/(png|jpeg|webp|gif);base64,/i.test(reader.result)
      )
        return toast("That image format could not be read.");
      $("#brandLogo").value = reader.result;
      const tile = $("#brandLogoPreview");
      if (tile) tile.innerHTML = `<img src="${reader.result}" alt="Workspace logo preview">`;
    };
    reader.readAsDataURL(file);
  });
  $("#importFile")?.addEventListener("change", importJSON);
  $("#reconcileFile")?.addEventListener("change", reconcileCSV);
  // Studio bindings
  $("#stTenant")?.addEventListener("change", studioLoad);
  $("#studioForm")?.addEventListener("input", studioUpdate);
  // Search/filter bindings
  $("#tenantSearch")?.addEventListener("input", renderTenants);
  $("#walletSearch")?.addEventListener("input", (e) => {
    walletQuery = e.target.value.trim().toLowerCase();
    renderWallet();
    renderWalletReceipts();
  });
  $("#dashPeriod")?.addEventListener("change", renderDashboard);
  $("#ledgerSearch")?.addEventListener("input", renderUnifiedLedger);
  $("#ledgerTypeFilter")?.addEventListener("change", renderUnifiedLedger);
  $("#auditSearch")?.addEventListener("input", renderAuditCenter);
  // Spatial studio bindings
  $("#spStudioProperty")?.addEventListener("change", loadSpatialPropertyStudio);
  ["#spStudioAccent", "#spStudioGlow", "#spStudioDepth", "#spStudioSpeed"].forEach((sel) =>
    $(sel)?.addEventListener("input", updateSpatialStudioPreview),
  );
  $("#spStudioPreset")?.addEventListener("change", (e) => applySpatialPreset(e.target.value));
  $("#spStudioMotion")?.addEventListener("change", (e) => {
    const st = studioSettings();
    st.motion = e.target.value;
    applySpatialStudio();
  });
  $("#spStudioUpload")?.addEventListener("change", (e) => uploadSpatialCover(e.target.files?.[0]));
  $("#spStudioBgUpload")?.addEventListener("change", (e) =>
    uploadSpatialBackground(e.target.files?.[0]),
  );
  $("#spStudioBgUrl")?.addEventListener("change", () => {
    spatialBgDraft = "";
    const st = studioSettings();
    st.backgroundImage = safeImage($("#spStudioBgUrl").value.trim());
    applySpatialStudio();
  });
  $("#spStudioImageUrl")?.addEventListener("change", () => {
    const p = db.properties.find((x) => x.id === $("#spStudioProperty").value);
    if (p && $("#spStudioImageUrl").value.trim())
      p.image = safeImage($("#spStudioImageUrl").value.trim());
    renderSpatialDeck();
  });
  $("#spatialStudioBackdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeSpatialStudio();
  });
  $("#propertyDetailBackdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closePropertyDetail();
  });
  document.addEventListener("change", (e) => {
    if (e.target?.id === "propertyGalleryFiles")
      galleryUpload(e.target.dataset.propertyId, e.target);
  });
  // Defaults
  $("#invoicePeriod").value = todayISO().slice(0, 7);
  $("#invoiceDueDate").value = todayISO();
  $("#depositDate").value = todayISO();
  $("#exDate").value = todayISO();
  $("#defaultElecRate").value = db.settings.defaultElecRate ?? 8;
  $("#payInvoice")?.addEventListener("change", () => {
    const inv = db.invoices.find((i) => i.id === $("#payInvoice").value);
    if (inv) {
      $("#payTenant").value = inv.tenantId;
      if (inv) $("#payAmount").value = invoiceBalance(inv);
    }
  });
  $("#payTenant")?.addEventListener("change", () => {
    const inv = $("#payInvoice").selectedOptions[0];
    if (inv && inv.dataset.tenant && inv.dataset.tenant !== $("#payTenant").value)
      $("#payInvoice").value = "";
  });
  $("#sheet")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });
  window.addEventListener("hashchange", () => switchTab(location.hash.slice(1)));
  db.settings.defaultElecRate = Number(db.settings.defaultElecRate ?? 8);
  if (!dbLoadWarning) persist();
  render();
  switchTab(location.hash.slice(1) || "overview");
  if (dbLoadWarning)
    toast(
      "Saved workspace could not be read. Existing stored data was preserved; restore from a verified backup before continuing.",
    );
});

/* ===== Application script section 3 ===== */
/* Launch screen: replayable */
(function () {
  var el = document.getElementById("launch"),
    root = document.documentElement,
    timer,
    armTimer;
  if (!el) return;
  function done() {
    clearTimeout(timer);
    clearTimeout(armTimer);
    el.classList.remove("is-leaving");
    root.classList.remove("launching");
    document.removeEventListener("keydown", leave);
  }
  function leave() {
    clearTimeout(timer);
    el.classList.add("is-leaving");
    timer = setTimeout(done, 380);
  }
  function show() {
    done();
    void el.offsetWidth;
    root.classList.add("launching");
    armTimer = setTimeout(() => document.addEventListener("keydown", leave), 400);
    timer = setTimeout(done, 2800);
  }
  el.addEventListener("click", leave);
  window.PropertyOSLaunch = { show: show };
  if (root.classList.contains("launching")) {
    armTimer = setTimeout(() => document.addEventListener("keydown", leave), 400);
    timer = setTimeout(done, 2800);
  }
})();
/* After load: scroll to top (some browsers jump to #hash); pause animations when hidden/offscreen */
window.addEventListener("load", () => requestAnimationFrame(() => window.scrollTo(0, 0)));
document.addEventListener("visibilitychange", () =>
  document.documentElement.classList.toggle("is-hidden", document.hidden),
);
if ("IntersectionObserver" in window) {
  ["spatialStage", "walletFan"].forEach((id) => {
    const node = document.getElementById(id);
    if (node)
      new IntersectionObserver(
        (entries) => {
          node.dataset.offscreen = entries[0].isIntersecting ? "0" : "1";
        },
        { rootMargin: "160px" },
      ).observe(node);
  });
}

/* ===== Application script section 4 ===== */
/* Spatial interaction enhancement: progressive, bounded, and safe to disable. */
(function propertyOSSpatialEnhancements() {
  const root = document.documentElement;
  const reduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches;
  let raf = 0,
    lastX = -1,
    lastY = -1;
  // Pointer-following light is updated at most once per animation frame and only on hover devices.
  if (!reduced && !coarse) {
    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        lastX = event.clientX;
        lastY = event.clientY;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          root.style.setProperty("--space-pointer-x", lastX + "px");
          root.style.setProperty("--space-pointer-y", lastY + "px");
          raf = 0;
        });
      },
      { passive: true },
    );
  }
  // Reveal visible content once. Mutation observation is limited to the app and disconnected on page exit.
  if (!reduced && "IntersectionObserver" in window) {
    const seen = new WeakSet();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const node = entry.target;
            node.classList.add("spatial-enter");
            observer.unobserve(node);
          }
        }
      },
      { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.04 },
    );
    const candidates =
      ".stats > *, .qa > *, .group, .stat, .card, .property-card, .spatial-stage, .spatial-card, .tenant-orbit-card, .mv-card, .hx-card";
    function observeWithin(scope) {
      if (!scope || !scope.querySelectorAll) return;
      if (scope.matches && scope.matches(candidates) && !seen.has(scope)) {
        seen.add(scope);
        observer.observe(scope);
      }
      scope.querySelectorAll(candidates).forEach((node, index) => {
        if (seen.has(node)) return;
        seen.add(node);
        node.style.setProperty("--space-delay", Math.min(index % 7, 6) * 42 + "ms");
        observer.observe(node);
      });
    }
    observeWithin(document.getElementById("content"));
    const content = document.getElementById("content");
    if (content && "MutationObserver" in window) {
      const mutations = new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes) if (node.nodeType === 1) observeWithin(node);
      });
      mutations.observe(content, { childList: true, subtree: true });
      // Observer only watches the main app content; tear down if this enhancement is explicitly disabled.
      window.addEventListener(
        "pagehide",
        () => {
          mutations.disconnect();
          observer.disconnect();
          if (raf) cancelAnimationFrame(raf);
        },
        { once: true },
      );
    }
  }
  // Add small, non-blocking press feedback without intercepting or replacing existing actions.
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (reduced || event.pointerType === "touch") return;
      const button = event.target.closest("button.btn,button.nav-item,button.qa-action");
      if (!button || button.disabled) return;
      button.classList.remove("space-press");
      requestAnimationFrame(() => {
        button.classList.add("space-press");
        setTimeout(() => button.classList.remove("space-press"), 180);
      });
    },
    { passive: true },
  );
})();

/* ===== Application script section 5 ===== */
/* PropertyOS visual preferences (Step 8): one source of truth for theme, accent, materials, wallpaper,
   typography, dock, wallet cover, widgets and privacy. Isolated from property and financial records. */
(function propertyOSVisualPreferences() {
  "use strict";
  const root = document.documentElement,
    KEY = "propertyOS_visual_preferences_v1",
    CUSTOM_KEY = "propertyOS_visual_presets_v1";
  const WIDGETS = [
    ["stats", "Key figures"],
    ["quick", "Quick actions"],
    ["stage", "Properties in orbit"],
    ["universe", "Portfolio universe"],
    ["dashboard", "Dashboard metrics"],
    ["pulse", "Financial pulse"],
    ["trends", "Cash-flow trends"],
    ["operations", "Leases & maintenance"],
    ["activity", "Recent activity"],
    ["attention", "Needs attention"],
    ["payments", "Recent payments"],
  ];
  const ORDER = WIDGETS.map((w) => w[0]);
  const ENUMS = {
    theme: ["system", "light", "dark"],
    radius: ["sharp", "balanced", "rounded"],
    surface: ["solid", "glass", "depth", "liquid"],
    density: ["compact", "comfortable", "spacious"],
    motion: ["off", "subtle", "balanced", "immersive"],
    wallpaper: ["none", "aurora", "dusk", "ocean", "graphite", "sunrise"],
    font: ["sf", "rounded", "serif", "mono"],
    dock: ["always", "auto", "off"],
    walletCover: ["folder", "leather", "glass", "none"],
  };
  const defaults = {
    version: 1,
    theme: "system",
    accent: "#0a84ff",
    radius: "rounded",
    surface: "liquid",
    density: "comfortable",
    textScale: 100,
    effects: true,
    depth: 60,
    glow: 35,
    blur: 14,
    shadow: 55,
    border: 45,
    motion: "balanced",
    hover: true,
    ambient: true,
    preset: "liquid",
    wallpaper: "aurora",
    font: "sf",
    dock: "always",
    dockMagnify: true,
    walletCover: "folder",
    walletTint: "#2b3170",
    tilt: true,
    haptics: false,
    hideBalances: false,
    focus: false,
    soundEffects: true,
    widgets: Object.fromEntries(ORDER.map((k) => [k, true])),
    widgetOrder: ORDER.slice(),
  };
  const P = (o) => ({ ...defaults, ...o });
  const presets = {
    liquid: P({ preset: "liquid" }),
    deepSpace: P({
      theme: "dark",
      accent: "#4d8dff",
      surface: "liquid",
      depth: 82,
      glow: 58,
      blur: 16,
      shadow: 68,
      border: 55,
      wallpaper: "aurora",
      walletTint: "#2b3170",
      preset: "deepSpace",
    }),
    obsidian: P({
      theme: "dark",
      accent: "#8b9cff",
      surface: "depth",
      depth: 75,
      glow: 38,
      blur: 12,
      shadow: 70,
      border: 48,
      wallpaper: "graphite",
      walletTint: "#2a2f4a",
      preset: "obsidian",
    }),
    aurora: P({
      theme: "dark",
      accent: "#21c8b7",
      surface: "glass",
      depth: 65,
      glow: 68,
      blur: 16,
      shadow: 55,
      border: 52,
      motion: "immersive",
      wallpaper: "ocean",
      walletTint: "#0f4f57",
      preset: "aurora",
    }),
    arctic: P({
      theme: "light",
      accent: "#2878d0",
      surface: "glass",
      density: "spacious",
      depth: 45,
      glow: 25,
      blur: 12,
      shadow: 35,
      border: 45,
      motion: "subtle",
      wallpaper: "ocean",
      walletTint: "#2f5fa8",
      preset: "arctic",
    }),
    minimal: P({
      theme: "system",
      accent: "#64748b",
      radius: "sharp",
      surface: "solid",
      density: "compact",
      effects: false,
      depth: 10,
      glow: 0,
      blur: 0,
      shadow: 0,
      border: 35,
      motion: "off",
      hover: false,
      ambient: false,
      wallpaper: "none",
      tilt: false,
      dockMagnify: false,
      walletCover: "none",
      preset: "minimal",
    }),
    warm: P({
      theme: "dark",
      accent: "#d6a779",
      radius: "balanced",
      surface: "solid",
      depth: 38,
      glow: 18,
      blur: 4,
      shadow: 42,
      border: 52,
      motion: "subtle",
      ambient: false,
      wallpaper: "sunrise",
      walletCover: "leather",
      preset: "warm",
    }),
    graphite: P({
      theme: "dark",
      accent: "#64d2ff",
      surface: "liquid",
      depth: 55,
      glow: 25,
      blur: 16,
      shadow: 60,
      border: 50,
      wallpaper: "graphite",
      walletTint: "#3a3d4a",
      preset: "graphite",
    }),
    sunrise: P({
      theme: "light",
      accent: "#ff9500",
      surface: "liquid",
      depth: 50,
      glow: 30,
      blur: 14,
      shadow: 40,
      wallpaper: "sunrise",
      walletTint: "#b45a1a",
      preset: "sunrise",
    }),
  };
  const $ = (id) => document.getElementById(id);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const num = (v, lo, hi, d) => {
    v = Number(v);
    return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
  };
  const hex = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(String(v || "")) ? String(v).toLowerCase() : d);
  function sanitize(s) {
    const o = { ...defaults, ...(s && typeof s === "object" ? s : {}) };
    for (const k in ENUMS) if (!ENUMS[k].includes(o[k])) o[k] = defaults[k];
    o.version = 1;
    o.accent = hex(o.accent, defaults.accent);
    o.walletTint = hex(o.walletTint, defaults.walletTint);
    o.textScale = num(o.textScale, 90, 115, 100);
    o.depth = num(o.depth, 0, 100, 60);
    o.glow = num(o.glow, 0, 100, 35);
    o.blur = num(o.blur, 0, 20, 14);
    o.shadow = num(o.shadow, 0, 100, 55);
    o.border = num(o.border, 0, 100, 45);
    [
      "effects",
      "hover",
      "ambient",
      "dockMagnify",
      "tilt",
      "haptics",
      "hideBalances",
      "focus",
      "soundEffects",
    ].forEach(
      (k) =>
        (o[k] =
          o[k] === true || o[k] === "true"
            ? true
            : o[k] === false || o[k] === "false"
              ? false
              : defaults[k]),
    );
    o.preset = typeof o.preset === "string" ? o.preset.slice(0, 32) : "custom";
    const w = {};
    ORDER.forEach((k) => (w[k] = !(o.widgets && o.widgets[k] === false)));
    o.widgets = w;
    const ord = Array.isArray(o.widgetOrder)
      ? o.widgetOrder.filter((k, i, a) => ORDER.includes(k) && a.indexOf(k) === i)
      : [];
    ORDER.forEach((k) => {
      if (!ord.includes(k)) ord.push(k);
    });
    o.widgetOrder = ord;
    return o;
  }
  let state = sanitize(defaults);
  let hadSaved = false;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && saved.version === 1) {
      state = sanitize(saved);
      hadSaved = true;
    }
  } catch (e) {
    /* corrupt visual preferences fall back safely */
  }
  if (!hadSaved) {
    try {
      const s = JSON.parse(localStorage.getItem("propertyOS_wallet_v2") || "{}").settings || {};
      if (s.theme === "light" || s.theme === "dark") state.theme = s.theme;
      if (/^#[0-9a-f]{6}$/i.test(s.accent || "") && s.accent.toLowerCase() !== "#0071e3")
        state.accent = s.accent.toLowerCase();
    } catch (e) {}
  }
  let committed = clone(state),
    hasDraft = false;
  const listeners = new Set();
  const dark = () =>
    state.theme === "dark" ||
    (state.theme === "system" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  /* accent -> accessible text colour */
  const toRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (c) =>
    "#" +
    c
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  const lum = (c) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const contrast = (a, b) => {
    const l1 = lum(a),
      l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  function readable(h, isDark) {
    const bg = isDark ? [28, 28, 30] : [255, 255, 255],
      target = isDark ? [255, 255, 255] : [0, 0, 0];
    let c = toRgb(h);
    for (let i = 0; i < 40 && contrast(c, bg) < 4.5; i++)
      c = c.map((v, j) => v + (target[j] - v) * 0.07);
    return toHex(c);
  }
  function status(m) {
    const el = $("visualSettingsStatus");
    if (el) el.textContent = m;
  }
  function updateDraftUI(m) {
    const b = $("visualDraftState"),
      a = $("visualApplyChanges"),
      d = $("visualDiscardChanges");
    if (b) b.textContent = m || (hasDraft ? "Unsaved preview" : "Saved appearance");
    if (a) a.disabled = !hasDraft;
    if (d) d.disabled = !hasDraft;
  }
  function setVar(n, v) {
    root.style.setProperty(n, v);
  }
  function applyWidgets() {
    root.dataset.hideW = ORDER.filter((k) => state.widgets[k] === false).join(" ");
    state.widgetOrder.forEach((k, i) =>
      document.querySelectorAll('[data-widget="' + k + '"]').forEach((el) => {
        el.style.order = String(i * 10);
      }),
    );
  }
  const reduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function apply() {
    if (state.theme === "light" || state.theme === "dark") root.dataset.theme = state.theme;
    else delete root.dataset.theme;
    const isDark = dark();
    setVar("--accent", state.accent);
    setVar("--blue-fill", state.accent);
    setVar("--blue", readable(state.accent, isDark));
    setVar("--blue-soft", state.accent + "1f");
    setVar("--spatial-accent", state.accent);
    setVar("--wallet-accent", state.accent);
    setVar("--wallet-tint", state.walletTint);
    const d = root.dataset;
    d.visualRadius = state.radius;
    d.visualSurface = state.surface;
    d.visualDensity = state.density;
    d.visualEffects = state.effects ? "on" : "off";
    d.visualMotion = state.motion;
    d.visualHover = state.hover ? "on" : "off";
    d.visualAmbient = state.ambient ? "on" : "off";
    d.wallpaper = state.wallpaper;
    d.font = state.font;
    d.dock = state.dock;
    d.dockMagnify = state.dockMagnify ? "on" : "off";
    d.walletCover = state.walletCover;
    d.tilt = state.tilt ? "on" : "off";
    d.hideBalance = state.hideBalances ? "on" : "off";
    d.focus = state.focus ? "on" : "off";
    setVar("--visual-text-scale", String(state.textScale / 100));
    setVar("--visual-blur", state.blur + "px");
    setVar("--visual-depth", String(state.depth / 100));
    setVar("--visual-glow", String(state.glow / 100));
    setVar("--shadow-strength", String(state.shadow / 100));
    setVar("--border-strength", String(state.border / 100));
    setVar("--shadow-card", "0 8px 24px rgba(19,43,82," + (0.005 + state.shadow / 1000) + ")");
    setVar("--sep", "rgba(120,125,145," + (0.05 + state.border / 500) + ")");
    if (state.motion === "off" || reduced()) d.motionOverride = "off";
    else delete d.motionOverride;
    applyWidgets();
    syncControls();
    listeners.forEach((fn) => {
      try {
        fn({ ...state });
      } catch (e) {}
    });
    if (typeof window.applyTheme === "function") {
      try {
        window.applyTheme();
      } catch (e) {}
    }
    document.dispatchEvent(new CustomEvent("propertyos:visual", { detail: { ...state } }));
  }
  const CONTROLS = {
    visualTheme: "theme",
    visualAccent: "accent",
    visualRadius: "radius",
    visualSurface: "surface",
    visualDensity: "density",
    visualTextScale: "textScale",
    visualEffects: "effects",
    visualDepth: "depth",
    visualGlow: "glow",
    visualBlur: "blur",
    visualShadow: "shadow",
    visualBorder: "border",
    visualMotion: "motion",
    visualHover: "hover",
    visualAmbient: "ambient",
    visualWallpaper: "wallpaper",
    visualFont: "font",
    visualDock: "dock",
    visualDockMagnify: "dockMagnify",
    visualWalletCover: "walletCover",
    visualWalletTint: "walletTint",
    visualTilt: "tilt",
    visualHaptics: "haptics",
    visualHide: "hideBalances",
    visualFocus: "focus",
    visualSoundEffects: "soundEffects",
  };
  const OUT = {
    visualTextScale: (v) => v + "%",
    visualDepth: (v) => v + "%",
    visualGlow: (v) => v + "%",
    visualBlur: (v) => v + "px",
    visualShadow: (v) => v + "%",
    visualBorder: (v) => v + "%",
  };
  function syncControls() {
    for (const id in CONTROLS) {
      const el = $(id);
      if (!el) continue;
      const v = state[CONTROLS[id]];
      if (el.type === "checkbox") el.checked = !!v;
      else el.value = String(v);
      const out = $(id + "Value");
      if (out && OUT[id]) out.textContent = OUT[id](v);
    }
    document
      .querySelectorAll("[data-wp]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wp === state.wallpaper)));
    document
      .querySelectorAll("[data-accent]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.accent.toLowerCase() === state.accent)),
      );
    renderWidgetList();
  }
  function renderWidgetList() {
    const host = $("visualWidgetList");
    if (!host) return;
    host.replaceChildren();
    state.widgetOrder.forEach((k, i) => {
      const label = (WIDGETS.find((w) => w[0] === k) || [k, k])[1];
      const row = document.createElement("div");
      row.className = "cz-widget";
      const nm = document.createElement("span");
      nm.className = "nm";
      nm.textContent = label;
      const mv = document.createElement("span");
      mv.className = "mv";
      const up = document.createElement("button");
      up.type = "button";
      up.textContent = "↑";
      up.setAttribute("aria-label", "Move " + label + " up");
      up.disabled = i === 0;
      up.dataset.widgetMove = k + ":-1";
      const dn = document.createElement("button");
      dn.type = "button";
      dn.textContent = "↓";
      dn.setAttribute("aria-label", "Move " + label + " down");
      dn.disabled = i === state.widgetOrder.length - 1;
      dn.dataset.widgetMove = k + ":1";
      mv.append(up, dn);
      const sw = document.createElement("input");
      sw.type = "checkbox";
      sw.className = "switch";
      sw.checked = state.widgets[k] !== false;
      sw.setAttribute("aria-label", "Show " + label);
      sw.dataset.widgetToggle = k;
      row.append(nm, mv, sw);
      host.append(row);
    });
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      committed = clone(state);
      hasDraft = false;
      updateDraftUI("Appearance saved.");
      return true;
    } catch (e) {
      status("Could not save visual preferences. Check browser storage availability.");
      return false;
    }
  }
  function preview(msg) {
    hasDraft = true;
    apply();
    updateDraftUI("Preview only — not saved");
    status(
      msg ||
        "Preview applied temporarily. Select Apply changes to save, or Cancel preview to restore the saved appearance.",
    );
  }
  /* Public API */
  window.PropertyOSVisual = {
    get: () => clone(state),
    widgets: WIDGETS,
    presets: Object.keys(presets),
    set(patch, opts) {
      state = sanitize({ ...state, ...patch });
      if (opts && opts.save) {
        apply();
        save();
      } else apply();
      return clone(state);
    },
    toggle(key, opts) {
      return this.set({ [key]: !state[key] }, opts || { save: true });
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    effectiveDark: dark,
  };
  /* Studio controls */
  function readControl(el) {
    const k = CONTROLS[el.id];
    if (!k) return;
    const v =
      el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value;
    state = sanitize({ ...state, [k]: v, preset: "custom" });
    preview();
  }
  Object.keys(CONTROLS).forEach((id) => {
    const el = $(id);
    if (el) {
      el.addEventListener("input", () => readControl(el));
      el.addEventListener("change", () => readControl(el));
    }
  });
  $("visualApplyChanges")?.addEventListener("click", () => {
    apply();
    if (save()) status("Appearance saved. Business records were not changed.");
  });
  $("visualDiscardChanges")?.addEventListener("click", () => {
    state = sanitize(committed);
    hasDraft = false;
    apply();
    updateDraftUI("Saved appearance restored.");
    status("Preview canceled. Your last saved appearance has been restored.");
  });
  document.addEventListener("click", (e) => {
    const pb = e.target.closest("[data-visual-preset]");
    if (pb) {
      const p = presets[pb.dataset.visualPreset];
      if (p) {
        state = sanitize({
          ...clone(p),
          widgets: state.widgets,
          widgetOrder: state.widgetOrder,
          hideBalances: state.hideBalances,
          focus: state.focus,
          haptics: state.haptics,
        });
        preview(
          "Previewing " +
            (pb.querySelector("b")?.textContent || "preset") +
            ". Apply changes to save this look.",
        );
      }
      return;
    }
    const wp = e.target.closest("[data-wp]");
    if (wp && wp.closest("#customWallpapers")) {
      state = sanitize({ ...state, wallpaper: wp.dataset.wp, preset: "custom" });
      preview();
      return;
    }
    const ac = e.target.closest("[data-accent]");
    if (ac && ac.closest("#customAccents")) {
      state = sanitize({ ...state, accent: ac.dataset.accent, preset: "custom" });
      preview();
      return;
    }
    const mv = e.target.closest("[data-widget-move]");
    if (mv) {
      const [k, dir] = mv.dataset.widgetMove.split(":"),
        o = state.widgetOrder.slice(),
        i = o.indexOf(k),
        j = i + Number(dir);
      if (i > -1 && j >= 0 && j < o.length) {
        [o[i], o[j]] = [o[j], o[i]];
        state = sanitize({ ...state, widgetOrder: o });
        preview("Widget order changed. Apply changes to save it.");
      }
      return;
    }
  });
  document.addEventListener("change", (e) => {
    const t = e.target.closest && e.target.closest("[data-widget-toggle]");
    if (t) {
      state = sanitize({
        ...state,
        widgets: { ...state.widgets, [t.dataset.widgetToggle]: t.checked },
      });
      preview("Widget visibility changed. Apply changes to save it.");
    }
  });
  $("visualRecommended")?.addEventListener("click", () => {
    state = sanitize({
      ...state,
      effects: false,
      depth: 20,
      glow: 0,
      blur: 0,
      shadow: 20,
      border: 35,
      motion: "subtle",
      hover: false,
      ambient: false,
      tilt: false,
      dockMagnify: false,
      wallpaper: "none",
      preset: "recommended",
    });
    preview("Previewing recommended performance settings. Apply changes to save them.");
  });
  $("visualReset")?.addEventListener("click", () => {
    if (
      !window.confirm(
        "Reset visual preferences only? Property, tenant, payment, and other business records will not be changed.",
      )
    )
      return;
    state = sanitize(defaults);
    preview("Previewing default visual settings. Apply changes to save them.");
  });
  /* Custom presets */
  function readCustom() {
    try {
      const v = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
      return Array.isArray(v)
        ? v
            .filter(
              (x) =>
                x && typeof x.name === "string" && x.settings && typeof x.settings === "object",
            )
            .map((x) => ({ name: x.name.slice(0, 48), settings: sanitize(x.settings) }))
        : [];
    } catch (e) {
      return [];
    }
  }
  function renderCustom() {
    const host = $("savedVisualPresets");
    if (!host) return;
    host.replaceChildren();
    readCustom().forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "visual-preset";
      const t = document.createElement("b");
      t.textContent = item.name;
      const n = document.createElement("small");
      n.textContent = "Saved custom look";
      const acts = document.createElement("div");
      acts.className = "custom-actions";
      const use = document.createElement("button");
      use.type = "button";
      use.className = "btn btn-gray btn-sm";
      use.textContent = "Preview";
      use.addEventListener("click", () => {
        state = sanitize(item.settings);
        preview("Previewing " + item.name + ". Apply changes to save it.");
      });
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-gray btn-sm";
      del.textContent = "Delete";
      del.addEventListener("click", () => {
        if (!window.confirm('Delete the saved look "' + item.name + '"?')) return;
        const l = readCustom();
        l.splice(index, 1);
        try {
          localStorage.setItem(CUSTOM_KEY, JSON.stringify(l));
        } catch (e) {}
        renderCustom();
      });
      acts.append(use, del);
      card.append(t, n, acts);
      host.append(card);
    });
  }
  $("visualSavePreset")?.addEventListener("click", () => {
    const name = window.prompt("Name this visual preset:", "My PropertyOS look");
    if (!name || !name.trim()) return;
    const l = readCustom(),
      clean = name.trim().slice(0, 48),
      f = l.findIndex((x) => x.name === clean),
      item = { name: clean, settings: clone(state) };
    if (f >= 0) l[f] = item;
    else l.push(item);
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(l.slice(0, 24)));
      status('Saved look "' + clean + '". Business records were not changed.');
    } catch (e) {
      status("Could not save the preset. Check browser storage availability.");
    }
    renderCustom();
  });
  $("visualExport")?.addEventListener("click", () => {
    try {
      const payload = {
        format: "PropertyOS-visual-preferences",
        version: 1,
        preferences: clone(state),
        presets: readCustom(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "propertyos-visual-settings.json";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
      status("Visual settings exported.");
    } catch (e) {
      status("Could not export visual settings.");
    }
  });
  $("visualImport")?.addEventListener("click", () => $("visualImportFile")?.click());
  $("visualImportFile")?.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 250000) throw new Error("The settings file is too large.");
      const p = JSON.parse(await file.text());
      if (
        !p ||
        p.format !== "PropertyOS-visual-preferences" ||
        p.version !== 1 ||
        !p.preferences ||
        p.preferences.version !== 1
      )
        throw new Error("This is not a supported PropertyOS visual settings file.");
      state = sanitize(p.preferences);
      if (Array.isArray(p.presets)) {
        const merged = readCustom();
        p.presets.slice(0, 24).forEach((x) => {
          if (x && typeof x.name === "string" && x.settings) {
            const c = x.name.slice(0, 48),
              f = merged.findIndex((y) => y.name === c),
              it = { name: c, settings: sanitize(x.settings) };
            if (f >= 0) merged[f] = it;
            else merged.push(it);
          }
        });
        try {
          localStorage.setItem(CUSTOM_KEY, JSON.stringify(merged.slice(0, 24)));
        } catch (_) {}
        renderCustom();
      }
      preview("Imported visual settings are previewing. Apply changes to save them.");
    } catch (err) {
      status(err && err.message ? err.message : "Could not import that file.");
    } finally {
      e.target.value = "";
    }
  });
  renderCustom();
  const mq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (mq) {
    const h = () => apply();
    mq.addEventListener ? mq.addEventListener("change", h) : mq.addListener(h);
  }
  const cs = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  if (cs) {
    const h = () => {
      if (state.theme === "system") apply();
    };
    cs.addEventListener ? cs.addEventListener("change", h) : cs.addListener(h);
  }
  apply();
  updateDraftUI();
  if (typeof window.applyTheme === "function")
    try {
      window.applyTheme();
    } catch (e) {}
})();

/* ===== Application script section 6 ===== */
/* Phase 1 shell utilities: local clock/date only; no business data is written. */
(function propertyOSSystemBar() {
  const clock = document.getElementById("systemClock"),
    date = document.getElementById("systemDate");
  const update = () => {
    const now = new Date();
    if (clock)
      clock.textContent = new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
      }).format(now);
    if (date)
      date.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(now);
  };
  update();
  window.setInterval(update, 30000);
  const workspace = document.getElementById("systemWorkspace");
  const syncWorkspace = () => {
    try {
      const data = JSON.parse(localStorage.getItem("propertyOS_wallet_v2") || "{}");
      const name = data?.settings?.workspace;
      if (workspace && name) workspace.textContent = name;
    } catch (e) {
      /* preserve the default label if stored data is unavailable */
    }
  };
  syncWorkspace();
  window.addEventListener("storage", syncWorkspace);
})();

/* ===== Application script section 7 ===== */
/* Phase 3 — window manager. Layout-only state is isolated from business records. */
(function propertyOSWindowManager() {
  const launcher = document.getElementById("osWindowLauncher");
  const list = document.getElementById("osWindowLauncherList");
  const trigger = document.getElementById("windowManagerTrigger");
  const minimizedBar = document.getElementById("osWindowMinimizedBar");
  if (!launcher || !list || !trigger || !minimizedBar) return;
  const layoutKey = "propertyOS_workspace_layout_v1";
  const modules = [
    ["overview", "Overview", "Dashboard and portfolio summary", "▦"],
    ["wallet", "Wallet", "Balances and collections", "◈"],
    ["tenants", "Tenants", "Tenant records and resident details", "♙"],
    ["ledger", "Payments", "Payments, receipts, and invoices", "₹"],
    ["properties", "Properties", "Property portfolio and units", "⌂"],
    ["operations", "Operations", "Maintenance and operational tasks", "✳"],
    ["reports", "Reports", "Reports and summaries", "▤"],
    ["studio", "Pass studio", "Tenant pass tools", "✧"],
    ["batch", "Collection queue", "Collection follow-ups", "↗"],
    ["automation", "Automation", "Automation rules and workflows", "ϟ"],
    ["settings", "Settings", "Workspace and appearance settings", "⚙"],
  ];
  const windows = new Map();
  let zTop = 1210;
  let cascade = 0;
  function safeLayout() {
    try {
      const raw = JSON.parse(localStorage.getItem(layoutKey) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch (_) {
      return {};
    }
  }
  function saveLayout() {
    try {
      const prior = safeLayout();
      const data = {
        version: 1,
        windows:
          prior.windows && typeof prior.windows === "object" && !Array.isArray(prior.windows)
            ? prior.windows
            : {},
      };
      for (const [id, w] of windows) {
        const r = w.page.getBoundingClientRect();
        data.windows[id] = {
          left: Math.round(r.left),
          top: Math.round(r.top),
          width: Math.round(r.width),
          height: Math.round(r.height),
          maximized: w.page.classList.contains("os-window-maximized"),
        };
      }
      localStorage.setItem(layoutKey, JSON.stringify(data));
    } catch (_) {
      /* Storage may be disabled/full; windowing still works for this session. */
    }
  }
  function setFocus(page) {
    zTop += 1;
    page.style.zIndex = String(zTop);
  }
  function titleFor(id) {
    return (
      modules.find((m) => m[0] === id)?.[1] || document.getElementById(id)?.dataset.title || id
    );
  }
  function buildLauncher() {
    list.replaceChildren();
    for (const [id, title, desc, glyph] of modules) {
      const page = document.getElementById(id);
      if (!page || !page.classList.contains("page")) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "os-window-launch";
      btn.dataset.windowOpen = id;
      const icon = document.createElement("span");
      icon.className = "os-window-launch-icon";
      icon.textContent = glyph;
      icon.setAttribute("aria-hidden", "true");
      const copy = document.createElement("span");
      copy.className = "os-window-launch-copy";
      const b = document.createElement("b");
      b.textContent = title;
      const small = document.createElement("small");
      small.textContent = desc;
      copy.append(b, small);
      btn.append(icon, copy);
      btn.addEventListener("click", () => {
        openWindow(id);
        launcher.close();
      });
      list.append(btn);
    }
  }
  function createTitlebar(id, page) {
    const bar = document.createElement("div");
    bar.className = "os-window-titlebar";
    bar.dataset.windowHandle = "";
    const title = document.createElement("div");
    title.className = "os-window-title";
    title.textContent = titleFor(id);
    const controls = document.createElement("div");
    controls.className = "os-window-controls";
    const make = (action, label, glyph) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "os-window-control";
      b.dataset.windowAction = action;
      b.setAttribute("aria-label", label);
      b.title = label;
      b.textContent = glyph;
      return b;
    };
    controls.append(
      make("minimize", "Minimize window", "−"),
      make("maximize", "Maximize or restore window", "□"),
      make("close", "Close window", "×"),
    );
    bar.append(title, controls);
    page.prepend(bar);
    return bar;
  }
  function applySavedGeometry(id, page) {
    const data = safeLayout().windows?.[id];
    if (!data || typeof data !== "object") return;
    const vw = innerWidth,
      vh = innerHeight;
    const w = Number(data.width),
      h = Number(data.height),
      l = Number(data.left),
      t = Number(data.top);
    if (Number.isFinite(w) && w >= 320) page.style.width = Math.min(w, vw - 24) + "px";
    if (Number.isFinite(h) && h >= 220) page.style.height = Math.min(h, vh - 60) + "px";
    if (Number.isFinite(l)) page.style.left = Math.max(8, Math.min(l, vw - 100)) + "px";
    if (Number.isFinite(t)) page.style.top = Math.max(36, Math.min(t, vh - 120)) + "px";
    if (data.maximized === true) page.classList.add("os-window-maximized");
  }
  function renderMinimized() {
    minimizedBar.replaceChildren();
    for (const [id, w] of windows) {
      if (!w.page.classList.contains("os-window-minimized")) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "os-window-chip";
      b.dataset.windowRestore = id;
      const glyph = document.createElement("b");
      glyph.textContent = "▱";
      const label = document.createElement("span");
      label.textContent = titleFor(id);
      b.append(glyph, label);
      b.addEventListener("click", () => restoreWindow(id));
      minimizedBar.append(b);
    }
  }
  function openWindow(id) {
    const page = document.getElementById(id);
    if (!page || !page.classList.contains("page")) return;
    if (windows.has(id)) {
      restoreWindow(id);
      setFocus(page);
      return;
    }
    if (windows.size >= 6) {
      if (typeof window.toast === "function")
        window.toast(
          "You can open up to 6 module windows at once. Close or minimize a window first.",
        );
      return;
    }
    const wasActive = page.classList.contains("active");
    const bar = createTitlebar(id, page);
    page.classList.add("os-windowed");
    page.classList.remove("os-window-minimized", "os-window-maximized");
    page.style.left = "";
    page.style.top = "";
    page.style.width = "";
    page.style.height = "";
    const offset = (cascade++ % 7) * 24;
    page.style.left = `clamp(8px, calc(8vw + ${offset}px), ${Math.max(8, innerWidth - 340)}px)`;
    page.style.top = `${Math.min(90, 38 + offset)}px`;
    const w = { page, bar, drag: null };
    windows.set(id, w);
    applySavedGeometry(id, page);
    wireDrag(id, w);
    setFocus(page);
    renderMinimized();
    if (wasActive && typeof window.switchTab === "function")
      window.switchTab(id === "overview" ? "wallet" : "overview");
    if (typeof window.toast === "function") window.toast(titleFor(id) + " opened in a window.");
  }
  function wireDrag(id, w) {
    const bar = w.bar;
    try {
      if ("ResizeObserver" in window) {
        let timer;
        const ro = new ResizeObserver(() => {
          clearTimeout(timer);
          timer = setTimeout(saveLayout, 250);
        });
        ro.observe(w.page);
        w.resizeObserver = ro;
      }
    } catch (_) {}
    bar.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || w.page.classList.contains("os-window-maximized")) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const r = w.page.getBoundingClientRect();
      w.drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top };
      bar.setPointerCapture?.(e.pointerId);
      setFocus(w.page);
    });
    bar.addEventListener("pointermove", (e) => {
      if (!w.drag) return;
      const dx = e.clientX - w.drag.x,
        dy = e.clientY - w.drag.y;
      const maxLeft = Math.max(0, innerWidth - Math.min(140, w.page.offsetWidth));
      const maxTop = Math.max(34, innerHeight - 60);
      w.page.style.left = Math.max(0, Math.min(maxLeft, w.drag.left + dx)) + "px";
      w.page.style.top = Math.max(34, Math.min(maxTop, w.drag.top + dy)) + "px";
    });
    const stop = () => {
      if (w.drag) {
        w.drag = null;
        saveLayout();
      }
    };
    bar.addEventListener("pointerup", stop);
    bar.addEventListener("pointercancel", stop);
    w.page.addEventListener("pointerdown", () => setFocus(w.page));
    w.page.addEventListener("mouseup", () => {});
  }
  function minimizeWindow(id) {
    const w = windows.get(id);
    if (!w) return;
    w.page.classList.add("os-window-minimized");
    renderMinimized();
    saveLayout();
  }
  function restoreWindow(id) {
    const w = windows.get(id);
    if (!w) return;
    w.page.classList.remove("os-window-minimized");
    setFocus(w.page);
    renderMinimized();
  }
  function toggleMaximize(id) {
    const w = windows.get(id);
    if (!w) return;
    w.page.classList.toggle("os-window-maximized");
    setFocus(w.page);
    saveLayout();
  }
  function closeWindow(id) {
    const w = windows.get(id);
    if (!w) return;
    const wasActive = w.page.classList.contains("active");
    w.page.classList.remove("os-windowed", "os-window-minimized", "os-window-maximized");
    w.bar.remove();
    w.page.style.removeProperty("z-index");
    w.page.style.removeProperty("left");
    w.page.style.removeProperty("top");
    w.page.style.removeProperty("width");
    w.page.style.removeProperty("height");
    w.resizeObserver?.disconnect();
    windows.delete(id);
    renderMinimized();
    saveLayout();
    if (wasActive && typeof window.switchTab === "function") window.switchTab("overview");
    if (typeof window.toast === "function")
      window.toast(titleFor(id) + " window closed. The module remains available in navigation.");
  }
  trigger.addEventListener("click", () => {
    buildLauncher();
    if (!launcher.open) launcher.showModal();
  });
  document
    .getElementById("osWindowLauncherClose")
    ?.addEventListener("click", () => launcher.close());
  launcher.addEventListener("click", (e) => {
    if (e.target === launcher) launcher.close();
  });
  document.addEventListener("click", (e) => {
    const control = e.target.closest("[data-window-action]");
    if (control) {
      const page = control.closest(".page.os-windowed");
      if (!page) return;
      const id = page.id;
      const action = control.dataset.windowAction;
      if (action === "minimize") minimizeWindow(id);
      else if (action === "maximize") toggleMaximize(id);
      else if (action === "close") closeWindow(id);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const restore = e.target.closest("[data-windowRestore]");
    if (restore) {
      restoreWindow(restore.dataset.windowRestore);
      return;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && launcher.open) {
      launcher.close();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "`") {
      e.preventDefault();
      buildLauncher();
      if (!launcher.open) launcher.showModal();
    }
  });
  window.addEventListener("resize", () => {
    for (const [id, w] of windows) {
      if (w.page.classList.contains("os-window-maximized")) continue;
      const r = w.page.getBoundingClientRect();
      if (r.right > innerWidth)
        w.page.style.left = Math.max(0, innerWidth - w.page.offsetWidth - 8) + "px";
      if (r.bottom > innerHeight)
        w.page.style.top = Math.max(34, innerHeight - w.page.offsetHeight - 8) + "px";
    }
  });
  // Ensure page navigation can still select the underlying active page while windows remain open.
  window.PropertyOSWindowManager = {
    open: openWindow,
    close: closeWindow,
    minimize: minimizeWindow,
    restore: restoreWindow,
  };
})();

/* ===== Application script section 8 ===== */
/* PropertyOS OS layer (Step 8): Control Center, Notification Center, Spotlight with records,
   keyboard shortcuts, dock, page transitions, wallet interactions, effects helpers. */
(function propertyOSLayer() {
  "use strict";
  const root = document.documentElement;
  const V = () => window.PropertyOSVisual;
  const reduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = () =>
    window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  const motionOn = () => root.dataset.visualMotion !== "off" && !reduced();
  const el = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const ic = (n) => (typeof icon === "function" ? icon(n) : "");
  const isTyping = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

  /* ---------- Effects helpers ---------- */
  const FX = {
    _ctx: null,
    _ctx() {
      try {
        if (!this._ac) this._ac = new (window.AudioContext || window.webkitAudioContext)();
        if (this._ac.state === "suspended") this._ac.resume();
        return this._ac;
      } catch (e) {
        return null;
      }
    },
    sound(kind) {
      try {
        const ac = this._ctx();
        if (!ac) return;
        const o = ac.createOscillator(),
          g = ac.createGain(),
          t = ac.currentTime;
        o.connect(g);
        g.connect(ac.destination);
        const table = {
          unpack: { f: 420, f2: 620, d: 0.06, type: "sine", v: 0.04 },
          stack: { f: 320, f2: 220, d: 0.07, type: "sine", v: 0.035 },
          tick: { f: 880, f2: 660, d: 0.03, type: "triangle", v: 0.025 },
          flip: { f: 520, f2: 780, d: 0.05, type: "sine", v: 0.04 },
          flipback: { f: 780, f2: 480, d: 0.05, type: "sine", v: 0.035 },
        };
        const s = table[kind] || table.tick;
        o.type = s.type;
        o.frequency.setValueAtTime(s.f, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(1, s.f2), t + s.d);
        g.gain.setValueAtTime(s.v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + s.d + 0.02);
        o.start(t);
        o.stop(t + s.d + 0.03);
      } catch (e) {}
    },
    haptic(ms) {
      try {
        if (V() && V().get().haptics && navigator.vibrate) navigator.vibrate(ms || 8);
      } catch (e) {}
    },
    count(node, to) {
      if (!node) return;
      const from = Number(node.dataset.val);
      node.dataset.val = String(to);
      if (!motionOn() || !Number.isFinite(from) || from === to) {
        node.textContent = formatMoney(to);
        return;
      }
      const t0 = performance.now(),
        dur = 650;
      cancelAnimationFrame(node._raf);
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur),
          e = 1 - Math.pow(1 - p, 3);
        node.textContent = formatMoney(from + (to - from) * e);
        if (p < 1) node._raf = requestAnimationFrame(step);
        else node.textContent = formatMoney(to);
      };
      node._raf = requestAnimationFrame(step);
    },
  };
  window.PropertyOSFX = FX;
  /* Wallet FX mode + sound prefs */
  (function wireWalletFx() {
    const modeEl = () => document.getElementById("walletFxMode");
    const soundEl = () => document.getElementById("walletFxSound");
    const sync = () => {
      try {
        const fx =
          typeof getWalletFx === "function" ? getWalletFx() : { mode: "flip180", sound: true };
        if (modeEl()) modeEl().value = fx.mode || "flip180";
        if (soundEl()) soundEl().checked = fx.sound !== false;
      } catch (e) {}
    };
    document.addEventListener("change", (e) => {
      if (e.target && e.target.id === "walletFxMode") {
        if (typeof saveWalletFx === "function") saveWalletFx({ mode: e.target.value });
        try {
          if (window.PropertyOSFX) PropertyOSFX.sound("tick");
        } catch (err) {}
      }
      if (e.target && e.target.id === "walletFxSound") {
        if (typeof saveWalletFx === "function") saveWalletFx({ sound: !!e.target.checked });
      }
    });
    document.addEventListener("DOMContentLoaded", sync);
    setTimeout(sync, 800);
  })();

  /* ---------- Page transitions ---------- */
  (function () {
    const orig = window.switchTab;
    if (typeof orig !== "function") return;
    window.switchTab = function (id) {
      const cur = document.querySelector(".page.active");
      const ok =
        document.startViewTransition &&
        document.readyState === "complete" &&
        motionOn() &&
        cur &&
        cur.id !== id &&
        !document.hidden &&
        document.getElementById(id);
      if (!ok) return orig.apply(this, arguments);
      try {
        document.startViewTransition(() => {
          orig(id);
        });
      } catch (e) {
        orig(id);
      }
    };
  })();

  /* ---------- Panel plumbing ---------- */
  let openPanel = null,
    scrim = null;
  function closePanel() {
    if (!openPanel) return;
    const p = openPanel;
    openPanel = null;
    document
      .querySelectorAll("[data-panel-trigger]")
      .forEach((b) => b.setAttribute("aria-expanded", "false"));
    if (motionOn()) {
      p.classList.add("is-closing");
      setTimeout(() => {
        p.hidden = true;
        p.classList.remove("is-closing");
      }, 170);
    } else p.hidden = true;
    scrim?.remove();
    scrim = null;
  }
  function openP(panel, trigger) {
    if (openPanel === panel) {
      closePanel();
      return;
    }
    closePanel();
    panel.hidden = false;
    openPanel = panel;
    scrim = document.createElement("div");
    scrim.className = "os-scrim";
    scrim.addEventListener("pointerdown", closePanel);
    document.body.append(scrim);
    trigger?.setAttribute("aria-expanded", "true");
    const f = panel.querySelector("button,input,select");
    if (f && !fine()) f.blur();
    FX.haptic(6);
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && openPanel) {
      e.preventDefault();
      const t = document.querySelector('[data-panel-trigger][aria-expanded="true"]');
      closePanel();
      t?.focus();
    }
  });

  /* ---------- Control Center ---------- */
  const ACCENTS = [
    "#0a84ff",
    "#5e5ce6",
    "#bf5af2",
    "#ff375f",
    "#ff9f0a",
    "#30d158",
    "#64d2ff",
    "#8e8e93",
  ];
  const WPS = [
    ["none", "Plain", "var(--bg)"],
    ["aurora", "Aurora", "linear-gradient(135deg,#0a84ff,#bf5af2)"],
    ["dusk", "Dusk", "linear-gradient(135deg,#ff9f0a,#ff375f 55%,#5e5ce6)"],
    ["ocean", "Ocean", "linear-gradient(135deg,#64d2ff,#0a84ff 60%,#30b0c7)"],
    ["graphite", "Graphite", "linear-gradient(135deg,#9a9fae,#4a4e5a)"],
    ["sunrise", "Sunrise", "linear-gradient(135deg,#ffd60a,#ff9500 55%,#ff6bb5)"],
  ];
  const cc =
    el(`<section class="os-panel" id="controlCenter" role="dialog" aria-label="Control Center" hidden>
    <h2>Control Center <small>Saved instantly</small></h2>
    <div class="cc-grid">
      <div class="cc-tile wide"><b>${ic("contrast")}Appearance</b><div class="cc-seg" data-cc-seg="theme"><button type="button" data-v="system">Auto</button><button type="button" data-v="light">Light</button><button type="button" data-v="dark">Dark</button></div></div>
      <button type="button" class="cc-toggle" data-cc-toggle="hideBalances"><span class="cc-ic">${ic("eyeOff")}</span><span><b>Hide balances</b><small>Blur amounts</small></span></button>
      <button type="button" class="cc-toggle" data-cc-toggle="focus"><span class="cc-ic">${ic("grid")}</span><span><b>Focus mode</b><small>Hide navigation</small></span></button>
      <button type="button" class="cc-toggle" data-cc-toggle="effects"><span class="cc-ic">${ic("sparkle")}</span><span><b>Spatial effects</b><small>Depth &amp; glow</small></span></button>
      <button type="button" class="cc-toggle" data-cc-toggle="tilt"><span class="cc-ic">${ic("layers")}</span><span><b>Tilt &amp; light</b><small>Pointer reflections</small></span></button>
      <button type="button" class="cc-toggle" data-cc-toggle="soundEffects"><span class="cc-ic">${ic("bell")}</span><span><b>Sound effects</b><small>UI feedback sounds</small></span></button>
      <div class="cc-tile wide"><b>${ic("layers")}Material</b><div class="cc-seg" data-cc-seg="surface"><button type="button" data-v="solid">Solid</button><button type="button" data-v="glass">Glass</button><button type="button" data-v="liquid">Liquid</button></div></div>
      <div class="cc-tile wide"><b>${ic("bolt")}Motion</b><div class="cc-seg" data-cc-seg="motion"><button type="button" data-v="off">Off</button><button type="button" data-v="subtle">Subtle</button><button type="button" data-v="balanced">Balanced</button><button type="button" data-v="immersive">Rich</button></div></div>
      <div class="cc-tile wide"><b>${ic("grid")}Dock</b><div class="cc-seg" data-cc-seg="dock"><button type="button" data-v="always">Always</button><button type="button" data-v="auto">Auto-hide</button><button type="button" data-v="off">Off</button></div></div>
      <div class="cc-tile wide"><b>${ic("sparkle")}Accent</b><div class="cc-swatches" id="ccAccents">${ACCENTS.map((c) => `<button type="button" class="cc-swatch" data-accent="${c}" style="background:${c}" aria-label="Accent ${c}" aria-pressed="false"></button>`).join("")}</div></div>
      <div class="cc-tile wide"><b>${ic("layers")}Wallpaper</b><div class="cc-wps" id="ccWps">${WPS.map((w) => `<button type="button" class="cc-wp" data-wp="${w[0]}" title="${w[1]}" aria-label="${w[1]} wallpaper" aria-pressed="false" style="background:${w[2]}"></button>`).join("")}</div></div>
      <div class="cc-tile wide"><div class="cc-range"><label for="ccDepth">Depth <span id="ccDepthV"></span></label><input id="ccDepth" type="range" min="0" max="100" step="5"></div><div class="cc-range"><label for="ccGlow">Glow <span id="ccGlowV"></span></label><input id="ccGlow" type="range" min="0" max="100" step="5"></div></div>
    </div>
    <div class="cc-foot"><button type="button" class="btn btn-primary btn-sm" data-cc-open="studio">${ic("sliders")} Customization Studio</button><button type="button" class="btn btn-gray btn-sm" data-cc-open="keys">Shortcuts</button></div>
  </section>`);
  document.body.append(cc);
  function syncCC() {
    const s = V().get();
    cc.querySelectorAll("[data-cc-seg]").forEach((seg) =>
      seg
        .querySelectorAll("button")
        .forEach((b) =>
          b.setAttribute("aria-pressed", String(s[seg.dataset.ccSeg] === b.dataset.v)),
        ),
    );
    cc.querySelectorAll("[data-cc-toggle]").forEach((b) =>
      b.setAttribute("aria-pressed", String(!!s[b.dataset.ccToggle])),
    );
    cc.querySelectorAll("#ccAccents [data-accent]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.accent === s.accent)),
    );
    cc.querySelectorAll("#ccWps [data-wp]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.wp === s.wallpaper)),
    );
    const d = cc.querySelector("#ccDepth"),
      g = cc.querySelector("#ccGlow");
    if (document.activeElement !== d) d.value = s.depth;
    if (document.activeElement !== g) g.value = s.glow;
    cc.querySelector("#ccDepthV").textContent = s.depth + "%";
    cc.querySelector("#ccGlowV").textContent = s.glow + "%";
  }
  cc.addEventListener("click", (e) => {
    const seg = e.target.closest("[data-cc-seg] button");
    if (seg) {
      V().set({ [seg.parentElement.dataset.ccSeg]: seg.dataset.v }, { save: true });
      FX.haptic(6);
      return;
    }
    const tg = e.target.closest("[data-cc-toggle]");
    if (tg) {
      V().toggle(tg.dataset.ccToggle);
      FX.haptic(8);
      return;
    }
    const ac = e.target.closest("#ccAccents [data-accent]");
    if (ac) {
      V().set({ accent: ac.dataset.accent }, { save: true });
      return;
    }
    const wp = e.target.closest("#ccWps [data-wp]");
    if (wp) {
      V().set({ wallpaper: wp.dataset.wp }, { save: true });
      return;
    }
    const op = e.target.closest("[data-cc-open]");
    if (op) {
      closePanel();
      if (op.dataset.ccOpen === "keys") openKeys();
      else {
        window.switchTab("more");
        setTimeout(() => {
          const t = document.getElementById("customizationStudio");
          t?.scrollIntoView({ behavior: motionOn() ? "smooth" : "auto", block: "start" });
        }, 160);
      }
    }
  });
  cc.querySelector("#ccDepth").addEventListener("input", (e) =>
    V().set({ depth: +e.target.value }, { save: true }),
  );
  cc.querySelector("#ccGlow").addEventListener("input", (e) =>
    V().set({ glow: +e.target.value }, { save: true }),
  );
  V().onChange(syncCC);
  syncCC();

  /* ---------- Notification Center ---------- */
  const DKEY = "propertyOS_dismissed_alerts_v1";
  const readDis = () => {
    try {
      const v = JSON.parse(localStorage.getItem(DKEY) || "[]");
      return new Set(Array.isArray(v) ? v : []);
    } catch (e) {
      return new Set();
    }
  };
  const writeDis = (s) => {
    try {
      localStorage.setItem(DKEY, JSON.stringify([...s].slice(-300)));
    } catch (e) {}
  };
  function daysUntil(iso) {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return null;
    return Math.round((d - new Date(todayISO() + "T00:00:00")) / 86400000);
  }
  function computeAlerts() {
    const out = [];
    db.tenants.forEach((t) => {
      const c = calc(t);
      if (c.net > 0) {
        const od = statusKey(t) === "OVERDUE";
        out.push({
          key: "due:" + t.id + ":" + Math.round(c.net),
          sev: od ? 0 : 2,
          tone: od ? "red" : "orange",
          icon: "rupee",
          title: `${t.name} owes ${formatMoney(c.net)}`,
          sub: `${t.unit}, ${t.property}${od ? " · Overdue" : ""}`,
          acts: [
            [
              "Remind",
              () => {
                closePanel();
                sendReminder(t, c.net);
              },
            ],
            [
              "Open",
              () => {
                closePanel();
                window.switchTab("tenants");
              },
            ],
          ],
        });
      }
    });
    db.maintenance
      .filter(
        (m) => !/complete|resolved|closed|done/i.test(m.status) && /urgent|high/i.test(m.priority),
      )
      .forEach((m) =>
        out.push({
          key: "mt:" + m.id + ":" + m.status,
          sev: /urgent/i.test(m.priority) ? 0 : 1,
          tone: /urgent/i.test(m.priority) ? "red" : "orange",
          icon: "tool",
          title: m.issue || "Maintenance request",
          sub: `${m.property}${m.unit ? " · " + m.unit : ""} · ${m.priority} · ${m.status}`,
          acts: [
            [
              "Open",
              () => {
                closePanel();
                window.switchTab("operations");
              },
            ],
          ],
        }),
      );
    db.leases
      .filter((l) => /active/i.test(l.status))
      .forEach((l) => {
        const n = daysUntil(l.end);
        if (n !== null && n <= 60) {
          const t = byId(l.tenantId);
          out.push({
            key: "lease:" + l.id + ":" + l.end,
            sev: n < 0 ? 0 : 2,
            tone: n < 0 ? "red" : "blue",
            icon: "calendar",
            title: `Lease for ${t ? t.name : "a tenant"} ${n < 0 ? "ended " + -n + " days ago" : n === 0 ? "ends today" : "ends in " + n + " days"}`,
            sub: `${fmtDate(l.end)} · ${formatMoney(l.rent)}/month`,
            acts: [
              [
                "Review",
                () => {
                  closePanel();
                  window.switchTab("operations");
                },
              ],
            ],
          });
        }
      });
    const at = db.settings.lastBackupAt,
      days = at ? Math.floor((Date.now() - new Date(at)) / 86400000) : null;
    if (db.tenants.length && (!at || days > 30))
      out.push({
        key: "backup:" + (at ? "old" : "never"),
        sev: 3,
        tone: "blue",
        icon: "download",
        title: at ? `Last backup was ${days} days ago` : "Your data has not been backed up",
        sub: "Download a verified backup to keep a copy safe",
        acts: [
          [
            "Back up",
            () => {
              closePanel();
              exportJSON();
            },
          ],
        ],
      });
    return out.sort((a, b) => a.sev - b.sev);
  }
  const np = el(
    `<section class="os-panel" id="notificationCenter" role="dialog" aria-label="Notification Center" hidden></section>`,
  );
  document.body.append(np);
  function visibleAlerts() {
    const d = readDis();
    return computeAlerts().filter((a) => !d.has(a.key));
  }
  function refreshBadge() {
    const n = visibleAlerts().length,
      b = document.getElementById("notifBadge");
    if (b) {
      b.textContent = n > 9 ? "9+" : String(n);
      b.hidden = n === 0;
    }
    const btn = document.getElementById("notifTrigger");
    if (btn)
      btn.setAttribute(
        "aria-label",
        n ? `Notifications, ${n} need attention` : "Notifications, all clear",
      );
  }
  function renderNP() {
    const list = visibleAlerts();
    np.innerHTML =
      `<h2>Notifications <small>${list.length ? list.length + " need attention" : "All clear"}</small></h2>` +
      (list.length
        ? `<div class="np-list">${list.map((a, i) => `<div class="np-item" style="animation-delay:${Math.min(i, 6) * 40}ms"><span class="np-ic ${a.tone}">${ic(a.icon)}</span><div><b>${esc(a.title)}</b><small>${esc(a.sub)}</small><div class="np-actions" style="margin-top:6px">${a.acts.map((x, j) => `<button type="button" class="btn btn-tint btn-sm" data-np-act="${i}:${j}">${esc(x[0])}</button>`).join("")}</div></div><button type="button" class="np-x" data-np-dismiss="${i}" aria-label="Dismiss notification">×</button></div>`).join("")}</div><div class="cc-foot"><button type="button" class="btn btn-gray btn-sm" data-np-clear>Clear all</button></div>`
        : `<div class="np-empty">${ic("checkCircle")}<b>You're all caught up</b><div>Dues, maintenance, lease renewals and backups appear here.</div></div>`);
    np._items = list;
  }
  np.addEventListener("click", (e) => {
    const a = e.target.closest("[data-np-act]");
    if (a) {
      const [i, j] = a.dataset.npAct.split(":").map(Number);
      np._items[i]?.acts[j]?.[1]();
      return;
    }
    const x = e.target.closest("[data-np-dismiss]");
    if (x) {
      const it = np._items[+x.dataset.npDismiss];
      if (it) {
        const d = readDis();
        d.add(it.key);
        writeDis(d);
        renderNP();
        refreshBadge();
      }
      return;
    }
    if (e.target.closest("[data-np-clear]")) {
      const d = readDis();
      np._items.forEach((i) => d.add(i.key));
      writeDis(d);
      renderNP();
      refreshBadge();
    }
  });

  /* ---------- System bar buttons ---------- */
  const right = document.querySelector(".system-right");
  const themeBtn = right && right.querySelector('[data-action="quick-theme"]');
  if (right) {
    const bell = el(
      `<button type="button" class="system-icon sys-btn" id="notifTrigger" data-panel-trigger aria-haspopup="dialog" aria-expanded="false" aria-label="Notifications" title="Notifications (Alt+N)">${ic("bell")}<span class="sys-badge" id="notifBadge" hidden>0</span></button>`,
    );
    const ctl = el(
      `<button type="button" class="system-icon sys-btn" id="ccTrigger" data-panel-trigger aria-haspopup="dialog" aria-expanded="false" aria-label="Control Center" title="Control Center (Alt+C)">${ic("sliders")}</button>`,
    );
    right.insertBefore(bell, themeBtn);
    right.insertBefore(ctl, themeBtn);
    bell.addEventListener("click", () => {
      renderNP();
      openP(np, bell);
    });
    ctl.addEventListener("click", () => {
      syncCC();
      openP(cc, ctl);
    });
  }
  refreshBadge();
  document.addEventListener("propertyos:data", refreshBadge);
  setInterval(refreshBadge, 60000);

  /* ---------- Keyboard shortcuts dialog ---------- */
  const keys =
    el(`<dialog class="os-window-launcher" id="shortcutsDialog" aria-labelledby="kbTitle" style="width:min(640px,calc(100vw - 24px))">
    <div class="os-window-launcher-head"><div><h2 id="kbTitle">Keyboard shortcuts</h2><p>Move around PropertyOS without leaving the keyboard.</p></div><button type="button" class="os-window-control" id="kbClose" aria-label="Close shortcuts">×</button></div>
    <div style="padding:6px 18px 18px"><div class="kb-grid">
      <div class="kb-row"><span>Search &amp; commands</span><kbd>Ctrl / ⌘ K</kbd></div><div class="kb-row"><span>Control Center</span><kbd>Alt C</kbd></div>
      <div class="kb-row"><span>Notifications</span><kbd>Alt N</kbd></div><div class="kb-row"><span>Hide balances</span><kbd>Alt B</kbd></div>
      <div class="kb-row"><span>Focus mode</span><kbd>Alt F</kbd></div><div class="kb-row"><span>Open the wallet folder</span><kbd>Alt W</kbd></div>
      <div class="kb-row"><span>Go to Overview … Reports</span><kbd>Alt 1–7</kbd></div><div class="kb-row"><span>Module windows</span><kbd>Ctrl / ⌘ \`</kbd></div>
      <div class="kb-row"><span>Replay launch screen</span><kbd>Alt L</kbd></div><div class="kb-row"><span>This list</span><kbd>?</kbd></div>
    </div></div></dialog>`);
  document.body.append(keys);
  function openKeys() {
    if (!keys.open) keys.showModal();
  }
  keys.querySelector("#kbClose").addEventListener("click", () => keys.close());
  keys.addEventListener("click", (e) => {
    if (e.target === keys) keys.close();
  });

  const PAGE_KEYS = [
    "overview",
    "wallet",
    "tenants",
    "ledger",
    "properties",
    "operations",
    "reports",
  ];
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
    if (e.key === "?" && !isTyping(e.target)) {
      e.preventDefault();
      openKeys();
      return;
    }
    if (!e.altKey || isTyping(e.target)) return;
    const k = e.key.toLowerCase();
    if (k === "c") {
      e.preventDefault();
      document.getElementById("ccTrigger")?.click();
    } else if (k === "n") {
      e.preventDefault();
      document.getElementById("notifTrigger")?.click();
    } else if (k === "b") {
      e.preventDefault();
      V().toggle("hideBalances");
      FX.haptic(8);
    } else if (k === "f") {
      e.preventDefault();
      V().toggle("focus");
    } else if (k === "l") {
      e.preventDefault();
      window.PropertyOSLaunch && window.PropertyOSLaunch.show();
    } else if (k === "w") {
      e.preventDefault();
      window.switchTab("wallet");
      setTimeout(() => {
        if (typeof setStack === "function" && !stackExpanded) setStack(true);
      }, 200);
    } else if (/^[1-7]$/.test(k)) {
      e.preventDefault();
      window.switchTab(PAGE_KEYS[+k - 1]);
    }
  });

  /* ---------- Spotlight (command palette) with records ---------- */
  (function () {
    const overlay = document.getElementById("commandPaletteOverlay"),
      input = document.getElementById("commandPaletteInput"),
      results = document.getElementById("commandPaletteResults"),
      trigger = document.getElementById("commandPaletteTrigger");
    if (!overlay || !input || !results) return;
    input.placeholder = "Search pages, tenants, properties, payments and actions…";
    const pages = [
      ["Overview", "overview", "grid", "Dashboard and portfolio summary", "home dashboard summary"],
      [
        "Wallet",
        "wallet",
        "wallet",
        "Rent passes and the wallet folder",
        "money balance passes folder",
      ],
      ["Tenants", "tenants", "people", "Tenant records and balances", "residents people"],
      [
        "Payments",
        "ledger",
        "rupee",
        "Payments, receipts and invoices",
        "ledger rent invoices receipts",
      ],
      ["Properties", "properties", "home", "Your property portfolio", "buildings portfolio units"],
      [
        "Operations",
        "operations",
        "briefcase",
        "Maintenance, leases and documents",
        "maintenance tasks work orders leases",
      ],
      ["Reports", "reports", "chart", "Portfolio and finance reports", "analytics insights"],
      ["Pass studio", "studio", "sparkle", "Design tenant passes", "pass design"],
      ["Collection queue", "batch", "send", "Reminders to send", "batch reminders follow up"],
      ["Automation", "automation", "bolt", "Workflow rules and activity", "rules workflows"],
      [
        "Settings",
        "settings",
        "sliders",
        "Workspace, regional and data settings",
        "preferences currency backup",
      ],
      [
        "More & Customization",
        "more",
        "sparkle",
        "Customization Studio and tools",
        "theme appearance wallpaper widgets",
      ],
    ].map((x) => ({ type: "page", title: x[0], id: x[1], icon: x[2], desc: x[3], terms: x[4] }));
    const A = (title, icon, desc, terms, run) => ({
      type: "action",
      title,
      icon,
      desc,
      terms,
      run,
    });
    const actions = () => {
      const s = V().get();
      return [
        A("New tenant", "plus", "Create a tenant and rent pass", "add create resident person", () =>
          openSheet(),
        ),
        A("Record payment", "rupee", "Open the payment form", "receipt money collect", () =>
          quickAction("payment"),
        ),
        A("Create invoice", "doc", "Open the invoice generator", "bill invoice", () =>
          quickAction("invoice"),
        ),
        A("Add property", "home", "Open the add property form", "building new", () =>
          quickAction("property"),
        ),
        A("Log maintenance", "tool", "Open the maintenance form", "repair issue", () =>
          quickAction("maintenance"),
        ),
        A(
          s.hideBalances ? "Show balances" : "Hide balances",
          "eyeOff",
          "Toggle privacy blur on amounts",
          "privacy blur hide show money",
          () => V().toggle("hideBalances"),
        ),
        A(
          s.focus ? "Exit focus mode" : "Enter focus mode",
          "grid",
          "Hide navigation for distraction-free work",
          "focus zen",
          () => V().toggle("focus"),
        ),
        A(
          s.soundEffects === false ? "Enable sound effects" : "Disable sound effects",
          "bell",
          "Toggle interface sounds",
          "audio feedback mute",
          () => V().toggle("soundEffects"),
        ),
        A("Toggle light / dark", "contrast", "Switch appearance", "theme dark light contrast", () =>
          quickTheme(),
        ),
        A("Open Control Center", "sliders", "Quick settings", "settings controls", () =>
          document.getElementById("ccTrigger")?.click(),
        ),
        A("Open Notifications", "bell", "Dues, maintenance and renewals", "alerts reminders", () =>
          document.getElementById("notifTrigger")?.click(),
        ),
        A(
          "Customization Studio",
          "sparkle",
          "Themes, materials, dock and widgets",
          "customize appearance wallpaper widgets",
          () => {
            window.switchTab("more");
            setTimeout(
              () =>
                document
                  .getElementById("customizationStudio")
                  ?.scrollIntoView({ behavior: "smooth" }),
              160,
            );
          },
        ),
        A(
          "Sound & Music Studio",
          "sparkle",
          "Upload custom sounds and background music",
          "audio sound music upload",
          () => {
            window.switchTab("more");
            setTimeout(() => {
              document
                .getElementById("customizationStudio")
                ?.scrollIntoView({ behavior: "smooth" });
              document.getElementById("czt-sound")?.click();
            }, 160);
          },
        ),
        A(
          "Export verified backup",
          "download",
          "Download a checksummed backup",
          "backup data download export",
          () => exportJSON(),
        ),
        A(
          "Create recovery snapshot",
          "layers",
          "Save a local recovery snapshot",
          "restore recovery safety snapshot",
          () => {
            makeSnapshot("Manual snapshot");
            toast("Recovery snapshot saved.");
          },
        ),
        A(
          "Replay launch screen",
          "sparkle",
          "Show the PropertyOS launch screen",
          "intro splash",
          () => window.PropertyOSLaunch && window.PropertyOSLaunch.show(),
        ),
        A("Keyboard shortcuts", "list", "See every shortcut", "keys help", () => openKeys()),
        A("Module windows", "layers", "Open sections in floating windows", "windows manager", () =>
          document.getElementById("windowManagerTrigger")?.click(),
        ),
      ];
    };
    const norm = (s) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    const score = (it, q) => {
      if (!q) return 1;
      const t = norm(it.title),
        d = norm(it.desc),
        m = norm(it.terms);
      if (t === q) return 100;
      if (t.startsWith(q)) return 60;
      if (t.includes(q)) return 45;
      if (m.split(/\s+/).some((x) => x.startsWith(q))) return 30;
      if (d.includes(q) || m.includes(q)) return 15;
      return 0;
    };
    function records(q) {
      if (q.length < 2) return [];
      const out = [];
      db.tenants.forEach((t) => {
        const hay = norm([t.name, t.unit, t.property, t.phone].join(" "));
        if (hay.includes(q))
          out.push({
            type: "record",
            kind: "Tenant",
            title: t.name,
            icon: "people",
            desc: `${t.unit}, ${t.property} · ${formatMoney(calc(t).net)} due`,
            score: norm(t.name).startsWith(q) ? 50 : 30,
            run: () => {
              window.switchTab("tenants");
              setTimeout(() => {
                const s = document.getElementById("tenantSearch");
                if (s) {
                  s.value = t.name;
                  s.dispatchEvent(new Event("input", { bubbles: true }));
                }
              }, 140);
            },
          });
      });
      db.properties.forEach((p) => {
        if (norm([p.name, p.address, p.type].join(" ")).includes(q))
          out.push({
            type: "record",
            kind: "Property",
            title: p.name,
            icon: "home",
            desc: `${p.type} · ${p.address || "No address"}`,
            score: norm(p.name).startsWith(q) ? 50 : 30,
            run: () => {
              window.switchTab("properties");
              setTimeout(() => {
                if (typeof openPropertyDetail === "function") openPropertyDetail(p.id);
              }, 160);
            },
          });
      });
      db.payments.forEach((p) => {
        const t = byId(p.tenantId);
        if (norm([p.id, p.reference, t && t.name, p.method].join(" ")).includes(q))
          out.push({
            type: "record",
            kind: "Payment",
            title: `${formatMoney(p.amount)} · ${t ? t.name : "Unknown tenant"}`,
            icon: "check",
            desc: `${fmtDate(p.date)} · ${p.method} · ${p.id}`,
            score: 20,
            run: () => window.switchTab("ledger"),
          });
      });
      db.invoices.forEach((i) => {
        const t = byId(i.tenantId);
        if (norm([i.id, i.period, t && t.name].join(" ")).includes(q))
          out.push({
            type: "record",
            kind: "Invoice",
            title: `${i.period} · ${t ? t.name : "Unknown tenant"}`,
            icon: "doc",
            desc: `${formatMoney(i.total)} · ${invoiceStatus(i)}`,
            score: 20,
            run: () => window.switchTab("ledger"),
          });
      });
      db.maintenance.forEach((m) => {
        if (norm([m.issue, m.property, m.unit, m.vendor].join(" ")).includes(q))
          out.push({
            type: "record",
            kind: "Maintenance",
            title: m.issue,
            icon: "tool",
            desc: `${m.property}${m.unit ? " · " + m.unit : ""} · ${m.status}`,
            score: 20,
            run: () => window.switchTab("operations"),
          });
      });
      return out.sort((a, b) => b.score - a.score).slice(0, 8);
    }
    let items = [],
      sel = 0,
      lastFocus = null,
      prevOverflow = "";
    function open() {
      lastFocus = document.activeElement;
      prevOverflow = document.body.style.overflow;
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      input.value = "";
      sel = 0;
      render();
      requestAnimationFrame(() => input.focus());
    }
    function close() {
      if (!overlay.classList.contains("open")) return;
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
      document.body.style.overflow = prevOverflow;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function render() {
      const q = norm(input.value);
      const base = [...pages, ...actions()]
        .map((x) => ({ ...x, score: score(x, q) }))
        .filter((x) => x.score > 0);
      const pg = base.filter((x) => x.type === "page").sort((a, b) => b.score - a.score),
        ac = base.filter((x) => x.type === "action").sort((a, b) => b.score - a.score);
      const rec = records(q);
      items = [...rec, ...pg.slice(0, q ? 6 : 12), ...ac.slice(0, q ? 6 : 8)];
      sel = Math.max(0, Math.min(sel, items.length - 1));
      results.replaceChildren();
      if (!items.length) {
        const d = document.createElement("div");
        d.className = "command-empty";
        d.textContent = "Nothing matches. Try a tenant name, a page or an action.";
        results.append(d);
        return;
      }
      let group = "";
      items.forEach((it, i) => {
        const g = it.type === "record" ? "Records" : it.type === "page" ? "Pages" : "Actions";
        if (g !== group) {
          const l = document.createElement("div");
          l.className = "command-group-label";
          l.textContent = g;
          results.append(l);
          group = g;
        }
        const b = document.createElement("button");
        b.type = "button";
        b.className = "command-result";
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(i === sel));
        b.id = "command-result-" + i;
        b.innerHTML = `<span class="command-result-icon" aria-hidden="true">${ic(it.icon)}</span><span class="command-result-copy"><span class="command-result-title"></span><span class="command-result-description"></span></span>${it.kind ? '<span class="command-result-kind"></span>' : ""}`;
        b.querySelector(".command-result-title").textContent = it.title;
        b.querySelector(".command-result-description").textContent = it.desc;
        if (it.kind) b.querySelector(".command-result-kind").textContent = it.kind;
        b.addEventListener("mouseenter", () => {
          sel = i;
          syncSel();
        });
        b.addEventListener("click", () => run(it));
        results.append(b);
      });
    }
    function syncSel() {
      results
        .querySelectorAll(".command-result")
        .forEach((b, i) => b.setAttribute("aria-selected", String(i === sel)));
      const a = document.getElementById("command-result-" + sel);
      if (a) {
        input.setAttribute("aria-activedescendant", a.id);
        a.scrollIntoView({ block: "nearest" });
      } else input.removeAttribute("aria-activedescendant");
    }
    function run(it) {
      close();
      if (it.type === "page") {
        window.switchTab(it.id);
        return;
      }
      try {
        it.run();
      } catch (e) {
        toast("That action is not available right now.");
      }
    }
    trigger?.addEventListener("click", open);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    input.addEventListener("input", () => {
      sel = 0;
      render();
    });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        overlay.classList.contains("open") ? close() : open();
        return;
      }
      if (!overlay.classList.contains("open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        sel = Math.min(sel + 1, items.length - 1);
        syncSel();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        sel = Math.max(0, sel - 1);
        syncSel();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (items[sel]) run(items[sel]);
      } else if (e.key === "Tab") {
        const f = [input, ...results.querySelectorAll("button")];
        if (e.shiftKey && document.activeElement === input) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          input.focus();
        }
      }
    });
  })();

  /* ---------- Dock: magnification and auto-hide ---------- */
  (function () {
    const wrap = document.querySelector(".os-dock-wrap"),
      dock = document.querySelector(".os-dock");
    if (!wrap || !dock) return;
    const glyphs = () =>
      [...dock.querySelectorAll(".dock-item")].map((i) => ({
        i,
        g: i.querySelector(".dock-glyph"),
      }));
    let raf = 0,
      x = 0;
    function mag() {
      raf = 0;
      glyphs().forEach(({ i, g }) => {
        const r = i.getBoundingClientRect(),
          d = Math.abs(x - (r.left + r.width / 2)),
          s = 1 + 0.52 * Math.exp(-(d * d) / (2 * 58 * 58));
        g.style.transform = `translateY(${(-(s - 1) * 15).toFixed(1)}px) scale(${s.toFixed(3)})`;
      });
    }
    dock.addEventListener(
      "pointermove",
      (e) => {
        if (root.dataset.dockMagnify !== "on" || e.pointerType === "touch" || !motionOn()) return;
        x = e.clientX;
        if (!raf) raf = requestAnimationFrame(mag);
      },
      { passive: true },
    );
    dock.addEventListener("pointerleave", () => {
      glyphs().forEach(({ g }) => {
        g.style.transform = "";
      });
    });
    const hot = document.createElement("div");
    hot.className = "dock-hotzone";
    hot.setAttribute("aria-hidden", "true");
    document.body.append(hot);
    let hideT;
    const peek = () => {
        clearTimeout(hideT);
        wrap.classList.add("peek");
      },
      unpeek = () => {
        clearTimeout(hideT);
        hideT = setTimeout(() => wrap.classList.remove("peek"), 450);
      };
    hot.addEventListener("pointerenter", peek);
    dock.addEventListener("pointerenter", peek);
    dock.addEventListener("pointerleave", unpeek);
  })();

  /* ---------- Wallet: folder, hide balance, actions, tilt & glare ---------- */
  document.addEventListener("click", (e) => {
    const hide = e.target.closest('[data-action="toggle-hide-balance"]');
    if (hide) {
      V().toggle("hideBalances");
      FX.haptic(8);
      return;
    }
    const rc = e.target.closest('[data-action="wallet-receipts"]');
    if (rc) {
      setWalletView("receipts");
      document
        .getElementById("walletSeg")
        ?.scrollIntoView({ behavior: motionOn() ? "smooth" : "auto", block: "center" });
      return;
    }
    const f = e.target.closest("#walletFolder");
    if (f && typeof setStack === "function") {
      setStack(!stackExpanded);
      FX.haptic(10);
    }
  });
  document.addEventListener("keydown", (e) => {
    const f = e.target && e.target.id === "walletFolder" ? e.target : null;
    if (f && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      if (typeof setStack === "function") {
        setStack(!stackExpanded);
        FX.haptic(10);
      }
    }
  });
  function syncHidePill() {
    const b = document.getElementById("walletHideBalance");
    if (!b) return;
    const on = V().get().hideBalances;
    b.setAttribute("aria-pressed", String(on));
    b.querySelector("[data-lbl]").textContent = on ? "Show the balance" : "Hide the balance";
    b.querySelector(".ic")?.replaceWith(el(ic(on ? "eye" : "eyeOff")));
  }
  V().onChange(syncHidePill);
  syncHidePill();
  const fan = document.getElementById("walletFan");
  if (fan) {
    let active = null;
    fan.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch" || root.dataset.tilt !== "on" || !motionOn()) return;
        const w = e.target.closest(".pass-wrap");
        if (active && active !== w) reset(active);
        if (!w) {
          active = null;
          return;
        }
        const f = w.querySelector(".flipper");
        if (f && f.classList.contains("is-flipped")) {
          reset(w);
          return;
        }
        active = w;
        const r = w.getBoundingClientRect(),
          nx = ((e.clientX - r.left) / r.width - 0.5) * 2,
          ny = ((e.clientY - r.top) / r.height - 0.5) * 2,
          mag = Math.min(1, Math.hypot(nx, ny));
        w.classList.add("is-tilting");
        w.style.rotate =
          mag < 0.02 ? "none" : `${(-ny).toFixed(3)} ${nx.toFixed(3)} 0 ${(mag * 7).toFixed(2)}deg`;
        const g = w.querySelector(".glare");
        if (g) {
          g.style.setProperty("--gx", ((nx + 1) * 50).toFixed(1) + "%");
          g.style.setProperty("--gy", ((ny + 1) * 50).toFixed(1) + "%");
        }
      },
      { passive: true },
    );
    function reset(w) {
      w.classList.remove("is-tilting");
      w.style.rotate = "";
    }
    fan.addEventListener("pointerleave", () => {
      if (active) {
        reset(active);
        active = null;
      }
    });
  }
  /* ---------- Customization Studio tabs ---------- */
  (function () {
    const tabs = [...document.querySelectorAll('.cz-tabs [role="tab"]')];
    if (!tabs.length) return;
    function select(t, focus) {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        const pane = document.getElementById(x.getAttribute("aria-controls"));
        if (pane) pane.hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach((t) => t.addEventListener("click", () => select(t)));
    document.querySelector(".cz-tabs").addEventListener("keydown", (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let n = -1;
      if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = tabs.length - 1;
      if (n > -1) {
        e.preventDefault();
        select(tabs[n], true);
      }
    });
  })();
  /* Keep the alert badge fresh after data changes */
  const _persist = window.persist;
  if (typeof _persist === "function") {
    window.persist = function () {
      const r = _persist.apply(this, arguments);
      try {
        refreshBadge();
        document.dispatchEvent(new Event("propertyos:data"));
      } catch (e) {}
      return r;
    };
  }
})();

/* ===== Application script section 9 ===== */
(function () {
  const more = document.getElementById("more");
  if (more) {
    more.setAttribute("aria-label", "More tools and customization center");
  }
  const launchButtons = document.querySelectorAll(".spatial-launch-card");
  launchButtons.forEach((button) => {
    if (!button.getAttribute("aria-label")) {
      const label = button.querySelector("b")?.textContent;
      if (label) button.setAttribute("aria-label", "Open " + label);
    }
  });
})();

/* ===== Application script section 10 ===== */
(function propertyOSSoundEngine() {
  "use strict";
  if (!window.PropertyOSFX || !window.PropertyOSVisual) return;
  const isOn = () => {
    try {
      const v = window.PropertyOSVisual.get();
      return !(v && v.soundEffects === false);
    } catch (e) {
      return true;
    }
  };
  const SOUNDS = {
    unpack: [{ f: 420, f2: 620, d: 0.06, v: 0.04, type: "sine" }],
    stack: [{ f: 320, f2: 220, d: 0.07, v: 0.035, type: "sine" }],
    tick: [{ f: 880, f2: 660, d: 0.03, v: 0.022, type: "triangle" }],
    flip: [{ f: 520, f2: 780, d: 0.05, v: 0.036, type: "sine" }],
    flipback: [{ f: 780, f2: 480, d: 0.05, v: 0.032, type: "sine" }],
    tap: [{ f: 1400, f2: 1200, d: 0.02, v: 0.018, type: "sine" }],
    click: [{ f: 900, f2: 1320, d: 0.035, v: 0.026, type: "sine" }],
    navigate: [
      { f: 520, f2: 880, d: 0.09, v: 0.026, type: "sine" },
      { f: 1320, d: 0.06, v: 0.012, type: "sine", delay: 0.045 },
    ],
    open: [
      { f: 300, f2: 640, d: 0.14, v: 0.03, type: "sine" },
      { f: 960, f2: 1280, d: 0.1, v: 0.016, type: "sine", delay: 0.05 },
    ],
    close: [{ f: 660, f2: 280, d: 0.13, v: 0.028, type: "sine" }],
    success: [
      { f: 660, d: 0.085, v: 0.03, type: "sine" },
      { f: 880, d: 0.09, v: 0.028, type: "sine", delay: 0.075 },
      { f: 1320, d: 0.13, v: 0.022, type: "sine", delay: 0.16 },
    ],
    error: [
      { f: 240, d: 0.13, v: 0.036, type: "triangle" },
      { f: 180, d: 0.15, v: 0.028, type: "triangle", delay: 0.1 },
    ],
    notify: [
      { f: 1046, d: 0.08, v: 0.034, type: "sine" },
      { f: 1568, d: 0.12, v: 0.028, type: "sine", delay: 0.085 },
    ],
    save: [
      { f: 523, d: 0.07, v: 0.028, type: "sine" },
      { f: 784, d: 0.12, v: 0.026, type: "sine", delay: 0.07 },
    ],
    delete: [
      { f: 300, d: 0.09, v: 0.034, type: "triangle" },
      { f: 180, d: 0.14, v: 0.028, type: "triangle", delay: 0.08 },
    ],
    toggleOn: [{ f: 660, f2: 990, d: 0.055, v: 0.022, type: "sine" }],
    toggleOff: [{ f: 990, f2: 660, d: 0.055, v: 0.022, type: "sine" }],
    swipe: [{ f: 440, f2: 880, d: 0.07, v: 0.02, type: "sine" }],
    hover: [{ f: 1800, d: 0.01, v: 0.005, type: "sine" }],
  };
  let ac = null;
  function ctx() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      return ac;
    } catch (e) {
      return null;
    }
  }
  function playNote(c, note, t0) {
    try {
      const t = t0 + (note.delay || 0);
      const o = c.createOscillator(),
        g = c.createGain();
      o.connect(g);
      g.connect(c.destination);
      o.type = note.type || "sine";
      o.frequency.setValueAtTime(note.f, t);
      if (note.f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, note.f2), t + note.d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(note.v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + note.d + 0.02);
      o.start(t);
      o.stop(t + note.d + 0.05);
    } catch (e) {}
  }
  const play = (kind) => {
    if (!isOn()) return;
    const notes = SOUNDS[kind];
    if (!notes) return;
    const c = ctx();
    if (!c) return;
    try {
      const t0 = c.currentTime;
      notes.forEach((n) => playNote(c, n, t0));
    } catch (e) {}
  };
  window.PropertyOSFX.sound = play;
  document.addEventListener(
    "pointerdown",
    () => {
      ctx();
    },
    { once: true, capture: true },
  );
  document.addEventListener(
    "keydown",
    () => {
      ctx();
    },
    { once: true, capture: true },
  );
  document.addEventListener("click", (e) => {
    if (!isOn()) return;
    const el = e.target.closest(
      'button, [role="button"], .row-btn, .nav-item, .dock-item, .tab, [data-action]',
    );
    if (!el) return;
    if (el.classList.contains("pass-wrap")) return;
    if (el.dataset.noSound !== undefined) return;
    if (el.matches("input[type=checkbox], input[type=radio]")) return;
    if (el.dataset.action === "tab" || el.matches(".nav-item, .tab, .dock-item")) return;
    if (el.classList.contains("cc-toggle")) {
      play(el.getAttribute("aria-pressed") !== "true" ? "toggleOn" : "toggleOff");
      return;
    }
    const action = el.dataset.action || "";
    let kind = "tap";
    if (
      /^delete-|^purge-|^reset/.test(action) ||
      el.classList.contains("danger") ||
      el.closest(".danger")
    )
      kind = "delete";
    else if (
      action === "save-spatial-studio" ||
      action === "studio-apply" ||
      action === "save-record-settings" ||
      action === "create-snapshot"
    )
      kind = "save";
    else if (
      action === "new-tenant" ||
      action === "new-maintenance" ||
      action === "open-spatial-studio" ||
      action === "open-property-detail"
    )
      kind = "open";
    else if (
      action === "close-sheet" ||
      action === "close-spatial-studio" ||
      action === "close-property-detail"
    )
      kind = "close";
    else if (
      el.classList.contains("btn-primary") ||
      el.classList.contains("btn-lg") ||
      el.closest(".qa")
    )
      kind = "click";
    play(kind);
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!t || !isOn()) return;
    if (t.matches(".switch") || t.matches(".custom-check input[type=checkbox]"))
      play(t.checked ? "toggleOn" : "toggleOff");
  });
  (function () {
    const prev = window.switchTab;
    if (typeof prev !== "function") return;
    window.switchTab = function (id) {
      const was = document.querySelector(".page.active")?.id;
      const r = prev.apply(this, arguments);
      if (was && was !== id) play("navigate");
      return r;
    };
  })();
  (function () {
    const prev = window.toast;
    if (typeof prev !== "function") return;
    window.toast = function (msg) {
      try {
        const m = String(msg || "").toLowerCase();
        let kind = "notify";
        if (
          /(fail|error|could not|not valid|invalid|reject|too |need a|must |allow|unable|try again|not found|not available)/.test(
            m,
          )
        )
          kind = "error";
        else if (
          /(saved|added|recorded|created|success|updated|restored|complete|exported|uploaded|opened|snapshot|backup)/.test(
            m,
          )
        )
          kind = "success";
        else if (/(deleted|removed|archived|cleared|reset)/.test(m)) kind = "delete";
        play(kind);
      } catch (e) {}
      return prev.apply(this, arguments);
    };
  })();
  const sheet = document.getElementById("sheet");
  if (sheet) sheet.addEventListener("close", () => play("close"));
  ["spatialPrev", "spatialNext"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", () => play("swipe"));
  });
})();

/* ===== Application script section 11 ===== */
(function propertyOSCustomMedia() {
  "use strict";
  if (!window.PropertyOSFX || !window.PropertyOSVisual) return;

  const DB_NAME = "propertyOS_media_v1",
    STORE = "audio";
  let dbp = null;
  const open = () => {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  };
  const idb = {
    async put(id, blob, meta) {
      const d = await open();
      return new Promise((res, rej) => {
        const tx = d.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({ id, blob, meta: meta || {}, addedAt: Date.now() });
        tx.oncomplete = () => res(true);
        tx.onerror = () => rej(tx.error);
      });
    },
    async get(id) {
      const d = await open();
      return new Promise((res, rej) => {
        const tx = d.transaction(STORE, "readonly");
        const r = tx.objectStore(STORE).get(id);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
    },
    async del(id) {
      const d = await open();
      return new Promise((res, rej) => {
        const tx = d.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => res(true);
        tx.onerror = () => rej(tx.error);
      });
    },
  };

  const ac = () => {
    try {
      if (!window._posAC) window._posAC = new (window.AudioContext || window.webkitAudioContext)();
      if (window._posAC.state === "suspended") window._posAC.resume();
      return window._posAC;
    } catch (e) {
      return null;
    }
  };

  const EVENTS = [
    ["tap", "Tap", "Small button press"],
    ["click", "Click", "Primary button"],
    ["navigate", "Navigate", "Page / tab switch"],
    ["open", "Open", "Open a panel or sheet"],
    ["close", "Close", "Close a panel or sheet"],
    ["success", "Success", "Recorded / saved"],
    ["error", "Error", "Something went wrong"],
    ["notify", "Notify", "System notification"],
    ["save", "Save", "Save a form"],
    ["delete", "Delete", "Delete / archive"],
    ["toggleOn", "Toggle on", "Switch turned on"],
    ["toggleOff", "Toggle off", "Switch turned off"],
    ["swipe", "Swipe", "Card deck navigation"],
    ["hover", "Hover", "Micro hover tick"],
    ["unpack", "Wallet unpack", "Wallet folder opening"],
    ["stack", "Wallet stack", "Wallet folder closing"],
    ["flip", "Card flip", "Pass flipped to back"],
    ["flipback", "Card return", "Pass flipped to front"],
    ["tick", "Tick", "Ambient wallet click"],
  ];

  const customBuffers = new Map();
  const decodeBlob = async (blob) => {
    const c = ac();
    if (!c) return null;
    try {
      const buf = await blob.arrayBuffer();
      return await c.decodeAudioData(buf.slice(0));
    } catch (e) {
      return null;
    }
  };

  async function loadAllCustom() {
    for (const [kind] of EVENTS) {
      const rec = await idb.get("sfx:" + kind).catch(() => null);
      if (rec && rec.blob) {
        const buf = await decodeBlob(rec.blob);
        if (buf) customBuffers.set(kind, buf);
        else customBuffers.delete(kind);
      } else customBuffers.delete(kind);
    }
  }

  const VOL_KEY = "propertyOS_audio_volume_v1";
  const readVol = () => {
    try {
      const o = JSON.parse(localStorage.getItem(VOL_KEY) || "{}");
      return {
        sfx: Number.isFinite(o.sfx) ? o.sfx : 0.7,
        music: Number.isFinite(o.music) ? o.music : 0.35,
      };
    } catch (e) {
      return { sfx: 0.7, music: 0.35 };
    }
  };
  const writeVol = (v) => {
    try {
      localStorage.setItem(VOL_KEY, JSON.stringify(v));
    } catch (e) {}
  };
  let vol = readVol();

  const isOn = () => {
    try {
      const v = window.PropertyOSVisual.get();
      return !(v && v.soundEffects === false);
    } catch (e) {
      return true;
    }
  };
  const originalSound = window.PropertyOSFX.sound;
  window.PropertyOSFX.sound = function (kind) {
    if (!isOn()) return;
    const c = ac();
    if (!c) return;
    const buf = customBuffers.get(kind);
    if (buf) {
      try {
        const src = c.createBufferSource(),
          g = c.createGain();
        src.buffer = buf;
        g.gain.value = vol.sfx;
        src.connect(g);
        g.connect(c.destination);
        src.start();
        return;
      } catch (e) {}
    }
    return originalSound.call(this, kind);
  };

  let musicBuf = null,
    musicSrc = null,
    musicGain = null,
    musicName = "";
  async function loadMusicFromDB() {
    const rec = await idb.get("music:bg").catch(() => null);
    if (!rec || !rec.blob) {
      musicBuf = null;
      musicName = "";
      return;
    }
    musicBuf = await decodeBlob(rec.blob);
    musicName = (rec.meta && rec.meta.name) || "Background music";
    renderMusicUI();
    document.dispatchEvent(new CustomEvent("propertyos-music-ready"));
  }
  function playMusic() {
    if (!musicBuf) return toast("Upload a music file first.");
    stopMusic();
    const c = ac();
    if (!c) return;
    musicSrc = c.createBufferSource();
    musicSrc.buffer = musicBuf;
    musicSrc.loop = true;
    musicGain = c.createGain();
    musicGain.gain.value = vol.music;
    musicSrc.connect(musicGain);
    musicGain.connect(c.destination);
    musicSrc.start();
    renderMusicUI();
  }
  function stopMusic() {
    if (musicSrc) {
      try {
        musicSrc.stop();
      } catch (e) {}
      musicSrc = null;
    }
    renderMusicUI();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && musicSrc) stopMusic();
  });

  function buildSoundGrid() {
    const grid = document.getElementById("czSoundGrid");
    if (!grid) return;
    grid.innerHTML = EVENTS.map(([kind, title, desc]) => {
      const has = customBuffers.has(kind);
      return `<div class="cz-sound-row${has ? " has-custom" : ""}" data-sound-row="${kind}">
        <div>
          <b>${title}</b>
          <small>${desc}</small>
        </div>
        <div>
          ${has ? '<span class="cz-sound-badge">Custom</span>' : '<span class="cz-sound-badge" style="background:var(--fill);color:var(--label-2)">Built-in</span>'}
        </div>
        <div class="cz-sound-actions">
          <label class="btn btn-gray btn-sm" style="cursor:pointer">Upload<input type="file" accept="audio/*" data-sfx-upload="${kind}" hidden></label>
          <button type="button" class="btn btn-gray btn-sm" data-sfx-preview="${kind}">Preview</button>
          <button type="button" class="btn btn-gray btn-sm" data-sfx-clear="${kind}" ${has ? "" : "disabled"}>Clear</button>
        </div>
      </div>`;
    }).join("");
  }

  document.addEventListener("change", async (e) => {
    const up = e.target.closest("[data-sfx-upload]");
    if (up && up.files && up.files[0]) {
      const kind = up.dataset.sfxUpload,
        file = up.files[0];
      if (!file.type.startsWith("audio/")) {
        toast("Please choose an audio file.");
        up.value = "";
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast("Audio file must be 2 MB or smaller.");
        up.value = "";
        return;
      }
      try {
        const buf = await decodeBlob(file);
        if (!buf) throw new Error("Could not decode audio");
        await idb.put("sfx:" + kind, file, { name: file.name });
        customBuffers.set(kind, buf);
        buildSoundGrid();
        toast('Sound uploaded for "' + kind + '".');
      } catch (err) {
        toast("Could not save that audio file.");
      } finally {
        up.value = "";
      }
      return;
    }
    if (e.target.id === "czMusicUpload" && e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith("audio/")) {
        toast("Please choose an audio file.");
        e.target.value = "";
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        toast("Music file must be 12 MB or smaller.");
        e.target.value = "";
        return;
      }
      try {
        const buf = await decodeBlob(file);
        if (!buf) throw new Error("Could not decode audio");
        await idb.put("music:bg", file, { name: file.name });
        musicBuf = buf;
        musicName = file.name;
        renderMusicUI();
        document.dispatchEvent(new CustomEvent("propertyos-music-ready"));
        toast("Music track loaded.");
      } catch (err) {
        toast("Could not save that music file.");
      } finally {
        e.target.value = "";
      }
    }
  });

  document.addEventListener("click", async (e) => {
    const prev = e.target.closest("[data-sfx-preview]");
    if (prev) {
      const kind = prev.dataset.sfxPreview;
      window.PropertyOSFX.sound(kind);
      return;
    }
    const clr = e.target.closest("[data-sfx-clear]");
    if (clr) {
      const kind = clr.dataset.sfxClear;
      await idb.del("sfx:" + kind).catch(() => {});
      customBuffers.delete(kind);
      buildSoundGrid();
      toast("Custom sound cleared.");
      return;
    }
    if (e.target.closest("#czMusicToggle")) {
      musicSrc ? stopMusic() : playMusic();
      return;
    }
    if (e.target.closest("#czMusicClear")) {
      if (!musicBuf) return toast("No music loaded.");
      stopMusic();
      await idb.del("music:bg").catch(() => {});
      musicBuf = null;
      musicName = "";
      renderMusicUI();
      toast("Music removed.");
      return;
    }
    if (e.target.closest("#czSoundsClearAll")) {
      if (!confirm("Reset all custom interface sounds to built-in defaults?")) return;
      for (const [kind] of EVENTS) {
        await idb.del("sfx:" + kind).catch(() => {});
        customBuffers.delete(kind);
      }
      buildSoundGrid();
      toast("All custom sounds reset.");
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "czMusicVolume") {
      vol.music = +e.target.value / 100;
      writeVol(vol);
      if (musicGain) musicGain.gain.value = vol.music;
      const o = document.getElementById("czMusicVolumeValue");
      if (o) o.textContent = e.target.value + "%";
    }
    if (e.target.id === "czSfxVolume") {
      vol.sfx = +e.target.value / 100;
      writeVol(vol);
      const o = document.getElementById("czSfxVolumeValue");
      if (o) o.textContent = e.target.value + "%";
    }
  });

  function renderMusicUI() {
    const name = document.getElementById("czMusicName"),
      hint = document.getElementById("czMusicHint"),
      btn = document.getElementById("czMusicToggle");
    if (!name) return;
    name.textContent = musicBuf ? musicName || "Background music" : "No track loaded";
    hint.textContent = musicBuf
      ? musicSrc
        ? "Playing — click to pause"
        : "Paused — click to play"
      : "Upload an audio file to begin";
    if (btn) {
      const ic = musicSrc
        ? '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="6" width="3.2" height="12" rx="1"/><rect x="14" y="6" width="3.2" height="12" rx="1"/></svg>'
        : '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5v13l10-6.5z"/></svg>';
      btn.innerHTML = ic;
    }
  }

  (async function init() {
    try {
      await open();
    } catch (e) {
      /* IDB unavailable — synth-only mode */
    }
    await loadAllCustom();
    await loadMusicFromDB();
    buildSoundGrid();
    renderMusicUI();
    const sv = document.getElementById("czSfxVolume"),
      mv = document.getElementById("czMusicVolume");
    if (sv) {
      sv.value = Math.round(vol.sfx * 100);
      const o = document.getElementById("czSfxVolumeValue");
      if (o) o.textContent = sv.value + "%";
    }
    if (mv) {
      mv.value = Math.round(vol.music * 100);
      const o = document.getElementById("czMusicVolumeValue");
      if (o) o.textContent = mv.value + "%";
    }
    const se = document.getElementById("visualSoundEffects");
    if (se) {
      try {
        se.checked = window.PropertyOSVisual.get().soundEffects !== false;
      } catch (e) {}
      se.addEventListener("change", () =>
        window.PropertyOSVisual.set({ soundEffects: se.checked }, { save: true }),
      );
    }
    const sed = document.getElementById("visualSoundEffectsDup");
    if (sed) {
      try {
        sed.checked = window.PropertyOSVisual.get().soundEffects !== false;
      } catch (e) {}
      sed.addEventListener("change", () => {
        window.PropertyOSVisual.set({ soundEffects: sed.checked }, { save: true });
        if (se) se.checked = sed.checked;
      });
    }
    document.querySelectorAll('.cz-tabs [role="tab"]').forEach((t) =>
      t.addEventListener("click", () => {
        if (t.dataset.cz === "sound") {
          buildSoundGrid();
          renderMusicUI();
        }
      }),
    );
  })();
})();

/* ===== Application script section 12 ===== */
/* Entrance preferences + best-effort background music autoplay. */
(function propertyOSIntroControls() {
  "use strict";
  const KEY = "propertyOS_intro_preferences_v1",
    root = document.documentElement;
  const defaults = { enabled: true, style: "original", duration: 800, autoMusic: false };
  const validStyles = ["original", "fade", "zoom", "slide", "off"];
  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        ...defaults,
        ...raw,
        enabled: raw.enabled !== false,
        autoMusic: raw.autoMusic === true,
        style: validStyles.includes(raw.style) ? raw.style : "original",
        duration: Math.max(300, Math.min(1600, Number(raw.duration) || 800)),
      };
    } catch (e) {
      return { ...defaults };
    }
  }
  let prefs = read();
  const $ = (id) => document.getElementById(id);
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch (e) {}
    apply();
  }
  function apply() {
    root.classList.remove(
      "intro-motion-off",
      "intro-motion-original",
      "intro-motion-fade",
      "intro-motion-zoom",
      "intro-motion-slide",
    );
    const reduce =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefs.enabled || prefs.style === "off" || reduce) root.classList.add("intro-motion-off");
    else root.classList.add("intro-motion-" + prefs.style);
    root.style.setProperty("--intro-duration", prefs.duration + "ms");
    const sw = $("introAnimationsEnabled"),
      style = $("introAnimationStyle"),
      duration = $("introAnimationDuration"),
      out = $("introAnimationDurationValue"),
      auto = $("autoPlayMusicEnabled"),
      options = $("introAnimationOptions");
    if (sw) sw.checked = prefs.enabled;
    if (style) style.value = prefs.style;
    if (duration) duration.value = prefs.duration;
    if (out) out.textContent = prefs.duration + " ms";
    if (auto) auto.checked = prefs.autoMusic;
    if (options) options.style.opacity = prefs.enabled ? "1" : ".48";
  }
  function status(message) {
    const n = $("introSettingsStatus");
    if (n) n.textContent = message;
  }
  $("introAnimationsEnabled")?.addEventListener("change", (e) => {
    prefs.enabled = e.target.checked;
    save();
    status(prefs.enabled ? "Entrance animations enabled." : "Entrance animations disabled.");
  });
  $("introAnimationStyle")?.addEventListener("change", (e) => {
    prefs.style = e.target.value;
    save();
    status("Entrance style saved.");
  });
  $("introAnimationDuration")?.addEventListener("input", (e) => {
    prefs.duration = Number(e.target.value);
    save();
  });
  $("introAnimationDuration")?.addEventListener("change", () =>
    status("Animation duration saved."),
  );
  $("autoPlayMusicEnabled")?.addEventListener("change", (e) => {
    prefs.autoMusic = e.target.checked;
    save();
    status(
      prefs.autoMusic
        ? "Auto-play enabled. If blocked, the next tap will start music."
        : "Auto-play disabled.",
    );
    if (prefs.autoMusic) tryAutoPlay();
  });
  $("introPreviewButton")?.addEventListener("click", () => {
    if (!prefs.enabled || prefs.style === "off") {
      status("Enable entrance animations and choose a style to preview.");
      return;
    }
    if (window.PropertyOSLaunch) {
      window.PropertyOSLaunch.show();
      status("Entrance preview started. Tap the launch screen to dismiss it.");
    }
  });
  $("introResetButton")?.addEventListener("click", () => {
    prefs = { ...defaults };
    save();
    status("Entrance and music settings reset to defaults.");
  });
  function tryAutoPlay(fromGesture = false, clickedMusicControl = false) {
    if (!prefs.autoMusic) return;
    const play = $("czMusicToggle"),
      hint = $("czMusicHint");
    if (!play || !hint || /No track loaded|Upload an audio file/i.test(hint.textContent)) return;
    // Resume Web Audio directly inside a trusted user gesture where Safari requires it.
    if (fromGesture && window._posAC && window._posAC.state === "suspended")
      window._posAC.resume().catch(() => {});
    // Never synthesize a second click when the user's actual click is already on the play button.
    // If an earlier autoplay attempt was blocked, any later gesture elsewhere gets another attempt.
    if (!clickedMusicControl && !/Playing/i.test(hint.textContent)) play.click();
  }
  document.addEventListener("propertyos-music-ready", () => {
    if (prefs.autoMusic) tryAutoPlay(false);
  });
  window.addEventListener("load", () => {
    apply();
    const unlock = (e) => {
      if (!prefs.autoMusic) return;
      const onMusicControl = !!(e.target && e.target.closest && e.target.closest("#czMusicToggle"));
      tryAutoPlay(true, onMusicControl);
    };
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
  });
  // The splash dismissal remains a separate fixed 2.8s timer; the slider controls entrance-effect duration only.
  const originalShow = window.PropertyOSLaunch && window.PropertyOSLaunch.show;
  if (window.PropertyOSLaunch && originalShow) {
    window.PropertyOSLaunch.show = function () {
      apply();
      if (!prefs.enabled || prefs.style === "off") {
        root.classList.remove("launching");
        return;
      }
      originalShow();
    };
  }
  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener?.("change", apply);
  }
  apply();
})();

/* ===== Application script section 13 ===== */
/* Custom launch video: IndexedDB for local files, validated direct URL for web-hosted videos. */
(function () {
  "use strict";
  const DB_NAME = "propertyos-entrance-media",
    STORE = "media",
    URL_KEY = "propertyOS_entrance_video_url_v1";
  const $ = (id) => document.getElementById(id);
  const launch = $("launch"),
    video = $("launchCustomVideo");
  if (!launch || !video) return;
  let objectUrl = "";
  function status(msg) {
    const el = $("introVideoStatus");
    if (el) el.textContent = msg;
  }
  function fileName(msg) {
    const el = $("introVideoFileName");
    if (el) el.textContent = msg;
  }
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("This browser does not support local video storage."));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Could not open video storage."));
    });
  }
  async function storeFile(file) {
    const db = await openDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(file, "entrance-video");
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error("Could not save the video."));
        tx.onabort = () => reject(tx.error || new Error("Video save was cancelled."));
      });
    } finally {
      db.close();
    }
  }
  async function getFile() {
    const db = await openDB();
    try {
      return await new Promise((resolve, reject) => {
        const req = db.transaction(STORE, "readonly").objectStore(STORE).get("entrance-video");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error("Could not read saved video."));
      });
    } finally {
      db.close();
    }
  }
  async function clearFile() {
    try {
      const db = await openDB();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          tx.objectStore(STORE).delete("entrance-video");
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    } catch (e) {
      /* URL mode can still be cleared if IndexedDB is unavailable. */
    }
  }
  function clearObjectUrl() {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = "";
    }
  }
  async function applySource(src, label) {
    if (objectUrl && src !== objectUrl) clearObjectUrl();
    video.pause();
    video.removeAttribute("src");
    video.load();
    if (!src) {
      launch.classList.remove("has-custom-video");
      fileName("No custom video selected");
      return;
    }
    video.src = src;
    launch.classList.add("has-custom-video");
    fileName(label || "Custom entrance video");
    video.load();
    if (rootLaunching()) {
      try {
        await video.play();
        status("Entrance video ready. It will play muted and loop on the launch screen.");
      } catch (e) {
        status(
          "Video selected. Your browser may wait until the launch screen is shown before playing it.",
        );
      }
    } else {
      status("Video selected and saved. It will play muted when the launch screen appears.");
    }
  }
  async function restore() {
    const input = $("introVideoUrl");
    let savedUrl = "";
    try {
      savedUrl = localStorage.getItem(URL_KEY) || "";
    } catch (e) {}
    if (savedUrl) {
      if (input) input.value = savedUrl;
      await applySource(savedUrl, "Web video link");
      return;
    }
    try {
      const file = await getFile();
      if (file) {
        objectUrl = URL.createObjectURL(file);
        await applySource(objectUrl, file.name || "Uploaded video");
        status("Saved entrance video restored from this device.");
        return;
      }
    } catch (e) {
      status("Could not restore the uploaded video. You can upload it again or use a web link.");
    }
    await applySource("", "");
  }
  $("introVideoUpload")?.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      status("Please choose a valid video file.");
      e.target.value = "";
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      status("This video is larger than 150 MB. Choose a smaller file for better performance.");
      e.target.value = "";
      return;
    }
    try {
      await storeFile(file);
      try {
        localStorage.removeItem(URL_KEY);
      } catch (err) {}
      if ($("introVideoUrl")) $("introVideoUrl").value = "";
      clearObjectUrl();
      objectUrl = URL.createObjectURL(file);
      await applySource(objectUrl, file.name);
      status("Video uploaded and saved on this device.");
    } catch (err) {
      status("Could not save this video locally. Try a smaller file or use a direct web link.");
    }
    e.target.value = "";
  });
  $("introVideoUseUrl")?.addEventListener("click", async () => {
    const input = $("introVideoUrl"),
      value = (input?.value || "").trim();
    if (!value) {
      status("Enter a direct URL to a video file first.");
      return;
    }
    let parsed;
    try {
      parsed = new URL(value, location.href);
    } catch (e) {
      status("That does not look like a valid video URL.");
      return;
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      status("Only HTTP or HTTPS video links are supported.");
      return;
    }
    try {
      localStorage.setItem(URL_KEY, parsed.href);
      await clearFile();
      await applySource(parsed.href, "Web video link");
      status(
        "Web video link saved. Use a direct MP4, WebM or browser-supported video URL; video-page links such as YouTube watch pages usually will not work.",
      );
    } catch (e) {
      status("Could not save this link. Check browser storage permissions.");
    }
  });
  $("introVideoRemove")?.addEventListener("click", async () => {
    try {
      localStorage.removeItem(URL_KEY);
    } catch (e) {}
    await clearFile();
    if ($("introVideoUrl")) $("introVideoUrl").value = "";
    clearObjectUrl();
    await applySource("", "");
    status("Custom entrance video removed. The original animated entrance will be used.");
  });
  // Ensure the video plays only while the launch screen is visible; pause it afterwards to save resources.
  const observer = new MutationObserver(() => {
    if (rootLaunching()) video.play().catch(() => {});
    else video.pause();
  });
  function rootLaunching() {
    return (
      document.documentElement.classList.contains("launching") &&
      launch.classList.contains("has-custom-video")
    );
  }
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
    else if (rootLaunching()) video.play().catch(() => {});
  });
  restore();
})();

/* ===== Application script section 14 ===== */
/* Touch-first page navigation with bounded horizontal gestures and directional transitions. */
(function () {
  "use strict";
  const root = document.documentElement;
  const ORDER = [
    "overview",
    "wallet",
    "tenants",
    "ledger",
    "properties",
    "operations",
    "reports",
    "studio",
    "batch",
    "automation",
    "settings",
    "more",
  ];
  const IGNORE =
    'input,textarea,select,button,a,[contenteditable="true"],.sheet,.modal,.command-dialog,.spatial-stage,.spatial-deck,.wallet-fan,.tenant-constellation,.mv-board,.carousel,.tabbar,.dock,.os-windowed';
  let start = null,
    lastSwitch = 0;
  const motionReduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function navigate(delta) {
    const current = document.querySelector(".page.active");
    if (!current) return;
    const idx = ORDER.indexOf(current.id);
    if (idx < 0) return;
    const next = ORDER[idx + delta];
    if (!next || !document.getElementById(next)) return;
    const now = Date.now();
    if (now - lastSwitch < 260) return;
    lastSwitch = now;
    root.dataset.swipeDirection = delta > 0 ? "next" : "prev";
    if (typeof window.switchTab === "function") window.switchTab(next);
    const active = document.getElementById(next);
    if (active && !motionReduced()) {
      active.classList.remove("swipe-arrive-next", "swipe-arrive-prev");
      void active.offsetWidth;
      active.classList.add(delta > 0 ? "swipe-arrive-next" : "swipe-arrive-prev");
      window.setTimeout(
        () => active.classList.remove("swipe-arrive-next", "swipe-arrive-prev"),
        360,
      );
    }
  }
  function eligible(e) {
    if (!e.target || !e.target.closest) return false;
    if (e.target.closest(IGNORE)) return false;
    if (document.documentElement.classList.contains("launching")) return false;
    const content = e.target.closest(".content");
    return !!content;
  }
  document.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || !eligible(e)) {
        start = null;
        return;
      }
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, time: Date.now() };
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    (e) => {
      if (!start || !e.changedTouches.length) {
        start = null;
        return;
      }
      const t = e.changedTouches[0],
        dx = t.clientX - start.x,
        dy = t.clientY - start.y,
        dt = Date.now() - start.time;
      start = null;
      if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.3 || dt > 850) return;
      navigate(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
  document.addEventListener(
    "touchcancel",
    () => {
      start = null;
    },
    { passive: true },
  );
  const style = document.createElement("style");
  style.textContent =
    "@keyframes swipeArriveNext{from{opacity:.55;transform:translateX(22px)}to{opacity:1;transform:translateX(0)}}@keyframes swipeArrivePrev{from{opacity:.55;transform:translateX(-22px)}to{opacity:1;transform:translateX(0)}}.page.swipe-arrive-next{animation:swipeArriveNext .28s cubic-bezier(.2,.75,.25,1) both!important}.page.swipe-arrive-prev{animation:swipeArrivePrev .28s cubic-bezier(.2,.75,.25,1) both!important}@media(prefers-reduced-motion:reduce){.page.swipe-arrive-next,.page.swipe-arrive-prev{animation:none!important}}";
  document.head.appendChild(style);
})();

/* ===== Application script section 15 ===== */
/* Ensure customization tabs reliably expose their panels, including the Sound & Music controls. */
(function () {
  const tabs = [...document.querySelectorAll('.cz-tabs [role="tab"]')];
  if (!tabs.length) return;
  function activate(tab, focus = false) {
    tabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute("aria-selected", String(selected));
      t.tabIndex = selected ? 0 : -1;
      const pane = document.getElementById(t.getAttribute("aria-controls"));
      if (pane) pane.hidden = !selected;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (e) => {
      let next = -1;
      if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        activate(tabs[next], true);
      }
    });
  });
})();

/* ===== Application script section 16 ===== */
/* Independent launch-screen sound: templates are synthesized locally; uploaded files use IndexedDB. */
(function () {
  "use strict";
  const DB = "propertyos-launch-audio-v1",
    STORE = "audio",
    FILE_KEY = "propertyOS_launch_sound_file_v1",
    URL_KEY = "propertyOS_launch_sound_url_v1",
    PREF_KEY = "propertyOS_launch_sound_prefs_v1";
  const $ = (id) => document.getElementById(id),
    audio = $("launchCustomSound"),
    launch = $("launch");
  if (!audio || !launch) return;
  const defaults = { enabled: false, template: "soft-chime", volume: 45 };
  let prefs = { ...defaults };
  try {
    prefs = { ...defaults, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") };
  } catch (e) {}
  let objectUrl = "",
    audioContext = null,
    lastPlayed = 0;
  function status(msg) {
    const n = $("launchSoundStatus");
    if (n) n.textContent = msg;
  }
  function filename(msg) {
    const n = $("launchSoundFileName");
    if (n) n.textContent = msg;
  }
  function save() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch (e) {}
    applyUI();
    audio.volume = prefs.volume / 100;
  }
  function applyUI() {
    if ($("launchSoundEnabled")) $("launchSoundEnabled").checked = !!prefs.enabled;
    if ($("launchSoundTemplate")) $("launchSoundTemplate").value = prefs.template;
    if ($("launchSoundVolume")) $("launchSoundVolume").value = prefs.volume;
    if ($("launchSoundVolumeValue")) $("launchSoundVolumeValue").textContent = prefs.volume + "%";
  }
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("Local storage unavailable"));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE);
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error || new Error("Cannot open audio storage"));
    });
  }
  async function storeFile(file) {
    const d = await openDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = d.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({ blob: file, name: file.name }, "launch-sound");
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      d.close();
    }
  }
  async function getFile() {
    const d = await openDB();
    try {
      return await new Promise((resolve, reject) => {
        const r = d.transaction(STORE, "readonly").objectStore(STORE).get("launch-sound");
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => reject(r.error);
      });
    } finally {
      d.close();
    }
  }
  async function clearFile() {
    try {
      const d = await openDB();
      try {
        await new Promise((resolve, reject) => {
          const tx = d.transaction(STORE, "readwrite");
          tx.objectStore(STORE).delete("launch-sound");
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        d.close();
      }
    } catch (e) {}
  }
  function releaseObject() {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = "";
    }
  }
  async function applyCustomSource(src, name) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    releaseObject();
    if (src && src.startsWith("blob:")) objectUrl = src;
    if (src) {
      audio.src = src;
      audio.volume = prefs.volume / 100;
      audio.loop = false;
      audio.load();
      prefs.template = "custom";
      filename(name || "Custom launch audio");
    } else filename("Built-in sound template selected");
    save();
  }
  function ctx() {
    try {
      audioContext =
        audioContext || window._posAC || new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
      return audioContext;
    } catch (e) {
      return null;
    }
  }
  function playTemplate(template) {
    const ac = ctx();
    if (!ac) return false;
    const now = ac.currentTime,
      master = ac.createGain();
    master.gain.setValueAtTime(Math.max(0.001, (prefs.volume / 100) * 0.18), now);
    master.connect(ac.destination);
    const notes = {
      "soft-chime": [
        [659, 0.0, 0.28],
        [880, 0.14, 0.42],
      ],
      "glass-bell": [
        [1046, 0.0, 0.5],
        [1318, 0.12, 0.55],
        [1567, 0.24, 0.7],
      ],
      "warm-rise": [
        [392, 0.0, 0.35],
        [494, 0.16, 0.35],
        [587, 0.32, 0.5],
      ],
      "digital-pulse": [
        [740, 0.0, 0.09],
        [988, 0.14, 0.09],
        [740, 0.28, 0.09],
        [1174, 0.42, 0.22],
      ],
    };
    for (const [freq, delay, dur] of notes[template] || notes["soft-chime"]) {
      const osc = ac.createOscillator(),
        gain = ac.createGain();
      osc.type = template === "digital-pulse" ? "square" : "sine";
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(1, now + delay + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    }
    return true;
  }
  async function playSound(preview = false) {
    const template = prefs.template;
    if (template === "none") {
      status("No launch sound selected.");
      return;
    }
    if (prefs.volume <= 0) {
      status("Launch sound volume is muted.");
      return;
    }
    if (template === "custom") {
      if (!audio.src) {
        status("Upload an audio file or save a direct audio link first.");
        return;
      }
      try {
        audio.volume = prefs.volume / 100;
        audio.currentTime = 0;
        await audio.play();
        status(preview ? "Previewing custom launch sound." : "Launch sound playing.");
      } catch (e) {
        status(
          "Audio is ready, but this browser requires a tap to play it. Use Preview launch sound or tap the launch screen.",
        );
      }
      return;
    }
    if (playTemplate(template))
      status(
        preview
          ? "Previewing " + template.replace("-", " ") + " template."
          : "Launch sound played.",
      );
    else status("Audio is not supported in this browser.");
  }
  $("launchSoundEnabled")?.addEventListener("change", (e) => {
    prefs.enabled = e.target.checked;
    save();
    status(prefs.enabled ? "Launch sound enabled." : "Launch sound disabled.");
    if (prefs.enabled && document.documentElement.classList.contains("launching")) playSound(false);
    else audio.pause();
  });
  $("launchSoundTemplate")?.addEventListener("change", (e) => {
    prefs.template = e.target.value;
    if (prefs.template !== "custom") audio.pause();
    save();
    status(
      prefs.template === "custom"
        ? "Choose an audio file or web link for your custom sound."
        : prefs.template === "none"
          ? "Launch sound disabled by template selection."
          : "Sound template saved.",
    );
  });
  $("launchSoundVolume")?.addEventListener("input", (e) => {
    prefs.volume = Number(e.target.value);
    save();
  });
  $("launchSoundPreview")?.addEventListener("click", () => playSound(true));
  $("launchSoundUpload")?.addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("audio/")) {
      status("Choose a valid audio file.");
      e.target.value = "";
      return;
    }
    if (f.size > 12 * 1024 * 1024) {
      status("Audio file is larger than 12 MB. Choose a smaller file.");
      e.target.value = "";
      return;
    }
    let stored = true;
    try {
      await storeFile(f);
    } catch (err) {
      stored = false;
    }
    try {
      localStorage.removeItem(URL_KEY);
    } catch (err) {}
    if ($("launchSoundUrl")) $("launchSoundUrl").value = "";
    try {
      const url = URL.createObjectURL(f);
      await applyCustomSource(url, f.name);
      status(
        stored
          ? "Launch sound uploaded and saved on this device."
          : "Launch sound loaded for this session. Browser storage is unavailable, so select it again after reloading.",
      );
    } catch (err) {
      status(
        "Could not load this audio file. Try a supported audio format or use a direct web link.",
      );
    }
    e.target.value = "";
  });
  $("launchSoundUseUrl")?.addEventListener("click", async () => {
    const val = ($("launchSoundUrl")?.value || "").trim();
    let u;
    try {
      u = new URL(val, location.href);
    } catch (e) {
      status("Enter a valid direct audio URL.");
      return;
    }
    if (!["http:", "https:"].includes(u.protocol)) {
      status("Only HTTP or HTTPS audio links are supported.");
      return;
    }
    let saved = true;
    try {
      localStorage.setItem(URL_KEY, u.href);
    } catch (e) {
      saved = false;
    }
    await clearFile();
    releaseObject();
    await applyCustomSource(u.href, "Web audio link");
    if ($("launchSoundUrl")) $("launchSoundUrl").value = u.href;
    status(
      saved
        ? "Audio link saved. Use a direct MP3, M4A, WAV or browser-supported audio URL."
        : "Audio link loaded for this session, but browser storage is unavailable. Save it again after enabling storage if you want it restored on reload. Direct audio-file URLs are required.",
    );
  });
  $("launchSoundRemove")?.addEventListener("click", async () => {
    try {
      localStorage.removeItem(URL_KEY);
    } catch (e) {}
    await clearFile();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    releaseObject();
    prefs.template = "soft-chime";
    save();
    filename("Built-in sound template selected");
    if ($("launchSoundUrl")) $("launchSoundUrl").value = "";
    status("Custom launch audio removed. A built-in template is selected.");
  });
  async function restore() {
    let url = "";
    try {
      url = localStorage.getItem(URL_KEY) || "";
    } catch (e) {}
    if (url) {
      if ($("launchSoundUrl")) $("launchSoundUrl").value = url;
      await applyCustomSource(url, "Web audio link");
      prefs.template = "custom";
      applyUI();
      if (document.documentElement.classList.contains("launching")) setTimeout(onLaunch, 0);
      return;
    }
    try {
      const saved = await getFile();
      if (saved && saved.blob) {
        const src = URL.createObjectURL(saved.blob);
        await applyCustomSource(src, saved.name || "Uploaded launch audio");
        prefs.template = "custom";
        applyUI();
        status("Saved launch sound restored from this device.");
        if (document.documentElement.classList.contains("launching")) setTimeout(onLaunch, 0);
        return;
      }
    } catch (e) {
      status("Could not restore saved launch audio. Upload it again or use a web link.");
    }
    applyUI();
  }
  function onLaunch() {
    if (!prefs.enabled || prefs.template === "none") return;
    if (prefs.template === "custom" && !audio.src) return;
    const now = Date.now();
    if (now - lastPlayed < 900) return;
    lastPlayed = now;
    playSound(false);
  }
  launch.addEventListener(
    "click",
    () => {
      if (prefs.enabled) playSound(false);
    },
    { passive: true },
  );
  const observer = new MutationObserver(() => {
    if (document.documentElement.classList.contains("launching")) onLaunch();
    else audio.pause();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.pause();
  });
  restore();
  applyUI();
})();

/* ===== Application script section 17 ===== */
/* Runtime performance guard: reduce decorative motion cost on small devices and pause off-screen animation. */
(function () {
  "use strict";
  const root = document.documentElement;
  try {
    if (window.matchMedia("(max-width: 859px), (pointer: coarse)").matches)
      root.dataset.performanceMode = "on";
  } catch (e) {}
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.toggleAttribute("data-perf-offscreen", !entry.isIntersecting);
        }
      },
      { rootMargin: "160px 0px" },
    );
    document
      .querySelectorAll(".spatial-stage,.wallet-fan,.tenant-constellation,.mv-board")
      .forEach((el) => io.observe(el));
  }
  const setHidden = () => root.classList.toggle("is-hidden", document.visibilityState === "hidden");
  document.addEventListener("visibilitychange", setHidden, { passive: true });
  setHidden();
})();

/* ===== Application script section 18 ===== */
(() => {
  "use strict";
  const KEY = "propertyOS_launch_branding_v2";
  const $ = (id) => document.getElementById(id);
  const defaults = {
    title: "PropertyOS",
    subtitle: "Your space. Your system. Your workflow.",
    logo: "",
    bgImage: "",
    bg1: "#07111f",
    bg2: "#152b4d",
    titleColor: "#f5f7ff",
    accent: "#4ca3ff",
    font: "system",
    layout: "stack",
    logoSize: 148,
    titleSize: 48,
    showSubtitle: true,
    showOrbits: true,
    showTile: true,
  };
  let state = { ...defaults };
  const color = (v) => (/^#[0-9a-f]{6}$/i.test(String(v || "")) ? v : "#07111f");
  const safeUrl = (v) => {
    try {
      const u = new URL(v, location.href);
      return ["http:", "https:", "data:"].includes(u.protocol) ? u.href : "";
    } catch (e) {
      return "";
    }
  };
  function read() {
    try {
      const x = JSON.parse(localStorage.getItem(KEY) || "{}");
      state = { ...defaults, ...x };
    } catch (e) {
      state = { ...defaults };
    }
  }
  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      status("Launch branding saved on this device.");
    } catch (e) {
      status("Could not save. The selected images may be too large; use images under 1 MB.");
    }
  }
  function status(t) {
    const el = $("launchBrandStatus");
    if (el) el.textContent = t;
  }
  function setInput(id, v) {
    const el = $(id);
    if (el && v !== undefined && v !== null) el.value = String(v);
  }
  function syncForm() {
    const map = {
      launchBrandTitle: "title",
      launchBrandSubtitle: "subtitle",
      launchBrandLogoUrl: "logo",
      launchBrandBgUrl: "bgImage",
      launchBrandBg1: "bg1",
      launchBrandBg2: "bg2",
      launchBrandTitleColor: "titleColor",
      launchBrandAccent: "accent",
      launchBrandFont: "font",
      launchBrandLayout: "layout",
      launchBrandLogoSize: "logoSize",
      launchBrandTitleSize: "titleSize",
    };
    Object.entries(map).forEach(([id, k]) => setInput(id, state[k]));
    ["ShowSubtitle", "ShowOrbits", "ShowTile"].forEach((n, i) => {
      const el = $("launchBrand" + n);
      if (el) el.checked = [state.showSubtitle, state.showOrbits, state.showTile][i];
    });
    updateOutputs();
    previewMini();
  }
  function collect() {
    state = {
      ...state,
      title: $("launchBrandTitle")?.value.trim() || "PropertyOS",
      subtitle: $("launchBrandSubtitle")?.value.trim() || "",
      logo: safeUrl($("launchBrandLogoUrl")?.value.trim()),
      bgImage: safeUrl($("launchBrandBgUrl")?.value.trim()),
      bg1: color($("launchBrandBg1")?.value),
      bg2: color($("launchBrandBg2")?.value),
      titleColor: color($("launchBrandTitleColor")?.value),
      accent: color($("launchBrandAccent")?.value),
      font: $("launchBrandFont")?.value || "system",
      layout: $("launchBrandLayout")?.value || "stack",
      logoSize: Number($("launchBrandLogoSize")?.value) || 148,
      titleSize: Number($("launchBrandTitleSize")?.value) || 48,
      showSubtitle: !!$("launchBrandShowSubtitle")?.checked,
      showOrbits: !!$("launchBrandShowOrbits")?.checked,
      showTile: !!$("launchBrandShowTile")?.checked,
    };
  }
  function updateOutputs() {
    [
      ["launchBrandLogoSize", "launchBrandLogoSizeValue", " px"],
      ["launchBrandTitleSize", "launchBrandTitleSizeValue", " px"],
    ].forEach(([a, b, u]) => {
      const x = $(a),
        y = $(b);
      if (x && y) y.textContent = x.value + u;
    });
  }
  function previewMini() {
    const title = state.title || "PropertyOS",
      subtitle = state.subtitle || "",
      titleEl = $("launchBrandMiniTitle"),
      subEl = $("launchBrandMiniSubtitle"),
      mark = $("launchBrandMiniMark"),
      preview = $("launchBrandMiniPreview");
    if (titleEl) titleEl.textContent = title;
    if (subEl) {
      subEl.textContent = subtitle;
      subEl.style.display = state.showSubtitle && subtitle ? "" : "none";
    }
    if (mark) {
      mark.innerHTML = state.logo
        ? `<img src="${state.logo.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" alt="">`
        : title.slice(0, 1).toUpperCase();
      mark.style.display = state.showTile ? "grid" : "none";
      mark.style.width = Math.min(64, Math.max(32, state.logoSize * 0.38)) + "px";
      mark.style.height = mark.style.width;
    }
    if (preview) {
      preview.style.background = `linear-gradient(135deg,${state.bg1},${state.bg2})`;
      preview.style.color = state.titleColor;
      preview.style.fontFamily = fontStack(state.font);
    }
  }
  function fontStack(v) {
    return v === "rounded"
      ? "ui-rounded, -apple-system, BlinkMacSystemFont, sans-serif"
      : v === "serif"
        ? 'Georgia, "Times New Roman", serif'
        : v === "mono"
          ? "ui-monospace, SFMono-Regular, Menlo, monospace"
          : '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  }
  function apply() {
    const root = $("launch");
    if (!root) return;
    root.style.background = state.bgImage
      ? `linear-gradient(135deg,${state.bg1}88,${state.bg2}99),url("${state.bgImage.replace(/"/g, "%22")}") center/cover no-repeat`
      : `linear-gradient(135deg,${state.bg1},${state.bg2})`;
    root.style.setProperty("--launch-title-color", state.titleColor);
    root.style.setProperty("--launch-accent", state.accent);
    root.style.setProperty("--launch-title-size", state.titleSize + "px");
    root.style.setProperty("--launch-logo-size", state.logoSize + "px");
    root.style.fontFamily = fontStack(state.font);
    root.classList.toggle("brand-launch-horizontal", state.layout === "horizontal");
    root.classList.toggle("brand-launch-minimal", state.layout === "minimal");
    root.classList.toggle("brand-launch-no-tile", !state.showTile);
    root.classList.toggle("brand-launch-no-orbits", !state.showOrbits);
    const tile = root.querySelector(".launch-inner>.apple-tile"),
      word = root.querySelector(".launch-word"),
      sub = root.querySelector(".launch-sub");
    if (word) {
      word.textContent = "";
      const title = state.title || "PropertyOS";
      const osAt = title.toLowerCase().endsWith("os") && title.length > 2 ? title.length - 2 : -1;
      if (osAt > 0) {
        word.append(document.createTextNode(title.slice(0, osAt)));
        const span = document.createElement("span");
        span.className = "os";
        span.textContent = title.slice(osAt);
        word.append(span);
      } else word.textContent = title;
      word.style.color = state.titleColor;
      word.style.fontSize = `clamp(24px,7vmin,${state.titleSize}px)`;
      word.style.background = "none";
      word.style.webkitTextFillColor = state.titleColor;
      word.style.textShadow = "0 4px 28px rgba(0,0,0,.24)";
    }
    if (sub) {
      sub.textContent = state.subtitle;
      sub.style.display = state.showSubtitle && state.subtitle ? "" : "none";
      sub.style.color = state.titleColor;
      sub.style.letterSpacing = state.font === "serif" ? ".04em" : ".12em";
    }
    if (tile) {
      tile.style.width = state.showTile ? `clamp(56px,20vmin,${state.logoSize}px)` : "0";
      tile.style.height = state.showTile ? `clamp(56px,20vmin,${state.logoSize}px)` : "0";
      tile.style.background = state.logo
        ? "transparent"
        : `linear-gradient(135deg,${state.accent},${state.bg2})`;
      tile.style.boxShadow = `inset 0 0 0 1px ${state.accent}99,0 20px 55px rgba(0,0,0,.28),0 0 65px ${state.accent}55`;
      if (state.logo) {
        tile.innerHTML = `<img src="${state.logo.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" alt="Workspace logo" style="width:100%;height:100%;object-fit:contain;border-radius:inherit;position:relative;z-index:2">`;
        tile.style.padding = "12px";
      } else {
        tile.innerHTML = '<i class="apple-mark" aria-hidden="true"></i>';
        tile.style.padding = "0";
      }
    }
    previewMini();
  }
  function fileToData(file, max = 1100000) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve("");
      if (file.size > max) {
        reject(
          Error(
            "Please choose an image smaller than " + Math.round((max / 1000000) * 10) / 10 + " MB.",
          ),
        );
        return;
      }
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(Error("Could not read that image."));
      r.readAsDataURL(file);
    });
  }
  function bind() {
    const ids = [
      "launchBrandTitle",
      "launchBrandSubtitle",
      "launchBrandLogoUrl",
      "launchBrandBgUrl",
      "launchBrandBg1",
      "launchBrandBg2",
      "launchBrandTitleColor",
      "launchBrandAccent",
      "launchBrandFont",
      "launchBrandLayout",
      "launchBrandLogoSize",
      "launchBrandTitleSize",
      "launchBrandShowSubtitle",
      "launchBrandShowOrbits",
      "launchBrandShowTile",
    ];
    ids.forEach((id) =>
      $(id)?.addEventListener("input", () => {
        collect();
        apply();
      }),
    );
    $("launchBrandLogoFile")?.addEventListener("change", async (e) => {
      try {
        const data = await fileToData(e.target.files?.[0]);
        if (data) {
          state.logo = data;
          setInput("launchBrandLogoUrl", data);
          collect();
          state.logo = data;
          apply();
          status("Launch logo selected. Save launch branding to keep it.");
        }
      } catch (err) {
        status(err.message);
      }
      e.target.value = "";
    });
    $("launchBrandBgImageFile")?.addEventListener("change", async (e) => {
      try {
        const data = await fileToData(e.target.files?.[0]);
        if (data) {
          state.bgImage = data;
          setInput("launchBrandBgUrl", data);
          collect();
          state.bgImage = data;
          apply();
          status("Background image selected. Save launch branding to keep it.");
        }
      } catch (err) {
        status(err.message);
      }
      e.target.value = "";
    });
    $("launchBrandSave")?.addEventListener("click", () => {
      collect();
      write();
      apply();
    });
    $("launchBrandPreview")?.addEventListener("click", () => {
      collect();
      apply();
      if (window.PropertyOSLaunch?.show) window.PropertyOSLaunch.show();
      else {
        $("launch")?.classList.add("launching");
        setTimeout(() => $("launch")?.classList.remove("launching"), 2800);
      }
      status("Preview started. Tap the launch screen to dismiss it.");
    });
    $("launchBrandReset")?.addEventListener("click", () => {
      if (
        !confirm(
          "Reset launch screen branding only? Your workspace logo, entrance video and sound settings will not be changed.",
        )
      )
        return;
      state = { ...defaults };
      try {
        localStorage.removeItem(KEY);
      } catch (e) {}
      syncForm();
      apply();
      status("Launch screen branding reset to defaults.");
    });
  }
  read();
  document.addEventListener("DOMContentLoaded", () => {
    syncForm();
    bind();
    apply();
  });
  // Apply early on repeat launch and after the existing launch overlay is initialised.
  if (document.readyState !== "loading") {
    syncForm();
    bind();
    apply();
  }
  window.PropertyOSLaunchBranding = {
    apply,
    reset: () => {
      state = { ...defaults };
      write();
      syncForm();
      apply();
    },
  };
})();

/* ===== Application script section 19 ===== */
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Helpful first-run path: only appears when the portfolio is genuinely empty.
  const dashboard = $("#overview");
  if (dashboard && !$("#ovWelcome", dashboard)) {
    const welcome = document.createElement("section");
    welcome.id = "ovWelcome";
    welcome.setAttribute("aria-labelledby", "ovWelcomeTitle");
    welcome.innerHTML = `
      <div>
        <div class="welcome-kicker">Your operating space starts here</div>
        <h2 id="ovWelcomeTitle">Make PropertyOS yours.</h2>
        <p>Shape the workspace first, then add the properties and records you want to manage. Your visual preferences stay separate from your property and financial data.</p>
        <div class="welcome-actions">
          <button class="btn btn-primary" type="button" data-action="tab" data-tab="more">Personalize workspace <span aria-hidden="true">↗</span></button>
          <button class="btn btn-gray" type="button" data-action="tab" data-tab="properties">Add your first property</button>
        </div>
      </div>
      <div class="welcome-side" aria-label="Suggested setup steps">
        <button class="welcome-step" type="button" data-action="tab" data-tab="more"><span class="step-number">1</span><span class="step-copy"><strong>Choose your look</strong><small>Theme, materials, motion and sounds</small></span></button>
        <button class="welcome-step" type="button" data-action="tab" data-tab="properties"><span class="step-number">2</span><span class="step-copy"><strong>Create a property</strong><small>Start your portfolio</small></span></button>
        <button class="welcome-step" type="button" data-action="tab" data-tab="settings"><span class="step-number">3</span><span class="step-copy"><strong>Set your preferences</strong><small>Region, currency and workspace</small></span></button>
      </div>`;
    const title = $("h1.large-title", dashboard);
    if (title) title.insertAdjacentElement("afterend", welcome);
    else dashboard.prepend(welcome);
  }

  function updateWelcomeVisibility() {
    const welcome = $("#ovWelcome");
    if (!welcome) return;
    const universe = $("#portfolio-universe");
    if (!universe) return;
    const text = universe.innerText || universe.textContent || "";
    const getCount = (label) => {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = text.match(
        new RegExp(escaped + "\\s*(\\d+)\\s*(?:places|residents|receipts)?", "i"),
      );
      return m ? Number(m[1]) : null;
    };
    const counts = [getCount("Properties"), getCount("Tenants"), getCount("Payments")];
    // Keep the setup guide until there is at least one real portfolio record.
    if (counts.some((n) => n !== null && n > 0)) welcome.hidden = true;
    else welcome.hidden = false;
  }
  updateWelcomeVisibility();
  const universe = $("#portfolio-universe");
  if (universe && "MutationObserver" in window) {
    new MutationObserver(updateWelcomeVisibility).observe(universe, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  // A compact jump bar makes the long Settings page easier to scan and revisit.
  const settings = $("#settings");
  if (settings && !$("#settingsQuickNav")) {
    const headings = $$(":scope > h2.group-title, :scope > h2.settings-section-title", settings);
    if (headings.length >= 4) {
      const nav = document.createElement("nav");
      nav.id = "settingsQuickNav";
      nav.setAttribute("aria-label", "Settings sections");
      headings.forEach((heading, index) => {
        if (!heading.id) heading.id = "settings-section-" + index;
        const link = document.createElement("a");
        link.href = "#" + heading.id;
        link.textContent = heading.textContent.trim();
        nav.appendChild(link);
      });
      const title = $("h1.large-title", settings);
      if (title) title.insertAdjacentElement("afterend", nav);
      else settings.prepend(nav);

      const links = $$("a", nav);
      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                links.forEach((link) =>
                  link.toggleAttribute("aria-current", link.hash === "#" + entry.target.id),
                );
              }
            });
          },
          { rootMargin: "-18% 0px -72% 0px", threshold: 0 },
        );
        headings.forEach((h) => observer.observe(h));
      }
      nav.addEventListener("click", (e) => {
        const link = e.target.closest("a");
        if (!link) return;
        const target = $(link.hash);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start",
          });
          history.replaceState(null, "", link.hash);
        }
      });
    }
  }
})();
