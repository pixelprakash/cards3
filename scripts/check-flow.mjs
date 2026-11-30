// Checks that run without a browser: the picking rules, required answers, the screen order and progress, the postcard rules,
// the server's cleaning and merging, the exports, and that the content matches the handover pack. Run: npm run check
import assert from "node:assert/strict";
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { createHash } from "node:crypto";
import * as C from "../src/content/screens.js";
import { addOwn, toggle, empty, badgeFor, columns } from "../src/flow/choice.js";
import { check, hasAnswer, missingRequired } from "../src/flow/required.js";
import { visible, progress, nextOf, prevOf, canOpen, topicOf, sceneFor, landmarks, topicNote } from "../src/flow/flow.js";
import { newSession, repair, shuffled } from "../src/state/model.js";
import { sanitisePatch, merge } from "../api/_record.js";
import { deliver, leftover, flat, hashes } from "../src/state/sync.js";
import { sameSite, count } from "../api/_limit.js";
import { rowsOf, filterRows, inScope, readable, warningsOf } from "../src/researcher/records.js";
import { codebook, describes } from "../src/researcher/codebook.js";
import { wide, table, long } from "../src/researcher/data.js";
import { makeSamples } from "../src/researcher/sample.js";
import * as M from "../src/researcher/metrics.js";
import { toCsv, safeCell } from "../src/researcher/exports.js";
import { buildXlsx } from "../src/researcher/xlsx.js";
import { resolve } from "../src/postcard/compose.js";
import { ratio, aa } from "../src/flow/contrast.js";
import { facts } from "../src/summary/facts.js";
import { ALT, LANDMARKS, sceneSVG, iconSVG } from "../src/art/scene.js";
import { STUDY } from "../src/content/landing.js";
import { SPARK_SETS, promptsOf } from "../src/content/sparks.js";

let n = 0;
const pending = [];
const t = (name, fn) => {
  try { const r = fn(); if (r && typeof r.then === "function") pending.push(r.then(() => { n++; }, (e) => { console.error(`FAIL ${name}\n`, e.message); process.exitCode = 1; })); else n++; }
  catch (e) { console.error(`FAIL ${name}\n`, e.message); process.exitCode = 1; }
};

