import { SPARK_SET, SPARK_SETS, promptsOf } from "../content/sparks.js";
// Downloads: CSV (with a UTF-8 mark so Excel shows every script correctly, and cells that start with = + - @ are made safe),
// JSON and Excel. A download never leaves the browser.
import { long, table, labelOf, sparksSeen, reviewColumns } from "./data.js";
import { overview } from "./metrics.js";
import { codebook } from "./codebook.js";

// A cell that starts with = + - @ (or a tab or return) could run as a formula when the file is opened. A leading apostrophe stops that.
export const safeCell = (v) => { if (typeof v !== "string") return v; return /^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) && !/^\d{4}-\d\d-\d\dT/.test(v) ? `'${v}` : v; };
const q = (v) => { const s = String(safeCell(v) ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (cols, rows) => "﻿" + [cols.map(q).join(","), ...rows.map((r) => cols.map((c) => q(r[c] ?? "")).join(","))].join("\r\n");

export function save(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const day = () => new Date().toISOString().slice(0, 10);

// A document as Word or PDF. `doc` comes from documents.js; the writers are only loaded when someone asks for a file.
export async function downloadDocument(doc, format, name) {
  const file = `${name}-${day()}.${format}`;
  if (format === "docx") {
    const { renderDocx, DOCX_TYPE } = await import("./docx.js");
    save(new Blob([renderDocx(doc)], { type: DOCX_TYPE }), file);
  } else {
    const [{ renderPdf }, { canvasRaster }] = await Promise.all([import("./pdfdoc.js"), import("./raster.js")]);
    save(new Blob([renderPdf(doc, { raster: canvasRaster })], { type: "application/pdf" }), file);
  }
  return file;
}
export const csvBlob = (text) => new Blob([text], { type: "text/csv;charset=utf-8" });

export const downloadWide = (sessions, reviews) => { const t = table(sessions, reviews); save(csvBlob(toCsv(t.cols, t.rows)), `participants-wide-${day()}.csv`); };
export const downloadLong = (sessions) => save(csvBlob(toCsv(["session_id", "event", "field", "label", "value"], long(sessions).map((r) => ({ ...r, label: labelOf(r.field) })))), `answers-long-${day()}.csv`);
export const downloadJson = (sessions, reviews = {}) => save(new Blob([JSON.stringify(sessions.map((s) => ({ ...s, review: reviewColumns(s, reviews) })), null, 2)], { type: "application/json" }), `sessions-${day()}.json`);
export const downloadEmails = (emails) => save(csvBlob(toCsv(["email"], emails)), `emails-kept-apart-${day()}.csv`);
export const downloadCodebook = () => save(csvBlob(toCsv(["part", "column", "meaning", "values"], codebook())), `column-guide-${day()}.csv`);
// Everything the portal holds apart from emails, in one file, whatever the review says (the bin included)
export const downloadBackup = (sessions, reviews, events) => save(new Blob([JSON.stringify({ what: "Futures of Learning: full copy (emails not included)", made: new Date().toISOString(), sessions, reviews: Object.values(reviews), events }, null, 1)], { type: "application/json" }), `backup-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-")}.json`);
export async function downloadXlsx(sessions, reviews = {}, scope = "") {
  const { buildXlsx } = await import("./xlsx.js");
  const t = table(sessions, reviews), o = overview(sessions);
  const wideRows = [t.cols, ...t.rows.map((r) => t.cols.map((c) => { const v = r[c]; return typeof v === "string" ? safeCell(v) : v; }))];
  const longRows = [["session_id", "event", "field", "label", "value"], ...long(sessions).map((r) => [r.session_id, r.event, r.field, labelOf(r.field), typeof r.value === "string" ? safeCell(r.value) : r.value])];
  const info = [["Futures of Learning: export"], ["Exported", new Date().toISOString()], ["Which responses", scope], ["Participants started", o.started], ["Submitted", o.submitted],
    ["Participants sheet", "One row per participant, with the answer codes from the design spec (for example GOV_Q1, TOK_P, TRD_OPEN_lean) and paradata (t_ = seconds on a screen, skips_, vtaps_ = taps on Next without a required answer, changes_)."],
    ["Answers sheet", "One row per answer that has a value."], ["Emails", "Emails are kept apart and are not in this file."]];
  // every spark prompt with its number, to read the ..._sparks_seen columns against
  const sparkRows = [["Column", "Prompt number", "Prompt", "Seen by", "Prompt set"]];
  for (const key of Object.keys(SPARK_SETS)) {
    const seenBy = new Map();
    for (const s of sessions) for (const [k, list] of sparksSeen(s)) if (k === key) for (const n of list) seenBy.set(n, (seenBy.get(n) || 0) + 1);
    for (const p of promptsOf(key)) sparkRows.push([`${key}_sparks_seen`, p.id, safeCell(p.text), seenBy.get(p.id) || 0, SPARK_SET]);
  }
  const guide = [["Part of the study", "Column", "Meaning", "Values"], ...codebook().map((r) => [safeCell(r.part), r.column, safeCell(r.meaning), safeCell(r.values)])];
  save(buildXlsx([{ name: "Read me", rows: info, widths: [28, 100] }, { name: "Column guide", rows: guide, widths: [34, 24, 70, 80] }, { name: "Participants", rows: wideRows }, { name: "Answers", rows: longRows, widths: [16, 14, 22, 60, 60] }, { name: "Spark prompts", rows: sparkRows, widths: [22, 14, 90, 10, 12] }]), `futures-of-learning-${day()}.xlsx`);
}
