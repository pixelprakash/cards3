// Turns stored sessions into rows (one wide row per participant, or one long row per answer) with the spec's answer codes,
// and builds the readable labels the dashboard shows. Everything here is plain functions, so it can be tested without a browser.
import { SPARK_SET } from "../content/sparks.js";
import { refOf, reviewOf } from "./records.js";
import { ASSESSMENT, BEGINS, CHOICE, JARS, PRACTICES, STATEMENTS, TENSIONS } from "../content/screens.js";
import { columns } from "../flow/choice.js";
import { ORDER } from "../content/screens.js";
import { idx } from "../flow/flow.js";

const sec = (ms) => Math.round((Number(ms) || 0) / 100) / 10;
const clip = (s, n) => String(s ?? "").slice(0, n);
const ASM = Object.fromEntries(ASSESSMENT.rows.map((r) => [r.id, r]));

// Where the postcard's headline came from. A headline that is the AI's story title must not be read as the participant's words.
export function headlineSource(s) {
  const h = s.a?.S40; if (!h) return "";
  const title = String(s.ai?.title || "").slice(0, 90);
  if (h.fallback) return s.ai?.use === "story" && s.ai?.status === "done" ? "skipped: story title" : "skipped: name of the place";
  if (h.headlineFrom === "story" && h.headline) return h.headline.trim() === title.trim() ? "story title" : "story title, changed";
  return h.headline ? "participant" : "";
}

// ---- one wide row ----
export const sparksSeen = (s) => {
  const a = s.a || {};
  return [["S04", a.S04?.seen], ["S14P1", a.S14?.seen?.p1], ["S14P2", a.S14?.seen?.p2], ["S14P4", a.S14?.seen?.p4], ["S29", a.S29?.seen], ["S32", a.S32?.seen], ["S35", a.S35?.seen], ["S40", a.S40?.seen]].map(([k, v]) => [k, Array.isArray(v) ? v : []]);
};

