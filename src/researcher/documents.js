// What goes into the documents the team downloads. Each function returns a plain list of blocks, and docx.js and pdfdoc.js
// draw that same list, so a Word file and a PDF always say the same things. No browser needed, so it can be checked.
//
// Blocks: title, sub, h1, h2, h3 { text } · p { text, muted? } · label { text } (a question above its answer)
//         bullets { items } · table { head?, rows, widths } (widths are shares of the line) · break
import { SCREEN_NAMES } from "./metrics.js";
import * as M from "./metrics.js";
import { DESIGN_NAMES, ROLE_NAMES, readable, statusLabel, stoppedAt } from "./records.js";
import { codebook } from "./codebook.js";
import { optLabel } from "./data.js";
import { CHOICE } from "../content/screens.js";

export const FOOTER = "Futures of Learning · research data, for the research team";
export const CARE = "Research data. Written answers can name people or places, so read them before sharing this file.";

const date = (iso) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–");
const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const share = (n, d) => (d ? `${M.pct(n, d)}%` : "–");
const two = (x) => (typeof x === "number" ? x.toFixed(2) : x);

const title = (text) => ({ t: "title", text });
const sub = (text) => ({ t: "sub", text });
const h1 = (text) => ({ t: "h1", text });
const h2 = (text) => ({ t: "h2", text });
const h3 = (text) => ({ t: "h3", text });
const p = (text, muted = false) => ({ t: "p", text: String(text), muted });
const label = (text) => ({ t: "label", text });
const bullets = (items) => ({ t: "bullets", items: items.map(String) });
const table = (head, rows, widths) => ({ t: "table", head, rows: rows.map((r) => r.map((c) => String(c ?? ""))), widths });
const facts = (rows) => table(null, rows, [0.3, 0.7]);

const progressOf = (row) => (row.finished ? `Finished ${date(row.s.submittedAt)}` : `Stopped: ${stoppedAt(row.furthest)}`);

// ---- one response, in the words and order of the exercise ----
export function responseBlocks(row, { review = true } = {}) {
  const out = [h1(row.name || "No name yet")];
  out.push(facts([
    ["Reference", row.ref], ["Started", date(row.started)], ["Progress", progressOf(row)], ["Role", ROLE_NAMES[row.role] || "–"],
    ["Event", row.event || "–"], ["Design (A/B)", DESIGN_NAMES[row.design]], ["Device", row.device || "–"], ["Minutes on screens", row.minutes || "–"],
  ]));
  if (review) {
    out.push(h3("Research team's review"));
    out.push(facts([["Review", statusLabel(row)], ["Tags", row.tags.join(", ") || "–"], ["Note", row.note || "–"], ...(row.warnings.length ? [["Warnings (hints only)", row.warnings.join(". ")]] : [])]));
  }
  const groups = readable(row.s);
  if (!groups.length) out.push(p("No answers yet.", true));
  for (const g of groups) {
    out.push(h2(g.stage));
    for (const topic of g.topics) {
      out.push(h3(topic.title));
      for (const item of topic.items) {
        if (item.q !== topic.title) out.push(label(item.q));   // no heading twice
        const list = Array.isArray(item.v) ? item.v : null;
        // the statements read best as a table: statement on the left, the answer beside it
        if (list && list.every((x) => x.includes("  →  "))) out.push(table(["Statement", "Answer"], list.map((x) => x.split("  →  ")), [0.74, 0.26]));
        else out.push(list ? bullets(list) : p(item.v));
      }
    }
  }
  return out;
}

export function responseDoc(row, options) {
  return { title: `Response ${row.ref}`, blocks: [...responseBlocks(row, options), p(`Made ${today()}. ${CARE}`, true)] };
}

// ---- several responses in full, each starting on its own page ----
export function responsesDoc(rows, { scope = "", review = true } = {}) {
  const list = [...rows].sort((a, b) => (a.started < b.started ? -1 : 1));
  const blocks = [title("Responses in full"), sub(`Futures of Learning · made ${today()}`), p(`${plural(list.length, "response")}${scope ? `. ${scope}.` : "."}`), p(CARE, true),
    h2("List of responses"), table(["Reference", "Name of their place", "Started", "Progress"], list.map((r) => [r.ref, r.name || "No name yet", date(r.started), r.finished ? "Finished" : `Stopped: ${stoppedAt(r.furthest)}`]), [0.15, 0.37, 0.22, 0.26])];
  for (const row of list) blocks.push({ t: "break" }, ...responseBlocks(row, { review }));
  return { title: "Responses in full", blocks };
}