// ---------- the pack ----------
t("every choice option has a painted scene", () => {
  for (const [id, cfg] of Object.entries(C.CHOICE)) for (const o of cfg.options) assert.ok(existsSync(`public/img/scenes/${id}/${String(o.img).padStart(2, "0")}.webp`), `${id} scene ${o.img}`);
});
t("every screen has a place in the visual world, with a text description (spec 15)", () => {
  for (const id of [...C.ORDER, "S43"]) {
    const scene = sceneFor(id); assert.ok(ALT[scene], `no description for ${id} (${scene})`);
    const svg = sceneSVG(scene, { uid: "t", done: LANDMARKS }); assert.ok(svg.startsWith("<svg") && svg.length > 4000, id);
    assert.ok(!svg.includes("NaN") && !svg.includes("undefined"), `bad drawing for ${id}`);
  }
  for (const t_ of C.TOPICS) assert.ok(iconSVG(t_.id, { uid: "t" }).includes("<svg"));
});
t("gradient ids are unique when several places share a page", () => {
  const all = sceneSVG("gov", { uid: "a" }) + sceneSVG("gov", { uid: "b" });
  const ids = [...all.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length);
});
t("a topic's landmark appears only after the participant has moved past it, and never depends on the answer", () => {
  const s = newSession(); s.furthest = "S08"; assert.deepEqual(landmarks(s), ["gov"]);
  s.furthest = "S30"; assert.ok(!landmarks(s).includes("dis"), "a detail topic that was never opened adds nothing");
  s.a = { S06: { sel: ["ALL"] } }; const x = JSON.stringify(landmarks(s)); s.a = { S06: { sel: ["LEAD"] } }; assert.equal(JSON.stringify(landmarks(s)), x);
});
t("the launch art keeps its fixed composition: no people and no buildings", () => {
  const svg = sceneSVG("launch", { uid: "l" }); assert.ok(!svg.includes("M-14 0C-13-26"), "a person"); assert.ok(!svg.includes("M-60-68L0-122"), "a house");
});
t("the landing page does not show the sentence that names the IDEA scale (it is held until the end)", () => {
  const view = readFileSync("src/screens/LandingView.jsx", "utf8"); assert.ok(!view.includes("STUDY.full"));
  const html = readFileSync("index.html", "utf8"); assert.ok(!/IDEA scale|Educational Alternatives/i.test(html));
  assert.ok(!/IDEA|Alternativ/i.test(STUDY.neutral)); assert.ok(/IDEA scale/.test(STUDY.full));
});
t("option counts match the option scene folders in the pack", () => {
  for (const d of readdirSync("files/04_Option_scenes")) {
    const id = d.split("_")[0]; const have = readdirSync(`files/04_Option_scenes/${d}`).filter((f) => f.endsWith(".png")).length;
    const cfg = C.CHOICE[id]; assert.ok(cfg, `no config for ${id}`); assert.equal(cfg.options.length, have, id);
  }
});
t("12 statements are in the fixed order, 6 and 6, with the pack's item codes", () => {
  assert.deepEqual(C.STATEMENTS.map((s) => s.code), ["CL3", "CL7", "AO1", "AO7", "CI1", "CI3", "CrI2", "CrI3", "CrI4", "FI1", "FI3", "FI4"]);
  assert.equal(C.STATEMENTS.filter((s) => s.scale === "EEA").length, 6);
  assert.deepEqual(C.SCALE, ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"]);
});
t("the words 'institution' and 'optional' are not used in new text (spec 3)", () => {
  const src = readFileSync("src/content/screens.js", "utf8");
  const strip = src.replace(/export const STATEMENTS[\s\S]*?\n\];/, "").replace(/export const CONSENT_BULLETS[\s\S]*?\n\];/, "").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/institution/i.test(strip), "institution"); assert.ok(!/optional/i.test(strip), "optional");
  for (const f of readdirSync("src/screens")) {
    const s = readFileSync(`src/screens/${f}`, "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    const lit = [...s.matchAll(/>([^<>{}]*)</g)].map((m) => m[1]).join(" ") + [...s.matchAll(/"([^"]{4,})"/g)].map((m) => m[1]).join(" ");
    if (f !== "Consent.jsx") assert.ok(!/\boptional\b/i.test(lit), `${f}: optional`);
    assert.ok(!/\binstitution\b/i.test(lit), `${f}: institution`);
  }
});
t("topic colour pairs match the spec table", () => {
  assert.equal(C.THEMES.gov.main, "#C2603A"); assert.equal(C.THEMES.mem.second, "#A9CCE0"); assert.equal(C.THEMES.ped.main, "#6B4E8A"); assert.equal(C.THEMES.tech.second, "#F3C66B");
});
t("text and button colours pass WCAG AA after the darkening step", () => {
  for (const [k, th] of Object.entries(C.THEMES)) assert.ok(ratio(aa(th.main), "#ffffff") >= 4.5, k);
  assert.ok(ratio("#B03A0B", "#ffffff") >= 4.5, "accent on white"); assert.ok(ratio("#ffffff", "#B03A0B") >= 4.5, "white on accent");
  assert.ok(ratio("#6F6B63", "#ffffff") >= 4.5, "label grey");
});

