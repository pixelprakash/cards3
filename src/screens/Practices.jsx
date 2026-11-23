import { useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { PRACTICES } from "../content/screens.js";
import { fill } from "../state/model.js";
import { Heading, Note, StoneAdd, Tick, Cross } from "../components/ui.jsx";

const OPTS = [["K", "Keep"], ["C", "Change"], ["D", "Drop"]];

function Row({ n, label, v, how, onV, onHow, onRemove }) {
  return (
    <li className={`prow${v === "D" ? " dropped" : ""}`}>
      <p className="pname-l"><span className="num">{n}.</span> <span className="pl">{label}</span>{v === "K" && <Tick size={15} strokeWidth={3} className="keep-tick" />}
        {onRemove && <button type="button" className="row-x" onClick={onRemove} aria-label={`Remove ${label}`}><Cross size={14} /></button>}</p>
      <div className="seg3" role="radiogroup" aria-label={label}>
        {OPTS.map(([c, t]) => <button key={c} type="button" role="radio" aria-checked={v === c} className={`s3 ${c}${v === c ? " on" : ""}`} onClick={() => onV(v === c ? "" : c)}>{t}</button>)}
      </div>
      {v === "C" && <input className="field how" maxLength={80} value={how || ""} placeholder="How does it change?" aria-label={`How does ${label} change?`} onChange={(e) => onHow(e.target.value)} />}
    </li>
  );
}

// S31: familiar practices. Keep, Change or Drop for each row. Rows can be left blank. Fixed order (not shuffled).
export default function Practices() {
  const { session, setA, track } = useSession();
  const a = { v: {}, how: {}, own: "", ownV: "", ownHow: "", ...(session.a.S31 || {}) };
  const [msg, setMsg] = useState("");
  const set = (patch) => { track("S31", { changes: 1 }); setA("S31", { ...a, ...patch }); };
  const rows = PRACTICES.length + (a.own ? 1 : 0);
  const answered = PRACTICES.filter((p) => a.v[p.code]).length + (a.own && a.ownV ? 1 : 0);
  const add = (t) => {
    if (PRACTICES.some((p) => p.label.toLowerCase() === t.toLowerCase())) { setMsg("That practice is already listed."); return false; }
    setMsg(""); set({ own: t.slice(0, 50) }); return true;
  };
  return (
    <Frame id="S31" band="dense">
      <Heading label="FAMILIAR PRACTICES">{fill("Which familiar practices would {name} keep, change or drop?", session)}</Heading>
      <p className="hint">Choose one for each. Skip any you’re not sure about.</p>
      <p className="muted counter" role="status">{answered} of {rows} answered</p>
      <ol className="plist">
        {PRACTICES.map((p, i) => (
          <Row key={p.code} n={i + 1} label={p.label} v={a.v[p.code] || ""} how={a.how[p.code]}
            onV={(v) => set({ v: { ...a.v, [p.code]: v } })} onHow={(t) => set({ how: { ...a.how, [p.code]: t } })} />
        ))}
        {a.own && <Row n={PRACTICES.length + 1} label={a.own} v={a.ownV} how={a.ownHow} onV={(v) => set({ ownV: v })} onHow={(t) => set({ ownHow: t })} onRemove={() => set({ own: "", ownV: "", ownHow: "" })} />}
      </ol>
      {!a.own && <StoneAdd variant="chip" label="Add a practice" onAdd={add} />}
      <Note text={msg} />
    </Frame>
  );
}
