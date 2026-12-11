// The portal's own logic, as plain functions (so it can be checked without a browser): how a response is named in the
// list, which ones analysis counts, filtering and sorting, and a participant's answers set out to be read.
import { ASSESSMENT, BEGINS, CHOICE, JARS, PRACTICES, SCALE, STATEMENTS, STAGES, TENSIONS, TOPICS } from "../content/screens.js";

export const STATUS = { include: "Included", exclude: "Excluded", test: "Test", bin: "In the bin" };
// where someone stopped, in words
export const stoppedAt = (screen) => (screen === "S01" ? "The start" : screen === "S02" ? "Consent" : screen === "S17" ? "Halfway" : TOPICS.find((t) => t.screens.includes(screen))?.title.replace("{name}", "their place") || screen);
export const ROLE_NAMES = { STU: "Student", FAC: "Faculty or researcher", ADM: "Administrator", POL: "Policymaker", OTH: "Other" };

// A short reference for telling responses apart, made from the session's hidden id. For the research team only:
// participants are never shown a code (spec section 10).
export const refOf = (id) => `R-${String(id).slice(-6).toUpperCase()}`;
export const nameOf = (s) => String(s.name?.final || s.name?.first || "").trim();
const nameKey = (s) => nameOf(s).toLowerCase().replace(/\s+/g, " ");

// How many responses share each name. A name is the participant's imagined place, so it can repeat.
export function sameNames(sessions) {
  const m = new Map();
  for (const s of sessions) { const k = nameKey(s); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return (s) => Math.max(0, (m.get(nameKey(s)) || 1) - 1);
}

// what the list shows: a response nobody has reviewed is "To review" (analysis counts it until someone decides otherwise)
export const statusLabel = (row) => (row.status === "include" && !row.reviewed ? "To review" : STATUS[row.status]);

// The A/B comparison: "A" or "B" is the design a response began in. "mixed" means the person saw both, so it belongs
// to neither side of a comparison. Responses from before the comparison have no record.
export const designOf = (s) => (!s.design?.start ? "" : (s.design.seen || []).length > 1 ? "mixed" : s.design.start);
export const DESIGN_NAMES = { A: "A (light)", B: "B (new)", mixed: "Saw both", "": "Not recorded" };

export const reviewOf = (reviews, id) => reviews[id] || { id, status: "include", tags: [], note: "" };

// "included" is what analysis counts; "all" is everything that is not in the bin
export const inScope = (sessions, reviews, scope) => sessions.filter((s) => { const st = reviewOf(reviews, s.id).status; return scope === "all" ? st !== "bin" : st === "include"; });
export const tally = (sessions, reviews) => sessions.reduce((t, s) => { t[reviewOf(reviews, s.id).status]++; return t; }, { include: 0, exclude: 0, test: 0, bin: 0 });

// Things worth a second look. They are only hints: nothing is excluded unless the team decides to.
// The exercise is planned for 25 to 35 minutes.
export const QUICK_MINUTES = 8;
export function warningsOf(s) {
  const out = [];
  const spent = minutes(s);
  if (s.submittedAt && spent > 0 && spent < QUICK_MINUTES) out.push(`Finished in ${spent} minutes`);
  const scale = Object.values({ ...(s.a?.S36 || {}), ...(s.a?.S37 || {}) }).filter((v) => typeof v === "number");
  if (scale.length === 12 && new Set(scale).size === 1) out.push("Same answer to all 12 statements");
  return out;
}

const minutes = (s) => { const ms = Object.values(s.para?.screens || {}).reduce((t, x) => t + (x.ms || 0), 0); return ms ? Math.round(ms / 6000) / 10 : 0; };
export function rowsOf(sessions, reviews) {
  const same = sameNames(sessions.filter((s) => reviewOf(reviews, s.id).status !== "bin"));
  return sessions.map((s) => {
    const r = reviewOf(reviews, s.id);
    return { s, id: s.id, ref: refOf(s.id), design: designOf(s), name: nameOf(s), same: r.status === "bin" ? 0 : same(s), started: s.startedAt || "", event: s.event || "", role: s.role || "", device: s.device?.kind || "",
      finished: Boolean(s.submittedAt), furthest: s.furthest || "", minutes: minutes(s), status: r.status, tags: r.tags || [], note: r.note || "",
      reviewed: Boolean(reviews[s.id]), warnings: warningsOf(s) };
  });
}

// filters: q (name, reference, tag, note or anything the participant typed), status ("open" = all but the bin), progress, event, role
export function filterRows(rows, f) {
  const q = (f.q || "").trim().toLowerCase();
  return rows.filter((r) => (f.status === "open" || !f.status ? r.status !== "bin" : r.status === f.status)
    && (!f.progress || (f.progress === "finished") === r.finished)
    && (!f.event || (f.event === "(none)" ? !r.event : r.event === f.event))
    && (!f.role || r.role === f.role)
    && (!f.design || (f.design === "none" ? !r.design : r.design === f.design))
    && (!f.attention || (f.attention === "new" ? !r.reviewed && r.status !== "bin" : r.warnings.length > 0))
    && (!q || [r.name, r.ref, r.tags.join(" "), r.note, typedWords(r.s)].some((v) => v.toLowerCase().includes(q))));
}
const typedWords = (s) => { const out = []; const walk = (v) => { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { if (!["shown", "seen", "sel", "path", "yn"].includes(k)) walk(x); }); }; walk(s.a || {}); return out.join(" "); };