// ---- what people wrote, grouped by question, for reading and coding. `items` come from metrics.words(), each with a ref ----
export function wordsDoc(items, { scope = "", withAi = false } = {}) {
  const groups = new Map();
  for (const w of items) { if (!groups.has(w.label)) groups.set(w.label, []); groups.get(w.label).push(w); }
  const blocks = [title("Written answers"), sub(`Futures of Learning · made ${today()}`), p(`${plural(items.length, "answer")}, grouped by question${scope ? `. ${scope}` : ""}. Each ends with the response's reference and the name of their place.`),
    p(withAi ? "Passages marked AI were written by the AI, or edited by the participant from what the AI wrote. They are not the participant's own words." : "AI-written descriptions are left out.", true), p(CARE, true)];
  for (const [name, list] of groups) blocks.push(h2(name), p(plural(list.length, "answer"), true), bullets(list.map((w) => `${w.ai ? "[AI] " : ""}${w.text}  (${w.ref}${w.name ? `, ${w.name}` : ""})`)));
  return { title: "Written answers", blocks };
}

// ---- the analysis as a report ----
export function reportDoc(sessions, { counts, unreviewed = 0 } = {}) {
  const o = M.overview(sessions);
  const blocks = [title("Summary report"), sub(`Futures of Learning · made ${today()}`), h2("What is counted"),
    p(`${plural(sessions.length, "included response")}.${counts ? ` Left out: ${counts.exclude} excluded, ${counts.test} marked as test, ${counts.bin} in the bin.` : ""}`)];
  if (unreviewed) blocks.push(p(`${unreviewed} of the included ${unreviewed === 1 ? "response has" : "responses have"} not been reviewed yet.`, true));
  blocks.push(p("Shares are of the people who answered that question. Where people could choose more than one option, shares add up to more than 100%.", true));
  if (!sessions.length) return { title: "Summary report", blocks: [...blocks, p("No response is included.")] };

  blocks.push(h2("Taking part"), table(["Measure", "Value"], [["Started", o.started], ["Agreed to take part", o.consented], ["Reached halfway", `${o.halfway} (${share(o.halfway, o.consented)} of those who agreed)`], ["Finished", `${o.submitted} (${o.completion}% of those who agreed)`], ["Median time of those who finished", `${o.medianMinutes} minutes`], ["Chose to add more detail", o.detail]], [0.55, 0.45]));
  const split = (heading, rows, names, of) => blocks.push(h3(heading), table([heading.replace("By ", "").replace(/^./, (c) => c.toUpperCase()), "Responses", "Share"], rows.map(([k, n]) => [names(k), n, share(n, of)]), [0.6, 0.2, 0.2]));
  split("By event", o.byEvent, (k) => (k === "(none)" ? "No event tag" : k), o.started);
  split("By role", o.byRole, (k) => ROLE_NAMES[k] || "Not said", o.consented);
  split("By device", o.byDevice, (k) => (k === "(none)" ? "Not known" : k.replace(/^./, (c) => c.toUpperCase())), o.started);

  const ab = M.designs(sessions);
  if (ab.recorded) blocks.push(h2("Designs A and B"), p(M.FAIRNESS(ab), true), table(["Design", "Started", "Given by chance", "Agreed", "Reached halfway", "Finished", "Median minutes"], ab.rows.map((r) => [DESIGN_NAMES[r.key], r.started, r.random, r.consented, r.halfway, `${r.finished} (${r.completion}%)`, r.minutes]), [0.22, 0.11, 0.14, 0.11, 0.14, 0.15, 0.13]));

  blocks.push(h2("Where people stopped"), table(["Screen", "Reached", "Share of started", "Stopped here"], o.funnel.map((f, i) => [`${f.id} ${SCREEN_NAMES[f.id] || ""}`, f.n, share(f.n, o.started), i < o.funnel.length - 1 ? f.n - o.funnel[i + 1].n : "–"]), [0.46, 0.16, 0.2, 0.18]));

  const options = (rows, n) => table(["Option", "People", "Share"], rows.map((r) => [r.label.replaceAll("{name}", "[Name]"), r.n, share(r.n, n)]), [0.68, 0.14, 0.18]);
  const own = (list) => { if (list.length) blocks.push(label("In their own words"), bullets(list)); };
  blocks.push(h2("Questions"));
  for (const q of M.questions(sessions)) {
    blocks.push(h3(q.q), p(`${q.n} answered · screen ${q.id}${CHOICE[q.id].kind === "single" ? "" : " · more than one choice possible"}`, true), options(q.rows, q.n));
    if (q.main) blocks.push(p(`Main choice: ${q.main.map(([c, n]) => `${c === "NONE" ? "No single one" : optLabel(q.id, c)} ${n}`).join("; ")}`, true));
    own(q.own);
  }
  for (const row of M.assessment(sessions)) { blocks.push(h3(`Assessment: ${row.title}`), p(`${row.n} answered · screen S19 · more than one choice possible`, true), options(row.rows, row.n)); own(row.own); }

  const tk = M.tokens(sessions), pr = M.practices(sessions), tn = M.tensions(sessions), bg = M.begins(sessions);
  blocks.push(h2("Activities"));
  blocks.push(h3("Where effort and resources go (S30)"), p(`${tk.n} placed 20 tokens. "Top for" counts the people who gave that jar the most.`, true), table(["Jar", "Average tokens", "Median", "Top for"], tk.rows.map((r) => [r.name, r.mean, r.median, r.top]), [0.46, 0.2, 0.16, 0.18]));
  blocks.push(h3("Familiar practices (S31)"), p(`${pr.n} took part.`, true), table(["Practice", "Keep", "Change", "Drop", "Blank"], pr.rows.map((r) => [r.label, r.K, r.C, r.D, r.blank]), [0.52, 0.12, 0.12, 0.12, 0.12]));
  if (pr.changes.length) blocks.push(label("How they would change them"), bullets(pr.changes.map((c) => `${c.practice}: ${c.how}`)));
  if (pr.own.length) blocks.push(label("Practices people added"), bullets(pr.own.map((c) => `${c.label}${c.v ? ` (${{ K: "keep", C: "change", D: "drop" }[c.v]})` : ""}${c.how ? `: ${c.how}` : ""}`)));
  blocks.push(h3("Tensions (S33)"), p(`${tn.n} chose at least one pair. The lean is the average position between the two sides.`, true), table(["Pair", "Chosen", "Average lean", "Moved the ball"], tn.rows.map((r) => [`${r.a} ↔ ${r.b}`, r.n, r.n ? M.leanWords(r.mean, r.a, r.b) : "–", r.moved]), [0.42, 0.12, 0.3, 0.16]));
  if (tn.own.length) blocks.push(label("Pairs people added"), bullets(tn.own.map((t) => `${t.pair} (position ${t.lean} of 100)`)));
  blocks.push(h3("How it begins (S35)"), p(`${bg.n} answered.`, true), table(["Who starts it", "People", "Share"], bg.who.map((r) => [r.label, r.n, share(r.n, bg.n)]), [0.68, 0.14, 0.18]), table(["Why it starts", "As main reason", "Chosen at all"], bg.why.map((r) => [r.label, r.main, r.n]), [0.64, 0.18, 0.18]));
  if (bg.turning.length) blocks.push(label("Turning points"), bullets(bg.turning));

  const st = M.statements(sessions);
  blocks.push(h2("Statements"), p("1 = Strongly disagree, 5 = Strongly agree. Each score is the mean of its six items, for people who answered all six.", true),
    table(["Scale", "Mean", "SD", "Complete"], [["EEA (items 1 to 6)", two(st.EEA.mean), two(st.EEA.sd), st.EEA.n], ["CIO (items 7 to 12)", two(st.CIO.mean), two(st.CIO.sd), st.CIO.n]], [0.46, 0.18, 0.18, 0.18]),
    table(["#", "Statement", "n", "Mean", "SD", "1", "2", "3", "4", "5"], st.rows.map((r, i) => [i + 1, r.text, r.n, two(r.mean), two(r.sd), ...r.dist]), [0.045, 0.485, 0.055, 0.07, 0.07, 0.055, 0.055, 0.055, 0.055, 0.055]));

  const pa = M.paradata(sessions);
  blocks.push(h2("How the exercise ran"), p(`Save failures: ${pa.saveFail} (${plural(pa.withFail, "participant")}). AI descriptions written: ${pa.aiDone}; failed: ${pa.aiFailed}; edited by the participant: ${pa.aiEdited}.`),
    table(["Screen", "Seen", "Median seconds", "Skips", "Validation taps", "Changes", "Went back"], pa.rows.filter((r) => r.seen).map((r) => [`${r.id} ${SCREEN_NAMES[r.id] || ""}`, r.seen, r.medianSec, r.skips, r.vtaps, r.changes, r.revisits]), [0.32, 0.09, 0.13, 0.1, 0.14, 0.11, 0.11]));
  blocks.push(p(CARE, true));
  return { title: "Summary report", blocks };
}

// ---- the column guide ----
export function guideDoc() {
  const all = codebook(), blocks = [title("Column guide"), sub(`Futures of Learning · made ${today()}`), p("What every column in the downloaded data means, and the values it can hold.")];
  for (const part of [...new Set(all.map((r) => r.part))]) blocks.push(h2(part), table(["Column", "Meaning", "Values"], all.filter((r) => r.part === part).map((r) => [r.column, r.meaning, r.values]), [0.24, 0.42, 0.34]));
  return { title: "Column guide", blocks };
}
