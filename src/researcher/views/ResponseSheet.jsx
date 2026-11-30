// One response, opened at the side: the research team's review (which can be changed) above the participant's answers
// (which cannot).
import { useEffect, useMemo, useState } from "react";
import { ROLE_NAMES, STATUS, readable, stoppedAt } from "../records.js";
import { labelOf, reviewColumns, wide } from "../data.js";
import { save } from "../exports.js";
import { Modal, when } from "../ui.jsx";

const tagList = (text) => [...new Set(text.split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 12);

function Review({ row, actions, onDirty }) {
  const [status, setStatus] = useState(row.status), [tags, setTags] = useState(row.tags.join(", ")), [note, setNote] = useState(row.note);
  const [busy, setBusy] = useState(false);
  const dirty = !row.reviewed || status !== row.status || tagList(tags).join("|") !== row.tags.join("|") || note !== row.note;
  const changed = status !== row.status || tagList(tags).join("|") !== row.tags.join("|") || note !== row.note;
  useEffect(() => { onDirty(changed); }, [changed]);
  const submit = async (e) => { e.preventDefault(); setBusy(true); await actions.review(row, { status, tags: tagList(tags), note }); setBusy(false); };
  const revert = () => { setStatus(row.status); setTags(row.tags.join(", ")); setNote(row.note); };
  return (
    <form className="review" onSubmit={submit} aria-labelledby="review-h">
      <h3 id="review-h">Your review</h3>
      <fieldset><legend>Should analysis count it?</legend>
        <div className="choices-row">{["include", "exclude", "test"].map((k) => <label key={k} className={status === k ? "on" : ""}><input type="radio" name="status" checked={status === k} onChange={() => setStatus(k)} />{STATUS[k]}</label>)}</div>
      </fieldset>
      <label className="field"><span>Tags <span className="muted">(separate with commas)</span></span><input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="follow up, pilot" /></label>
      <label className="field">Note<textarea rows={3} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seen only by the research team" /></label>
      <div className="actions">
        <button type="submit" className="btn" disabled={!dirty || busy}>{busy ? "Saving…" : row.reviewed ? "Save review" : "Mark as reviewed"}</button>
        {changed && <button type="button" className="link" onClick={revert}>Undo changes</button>}
      </div>
    </form>
  );
}

export default function ResponseSheet({ row, actions, onClose, onPrev, onNext, position }) {
  const [codes, setCodes] = useState(false);
  const [dirty, setDirty] = useState(false);
  const groups = useMemo(() => (row ? readable(row.s) : []), [row?.s]);
  // leaving a half-written note is easy to do by accident
  const leave = (go) => { if (!dirty || confirm("Your changes to this review are not saved. Leave them?")) { setDirty(false); go(); } };
  // left and right arrow keys step through the list (not while typing)
  useEffect(() => {
    if (!row) return;
    const key = (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.altKey || e.metaKey || e.ctrlKey) return; const go = e.key === "ArrowLeft" ? onPrev : e.key === "ArrowRight" ? onNext : null; if (go) { e.preventDefault(); leave(go); } };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  });
  const file = () => save(new Blob([JSON.stringify({ ...row.s, review: reviewColumns(row.s, { [row.id]: row }) }, null, 2)], { type: "application/json" }), `${row.ref}.json`);
  return (
    <Modal open={Boolean(row)} onClose={() => leave(onClose)} label={row ? `Response ${row.ref}` : "Response"} className="side">
      {row && (
        <div className="sheet-in">
          <div className="sheet-bar">
            <div className="stepper"><button type="button" className="btn small ghost" disabled={!onPrev} onClick={() => leave(onPrev)} aria-label="Previous response">←</button><span>{position}</span><button type="button" className="btn small ghost" disabled={!onNext} onClick={() => leave(onNext)} aria-label="Next response">→</button></div>
            <button type="button" className="btn small ghost" onClick={() => leave(onClose)}>Close</button>
          </div>
          <div className="sheet-body">
            <h2>{row.name || "No name yet"}</h2>
            <p className="meta"><span className="ref">{row.ref}</span>{row.same > 0 && <span className="flag">same name as {row.same} other{row.same === 1 ? "" : "s"}: check the reference and time</span>}</p>
            {row.warnings.length > 0 && <div className="warn-box"><p><b>Worth a second look:</b> {row.warnings.join(". ")}.</p><p className="small">This is only a hint. Read the answers, then decide.</p></div>}
            <dl className="facts">
              <div><dt>Started</dt><dd>{when(row.started)}</dd></div>
              <div><dt>Progress</dt><dd>{row.finished ? `Finished ${when(row.s.submittedAt)}` : `Stopped: ${stoppedAt(row.furthest)}`}</dd></div>
              <div><dt>Role</dt><dd>{ROLE_NAMES[row.role] || "–"}</dd></div>
              <div><dt>Event</dt><dd>{row.event || "–"}</dd></div>
              <div><dt>Device</dt><dd>{row.device || "–"}</dd></div>
              <div><dt>Minutes on screens</dt><dd>{row.minutes || "–"}</dd></div>
            </dl>

            {row.status === "bin"
              ? <div className="binned"><p><b>This response is in the bin.</b> Analysis and downloads leave it out.</p></div>
              : <Review key={row.id} row={row} actions={actions} onDirty={setDirty} />}

            <div className="answers-head"><h3>Their answers</h3><label className="switch"><input type="checkbox" checked={codes} onChange={(e) => setCodes(e.target.checked)} />Show data codes</label></div>
            {codes ? (
              <dl className="codes">{Object.entries(wide(row.s)).filter(([, v]) => v !== "").map(([k, v]) => <div key={k}><dt>{k}{labelOf(k) !== k ? <span> · {labelOf(k)}</span> : null}</dt><dd>{String(v)}</dd></div>)}</dl>
            ) : groups.length === 0 ? <p className="muted">No answers yet.</p> : groups.map((g) => (
              <section key={g.stage} className="stage"><h4>{g.stage}</h4>
                {g.topics.map((tp) => (
                  <div key={tp.title} className="topic"><h5>{tp.title}</h5>
                    {tp.items.map((it, i) => <div key={i} className="qa"><p className="q">{it.q}</p>{Array.isArray(it.v) ? <ul>{it.v.map((x, k) => <li key={k}>{x}</li>)}</ul> : <p className="a">{it.v}</p>}</div>)}
                  </div>
                ))}
              </section>
            ))}

            <div className="sheet-actions">
              <button type="button" className="btn ghost" onClick={file}>Download this response</button>
              {row.status === "bin" ? (<>
                <button type="button" className="btn" onClick={() => actions.restore([row])}>Restore</button>
                <button type="button" className="btn danger" onClick={() => actions.purge([row], onClose)}>Delete permanently…</button>
              </>) : <button type="button" className="btn danger" onClick={() => actions.bin([row], () => { setDirty(false); onClose(); })}>Move to bin…</button>}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