export function sortRows(rows, key, dir) {
  const v = { name: (r) => r.name.toLowerCase(), started: (r) => r.started, event: (r) => r.event, role: (r) => r.role, minutes: (r) => r.minutes, status: (r) => r.status, progress: (r) => (r.finished ? "~" : r.furthest) }[key] || ((r) => r.started);
  return [...rows].sort((a, b) => { const x = v(a), y = v(b); return (x < y ? -1 : x > y ? 1 : a.id < b.id ? -1 : 1) * (dir === "asc" ? 1 : -1); });
}

// ---- one participant's answers, in the order and words of the exercise ----
const label = (options, code, own) => (code === "OWN" ? (own ? `Own: ${own}` : "Own option") : options.find((o) => o.code === code)?.label || code);
export function readable(session) {
  const a = session.a || {}, name = nameOf(session) || "[Name]", fill = (t) => String(t).replaceAll("{name}", name);
  const items = {};   // screen -> [{ q, v: string | string[] }]
  const add = (id, q, v) => { const val = Array.isArray(v) ? v.filter((x) => String(x || "").trim()) : String(v ?? "").trim(); if (val.length) (items[id] ||= []).push({ q: fill(q), v: val }); };
  add("S03", "Working name", session.name?.first);
  add("S04", "Opening wish", a.S04?.text);
  for (const [id, cfg] of Object.entries(CHOICE)) {
    const x = a[id]; if (!x?.sel?.length) continue;
    const values = x.sel.map((c, i) => `${fill(label(cfg.options, c, x.own))}${cfg.kind === "main" && !x.none && i === 0 ? "  (main)" : ""}`);
    add(id, cfg.q, values);
    if (cfg.kind === "main" && x.none) add(id, "Main choice", "No single one");
  }
  if (a.S07?.yn) add("S07", "Do different kinds of decisions use different processes?", [a.S07.yn === "Y" ? "Yes" : "No", a.S07.text]);
  const m = a.S14;
  if (m) {
    add("S14", "Exploring, practising or creating", m.ideas);
    add("S14", "Steps, in order", (m.steps || []).filter((t) => t.trim()).map((t, i) => `${i + 1}. ${t}`));
    add("S14", "Who or what takes part", m.who ?? m.whoPrefill);
    add("S14", "What people make, understand or change", m.outcome);
  }
  for (const row of ASSESSMENT.rows) { const x = a.S19?.[row.id]; if (x?.sel?.length) add("S19", row.id === "show" ? "What do people show?" : "Who judges it?", x.sel.map((c) => label(row.options, c, x.own))); }
  add("S29", "Anything else", a.S29?.text);
  if (a.S30) add("S30", "Tokens out of 20", JARS.map((j) => `${j.name}: ${Number(a.S30[j.code]) || 0}`).filter((t) => !t.endsWith(": 0")));
  const p = a.S31;
  if (p) {
    const word = { K: "Keep", C: "Change", D: "Drop" };
    add("S31", "Familiar practices", [...PRACTICES.filter((x) => p.v?.[x.code]).map((x) => `${x.label}: ${word[p.v[x.code]]}${p.v[x.code] === "C" && p.how?.[x.code] ? ` (${p.how[x.code]})` : ""}`), p.own ? `${p.own}: ${word[p.ownV] || "added"}${p.ownHow ? ` (${p.ownHow})` : ""}` : ""]);
  }
  add("S32", "First practice", a.S32?.text);
  const t = a.S33;
  if (t?.pairs?.length) {
    add("S33", "Tensions, and which way they lean", t.pairs.map((c) => { const x = c === "OWN" ? { a: t.ownA, b: t.ownB } : TENSIONS.find((y) => y.code === c); const l = t.lean?.[c] ?? 50; return `${x.a} ↔ ${x.b}: ${l === 50 ? "balanced" : `${Math.abs(l - 50) * 2}% towards ${l < 50 ? x.a : x.b}`}`; }));
    add("S33", "Why they are hard", t.note);
  }
  const b = a.S35;
  if (b) {
    if (b.who?.sel?.length) add("S35", "Who starts it", b.who.sel.map((c) => label(BEGINS.who.options, c, b.who.own)));
    if (b.why?.sel?.length) add("S35", "Why it starts (first is the main reason)", b.why.sel.map((c) => label(BEGINS.why.options, c, b.why.own)));
    add("S35", "Turning points", b.tp);
  }
  for (const id of ["S36", "S37"]) {
    const given = STATEMENTS.map((st, i) => ({ st, i })).filter(({ st, i }) => (id === "S36" ? i < 6 : i >= 6) && a[id]?.[st.code]);
    add(id, "How much do you agree?", given.map(({ st, i }) => `${i + 1}. ${st.text}  →  ${SCALE[a[id][st.code] - 1]}`));
  }
  const ai = session.ai;
  const aside = ai?.use === "removed" ? ", removed by the participant" : "";
  add("S38", `${ai?.edited ? "Story (written by AI, edited by the participant)" : "Story written by AI"}${aside}`, ai?.status === "done" ? [ai.title, ai.editText || ai.text].filter(Boolean).join("\n\n") : "");
  add("S39", "Looking back: interesting or enjoyable", a.S39?.pos);
  add("S39", "Looking back: difficult or clashing", a.S39?.diff);
  add("S40", a.S40?.fallback ? "2040 headline (taken from the description)" : "2040 headline", a.S40?.headlineUsed || a.S40?.headline);

  return STAGES.map((stage) => ({
    stage: stage.name,
    topics: TOPICS.filter((tp) => tp.stage === stage.id).flatMap((tp) => { const list = tp.screens.flatMap((sc) => items[sc] || []); return list.length ? [{ title: fill(tp.title), items: list }] : []; }),
  })).filter((g) => g.topics.length);
}
