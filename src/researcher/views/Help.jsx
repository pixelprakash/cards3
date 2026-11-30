// The guide: how the portal works, in the researcher's words, and what every column in the downloads means.
import { useMemo, useState } from "react";
import { codebook } from "../codebook.js";
import { downloadCodebook } from "../exports.js";
import { guideDoc } from "../documents.js";
import { QUICK_MINUTES } from "../records.js";
import { DocButtons, PageHead } from "../ui.jsx";

export default function Help() {
  const all = useMemo(codebook, []);
  const [q, setQ] = useState("");
  const find = q.trim().toLowerCase();
  const shown = find ? all.filter((r) => [r.column, r.meaning, r.part, r.values].some((v) => v.toLowerCase().includes(find))) : all;
  const parts = [...new Set(shown.map((r) => r.part))];
  return (
    <>
      <PageHead title="Guide" sub="How to work with the responses, and what each column in the downloads means." />
      <div className="guide">
        <section className="card"><h3>Reviewing a response</h3>
          <dl className="terms">
            <div><dt>To review</dt><dd>Nobody has reviewed it yet. It is counted until someone decides otherwise (in downloads: review_status include, review_done 0).</dd></div>
            <div><dt>Included</dt><dd>Reviewed, and counted in the analysis pages and in downloads.</dd></div>
            <div><dt>Excluded</dt><dd>A real response you decided not to count. Say why in the note.</dd></div>
            <div><dt>Test</dt><dd>Your own trials and demonstrations.</dd></div>
            <div><dt>Bin</dt><dd>Left out everywhere. It can be restored. “Delete permanently” erases it from the database and cannot be undone.</dd></div>
          </dl>
          <p>After Include, Exclude, Test or Bin, “Undo” in the message puts things back. In an open response, ← and → step through the list, and Ctrl or ⌘ with Enter saves and moves on.</p>
          <p>Answers cannot be edited, by design: the data stays as the participant gave it. Your status, tags and note are stored beside it and appear in downloads as review_status, review_tags and review_note.</p>
        </section>
        <section className="card"><h3>Coding written answers</h3>
          <p>On S38 a participant may ask for a story about their place. The AI writes it from their answers, and they may edit, rewrite or remove it. It is not their own voice, and neither is a headline copied from its title (headline_source). The Words page and the documents leave both out unless you ask; in the data files the story is in AI_text and AI_edit_text, with the AI's list of added or missing details in AI_needs_review.</p>
          <h3>Warnings</h3>
          <p>Shown when a finished response took under {QUICK_MINUTES} minutes (the exercise is planned for 25 to 35), or gave the same answer to all 12 statements. They are hints for you to read the response. Nothing is excluded automatically, and your methods should say how you decided.</p>
          <h3>Names and references</h3>
          <p>The name is that of the participant’s imagined place, so two can be the same. Each response has its own reference (like R-4K7QZP). Check it, with the start time, before changing or deleting. Participants never see it.</p>
        </section>
        <section className="card"><h3>A request to delete someone’s data</h3>
          <p>A participant has no code, so you can only find a response by what they tell you (the name of their place, roughly when, which event). Agree with the ethics approval how to handle such a request. An email is stored apart, with no link to a response: delete it on the Emails page.</p>
          <h3>Keeping the data safe</h3>
          <p>Use a database plan with backups, download a full copy after each event, keep it where only the research team can open it, and try restoring a database backup once into a separate, empty database. The portal cannot load a downloaded copy back in.</p>
        </section>
      </div>

      <section className="card columns">
        <div className="columns-head"><h3>Column guide ({shown.length} of {all.length})</h3><span className="report-get"><DocButtons what="the column guide" make={() => ({ doc: guideDoc(), name: "column-guide" })} /><button type="button" className="btn small ghost" onClick={downloadCodebook}>CSV</button></span></div>
        <div className="toolbar"><label className="grow">Find a column<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="GOV_Q1, tokens, consent…" /></label></div>
        {parts.length === 0 && <p className="muted">No column matches.</p>}
        {parts.map((part) => (
          <details key={part} open={Boolean(find)}>
            <summary>{part}</summary>
            <dl className="cols">{shown.filter((r) => r.part === part).map((r) => <div key={r.column}><dt><code>{r.column}</code></dt><dd>{r.meaning}{r.values && <span className="muted"> — {r.values}</span>}</dd></div>)}</dl>
          </details>
        ))}
      </section>
    </>
  );
}