// ---------- picking rules ----------
const cfg = { kind: "main", max: 3, badge: "Main", options: [{ code: "A", label: "Apple" }, { code: "B", label: "Bee" }, { code: "C", label: "Cat" }, { code: "D", label: "Dog" }] };
t("first tap = main, next taps = also, remove moves the next up", () => {
  let a = empty(); for (const c of ["B", "A", "C"]) a = toggle(cfg, a, c).ans;
  assert.equal(badgeFor(cfg, a, "B"), "Main"); assert.equal(badgeFor(cfg, a, "A"), "Also");
  a = toggle(cfg, a, "B").ans; assert.equal(badgeFor(cfg, a, "A"), "Main");
});
t("at the limit a tap swaps nothing and says so; an own option releases the earliest", () => {
  let a = empty(); for (const c of ["A", "B", "C"]) a = toggle(cfg, a, c).ans;
  assert.equal(toggle(cfg, a, "D").msg, "Up to 3. Tap one to swap."); assert.deepEqual(toggle(cfg, a, "D").ans.sel, ["A", "B", "C"]);
  const r = addOwn(cfg, a, "Mine"); assert.deepEqual(r.ans.sel, ["B", "C", "OWN"]); assert.match(r.msg, /replaced “Apple”/);
});
t("a custom option is selected when added, and becomes MAIN when it is the first", () => {
  const r = addOwn(cfg, empty(), "A river"); assert.deepEqual(r.ans.sel, ["OWN"]); assert.equal(badgeFor(cfg, r.ans, "OWN"), "Main");
});
t("duplicate custom options are refused (spec 14)", () => { assert.equal(addOwn(cfg, empty(), " apple ").ok, false); });
t("own option is limited to 50 characters", () => { assert.equal(addOwn(cfg, empty(), "x".repeat(80)).ans.own.length, 50); });
t("a single-choice own option replaces the given choice", () => {
  const s = { kind: "single", options: cfg.options }; const a = toggle(s, empty(), "A").ans; const r = addOwn(s, a, "Mine");
  assert.deepEqual(r.ans.sel, ["OWN"]); assert.match(r.msg, /replaced “Apple”/);
});
t("export columns: 0/1 for multi, one code for single, PEO_MAIN with NONE", () => {
  assert.equal(columns(C.CHOICE.S06, { sel: ["ELECT"], own: "" }).GOV_Q1, "ELECT");
  const c = columns(C.CHOICE.S10, { sel: ["PRAC", "FAM"], own: "", none: true }); assert.equal(c.PEO_PRAC, 1); assert.equal(c.PEO_ACAD, 0); assert.equal(c.PEO_MAIN, "NONE");
});

// ---------- required answers and flow ----------
const filled = () => {
  const s = newSession(); s.consent = { ok: true }; s.name = { first: "Kalari Labs", final: "Kalari Labs" };
  s.a = { S04: { text: "one two three" }, S05: { sel: ["START"] }, S06: { sel: ["ELECT"] }, S08: { sel: ["ANY"] }, S10: { sel: ["PRAC"] }, S13: { sel: ["PROJ"] }, S15: { sel: ["PUBLIC"] },
    S30: { P: 4, A: 3, S: 2, K: 2, E: 8, R: 1 }, S35: { who: { sel: ["SELF"] } }, S36: Object.fromEntries(C.STATEMENTS.slice(0, 6).map((x) => [x.code, 3])), S37: Object.fromEntries(C.STATEMENTS.slice(6).map((x) => [x.code, 4])) };
  return s;
};
t("required screens ask, with the spec's hint words", () => {
  const s = newSession(); assert.equal(check("S02", s), "Tick the box to continue"); assert.equal(check("S03", s), "Type a name to continue");
  assert.equal(check("S30", s), "Place all 20 tokens to continue"); assert.equal(check("S36", s), "Answer all 6 to continue (6 left)");
  const f = filled(); assert.deepEqual(missingRequired(f), []);
});
t("S04 needs 3 words, S03 needs 2 to 46 characters, S30 needs exactly 20", () => {
  const f = filled(); f.a.S04.text = "two words"; assert.ok(check("S04", f)); f.name.first = "A"; assert.ok(check("S03", f)); f.name.first = "x".repeat(47); assert.ok(check("S03", f));
  const g = filled(); g.a.S30.E = 9; assert.ok(check("S30", g));
});
t("S15 comes before S14, S18-S29 only on the detail path", () => {
  const s = newSession(); const v = visible(s); assert.ok(v.indexOf("S15") < v.indexOf("S14")); assert.ok(!v.includes("S18")); assert.equal(nextOf(s, "S17"), "S30");
  s.a.S17 = { path: "DETAIL" }; assert.equal(nextOf(s, "S17"), "S18"); assert.equal(nextOf(s, "S29"), "S30"); assert.equal(prevOf(s, "S30"), "S29");
});
t("S19 and S20 are one topic; the stages have 3, 6, 11 and 4 topics", () => {
  assert.equal(topicOf("S19"), topicOf("S20"));
  const by = (st) => C.TOPICS.filter((x) => x.stage === st).length; assert.deepEqual(["imagine", "shape", "deepen", "bring"].map(by), [3, 6, 11, 4]);
});
t("routes beyond the furthest screen are closed; the progress line starts partly filled", () => {
  const s = newSession(); s.furthest = "S04"; assert.ok(canOpen(s, "S03")); assert.ok(!canOpen(s, "S10"));
  const p = progress(s, "S04"); assert.ok(Math.abs(p[0] - 0.5) < 0.01, `stage 1 after the name = ${p[0]}`); assert.equal(p[1], 0);
  const q = progress(s, "S03"); assert.ok(q[0] > 0 && q[0] < 0.5);
});
t("shuffling is stable for one participant and screen, and keeps every option", () => {
  const a = shuffled(["A", "B", "C", "D", "E"], "s1:S10"), b = shuffled(["A", "B", "C", "D", "E"], "s1:S10"); assert.deepEqual(a, b); assert.deepEqual([...a].sort(), ["A", "B", "C", "D", "E"]);
});
t("a damaged saved session is repaired instead of crashing", () => {
  for (const bad of [null, "x", { id: 5 }, { id: "s1", a: [], name: null, para: 3, end: "x" }]) { const r = repair(bad); assert.ok(r.name && r.a && r.para.screens && r.end); }
});

