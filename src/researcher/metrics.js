// Numbers for the dashboard, computed from the stored sessions. Plain functions.
import { ASSESSMENT, BEGINS, CHOICE, JARS, ORDER, PRACTICES, STATEMENTS, TENSIONS } from "../content/screens.js";
import { idx } from "../flow/flow.js";
import { headlineSource, wide } from "./data.js";
import { designOf } from "./records.js";

const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const median = (a) => { const v = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); if (!v.length) return 0; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((t, x) => t + (x - m) ** 2, 0) / (a.length - 1)); };
const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
export { median, mean, sd, round, pct };

// short names for the screens, beside the spec's screen codes
export const SCREEN_NAMES = { S01: "Launch", S02: "Consent", S03: "Name", S04: "Opening", S05: "First learner", S06: "Decisions", S07: "Decisions (2)", S08: "Joining", S09: "Taking part", S10: "Who helps", S12: "Roles", S13: "Organisation", S15: "Spaces", S14: "Learning moment", S17: "Halfway", S18: "Subjects", S19: "Assessment", S20: "Credentials", S22: "Work", S24: "AI and tech", S25: "AI activities", S27: "Time", S29: "Anything else", S30: "Tokens", S31: "Practices", S32: "First practice", S33: "Tensions", S35: "How it begins", S36: "Statements 1–6", S37: "Statements 7–12", S38: "Meet [Name]", S39: "Looking back", S40: "Postcard", S42: "Alive" };

// a position between two sides (0 = left, 100 = right, 50 = balanced), in words
export const leanWords = (v, a, b) => (Math.round(v) === 50 ? "Balanced" : `${Math.round(Math.abs(v - 50) * 2)}% towards ${v < 50 ? a : b}`);

const minutes = (s) => { const t = Date.parse(s.submittedAt); const b = Date.parse(s.startedAt); return t && b ? (t - b) / 60000 : null; };
const count = (list, key) => { const m = {}; for (const s of list) { const k = key(s) || "(none)"; m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]); };

export function overview(list) {
  const consented = list.filter((s) => s.consent?.ok), done = list.filter((s) => s.submittedAt);
  const half = list.filter((s) => idx(s.furthest) >= idx("S17"));
  const mins = done.map(minutes).filter((m) => m && m > 0 && m < 240);
  const funnel = ORDER.map((id) => ({ id, n: list.filter((s) => idx(s.furthest) >= idx(id)).length }));
  return {
    started: list.length, consented: consented.length, halfway: half.length, submitted: done.length, completion: pct(done.length, consented.length),
    medianMinutes: round(median(mins)), detail: list.filter((s) => s.a?.S17?.path === "DETAIL").length,
    byEvent: count(list, (s) => s.event), byRole: count(consented, (s) => s.role), byDevice: count(list, (s) => s.device?.kind),
    emails: list.filter((s) => s.end?.emailLeft).length, downloads: count(done, (s) => s.end?.download), invites: done.filter((s) => s.end?.invite).length,
    funnel,
  };
}

// The A/B comparison: the same measures for each design, side by side. Someone who saw both is counted apart.
// `random` is how many in a row were given their design by chance, which is what a fair comparison needs.
export function designs(list) {
  const row = (key) => {
    const mine = list.filter((s) => designOf(s) === key), o = overview(mine);
    return { key, random: mine.filter((s) => s.design?.how === "random").length, started: o.started, consented: o.consented, halfway: o.halfway, finished: o.submitted, completion: o.completion, minutes: o.medianMinutes };
  };
  const rows = ["A", "B", "mixed", ""].map(row).filter((r) => r.started || r.key === "A" || r.key === "B");
  const compared = rows.filter((r) => r.key === "A" || r.key === "B");
  const total = compared.reduce((t, r) => t + r.started, 0);
  return { rows, recorded: list.some((s) => s.design), fair: total > 0 && compared.every((r) => r.random === r.started) };
}
export const FAIRNESS = (d) => (d.fair
  ? "Every response in A and B was given its design by chance, so the two can be compared. With small numbers, differences can still be chance."
  : "Not a fair comparison yet: some or all of these people did not get their design by chance (they used the switch, a link, or the starting design), so a difference may come from who chose what. For a fair test, set the design mode to split.");