export function wide(s) {
  const a = s.a || {}, r = {};
  Object.assign(r, {
    session_id: s.id, event: s.event || "", device: s.device?.kind || "", screen_size: s.device ? `${s.device.width}x${s.device.height}` : "", devices_seen: (s.devices || []).length,
    started: s.startedAt || "", last_saved: s.updatedAt || "", submitted: s.submittedAt || "", furthest: s.furthest || "",
    consent: s.consent?.ok ? 1 : 0, consent_time: s.consent?.time || "", role: s.role || "",
    name_first: s.name?.first || "", name_final: s.name?.final || "", name_changed: s.name?.changed ? 1 : 0, name_is_example: s.name?.example ? 1 : 0,
    instrument: s.instrument || "", prompt_version: s.promptVersion || "",
    design_version: s.design?.start || "", design_assigned: s.design?.how || "", designs_seen: (s.design?.seen || []).join("; "), design_mixed: s.design ? ((s.design.seen || []).length > 1 ? 1 : 0) : "", opening_picture: s.design?.opening || "",
  });
  r.opening_text = a.S04?.text || ""; r.starter_chip_used = a.S04?.chip || ""; r.sparks_viewed = a.S04?.sparks || 0;
  for (const [id, cfg] of Object.entries(CHOICE)) {
    Object.assign(r, columns(cfg, a[id]));
    const shown = a[id]?.shown; if (Array.isArray(shown)) r[`order_${id}`] = shown.join(" ");
  }
  r.GOV_Q2 = a.S07?.yn || ""; r.GOV_Q2_text = a.S07?.text || "";
  const m = a.S14 || {};
  for (let i = 0; i < 3; i++) r[`MOM_WHAT_${i + 1}`] = m.ideas?.[i] || "";
  for (let i = 0; i < 5; i++) r[`MOM_STEP_${i + 1}`] = m.steps?.[i] || "";
  r.MOM_WHO_prefill = (m.whoPrefill || []).join("; "); r.MOM_WHO_final = (m.who ?? m.whoPrefill ?? []).join("; ");
  r.MOM_OUTCOME = m.outcome || ""; r.MOM_OUTCOME_chips = (m.chips || []).join("; "); r.MOM_sparks = m.sparks || 0;
  r.path_choice = a.S17?.path || "";
  for (const row of ASSESSMENT.rows) {
    const x = a.S19?.[row.id] || { sel: [], own: "" };
    for (const o of row.options) r[`${row.col}_${o.code}`] = x.sel?.includes(o.code) ? 1 : 0;
    r[`${row.col}_OWN`] = x.sel?.includes("OWN") ? x.own : "";
    const sh = x.shown; if (Array.isArray(sh)) r[`order_S19_${row.id}`] = sh.join(" ");
  }
  r.MORE_text = a.S29?.text || "";
  for (const j of JARS) r[`TOK_${j.code}`] = a.S30 ? Number(a.S30[j.code]) || 0 : "";
  const p = a.S31 || {};
  for (const x of PRACTICES) { r[`PRA_${x.code}`] = p.v?.[x.code] || ""; r[`PRA_${x.code}_how`] = p.v?.[x.code] === "C" ? p.how?.[x.code] || "" : ""; }
  r.PRA_OWN = p.own || ""; r.PRA_OWN_v = p.ownV || ""; r.PRA_OWN_how = p.ownHow || "";
  r.ONE_text = a.S32?.text || "";
  const t = a.S33 || {};
  for (const x of TENSIONS) { const on = t.pairs?.includes(x.code); r[`TRD_${x.code}`] = on ? 1 : 0; r[`TRD_${x.code}_lean`] = on ? t.lean?.[x.code] ?? 50 : ""; r[`TRD_${x.code}_moved`] = on ? (t.moved?.[x.code] ? 1 : 0) : ""; }
  const own = t.pairs?.includes("OWN"); r.TRD_OWN = own ? 1 : 0; r.TRD_OWN_pair = own ? `${t.ownA} ↔ ${t.ownB}` : ""; r.TRD_OWN_lean = own ? t.lean?.OWN ?? 50 : ""; r.TRD_OWN_moved = own ? (t.moved?.OWN ? 1 : 0) : ""; r.TRD_note = t.note || "";
  const b = a.S35 || {};
  for (const o of BEGINS.who.options) r[`WHO_${o.code}`] = b.who?.sel?.includes(o.code) ? 1 : 0;
  r.WHO_OWN = b.who?.sel?.includes("OWN") ? b.who.own : "";
  r.WHY_MAIN = b.why?.sel?.[0] === "OWN" ? "OWN" : b.why?.sel?.[0] || "";
  for (const o of BEGINS.why.options) r[`WHY_${o.code}`] = b.why?.sel?.includes(o.code) ? 1 : 0;
  r.WHY_OWN = b.why?.sel?.includes("OWN") ? b.why.own : "";
  for (let i = 0; i < 3; i++) r[`TP_${i + 1}`] = b.tp?.[i] || "";
  for (const st of STATEMENTS) r[st.code] = a[STATEMENTS.indexOf(st) < 6 ? "S36" : "S37"]?.[st.code] ?? "";
  for (const sc of ["EEA", "CIO"]) {
    const v = STATEMENTS.filter((x) => x.scale === sc).map((x) => r[x.code]).filter((n) => typeof n === "number");
    r[`IDEA_${sc}`] = v.length === 6 ? Math.round((v.reduce((x, y) => x + y, 0) / 6) * 100) / 100 : "";
  }
  const ai = s.ai || {};
  r.AI_status = ai.status || ""; r.AI_title = ai.title || ""; r.AI_text = ai.text || ""; r.AI_edit_text = ai.editText || ""; r.AI_edited = ai.edited ? 1 : 0; r.AI_model = ai.model || ""; r.AI_prompt_version = ai.promptVersion || "";
  r.AI_choices_shown = (ai.choices || []).join("; "); r.AI_needs_review = (ai.review || []).join("; ");
  r.story_choice = ai.use || ""; r.story_include_reflection = ai.status === "done" ? (ai.includeReflection ? 1 : 0) : ""; r.story_versions = ai.versions || 0;
  r.story_reflects_choices = ai.check || ""; r.story_details_removed = ai.removedDetails ? 1 : 0;
  r.REF_POS = a.S39?.pos || ""; r.REF_DIFF = a.S39?.diff || "";
  r.HEADLINE_text = a.S40?.headline || ""; r.HEADLINE_used = a.S40?.headlineUsed || ""; r.HEADLINE_fallback = a.S40?.fallback ? 1 : 0;
  r.headline_source = headlineSource(s);
  // which spark prompts were seen, by their numbers in the documents, in the order shown; the set says which version of the documents
  for (const [key, list] of sparksSeen(s)) r[`${key}_sparks_seen`] = list.join("; ");
  r.spark_set = sparksSeen(s).some(([, l]) => l.length) ? SPARK_SET : "";
  r.PC_PLACE = s.postcard?.place || ""; r.PC_PEOPLE = s.postcard?.people || ""; r.PC_GOV = s.postcard?.gov || ""; r.PC_JAR = s.postcard?.jar || ""; r.PC_SEED = s.postcard?.seed ?? "";
  r.invite_tapped = s.end?.invite ? 1 : 0; r.download_format = s.end?.download || ""; r.email_left = s.end?.emailLeft ? 1 : 0;
  // paradata
  let ms = 0, skips = 0, vt = 0, ch = 0;
  for (const id of ORDER) {
    const x = s.para?.screens?.[id]; if (!x) continue;
    r[`t_${id}`] = sec(x.ms); r[`visits_${id}`] = x.visits || 0; r[`skips_${id}`] = x.skips || 0; r[`vtaps_${id}`] = x.vtaps || 0; r[`changes_${id}`] = x.changes || 0;
    ms += x.ms || 0; skips += x.skips || 0; vt += x.vtaps || 0; ch += x.changes || 0;
  }
  // S44, S46 and the devices seen at screen changes
  const jumps = s.para?.jumps || [];
  r.topic_jumps = jumps.length; r.topic_jump_list = jumps.map((j) => `${j.from}>${j.to}`).join("; "); r.resume_events = s.para?.resumes || 0;
  r.devices = (s.devices || []).map((d) => `${d.kind} ${d.width}x${d.height} ${d.orient}`).join("; ");
  r.total_seconds = sec(ms); r.total_skips = skips; r.total_validation_taps = vt; r.total_changes = ch; r.save_failures = s.para?.saveFail || 0;
  return r;
}

