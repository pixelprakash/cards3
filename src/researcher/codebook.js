// The column guide: what every column in the downloads means and which values it can hold. Built from the same content
// the study is built from, so it cannot drift from the screens. The columns are those of the exports (data.js).
import { ASSESSMENT, BEGINS, CHOICE, JARS, PRACTICES, SCALE, STATEMENTS, TENSIONS } from "../content/screens.js";
import { SPARK_SETS } from "../content/sparks.js";

const q = (t) => String(t).replaceAll("{name}", "[Name]");
const list = (options) => options.map((o) => `${o.code} = ${q(o.label)}`).join("; ");
const YES = "1 = chosen, 0 = not chosen";

export function codebook() {
  const rows = [];
  const add = (part, column, meaning, values = "") => rows.push({ part, column, meaning, values });
  const R = "About the response", P = "How they used it", REV = "Research team's review";

  add(R, "session_id", "Hidden id of the response. Links the files to each other"); add(REV, "reference", "Short reference shown in this portal");
  add(REV, "review_done", "Someone in the team has reviewed it. If not, it still counts as include", "1 or 0"); add(REV, "review_status", "The team's decision", "include; exclude; test; bin"); add(REV, "review_tags", "The team's tags"); add(REV, "review_note", "The team's note");
  add(R, "event", "Tag from the link (?e=)"); add(R, "device", "Device at the latest screen", "phone; tablet; desktop"); add(R, "screen_size", "Width x height in pixels"); add(R, "devices", "Each different device or orientation seen, at any screen change"); add(R, "devices_seen", "How many of them");
  add(R, "started", "Start time (UTC)"); add(R, "last_saved", "Last change (UTC)"); add(R, "submitted", "When they finished (UTC). Empty if not finished"); add(R, "furthest", "Furthest screen reached", "S01 to S42");
  add(R, "design_version", "A/B comparison: the design the response began in. Empty for responses from before the comparison", "A = light, the earlier design; B = the new design");
  add(R, "design_assigned", "How they came to that design. Only random ones make a fair A/B comparison", "random; link; switch; default; fixed");
  add(R, "designs_seen", "Every design the response was seen in, in order"); add(R, "design_mixed", "Seen in both designs: leave out of a comparison", "1 or 0"); add(R, "opening_picture", "For design B, which opening picture", "1 to 4; 0 for design A");
  add(R, "consent", "Agreed to take part", "1 or 0"); add(R, "consent_time", "When they agreed (UTC)"); add(R, "role", "Which describes you best", "STU = Student; FAC = Faculty or researcher; ADM = Administrator; POL = Policymaker; OTH = Other");
  add(R, "name_first", "First working name of the imagined place"); add(R, "name_final", "Name at the end"); add(R, "name_changed", "Changed on S38", "1 or 0"); add(R, "name_is_example", "Same as the grey example text", "1 or 0"); add(R, "instrument", "Instrument version"); add(R, "prompt_version", "AI prompt version");

  add("S04 Opening", "opening_text", "Opening question, own words"); add("S04 Opening", "starter_chip_used", "Sentence starter tapped"); add("S04 Opening", "sparks_viewed", "Taps on Need a spark");
  for (const [id, cfg] of Object.entries(CHOICE)) {
    const part = `${id} ${q(cfg.q)}`;
    if (cfg.kind === "single") { add(part, cfg.col, q(cfg.q), `${list(cfg.options)}; OWN = own option`); add(part, `${cfg.col}_OWN`, "Words of their own option"); }
    else {
      for (const o of cfg.options) add(part, `${cfg.prefix}_${o.code}`, q(o.label), YES);
      add(part, `${cfg.prefix}_OWN`, "Own option chosen", YES);
      if (cfg.kind === "main") add(part, `${cfg.prefix}_MAIN`, "The main one (first tapped)", "an option code, or NONE");
    }
    add(part, `${cfg.prefix || cfg.col}_OWN_text`, "Words of their own option (only if someone added one)");
    add(part, `order_${id}`, "Order in which the options were shown to this person");
  }
  add("S07 Decisions", "GOV_Q2", "Do different kinds of decisions use different processes?", "Y or N"); add("S07 Decisions", "GOV_Q2_text", "Which decisions use another process, and who takes part");
  for (let i = 1; i <= 3; i++) add("S14 A learning moment", `MOM_WHAT_${i}`, `Idea ${i}: exploring, practising or creating`);
  for (let i = 1; i <= 5; i++) add("S14 A learning moment", `MOM_STEP_${i}`, `Step ${i}, in the final order (asked up to version v3.0 only)`);
  add("S14 A learning moment", "MOM_WHO_prefill", "Filled in from earlier answers"); add("S14 A learning moment", "MOM_WHO_final", "Who or what takes part, at the end"); add("S14 A learning moment", "MOM_OUTCOME", "What people make, understand or change"); add("S14 A learning moment", "MOM_OUTCOME_chips", "Starter chips used"); add("S14 A learning moment", "MOM_sparks", "Taps on Need a spark");
  add("S17 Halfway", "path_choice", "Add more detail, or continue", "DETAIL or CONTINUE");
  for (const row of ASSESSMENT.rows) { for (const o of row.options) add("S19 Assessment", `${row.col}_${o.code}`, q(o.label), YES); add("S19 Assessment", `${row.col}_OWN`, "Own option, in their words"); add("S19 Assessment", `order_S19_${row.id}`, "Order shown"); }
  add("S29 Anything else", "MORE_text", "Own words");
  for (const j of JARS) add("S30 Effort and resources", `TOK_${j.code}`, `Tokens in ${j.name}`, "0 to 10; the six add up to 20");
  for (const x of PRACTICES) { add("S31 Familiar practices", `PRA_${x.code}`, x.label, "K = keep; C = change; D = drop; empty = left blank"); add("S31 Familiar practices", `PRA_${x.code}_how`, `How ${x.label.toLowerCase()} changes`); }
  add("S31 Familiar practices", "PRA_OWN", "A practice they added"); add("S31 Familiar practices", "PRA_OWN_v", "Keep, change or drop for it", "K; C; D"); add("S31 Familiar practices", "PRA_OWN_how", "How it changes");
  add("S32 First practice", "ONE_text", "Own words");
  for (const x of [...TENSIONS, { code: "OWN", a: "their own left side", b: "their own right side" }]) {
    add("S33 Tensions", `TRD_${x.code}`, `${x.a} ↔ ${x.b}: chosen`, YES); add("S33 Tensions", `TRD_${x.code}_lean`, "Which way it leans", `0 = ${x.a}; 50 = balanced; 100 = ${x.b}`); add("S33 Tensions", `TRD_${x.code}_moved`, "The ball was touched", "1 or 0");
  }
  add("S33 Tensions", "TRD_OWN_pair", "The pair they wrote"); add("S33 Tensions", "TRD_note", "Why the tensions are hard");
  for (const o of BEGINS.who.options) add("S35 How it begins", `WHO_${o.code}`, `Who starts it: ${o.label}`, YES);
  add("S35 How it begins", "WHO_OWN", "Their own answer"); add("S35 How it begins", "WHY_MAIN", "Main reason it starts", `${list(BEGINS.why.options)}; OWN = own option`);
  for (const o of BEGINS.why.options) add("S35 How it begins", `WHY_${o.code}`, `Reason: ${o.label}`, YES);
  add("S35 How it begins", "WHY_OWN", "Their own reason"); for (let i = 1; i <= 3; i++) add("S35 How it begins", `TP_${i}`, `Turning point ${i}`);
  STATEMENTS.forEach((st, i) => add("S36 and S37 Statements", st.code, `${i + 1}. ${st.text}`, SCALE.map((l, k) => `${k + 1} = ${l}`).join("; ")));
  add("S36 and S37 Statements", "IDEA_EEA", "EEA score: mean of items 1 to 6", "1 to 5; empty unless all six are answered"); add("S36 and S37 Statements", "IDEA_CIO", "CIO score: mean of items 7 to 12", "1 to 5; empty unless all six are answered");
  const STORY = "S38 Story (written by AI)";
  add(STORY, "AI_status", "Whether a story was written", "done; failed; pending; cancelled (the participant stopped waiting); empty if never asked for"); add(STORY, "AI_title", "Story title, written by the AI"); add(STORY, "AI_text", "Story text, written by the AI"); add(STORY, "AI_edit_text", "The participant's edited text"); add(STORY, "AI_edited", "Edited", "1 or 0"); add(STORY, "AI_model", "Model that wrote it"); add(STORY, "AI_prompt_version", "Prompt version", "F1 = the research team's design-fiction prompt");
  add(STORY, "AI_choices_shown", "The survey choices the AI says the story uses"); add(STORY, "AI_needs_review", "Details the AI says it added, or answers it says were missing");
  add(STORY, "story_choice", "What they did with it", "story = kept; removed = made, then set aside; summary only = never kept one; empty if they did not reach it"); add(STORY, "story_include_reflection", "Allowed the story to quote words they typed", "1 or 0"); add(STORY, "story_versions", "How many versions were written");
  add(STORY, "story_reflects_choices", "Answer to “Does this story reflect your choices?”", "yes; edit; remove; empty"); add(STORY, "story_details_removed", "The version kept was rewritten to remove added details", "1 or 0");
  add("S39 Looking back", "REF_POS", "Interesting or enjoyable"); add("S39 Looking back", "REF_DIFF", "Difficult or clashing");
  add("S40 Postcard", "HEADLINE_text", "Headline as typed"); add("S40 Postcard", "HEADLINE_used", "Headline on the postcard"); add("S40 Postcard", "HEADLINE_fallback", "Filled in because it was skipped", "1 or 0"); add("S40 Postcard", "headline_source", "Where the headline came from. Only “participant” is the participant's own wording", "participant; story title; story title, changed; skipped: story title; skipped: name of the place");
  for (const k of ["PLACE", "PEOPLE", "GOV", "JAR", "SEED"]) add("S40 Postcard", `PC_${k}`, `Postcard picture: ${k.toLowerCase()}`);
  add("S42 Ending", "invite_tapped", "Tapped invite", "1 or 0"); add("S42 Ending", "download_format", "Postcard downloaded as", "png; pdf; empty"); add("S42 Ending", "email_left", "Left an email (the address itself is kept apart)", "1 or 0");
  for (const key of Object.keys(SPARK_SETS)) add("Spark prompts", `${key}_sparks_seen`, "Numbers of the prompts seen, in the order shown", `1 to ${SPARK_SETS[key].prompts.length}`);
  add("Spark prompts", "spark_set", "Version of the prompt documents");
  add(P, "topic_jumps", "Jumps made from the topic list or picture panel"); add(P, "topic_jump_list", "Each jump, from > to"); add(P, "resume_events", "Times they came back to an unfinished session");
  add(P, "t_S06", "Seconds on a screen (one column for each screen: t_S01, t_S02 …)"); add(P, "visits_S06", "Visits to a screen (visits_…)"); add(P, "skips_S06", "Skips (skips_…)"); add(P, "vtaps_S06", "Taps on Next without a required answer (vtaps_…)"); add(P, "changes_S06", "Changes made (changes_…)");
  add(P, "total_seconds", "Seconds on all screens"); add(P, "total_skips", "All skips"); add(P, "total_validation_taps", "All validation taps"); add(P, "total_changes", "All changes"); add(P, "save_failures", "Times saving failed");
  return rows;
}

// is this export column described? (the per-screen paradata columns are described once, by the S06 examples)
export const describes = (rows) => { const known = new Set(rows.map((r) => r.column)); return (column) => known.has(column) || known.has(column.replace(/^(t|visits|skips|vtaps|changes)_S\d\d$/, "$1_S06")); };
