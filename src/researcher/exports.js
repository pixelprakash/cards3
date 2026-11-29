import { SPARK_SET, SPARK_SETS, promptsOf } from "../content/sparks.js";
// Downloads: CSV (with a UTF-8 mark so Excel shows every script correctly, and cells that start with = + - @ are made safe),
// JSON and Excel. A download never leaves the browser.
import { long, table, labelOf, sparksSeen } from "./data.js";
import { overview } from "./metrics.js";

// A cell that starts with = + - @ (or a tab or return) could run as a formula when the file is opened. A leading apostrophe stops that.
export const safeCell = (v) => { if (typeof v !== "string") return v; return /^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) && !/^\d{4}-\d\d-\d\dT/.test(v) ? `'${v}` : v; };
const q = (v) => { const s = String(safeCell(v) ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (cols, rows) => "﻿" + [cols.map(q).join(","), ...rows.map((r) => cols.map((c) => q(r[c] ?? "")).join(","))].join("\r\n");

export function save(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const day = () => new Date().toISOString().slice(0, 10);
export const csvBlob = (text) => new Blob([text], { type: "text/csv;charset=utf-8" });

export const downloadWide = (sessions) => { const t = table(sessions); save(csvBlob(toCsv(t.cols, t.rows)), `participants-wide-${day()}.csv`); };
export const downloadLong = (sessions) => save(csvBlob(toCsv(["session_id", "event", "field", "label", "value"], long(sessions).map((r) => ({ ...r, label: labelOf(r.field) })))), `answers-long-${day()}.csv`);
export const downloadJson = (sessions) => save(new Blob([JSON.stringify(sessions, null, 2)], { type: "application/json" }), `sessions-${day()}.json`);
export const downloadEmails = (emails) => save(csvBlob(toCsv(["email", "at"], emails)), `emails-kept-apart-${day()}.csv`);
export async function downloadXlsx(sessions) {
  const { buildXlsx } = await import("./xlsx.js");
  const t = table(sessions), o = overview(sessions);
  const wideRows = [t.cols, ...t.rows.map((r) => t.cols.map((c) => { const v = r[c]; return typeof v === "string" ? safeCell(v) : v; }))];
  const longRows = [["session_id", "event", "field", "label", "value"], ...long(sessions).map((r) => [r.session_id, r.event, r.field, labelOf(r.field), typeof r.value === "string" ? safeCell(r.value) : r.value])];
  const info = [["Futures of Learning: export"], ["Exported", new Date().toISOString()], ["Participants started", o.started], ["Submitted", o.submitted],
    ["Participants sheet", "One row per participant, with the answer codes from the design spec (for example GOV_Q1, TOK_P, TRD_OPEN_lean) and paradata (t_ = seconds on a screen, skips_, vtaps_ = taps on Next without a required answer, changes_)."],
    ["Answers sheet", "One row per answer that has a value."], ["Emails", "Emails are kept apart and are not in this file."]];
  // every spark prompt with its number, to read the ..._sparks_seen columns against
  const sparkRows = [["Column", "Prompt number", "Prompt", "Seen by", "Prompt set"]];
  for (const key of Object.keys(SPARK_SETS)) {
    const seenBy = new Map();
    for (const s of sessions) for (const [k, list] of sparksSeen(s)) if (k === key) for (const n of list) seenBy.set(n, (seenBy.get(n) || 0) + 1);
    for (const p of promptsOf(key)) sparkRows.push([`${key}_sparks_seen`, p.id, safeCell(p.text), seenBy.get(p.id) || 0, SPARK_SET]);
  }
  save(buildXlsx([{ name: "Read me", rows: info, widths: [28, 100] }, { name: "Participants", rows: wideRows }, { name: "Answers", rows: longRows, widths: [16, 14, 22, 60, 60] }, { name: "Spark prompts", rows: sparkRows, widths: [22, 14, 90, 10, 12] }]), `futures-of-learning-${day()}.xlsx`);
}