// the research team's decision travels with every export, after the participant's own data
export const reviewColumns = (s, reviews) => { const r = reviewOf(reviews, s.id); return { reference: refOf(s.id), review_done: reviews[s.id] ? 1 : 0, review_status: r.status, review_tags: r.tags.join("; "), review_note: r.note }; };

// Column order: the first row's own order, then any extra keys, so a file always has the same columns for the same data.
export function table(sessions, reviews = {}) {
  const rows = sessions.map((s) => ({ ...wide(s), ...reviewColumns(s, reviews) }));
  const cols = []; const seen = new Set();
  for (const r of rows) for (const k of Object.keys(r)) if (!seen.has(k)) { seen.add(k); cols.push(k); }
  return { cols, rows };
}

// one row for each answer that has a value
export function long(sessions) {
  const out = [];
  for (const s of sessions) {
    const w = wide(s);
    for (const [field, value] of Object.entries(w)) {
      if (value === "" || value === null || value === undefined) continue;
      if (/^(session_id|started|last_saved|submitted|furthest|event)$/.test(field)) continue;
      out.push({ session_id: s.id, event: s.event || "", field, value });
    }
  }
  return out;
}

// ---- readable labels ----
export const FIELD_LABELS = (() => {
  const L = {};
  for (const [id, cfg] of Object.entries(CHOICE)) {
    const q = cfg.q.replace("{name}", "[Name]");
    if (cfg.kind === "single") L[cfg.col] = q;
    else { for (const o of cfg.options) L[`${cfg.prefix}_${o.code}`] = `${q} – ${o.label.replace("{name}", "[Name]")}`; L[`${cfg.prefix}_OWN`] = `${q} – own option`; }
  }
  for (const j of JARS) L[`TOK_${j.code}`] = `Tokens in ${j.name}`;
  for (const x of PRACTICES) L[`PRA_${x.code}`] = `${x.label}: keep, change or drop`;
  for (const x of TENSIONS) { L[`TRD_${x.code}`] = `${x.a} ↔ ${x.b}: chosen`; L[`TRD_${x.code}_lean`] = `${x.a} ↔ ${x.b}: lean (0 = ${x.a}, 100 = ${x.b})`; }
  for (const st of STATEMENTS) L[st.code] = st.text;
  Object.assign(L, { opening_text: "Opening wish", MORE_text: "Anything else", ONE_text: "First practice", TRD_note: "Why the tensions are hard", REF_POS: "Looking back: interesting or enjoyable", REF_DIFF: "Looking back: difficult or clashing", HEADLINE_text: "2040 headline", IDEA_EEA: "EEA score (mean of items 1-6)", IDEA_CIO: "CIO score (mean of items 7-12)" });
  return L;
})();
export const labelOf = (field) => FIELD_LABELS[field] || field;

export const optLabel = (screen, code) => {
  const cfg = CHOICE[screen];
  return code === "OWN" ? "Own option" : (cfg?.options.find((o) => o.code === code)?.label || code).replace("{name}", "[Name]");
};
export const reachedIndex = (s) => Math.max(idx(s.furthest || "S01"), 0);
export { ASM, clip };
