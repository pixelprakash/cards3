// A participant's own answers, gathered once and used twice: as the short summary they check on S38 (each line with a
// way back to its screen), and as the structured data the story prompt is given. Only what they chose and wrote.
// The twelve statements are about the participant, not their place, and are in neither.
import { ASSESSMENT, BEGINS, CHOICE, JARS, PRACTICES, TENSIONS } from "../content/screens.js";
import { displayName } from "../state/model.js";

const words = (v) => String(v ?? "").trim();
const list = (v) => (v || []).map(words).filter(Boolean);
const clip = (v, n = 150) => (v.length > n ? `${v.slice(0, n - 1).trimEnd()}…` : v);

// -> [{ screen, label, shown, key, data }] in the order of the exercise, for everything that has been answered
export function gather(s) {
  const a = s.a || {}, name = displayName(s) || "your learning space", out = [];
  const fill = (t) => String(t).replaceAll("{name}", name);
  const picked = (cfg, x) => (x?.sel || []).map((c) => fill(c === "OWN" ? x.own || "" : cfg.options.find((o) => o.code === c)?.label ?? c)).filter(Boolean);
  const add = (screen, label, key, data, shown) => { const text = Array.isArray(shown) ? list(shown).join("; ") : words(shown); if (text) out.push({ screen, label, shown: clip(text), key, data: { screen, ...data } }); };
  const choice = (screen, label, key, more = {}) => { const p = picked(CHOICE[screen], a[screen]); if (p.length) add(screen, label, key, { chosen: p, ...more }, p); };

  add("S04", "Opening wish", "opening_wish", { own_words: words(a.S04?.text) }, a.S04?.text);
  choice("S05", "First learner", "first_learner");
  const who = picked(CHOICE.S06, a.S06);
  add("S06", "Who makes most decisions", "governance", { who_decides: who[0], processes_vary_by_topic: a.S07?.yn ? a.S07.yn === "Y" : undefined, details: words(a.S07?.text) || undefined }, who);
  if (a.S07?.yn) add("S07", "Different matters, different ways", "governance_by_matter", { varies: a.S07.yn === "Y", details: words(a.S07.text) || undefined }, a.S07.yn === "Y" ? words(a.S07.text) || "Yes" : "No");
  choice("S08", "Who can join", "joining");
  choice("S09", "How people take part", "taking_part");
  const people = picked(CHOICE.S10, a.S10);
  if (people.length) add("S10", "Who helps people learn", "educators", { shared_guidance: a.S10?.none ? "No single group helps most often" : `Helps most often: ${people[0]}`, groups: people }, people);
  choice("S12", "Their roles", "roles");
  choice("S13", "How learning is organised", "learning_models", { note: "the first is the main approach" });
  choice("S15", "Where learning happens", "spaces", { note: "the first is the main place" });
  const m = a.S14;
  if (m) {
    const moment = { idea: list(m.ideas), participants: list(m.who ?? m.whoPrefill), outcome: words(m.outcome) || undefined };
    const shown = [...moment.idea, words(m.outcome)].filter(Boolean);
    if (shown.length) add("S14", "A learning moment", "learning_moment", moment, shown);
  }
  choice("S18", "How subjects come together", "subjects");
  const judged = ASSESSMENT.rows.map((r) => [r.id === "show" ? "people_show" : "who_judges", picked({ options: r.options }, a.S19?.[r.id])]).filter(([, p]) => p.length);
  if (judged.length) add("S19", "Showing and judging learning", "assessment", Object.fromEntries(judged), judged.flatMap(([, p]) => p));
  choice("S20", "What people leave with", "credentials");
  choice("S22", "Learning and work", "learning_and_work");
  choice("S24", "How much depends on AI", "technology");
  choice("S25", "Where AI has a role", "ai_activities");
  choice("S27", "When learning is complete", "learning_completion");
  add("S29", "Anything else", "anything_else", { own_words: words(a.S29?.text) }, a.S29?.text);
  const jars = JARS.map((j) => [j.name, Number(a.S30?.[j.code]) || 0]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
  if (jars.length) add("S30", "Effort and resources", "effort_out_of_20", { tokens: jars.map(([n, v]) => `${n}: ${v}`) }, jars.map(([n, v]) => `${n} ${v}`));
  const pr = a.S31;
  if (pr) {
    const VERDICT = { K: "keep", C: "change", D: "drop" };
    const rows = PRACTICES.filter((x) => pr.v?.[x.code]).map((x) => ({ practice: x.label, decision: VERDICT[pr.v[x.code]], how: pr.v[x.code] === "C" ? words(pr.how?.[x.code]) || undefined : undefined }));
    if (words(pr.own) && pr.ownV) rows.push({ practice: words(pr.own), decision: VERDICT[pr.ownV], how: words(pr.ownHow) || undefined });
    if (rows.length) add("S31", "Familiar practices", "familiar_practices", { practices: rows }, rows.map((r) => `${r.decision.replace(/^./, (c) => c.toUpperCase())}: ${r.practice}`));
  }
  add("S32", "First thing a new person does", "first_practice", { own_words: words(a.S32?.text) }, a.S32?.text);
  const t = a.S33;
  if (t?.pairs?.length) {
    const pairs = t.pairs.map((c) => {
      const p = c === "OWN" ? { a: t.ownA, b: t.ownB } : TENSIONS.find((x) => x.code === c);
      const l = t.lean?.[c] ?? 50;
      return `${p.a} and ${p.b}: ${l === 50 ? "balanced" : `leans ${Math.abs(l - 50) >= 30 ? "strongly " : ""}towards ${l < 50 ? p.a : p.b}`}`;
    });
    add("S33", "Tensions to balance", "tensions", { pairs, why_hard: words(t.note) || undefined }, pairs);
  }
  const b = a.S35;
  if (b) {
    const starts = picked({ options: BEGINS.who.options }, b.who), why = picked({ options: BEGINS.why.options }, b.why), turning = list(b.tp);
    if (starts.length || why.length || turning.length) add("S35", "How it begins", "how_it_begins", { who_starts: starts, why_first_is_main: why, turning_points: turning }, [...starts, ...why, ...turning]);
  }
  return out;
}

// Fields that hold sentences the participant wrote, as against names of things they chose or added.
const WRITTEN = new Set(["own_words", "details", "why_hard", "how", "turning_points", "idea", "outcome"]);
function withoutWritten(v) {
  if (Array.isArray(v)) return v.map(withoutWritten);
  if (!v || typeof v !== "object") return v;
  return Object.fromEntries(Object.entries(v).filter(([k]) => !WRITTEN.has(k)).map(([k, x]) => [k, withoutWritten(x)]));
}
const saysSomething = (data) => Object.entries(data).some(([k, x]) => k !== "screen" && k !== "note" && x !== undefined && !(Array.isArray(x) && !x.length));

// The input the story prompt asks for: "structured answers, with screen IDs and selected options".
// Unless the participant ticks "Include my reflection", what they wrote is left out altogether, so the AI cannot quote or
// retell it: asking it not to was not enough. `include_open_reflection` tells the model which it was.
export function storyInput(s, { includeReflection = false } = {}) {
  const input = { learning_community_name: displayName(s) };
  for (const item of gather(s)) {
    const data = includeReflection ? item.data : withoutWritten(item.data);
    if (saysSomething(data)) input[item.key] = data;
  }
  input.include_open_reflection = Boolean(includeReflection);
  return JSON.parse(JSON.stringify(input));   // drops what was left empty
}
