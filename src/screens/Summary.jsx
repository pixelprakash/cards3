import { useEffect, useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { displayName } from "../state/model.js";
import { answerList } from "../summary/facts.js";
import { useSummary } from "../summary/useSummary.js";
import { summaryText, swap } from "../summary/text.js";
import { AutoInput, Pencil } from "../components/ui.jsx";
import Loader from "../components/Loader.jsx";

// S38: Meet [Name]. The AI summary. The only place to change the name (one time), just before the postcard.
export default function Summary() {
  const { session, update, track } = useSession();
  const run = useSummary();
  const name = displayName(session);
  const ai = session.ai;
  const [editName, setEditName] = useState(false);
  const [editText, setEditText] = useState(false);
  const [val, setVal] = useState(name);
  useEffect(() => { run(); }, [run]);

  const text = summaryText(session);
  const canRename = !session.name.changed;
  const saveName = () => {
    const n = val.trim().replace(/\s+/g, " ");
    setEditName(false);
    if (n.length < 2 || n.length > 46 || n === name) return;
    track("S38", { changes: 1 });
    update((p) => ({ ...p, name: { ...p.name, final: n, changed: true }, ai: p.ai ? { ...p.ai, editText: swap(p.ai.editText, name, n) } : p.ai }));
  };
  const saveText = (t) => { track("S38", { changes: 1 }); update((p) => ({ ...p, ai: { ...p.ai, editText: t, edited: t.trim() !== summaryText({ ...p, ai: { ...p.ai, editText: "" } }).trim() } })); };

  return (
    <Frame id="S38" band="first" skippable={false} primary={`This is ${name}`}>
      <div className="meet-h">
        <h1 id="q" className="q" tabIndex={-1}>Meet {name}</h1>
        {canRename && <button type="button" className="round-btn sm" onClick={() => { setVal(name); setEditName(true); }} aria-label="Edit name"><Pencil size={16} /></button>}
      </div>
      <div className="summary" aria-live="polite" aria-busy={ai?.status === "pending"}>
        {editText ? (
          <textarea className="field serif-body" rows={12} value={text} onChange={(e) => saveText(e.target.value)} aria-label="Edit the text" />
        ) : ai?.status === "done" ? (
          text.split(/\n{2,}/).map((p, i) => <p key={i} className="story">{p}</p>)
        ) : ai?.status === "failed" ? (
          <>
            <p className="lead">Here is what you chose for {name}.</p>
            <dl className="choices">
              {answerList(session).map((l) => { const at = l.indexOf(": "); return <div key={l}><dt>{l.slice(0, at)}</dt><dd>{l.slice(at + 2)}</dd></div>; })}
            </dl>
            <p><button type="button" className="linklike" onClick={() => run(true)}>Try writing the description again</button></p>
          </>
        ) : (
          <>
            <Loader label={`Writing about ${name}…`} />
            <div className="skeleton" aria-hidden="true"><i /><i /><i /><i /></div>
          </>
        )}
      </div>
      <div className="editbox">
        {editName ? (
          <div className="edit-name">
            <label htmlFor="nn">Would you like to change the name of {name}?</label>
            <AutoInput id="nn" className="field serif" value={val} maxLength={46} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveName(); }} />
            <p className="muted small">You can change it one time. Then it is used on the postcard.</p>
            <div><button type="button" className="btn pill small solid" onClick={saveName}>Save name</button> <button type="button" className="linklike" onClick={() => setEditName(false)}>Cancel</button></div>
          </div>
        ) : (
          <>
            {canRename && <p>Would you like to change the name of {name}?</p>}
            <p className="links">
              {canRename && <button type="button" className="linklike" onClick={() => { setVal(name); setEditName(true); }}>Edit name</button>}
              {ai?.status === "done" && <button type="button" className="linklike" onClick={() => setEditText((v) => !v)}>{editText ? "Done editing" : "Edit text"}</button>}
            </p>
          </>
        )}
      </div>
    </Frame>
  );
}