// a choice question: how many picked each option, among those who answered it
export function choice(list, id) {
  const cfg = CHOICE[id]; const answered = list.filter((s) => (s.a?.[id]?.sel?.length || 0) > 0);
  const rows = cfg.options.map((o) => ({ code: o.code, label: o.label, n: answered.filter((s) => s.a[id].sel.includes(o.code)).length }));
  const own = answered.filter((s) => s.a[id].sel.includes("OWN")).map((s) => s.a[id].own).filter(Boolean);
  rows.push({ code: "OWN", label: "Own option", n: own.length });
  const main = cfg.kind === "main" ? count(answered, (s) => (s.a[id].none ? "NONE" : s.a[id].sel[0])) : null;
  return { id, q: cfg.q.replace("{name}", "[Name]"), n: answered.length, rows, own, main };
}
export const chipRow = (list, id, row) => {
  const answered = list.filter((s) => (s.a?.[id]?.[row.id]?.sel?.length || 0) > 0);
  const rows = row.options.map((o) => ({ code: o.code, label: o.label, n: answered.filter((s) => s.a[id][row.id].sel.includes(o.code)).length }));
  const own = answered.filter((s) => s.a[id][row.id].sel.includes("OWN")).map((s) => s.a[id][row.id].own).filter(Boolean);
  rows.push({ code: "OWN", label: "Own option", n: own.length });
  return { n: answered.length, rows, own, title: row.title };
};
export const questions = (list) => Object.keys(CHOICE).map((id) => choice(list, id));
export const assessment = (list) => ASSESSMENT.rows.map((r) => chipRow(list, "S19", r));

export function tokens(list) {
  const got = list.filter((s) => s.a?.S30 && JARS.some((j) => Number(s.a.S30[j.code]) > 0));
  const rows = JARS.map((j) => { const v = got.map((s) => Number(s.a.S30[j.code]) || 0); return { code: j.code, name: j.name, mean: round(mean(v)), median: median(v), top: got.filter((s) => { const mx = Math.max(...JARS.map((k) => Number(s.a.S30[k.code]) || 0)); return (Number(s.a.S30[j.code]) || 0) === mx; }).length }; });
  return { n: got.length, rows };
}
export function practices(list) {
  const got = list.filter((s) => s.a?.S31);
  const rows = PRACTICES.map((p) => { const c = { K: 0, C: 0, D: 0 }; for (const s of got) { const v = s.a.S31.v?.[p.code]; if (v) c[v]++; } return { ...p, ...c, blank: got.length - c.K - c.C - c.D }; });
  return { n: got.length, rows, changes: got.flatMap((s) => PRACTICES.filter((p) => s.a.S31.v?.[p.code] === "C" && s.a.S31.how?.[p.code]).map((p) => ({ practice: p.label, how: s.a.S31.how[p.code] }))), own: got.filter((s) => s.a.S31.own).map((s) => ({ label: s.a.S31.own, v: s.a.S31.ownV, how: s.a.S31.ownHow })) };
}
export function tensions(list) {
  const got = list.filter((s) => s.a?.S33?.pairs?.length);
  const rows = TENSIONS.map((t) => { const who = got.filter((s) => s.a.S33.pairs.includes(t.code)); const lean = who.map((s) => s.a.S33.lean?.[t.code] ?? 50); const bins = Array(11).fill(0); lean.forEach((l) => { bins[Math.round(l / 10)]++; });
    return { ...t, n: who.length, mean: round(mean(lean), 0), moved: who.filter((s) => s.a.S33.moved?.[t.code]).length, bins }; });
  const own = got.filter((s) => s.a.S33.pairs.includes("OWN")).map((s) => ({ pair: `${s.a.S33.ownA} ↔ ${s.a.S33.ownB}`, lean: s.a.S33.lean?.OWN ?? 50 }));
  return { n: got.length, rows, own, notes: got.map((s) => s.a.S33.note).filter(Boolean) };
}
export function begins(list) {
  const got = list.filter((s) => s.a?.S35);
  const who = BEGINS.who.options.map((o) => ({ ...o, n: got.filter((s) => s.a.S35.who?.sel?.includes(o.code)).length }));
  const why = BEGINS.why.options.map((o) => ({ ...o, main: got.filter((s) => s.a.S35.why?.sel?.[0] === o.code).length, n: got.filter((s) => s.a.S35.why?.sel?.includes(o.code)).length }));
  return { n: got.length, who, why, turning: got.flatMap((s) => (s.a.S35.tp || []).filter((t) => t.trim())) };
}
export function statements(list) {
  const rows = STATEMENTS.map((st, i) => {
    const key = i < 6 ? "S36" : "S37";
    const v = list.map((s) => s.a?.[key]?.[st.code]).filter((n) => n >= 1 && n <= 5);
    const dist = [1, 2, 3, 4, 5].map((n) => v.filter((x) => x === n).length);
    return { ...st, n: v.length, mean: round(mean(v), 2), sd: round(sd(v), 2), dist };
  });
  const score = (sc) => { const v = list.map((s) => wide(s)[`IDEA_${sc}`]).filter((x) => typeof x === "number"); return { n: v.length, mean: round(mean(v), 2), sd: round(sd(v), 2) }; };
  return { rows, EEA: score("EEA"), CIO: score("CIO") };
}

