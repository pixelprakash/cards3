// One response, opened at the side: the research team's review (which can be changed) above the participant's answers
// (which cannot).
import { useEffect, useMemo, useState } from "react";
import { DESIGN_NAMES, ROLE_NAMES, STATUS, readable, stoppedAt } from "../records.js";
import { labelOf, reviewColumns, wide } from "../data.js";
import { responseDoc } from "../documents.js";
import { save } from "../exports.js";
import { DocButtons, Modal, when } from "../ui.jsx";

const tagList = (text) => [...new Set(text.split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 12);

function Review({ row, actions, onDirty, onNext }) {
  const [status, setStatus] = useState(row.status), [tags, setTags] = useState(row.tags.join(", ")), [note, setNote] = useState(row.note);
  const [busy, setBusy] = useState(false);
  const changed = status !== row.status || tagList(tags).join("|") !== row.tags.join("|") || note !== row.note;
  const dirty = !row.reviewed || changed;
  useEffect(() => { onDirty(changed); }, [changed]);
  const send = async (andNext) => {
    if (!dirty || busy) { if (andNext) onNext?.(); return; }
    setBusy(true);
    const ok = await actions.review(row, { status, tags: tagList(tags), note });
    setBusy(false);
    if (ok && andNext) { onDirty(false); onNext?.(); }
  };
  const submit = (e) => { e.preventDefault(); send(e.submitter?.dataset.next === "yes"); };
  const keys = (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(Boolean(onNext)); } };
  const revert = () => { setStatus(row.status); setTags(row.tags.join(", ")); setNote(row.note); };
  return (
    <form className="review" onSubmit={submit} onKeyDown={keys} aria-labelledby="review-h">
      <h3 id="review-h">Your review</h3>
      {!row.reviewed && <p className="muted small">Not reviewed yet. Analysis counts it until you decide otherwise.</p>}
      <fieldset><legend>Should analysis count it?</legend>
        <div className="choices-row">{["include", "exclude", "test"].map((k) => <label key={k} className={status === k ? "on" : ""}><input type="radio" name="status" checked={status === k} onChange={() => setStatus(k)} />{STATUS[k]}</label>)}</div>
      </fieldset>
      <label className="field"><span>Tags <span className="muted">(separate with commas)</span></span><input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="follow up, pilot" /></label>
      <label className="field">Note<textarea rows={3} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seen only by the research team" /></label>
      <div className="actions">
        {/* the first button is the one Enter presses */}
        {onNext && <button type="submit" className="btn" data-next="yes" disabled={!dirty || busy}>{busy ? "Saving…" : "Save and next"}</button>}
        <button type="submit" className={`btn${onNext ? " ghost" : ""}`} disabled={!dirty || busy}>{row.reviewed ? "Save review" : "Mark as reviewed"}</button>
        {changed && <button type="button" className="link" onClick={revert}>Undo changes</button>}
      </div>
    </form>
  );
}

export default function ResponseSheet({ row, actions, onClose, onClosed, onDirty, onPrev, onNext, position }) {
  const [codes, setCodes] = useState(false);
  const groups = useMemo(() => (row ? readable(row.s) : []), [row?.s]);
  // left and right arrow keys step through the list (not while typing, and not while a question is on top)
  useEffect(() => {
    if (!row) return;
    const key = (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.altKey || e.metaKey || e.ctrlKey || document.querySelectorAll("dialog[open]").length > 1) return; const move = e.key === "ArrowLeft" ? onPrev : e.key === "ArrowRight" ? onNext : null; if (move) { e.preventDefault(); move(); } };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  });
  const raw = () => save(new Blob([JSON.stringify({ ...row.s, review: reviewColumns(row.s, row.reviewed ? { [row.id]: row } : {}) }, null, 2)], { type: "application/json" }), `${row.ref}.json`);
  return (
    <Modal open={Boolean(row)} onClose={onClose} label={row ? `Response ${row.ref}` : "Response"} className="drawer">
      {row && (
        <div className="sheet-in">
          <div className="sheet-bar">
            <div className="stepper">{position && (<><button type="button" className="btn small ghost" disabled={!onPrev} onClick={onPrev || undefined} aria-label="Previous response">←</button><span>{position}</span><button type="button" className="btn small ghost" disabled={!onNext} onClick={onNext || undefined} aria-label="Next response">→</button></>)}</div>
            <div className="sheet-get"><DocButtons what={`response ${row.ref}`} make={() => ({ doc: responseDoc(row), name: row.ref })} /></div>
            <button type="button" className="btn small ghost close" onClick={onClose}>Close</button>
          </div>
          {/* keyed by response: the next one starts at its top, with its own review form */}
          <div className="sheet-body" key={row.id}>
            <h2>{row.name || "No name yet"}</h2>
            <p className="meta"><span className="ref">{row.ref}</span>{row.same > 0 && <span className="flag">{row.same} other {row.same === 1 ? "response has" : "responses have"} this name: check the reference and time</span>}</p>
            {row.warnings.length > 0 && <div className="warn-box"><p><b>Worth a second look:</b> {row.warnings.join(". ")}.</p><p className="small">This is only a hint. Read the answers, then decide.</p></div>}
            <dl className="facts">
              <div><dt>Started</dt><dd>{when(row.started)}</dd></div>
              <div><dt>Progress</dt><dd>{row.finished ? `Finished ${when(row.s.submittedAt)}` : `Stopped: ${stoppedAt(row.furthest)}`}</dd></div>
              <div><dt>Role</dt><dd>{ROLE_NAMES[row.role] || "–"}</dd></div>
              <div><dt>Event</dt><dd>{row.event || "–"}</dd></div>
              <div><dt>Design (A/B)</dt><dd>{DESIGN_NAMES[row.design]}</dd></div>
              <div><dt>Device</dt><dd>{row.device || "–"}</dd></div>
              <div><dt>Minutes on screens</dt><dd>{row.minutes || "–"}</dd></div>
            </dl>

            {row.status === "bin"
              ? <div className="binned"><p><b>This response is in the bin.</b> Analysis and downloads leave it out.</p></div>
              : <Review row={row} actions={actions} onDirty={onDirty} onNext={onNext} />}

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
              <button type="button" className="btn ghost" onClick={raw}>Raw data (JSON)</button>
              {row.status === "bin" ? (<>
                <button type="button" className="btn" onClick={() => actions.restore([row])}>Restore</button>
                <button type="button" className="btn danger" onClick={() => actions.purge([row], onClosed)}>Delete permanently…</button>
              </>) : <button type="button" className="btn danger" onClick={() => actions.bin([row], onClosed)}>Move to bin…</button>}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
