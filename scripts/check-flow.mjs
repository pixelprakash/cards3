// Checks that run without a browser: the picking rules, required answers, the screen order and progress, the postcard rules,
// the server's cleaning and merging, the exports, and that the content matches the handover pack. Run: npm run check
import assert from "node:assert/strict";
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import * as C from "../src/content/screens.js";
import { addOwn, toggle, empty, badgeFor, columns } from "../src/flow/choice.js";
import { check, missingRequired } from "../src/flow/required.js";
import { visible, progress, nextOf, prevOf, canOpen, topicOf, sceneFor, landmarks } from "../src/flow/flow.js";
import { newSession, repair, shuffled } from "../src/state/model.js";
import { sanitisePatch, merge } from "../api/_record.js";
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
const cfg = { kind: "main", max: 3, badge: "MAIN", options: [{ code: "A", label: "Apple" }, { code: "B", label: "Bee" }, { code: "C", label: "Cat" }, { code: "D", label: "Dog" }] };
t("first tap = main, next taps = also, remove moves the next up", () => {
  let a = empty(); for (const c of ["B", "A", "C"]) a = toggle(cfg, a, c).ans;
  assert.equal(badgeFor(cfg, a, "B"), "MAIN"); assert.equal(badgeFor(cfg, a, "A"), "ALSO");
  a = toggle(cfg, a, "B").ans; assert.equal(badgeFor(cfg, a, "A"), "MAIN");
});
t("at the limit a tap swaps nothing and says so; an own option releases the earliest", () => {
  let a = empty(); for (const c of ["A", "B", "C"]) a = toggle(cfg, a, c).ans;
  assert.equal(toggle(cfg, a, "D").msg, "Up to 3. Tap one to swap."); assert.deepEqual(toggle(cfg, a, "D").ans.sel, ["A", "B", "C"]);
  const r = addOwn(cfg, a, "Mine"); assert.deepEqual(r.ans.sel, ["B", "C", "OWN"]); assert.match(r.msg, /replaced “Apple”/);
});
t("a custom option is selected when added, and becomes MAIN when it is the first", () => {
  const r = addOwn(cfg, empty(), "A river"); assert.deepEqual(r.ans.sel, ["OWN"]); assert.equal(badgeFor(cfg, r.ans, "OWN"), "MAIN");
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