// ---------- postcard rules ----------
t("postcard: fallbacks, ties and 'no single group'", () => {
  const s = newSession(); let r = resolve(s); assert.deepEqual([r.place, r.people, r.gov, r.jar], ["PUBLIC", "PEER", "ALL", "P"]);
  s.a = { S15: { sel: ["OWN"], own: "river" }, S10: { sel: ["OWN", "ACAD", "FAM"], none: true }, S06: { sel: ["OWN"] }, S30: { P: 5, A: 5, S: 5, K: 5, E: 0, R: 0 } };
  r = resolve(s); assert.equal(r.place, "PUBLIC"); assert.equal(r.people, "ACAD"); assert.equal(r.gov, "ALL"); assert.equal(r.jar, "P");
  s.a.S30 = { P: 0, A: 0, S: 0, K: 0, E: 10, R: 10 }; assert.equal(resolve(s).jar, "E");
});

// ---------- server ----------
t("server cleans a patch and refuses odd paths", () => {
  const set = JSON.parse('{"a.S06":{"sel":["ELECT"]},"__proto__":{"x":1},"a.__proto__":1,"para.screens.S06":{"ms":5},"nope":1,"a.S06.x":1}');
  const ok = sanitisePatch({ id: "sabc12345", rev: 1, set });
  assert.deepEqual(Object.keys(ok.set).sort(), ["a.S06", "para.screens.S06"]);
  assert.equal(sanitisePatch({ id: "../x", rev: 1, set: {} }), null); assert.equal(sanitisePatch({ id: "sabc12345", rev: 0, set: {} }), null);
});
t("server merges patches, and a submit counts only with the required answers", () => {
  const f = filled(); const set = { consent: f.consent, name: f.name, ...Object.fromEntries(Object.entries(f.a).map(([k, v]) => [`a.${k}`, v])), submittedAt: "2026-11-23T10:00:00Z" };
  const p = sanitisePatch({ id: "sabc12345", rev: 1, set }); const out = merge(null, p); assert.equal(out.complete, true); assert.equal(out.data.a.S06.sel[0], "ELECT");
  const half = sanitisePatch({ id: "sabc12345", rev: 1, set: { consent: f.consent, submittedAt: "2026-11-23T10:00:00Z" } }); const o2 = merge(null, half);
  assert.equal(o2.complete, false); assert.ok(o2.data.incomplete.includes("S06")); assert.equal(o2.data.submittedAt, null);
  const next = merge(out.data, sanitisePatch({ id: "sabc12345", rev: 2, set: { "a.S06": { sel: ["ALL"] } } })); assert.equal(next.data.a.S06.sel[0], "ALL"); assert.equal(next.data.a.S05.sel[0], "START");
});

t("Skip is offered only while a screen is empty: order shown and panel state are not answers", () => {
  const s = newSession(); assert.equal(hasAnswer("S12", s), false);
  s.a = { S12: { sel: [], own: "", none: false, shown: ["A", "B"] }, S14: { ideas: [""], steps: ["", ""], who: null, whoPrefill: ["Fellow learners"], outcome: "", chips: [], sparks: 1, open: 2 }, S39: { pos: "  ", diff: "" } };
  for (const id of ["S12", "S14", "S39"]) assert.equal(hasAnswer(id, s), false, id);
  s.a.S12.sel = ["A"]; s.a.S14.ideas = ["maps"]; s.a.S39.diff = "time";
  for (const id of ["S12", "S14", "S39"]) assert.equal(hasAnswer(id, s), true, id);
});
t("every font size in the app's styles is in rem, a scale token or a large display clamp, never small pixels", () => {
  const css = readFileSync("src/styles/app.css", "utf8");
  const small = [...css.matchAll(/font(?:-size)?:[^;{}]*?(?<![\d.])(\d+(?:\.\d+)?)px/g)].filter((m) => Number(m[1]) < 22 && !/\.grip/.test(css.slice(css.lastIndexOf("\n", m.index), m.index)));
  assert.deepEqual(small.map((m) => m[0]), []);
});

