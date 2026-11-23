// Turns the participant's answers into plain lines for the AI prompt, and into a short list if the AI fails.
// Only the participant's own choices and words are used. Nothing is invented here.
import { CHOICE, ASSESSMENT, BEGINS, JARS, PRACTICES, TENSIONS } from "../content/screens.js";
import { displayName } from "../state/model.js";

const lab = (cfg, code, a) => (code === "OWN" ? a.own : cfg.options.find((o) => o.code === code)?.label ?? code);
const picks = (cfg, a, name) => (a?.sel || []).map((c) => lab(cfg, c, a)).filter(Boolean).map((t) => t.replaceAll("{name}", name));

export function facts(s) {
  const name = displayName(s), a = s.a, out = [];
  const line = (k, v) => { if (v && String(v).trim()) out.push(`${k}: ${String(v).trim()}`); };
  line("Opening wish (own words)", a.S04?.text);
  line("First learner", picks(CHOICE.S05, a.S05, name).join("; "));
  line("Who makes most decisions", picks(CHOICE.S06, a.S06, name).join("; "));
  if (a.S07?.yn === "Y") line("Different matters decided in different ways (own words)", a.S07.text || "yes");
  line("Who can join", picks(CHOICE.S08, a.S08, name).join("; "));
  line("How people take part", picks(CHOICE.S09, a.S09, name).join("; "));
  const people = picks(CHOICE.S10, a.S10, name);
  if (people.length) line("Who helps people learn (first is the group that helps most often" + (a.S10?.none ? ", but the participant said no single group helps most often" : "") + ")", people.join("; "));
  line("Roles they play", picks(CHOICE.S12, a.S12, name).join("; "));
  line("How learning is shaped", picks(CHOICE.S13, a.S13, name).join("; "));
  line("Where learning happens (first is the main place)", picks(CHOICE.S15, a.S15, name).join("; "));
  const m = s.a.S14;
  if (m) {
    line("A learning moment: exploring or creating (own words)", (m.ideas || []).filter((t) => t.trim()).join("; "));
    line("A learning moment: steps (own words, in order)", (m.steps || []).filter((t) => t.trim()).map((t, i) => `${i + 1}. ${t.trim()}`).join(" "));
    line("A learning moment: who or what takes part", (m.who ?? []).join("; "));
    line("A learning moment: what people make, understand or change (own words)", m.outcome);
  }
  line("How subjects come together", picks(CHOICE.S18, a.S18, name).join("; "));
  for (const r of ASSESSMENT.rows) line(r.id === "show" ? "What people show" : "Who judges", picks({ options: r.options }, a.S19?.[r.id], name).join("; "));
  line("What people leave with", picks(CHOICE.S20, a.S20, name).join("; "));
  line("How learning and work are connected", picks(CHOICE.S22, a.S22, name).join("; "));
  line("How much learning depends on AI (1 = very little, 5 = AI does most of the work)", picks(CHOICE.S24, a.S24, name).join("; "));
  line("Activities where AI has a role", picks(CHOICE.S25, a.S25, name).join("; "));
  line("When people finish learning", picks(CHOICE.S27, a.S27, name).join("; "));
  line("Anything else (own words)", a.S29?.text);
  const tk = a.S30 || {};
  const jars = JARS.map((j) => [j.name, Number(tk[j.code]) || 0]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
  if (jars.length) line("Where effort and resources go (tokens out of 20)", jars.map(([n, v]) => `${n} ${v}`).join("; "));
  // A familiar practice is mentioned only if it was dropped or changed.
  const pr = a.S31 || {}, changed = [];
  for (const p of PRACTICES) { const v = pr.v?.[p.code]; if (v === "D") changed.push(`dropped ${p.label}`); if (v === "C") changed.push(`changed ${p.label}${pr.how?.[p.code] ? ` (own words: ${pr.how[p.code]})` : ""}`); }
  if (pr.own && pr.ownV === "D") changed.push(`dropped ${pr.own}`);
  if (pr.own && pr.ownV === "C") changed.push(`changed ${pr.own}${pr.ownHow ? ` (own words: ${pr.ownHow})` : ""}`);
  line("Familiar practices that were dropped or changed", changed.join("; "));
  line("First thing a new person takes part in (own words)", a.S32?.text);
  const t = a.S33;
  if (t?.pairs?.length) {
    const ps = t.pairs.map((c) => {
      const p = c === "OWN" ? { a: t.ownA, b: t.ownB } : TENSIONS.find((x) => x.code === c);
      const l = t.lean?.[c] ?? 50;
      return `${p.a} ↔ ${p.b}: ${l === 50 ? "balanced" : l < 50 ? `leans towards ${p.a}` : `leans towards ${p.b}`}${Math.abs(l - 50) >= 30 ? " strongly" : ""}`;
    });
    line("Tensions to balance", ps.join("; "));
    line("Why the tensions are hard (own words)", t.note);
  }
  const b = a.S35;
  if (b) {
    line("Who starts it", picks({ options: BEGINS.who.options }, b.who, name).join("; "));
    line("Why it starts (first is the main reason)", picks({ options: BEGINS.why.options }, b.why, name).join("; "));
    line("Turning points (own words)", (b.tp || []).filter((x) => x.trim()).join("; "));
  }
  return out;
}

// If the AI fails, the answers are shown as a short list (spec section 11)
export const answerList = (s) => facts(s).map((l) => l.replace(/ \([^)]*\)(?=:)/g, ""));
