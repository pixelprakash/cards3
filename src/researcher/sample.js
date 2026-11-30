// Made-up participants, so the dashboard can be looked at before anyone has taken part. Never saved anywhere.
import { BEGINS, CHOICE, JARS, PRACTICES, STATEMENTS, TENSIONS, ASSESSMENT, ORDER } from "../content/screens.js";

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NAMES = ["The River Commons", "Open Field University", "Night School of Small Things", "Kalari Labs", "Cloudbridge Learning Network", "The Hillside Collective", "The Seed Library", "Slow College", "Harbour Studio", "The Long Table"];
const WORDS = ["Learning happens beside the river and in the market.", "A place where I can learn from my neighbours.", "Unlike today's colleges, here I decide what to study.", "Everyone teaches one season.", "No exams, only public showings.", "A school that follows the monsoon."];
const EVENTS = ["AIU-2026-DEL", "AIU-2026-DEL", "ICDE-2026-HYD", ""];

export function makeSamples(n = 60) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const r = rng(k * 7919 + 17), pick = (a) => a[Math.floor(r() * a.length)];
    const id = `sample${String(k).padStart(4, "0")}xyz`;
    const reach = r() < 0.2 ? Math.floor(5 + r() * 12) : r() < 0.35 ? Math.floor(17 + r() * 14) : ORDER.length - 1;
    const furthest = ORDER[Math.min(reach, ORDER.length - 1)];
    const done = furthest === "S42";
    const t0 = Date.now() - (n - k) * 3_600_000 * 2;
    const a = {};
    const ch = (cid) => { const cfg = CHOICE[cid]; const opts = cfg.options.map((o) => o.code); const m = cfg.kind === "single" ? 1 : Math.min(cfg.max ?? 2, 1 + Math.floor(r() * (cfg.max ?? 2))); const sel = [...opts].sort(() => r() - 0.5).slice(0, m); const own = r() < 0.08 && cfg.kind !== "single" && !cfg.noOwn ? "Something of our own" : ""; if (own) { sel.pop(); sel.push("OWN"); } return { sel, own, none: cfg.kind === "main" && r() < 0.1, shown: opts }; };
    a.S04 = { text: pick(WORDS), chip: "", sparks: Math.floor(r() * 3) };
    const upTo = (id) => ORDER.indexOf(furthest) > ORDER.indexOf(id);
    for (const cid of Object.keys(CHOICE)) if (upTo(cid) && (CHOICE[cid].required || r() < 0.75)) a[cid] = ch(cid);
    if (upTo("S07") && r() < 0.5) a.S07 = { yn: "Y", text: "Money is decided by the board, projects by their own people." };
    if (upTo("S14") && r() < 0.6) a.S14 = { ideas: [pick(WORDS)], steps: ["Walk the river bank", "Map the damage"], who: ["Fellow learners", "AI tools"], whoPrefill: ["Fellow learners"], outcome: "They make a map.", chips: ["They make…"], sparks: 1, open: 0 };
    if (upTo("S17")) a.S17 = { path: r() < 0.5 ? "DETAIL" : "CONTINUE" };
    if (upTo("S19") && a.S17.path === "DETAIL") a.S19 = Object.fromEntries(ASSESSMENT.rows.map((row) => [row.id, { sel: [pick(row.options).code], own: "" }]));
    if (upTo("S30")) { const t = {}; let left = 20; JARS.forEach((j, i) => { const v = i === JARS.length - 1 ? left : Math.min(10, Math.floor(r() * (left + 1) * 0.6)); t[j.code] = v; left -= v; }); a.S30 = t; }
    if (upTo("S31")) a.S31 = { v: Object.fromEntries(PRACTICES.map((p) => [p.code, pick(["K", "C", "D", "", "D"])])), how: { LECT: "Short talks inside projects" }, own: "", ownV: "", ownHow: "" };
    if (upTo("S32") && r() < 0.7) a.S32 = { text: pick(WORDS) };
    if (upTo("S33") && r() < 0.8) { const pairs = [...TENSIONS].sort(() => r() - 0.5).slice(0, 1 + Math.floor(r() * 2)).map((t) => t.code); a.S33 = { pairs, lean: Object.fromEntries(pairs.map((p) => [p, Math.round(r() * 10) * 10])), moved: Object.fromEntries(pairs.map((p) => [p, true])), note: "Hard to hold both." }; }
    if (upTo("S35")) a.S35 = { who: { sel: [pick(BEGINS.who.options).code], own: "" }, why: { sel: [pick(BEGINS.why.options).code], own: "" }, tp: [pick(WORDS)] };
    if (upTo("S36")) a.S36 = Object.fromEntries(STATEMENTS.slice(0, 6).map((s) => [s.code, 1 + Math.floor(r() * 3 + r() * 2.2)]));
    if (upTo("S37")) a.S37 = Object.fromEntries(STATEMENTS.slice(6).map((s) => [s.code, 1 + Math.floor(r() * 3 + r() * 2.2)]));
    if (upTo("S39") && r() < 0.6) a.S39 = { pos: "I liked the river part.", diff: "Hard to choose between the tensions." };
    if (upTo("S40")) a.S40 = { headline: pick(WORDS), headlineUsed: pick(WORDS), fallback: false };
    const name = pick(NAMES);
    out.push({
      v: 1, id, design: ((d) => ({ start: d, how: "random", seen: [d], opening: d === "B" ? 4 : 0 }))(k % 2 ? "A" : "B"), event: pick(EVENTS), instrument: "v3.0", promptVersion: "P1", startedAt: new Date(t0).toISOString(), updatedAt: new Date(t0 + 1_500_000).toISOString(),
      submittedAt: done ? new Date(t0 + (20 + r() * 18) * 60000).toISOString() : null, furthest,
      device: { kind: pick(["phone", "phone", "desktop", "tablet"]), width: 390, height: 800 }, devices: [], consent: { ok: true, time: new Date(t0).toISOString() }, role: pick(["STU", "FAC", "ADM", "POL", "OTH"]),
      name: { first: name, final: name, changed: false, example: false }, a, para: { screens: Object.fromEntries(ORDER.slice(0, reach + 1).map((sid) => [sid, { ms: Math.round(4000 + r() * 40000), visits: 1, skips: r() < 0.1 ? 1 : 0, changes: Math.floor(r() * 5), vtaps: r() < 0.1 ? 1 : 0 }])), saveFail: r() < 0.05 ? 1 : 0, resumes: 0 },
      ai: done ? { status: "done", use: "story", title: `One afternoon at ${name}`, text: `By late afternoon, the learners at ${name} had covered a wall with their map. Anyone could walk in. They argued gently about what to look at next.`, choices: ["open access", "learning by doing"], review: ["The wall map is an added scene detail."], editText: "", edited: r() < 0.2, check: pick(["yes", "yes", "edit", ""]), versions: 1, includeReflection: false, model: "sample", promptVersion: "F1" } : null,
      postcard: done ? { place: "PUBLIC", people: "PRAC", gov: "ELECT", jar: "E", seed: 7 } : null, end: { download: done ? pick(["png", "pdf", ""]) : "", invite: done && r() < 0.3 ? 1 : 0, emailLeft: done && r() < 0.4 ? 1 : 0 },
    });
  }
  return out;
}

// Made-up reviews, events and emails to go with the made-up participants.
export function sampleRecords(sessions) {
  const reviews = {};
  const put = (i, status, tags, note) => { reviews[sessions[i].id] = { id: sessions[i].id, status, tags, note, updatedAt: new Date().toISOString() }; };
  put(1, "test", ["pilot"], "Our own trial run."); put(4, "exclude", [], "Stopped after a few screens."); put(9, "include", ["follow up", "strong example"], "A detailed learning moment."); put(12, "bin", [], "");
  return {
    sessions, reviews,
    events: [{ code: "AIU-2026-DEL", name: "AIU annual meet, Delhi", held_on: "2026-12-04", notes: "Made-up example." }, { code: "ICDE-2026-HYD", name: "ICDE workshop, Hyderabad", held_on: "2026-11-18", notes: "" }],
    emails: [{ id: "sample-1", email: "anita@example.org" }, { id: "sample-2", email: "david@example.org" }, { id: "sample-3", email: "farah@example.org" }],
  };
}