// a stand-in for the server's rule: a patch is applied only if its number is newer than the one held
const fakeServer = (held) => { const log = []; return { log, send: async ({ rev, set }) => { if (rev <= held.rev) return { r: "ok", data: { ok: true, duplicate: true, rev: held.rev } }; held.rev = rev; Object.assign(held.set, set); log.push(rev); return { r: "ok", data: { ok: true } }; } }; };
t("a save the server ignores as old is sent again with a newer number, so nothing is lost", async () => {
  const held = { rev: 14, set: {} }, s = fakeServer(held);
  const r = await deliver({ id: "sabc12345", rev: 1, set: { "a.S39": { pos: "late words" } } }, s.send);
  assert.equal(r.r, "ok"); assert.equal(r.rev, 15); assert.equal(held.set["a.S39"].pos, "late words");
  const down = await deliver({ id: "sabc12345", rev: 3, set: {} }, async () => ({ r: "retry" })); assert.equal(down.r, "retry");
});
t("a session left behind keeps what it owes, and nothing is ever owed without consent", () => {
  const s = newSession(); s.a = { S04: { text: "one two three" } };
  assert.equal(leftover(s, {}, 4), null);
  s.consent = { ok: true }; const owed = leftover(s, {}, 4); assert.equal(owed.rev, 6); assert.ok(owed.set["a.S04"]);
  assert.equal(leftover(s, hashes(flat(s)), 4), null);
});
t("Topics says Done only for answered topics", () => {
  const s = newSession(); s.furthest = "S40"; const topic = (id) => C.TOPICS.find((x) => x.id === id);
  assert.equal(topicNote(topic("dis"), s, "done"), "Not opened");
  s.para.screens.S18 = { visits: 1 }; assert.equal(topicNote(topic("dis"), s, "done"), "Skipped");
  s.a.S18 = { sel: ["X"] }; assert.equal(topicNote(topic("dis"), s, "done"), "Done");
  assert.equal(topicNote(topic("dis"), s, "current"), "");
});
t("server limits: only this site may ask for a summary, and attempts are counted", async () => {
  const req = (origin) => ({ headers: { origin, host: "futures.example" } });
  assert.equal(sameSite(req("https://futures.example")), true); assert.equal(sameSite(req("https://other.example")), false); assert.equal(sameSite(req(undefined)), false);
  assert.equal(await count("check:one"), 1); assert.equal(await count("check:one"), 2); assert.equal(await count("check:two"), 1);
});