// The question each written answer belongs to, in plain words (the numbered ones share a heading)
const WORD_LABELS = [[/^opening_text$/, "Opening wish"], [/^GOV_Q2_text$/, "How different matters are decided"], [/^MOM_WHAT_/, "Learning moment: ideas"], [/^MOM_STEP_/, "Learning moment: steps"], [/^MOM_OUTCOME$/, "Learning moment: what people make or change"],
  [/^MORE_text$/, "Anything else"], [/^ONE_text$/, "First practice"], [/^TRD_note$/, "Why the tensions are hard"], [/^TRD_OWN_pair$/, "A tension they added"], [/^TP_/, "Turning points"], [/^REF_POS$/, "Looking back: interesting or enjoyable"], [/^REF_DIFF$/, "Looking back: difficult or clashing"],
  [/^HEADLINE_text$/, "2040 headline"], [/^PRA_OWN$/, "A practice they added"]];
export const wordLabel = (field) => {
  const own = /^(S\d\d) own$/.exec(field);
  if (own) return `Own option: ${CHOICE[own[1]].q.replaceAll("{name}", "[Name]")}`;
  return WORD_LABELS.find(([re]) => re.test(field))?.[1] || field;
};

// All the words people wrote, one row each, to read or search. The description is marked `ai`: the AI wrote it (the
// participant may have edited it), so it must never be read or coded as the participant's own voice.
export function words(list) {
  const out = []; const add = (s, field, text, more = {}) => { const t = String(text ?? "").trim(); if (t) out.push({ id: s.id, event: s.event || "", name: s.name?.final || s.name?.first || "", field, label: wordLabel(field), ai: false, text: t, ...more }); };
  for (const s of list) {
    const w = wide(s);
    for (const f of ["opening_text", "GOV_Q2_text", "MOM_WHAT_1", "MOM_WHAT_2", "MOM_WHAT_3", "MOM_STEP_1", "MOM_STEP_2", "MOM_STEP_3", "MOM_STEP_4", "MOM_STEP_5", "MOM_OUTCOME", "MORE_text", "ONE_text", "TRD_note", "TRD_OWN_pair", "TP_1", "TP_2", "TP_3", "REF_POS", "REF_DIFF", "HEADLINE_text", "PRA_OWN"]) {
      // a headline taken from the AI's story title is the AI's wording, even though it sits in the headline box
      if (f === "HEADLINE_text" && /^story title/.test(headlineSource(s))) add(s, f, w[f], { ai: true, label: headlineSource(s) === "story title" ? "2040 headline: the AI story's title" : "2040 headline: began as the AI story's title, then changed" });
      else add(s, f, w[f]);
    }
    for (const [id, cfg] of Object.entries(CHOICE)) if (s.a?.[id]?.sel?.includes("OWN")) add(s, `${id} own`, s.a[id].own);
    const edited = Boolean(s.ai?.editText?.trim());
    const story = [s.ai?.title, edited ? s.ai.editText : s.ai?.text].filter(Boolean).join(": ");
    add(s, "AI summary", s.ai?.text ? story : "", { ai: true, label: edited ? "AI story, edited by the participant" : "AI story, as written by the AI" });
  }
  return out;
}

export function paradata(list) {
  const rows = ORDER.map((id) => {
    const xs = list.map((s) => s.para?.screens?.[id]).filter(Boolean);
    const seen = xs.length;
    return { id, seen, medianSec: round(median(xs.map((x) => (x.ms || 0) / 1000))), skips: xs.reduce((t, x) => t + (x.skips || 0), 0), vtaps: xs.reduce((t, x) => t + (x.vtaps || 0), 0), changes: xs.reduce((t, x) => t + (x.changes || 0), 0), revisits: xs.filter((x) => (x.visits || 0) > 1).length };
  });
  return { rows, saveFail: list.reduce((t, s) => t + (s.para?.saveFail || 0), 0), withFail: list.filter((s) => (s.para?.saveFail || 0) > 0).length, aiFailed: list.filter((s) => s.ai?.status === "failed").length, aiEdited: list.filter((s) => s.ai?.edited).length, aiDone: list.filter((s) => s.ai?.status === "done").length };
}