t("the spark list is the one checked against the documents on 29 Nov 2026: 144 prompts, unchanged", () => {
  const lists = Object.entries(SPARK_SETS).map(([k, v]) => [k, v.prompts]);
  assert.deepEqual(lists.map(([k, v]) => [k, v.length]), [["S04", 22], ["S14P1", 19], ["S14P2", 21], ["S14P4", 22], ["S29", 17], ["S32", 11], ["S35", 13], ["S40", 19]]);
  assert.equal(createHash("sha256").update(JSON.stringify(lists)).digest("hex"), "c536ebf8a106db691f2288aa8cb321a0a756873fdbf3800367d5f8b88cbef3ab", "the prompts changed: regenerate from the documents, bump SPARK_SET, then update this fingerprint");
});
if (existsSync("src/Prompts")) t("spark prompts are exactly the numbered sentences of the documents; nothing in red and no group heading is in the app", () => {
  const unxml = (x) => x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  const isRed = (run) => { const v = run.match(/<w:color w:val="([0-9A-Fa-f]{6})"/)?.[1]; return Boolean(v) && parseInt(v.slice(0, 2), 16) > 150 && parseInt(v.slice(2, 4), 16) < 100 && parseInt(v.slice(4), 16) < 100; };
  const textOf = (runs) => runs.map((r) => [...r.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("")).join("");
  const app = readFileSync("src/content/sparks.js", "utf8");
  let total = 0;
  for (const [key, set] of Object.entries(SPARK_SETS)) {
    const zip = unzipSync(new Uint8Array(readFileSync(`src/Prompts/${set.source}`)));
    const dec = (n) => new TextDecoder().decode(zip[n]);
    const decimal = new Set();   // the numbering ids that count 1, 2, 3
    const kinds = new Map([...dec("word/numbering.xml").matchAll(/<w:abstractNum [^>]*w:abstractNumId="(\d+)"[\s\S]*?<w:numFmt w:val="(\w+)"/g)].map((m) => [m[1], m[2]]));
    for (const m of dec("word/numbering.xml").matchAll(/<w:num w:numId="(\d+)"[^>]*>[\s\S]*?<w:abstractNumId w:val="(\d+)"/g)) if (kinds.get(m[2]) === "decimal") decimal.add(m[1]);
    const numbered = [], red = [];
    for (const p of dec("word/document.xml").split("</w:p>")) {
      const runs = p.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || [];
      const black = unxml(textOf(runs.filter((r) => !isRed(r)))).trim(), inRed = unxml(textOf(runs.filter(isRed))).trim();
      if (inRed) red.push(inRed);
      if (black && decimal.has(p.match(/<w:numId w:val="(\d+)"/)?.[1])) numbered.push(black);
    }
    assert.deepEqual(set.prompts, numbered, `${key} differs from ${set.source}`);
    for (const line of red) if (line.length > 12) assert.ok(!app.includes(line), `${key}: red text is in the app: ${line.slice(0, 60)}`);
    total += numbered.length;
  }
  assert.equal(total, 144);
});
else console.log("note: src/Prompts is not here (it is kept out of the repository), so the word-for-word comparison with the documents was skipped.");
t("the export carries the numbers of the spark prompts each person saw", () => {
  const s = filled(); s.a.S04 = { ...s.a.S04, seen: [4, 18, 2] }; s.a.S14 = { ideas: ["maps"], steps: ["a", "b"], seen: { p1: [7], p2: [], p4: [3, 15] } }; s.a.S40 = { headline: "", headlineUsed: "A line", fallback: true };
  const w = wide(s); assert.equal(w.S04_sparks_seen, "4; 18; 2"); assert.equal(w.S14P1_sparks_seen, "7"); assert.equal(w.S14P4_sparks_seen, "3; 15"); assert.equal(w.S32_sparks_seen, ""); assert.equal(w.HEADLINE_fallback, 1);
  assert.equal(hasAnswer("S29", { a: { S29: { text: "", seen: [1], sparks: 1 } } }), false);
});

t("topic jumps, resume events and every device seen are saved and exported", () => {
  const s = filled(); s.para.jumps = [{ from: "S10", to: "S06" }]; s.para.resumes = 2; s.devices = [{ kind: "phone", width: 390, height: 844, orient: "portrait" }, { kind: "phone", width: 844, height: 390, orient: "landscape" }];
  const w = wide(s); assert.equal(w.topic_jumps, 1); assert.equal(w.topic_jump_list, "S10>S06"); assert.equal(w.resume_events, 2); assert.equal(w.devices.split("; ").length, 2);
  const kept = merge(null, sanitisePatch({ id: "sabc12345", rev: 1, set: { "para.jumps": s.para.jumps, "para.resumes": 2 } })).data.para; assert.deepEqual(kept.jumps, s.para.jumps); assert.equal(kept.resumes, 2);
  assert.ok("para.jumps" in flat(s));
});

t("portal: same names are told apart, the bin and test responses stay out of analysis, filters and exports carry the review", () => {
  const mk = (id, name) => ({ ...filled(), id, name: { first: name, final: name }, submittedAt: "2026-11-30T10:00:00Z" });
  const list = [mk("saaaaaa111111", "River School"), mk("sbbbbbb222222", "river  school "), mk("scccccc333333", "Open Field")];
  const reviews = { sbbbbbb222222: { status: "test", tags: ["pilot"], note: "" }, scccccc333333: { status: "bin", tags: [], note: "" } };
  const rows = rowsOf(list, reviews);
  assert.notEqual(rows[0].ref, rows[1].ref); assert.equal(rows[0].same, 1); assert.equal(rows[2].same, 0);
  assert.deepEqual(inScope(list, reviews, "included").map((s) => s.id), ["saaaaaa111111"]); assert.equal(inScope(list, reviews, "all").length, 2);
  assert.deepEqual(filterRows(rows, { status: "open" }).map((r) => r.id), ["saaaaaa111111", "sbbbbbb222222"]); assert.deepEqual(filterRows(rows, { status: "bin" }).map((r) => r.id), ["scccccc333333"]);
  assert.equal(filterRows(rows, { q: "pilot" })[0].id, "sbbbbbb222222"); assert.equal(filterRows(rows, { q: rows[0].ref.toLowerCase() }).length, 1);
  const out = table([list[1]], reviews); assert.equal(out.rows[0].review_status, "test"); assert.equal(out.rows[0].reference, "R-222222");
  const groups = readable(list[0]); assert.ok(groups.length >= 2); assert.ok(JSON.stringify(groups).includes("An elected group"), "codes are shown as words");
});

t("column guide: every column in an export is explained, and warnings are only hints", () => {
  const rich = makeSamples(120).concat([{ ...filled(), id: "srich0000001" }]);
  const cols = table(rich, {}).cols, known = describes(codebook());
  assert.deepEqual(cols.filter((c) => !known(c)), []);
  const same = Object.fromEntries(C.STATEMENTS.map((st) => [st.code, 3]));
  const s = { ...filled(), submittedAt: "2026-11-30T10:00:00Z", a: { S36: Object.fromEntries(Object.entries(same).slice(0, 6)), S37: Object.fromEntries(Object.entries(same).slice(6)) }, para: { screens: { S04: { ms: 180000 } } } };
  assert.deepEqual(warningsOf(s), ["Finished in 3 minutes", "Same answer to all 12 statements"]);
  assert.equal(inScope([s], {}, "included").length, 1, "a warning never excludes");
});

// ---------- exports ----------
t("exports: wide, long, CSV safety, BOM, Excel is a valid zip", () => {
  const list = makeSamples(30); const tb = table(list);
  for (const col of ["GOV_Q1", "PEO_MAIN", "TOK_P", "TRD_OPEN_lean", "IDEA_EEA", "IDEA_CIO", "AI_edited", "PC_JAR", "t_S06"]) assert.ok(tb.cols.includes(col), col);
  assert.ok(long(list).length > 200);
  assert.equal(safeCell("=HYPERLINK(\"x\")"), "'=HYPERLINK(\"x\")"); assert.equal(safeCell("-12.5"), "-12.5"); assert.equal(safeCell("2026-11-23T10:00:00Z"), "2026-11-23T10:00:00Z");
  const csv = toCsv(["a", "b"], [{ a: "=1+1", b: 'say "hi"\nthere' }]); assert.ok(csv.startsWith("﻿")); assert.ok(csv.includes("'=1+1")); assert.ok(csv.includes('"say ""hi""'));
  return buildXlsx([{ name: "A", rows: [["h"], ["x"]] }]).arrayBuffer().then((b) => { const z = unzipSync(new Uint8Array(b)); assert.ok(z["xl/worksheets/sheet1.xml"]); });
});
t("metrics agree with an independent count", () => {
  const list = makeSamples(60); const o = M.overview(list);
  assert.equal(o.submitted, list.filter((s) => s.submittedAt).length); assert.equal(o.started, 60);
  const q = M.choice(list, "S06"); assert.equal(q.rows.find((r) => r.code === "ELECT").n, list.filter((s) => s.a.S06?.sel.includes("ELECT")).length);
  const w = wide(list[3]); assert.equal(typeof w.IDEA_EEA === "number" || w.IDEA_EEA === "", true);
});
t("AI facts mention a familiar practice only when it was dropped or changed", () => {
  const s = filled(); s.a.S31 = { v: { LECT: "K", EXAM: "D", SEM: "C" }, how: { SEM: "shorter blocks" } };
  const f = facts(s).join("\n"); assert.ok(f.includes("dropped Exams and grades")); assert.ok(f.includes("changed Semesters and timetables")); assert.ok(!f.includes("Lectures"));
});

await Promise.all(pending);
console.log(process.exitCode ? "Some checks failed." : `All ${n} checks passed.`);
