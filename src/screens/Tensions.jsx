import { useState, useEffect, useRef } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { TENSIONS } from "../content/screens.js";
import { fill } from "../state/model.js";
import { AutoInput, Chip, Heading, Note, Stone, useReducedMotion } from "../components/ui.jsx";
import { useOrder } from "./Choice.jsx";
import Seesaw from "./Seesaw.jsx";

const MAXP = 2;
const norm = (t) => String(t).trim().toLowerCase().replace(/\s+/g, " ");

// S33: tensions to balance. Choose up to 2 pairs (shown with ↔), then set a seesaw for each.
export default function Tensions() {
  const { session, setA, track } = useSession();
  const a = { pairs: [], lean: {}, moved: {}, ownA: "", ownB: "", note: "", ...(session.a.S33 || {}) };
  const [msg, setMsg] = useState("");
  const [adding, setAdding] = useState(false);
  const [x, setX] = useState(""); const [y, setY] = useState("");
  const order = useOrder("S33", TENSIONS.map((t) => t.code), false);
  const by = Object.fromEntries(TENSIONS.map((t) => [t.code, t]));
  const set = (patch) => { track("S33", { changes: 1 }); setA("S33", { ...a, ...patch }); };
  const pairOf = (c) => (c === "OWN" ? { a: a.ownA, b: a.ownB } : by[c]);
  const limited = a.pairs.length >= MAXP;

  const tap = (c) => {
    if (a.pairs.includes(c)) { setMsg(""); set({ pairs: a.pairs.filter((p) => p !== c), ...(c === "OWN" ? { ownA: "", ownB: "" } : {}) }); return; }
    if (limited) { setMsg(`Up to ${MAXP}. Tap one to swap.`); return; }
    setMsg(""); set({ pairs: [...a.pairs, c], lean: { ...a.lean, [c]: a.lean[c] ?? 50 } });
  };
  const addOwn = () => {
    const A = x.trim().slice(0, 25), B = y.trim().slice(0, 25);
    if (!A || !B) return;
    if (norm(A) === norm(B)) { setMsg("The two sides need to be different."); return; }
    const dup = TENSIONS.find((t) => (norm(t.a) === norm(A) && norm(t.b) === norm(B)) || (norm(t.a) === norm(B) && norm(t.b) === norm(A)));
    if (dup) { setMsg(`That pair is already there: ${dup.a} ↔ ${dup.b}.`); return; }
    let pairs = a.pairs, m = "";
    if (pairs.length >= MAXP) { const d = pairs[0]; const p = pairOf(d); m = `Up to ${MAXP}. Your own pair replaced ${p.a} ↔ ${p.b}.`; pairs = pairs.slice(1); }
    setMsg(m); setAdding(false); setX(""); setY("");
    set({ pairs: [...pairs.filter((p) => p !== "OWN"), "OWN"], ownA: A, ownB: B, lean: { ...a.lean, OWN: 50 } });
  };
  const lean = (c, v) => set({ lean: { ...a.lean, [c]: v }, moved: { ...a.moved, [c]: true } });
  const reduce = useReducedMotion();
  const toLean = () => document.getElementById("lean")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  const count = useRef(a.pairs.length);
  useEffect(() => {
    if (a.pairs.length >= MAXP && count.current < MAXP) setTimeout(toLean, 250);
    count.current = a.pairs.length;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.pairs.length]);

  return (
    <Frame id="S33" band="dense" status={a.pairs.length ? <>{a.pairs.length} of {MAXP} chosen <button type="button" className="linklike inline" onClick={() => toLean()}>Set the lean ↓</button></> : ""}>
      <Heading>{fill("Which tensions does {name} have to balance?", session)}</Heading>
      <p className="hint">Choose up to 2. Then show which way it leans.</p>
      <div className="chips" role="group" aria-labelledby="q">
        {order.map((c) => <Chip key={c} name={c} selected={a.pairs.includes(c)} faded={limited && !a.pairs.includes(c)} onClick={() => tap(c)}>{by[c].a} ↔ {by[c].b}</Chip>)}
        {a.pairs.includes("OWN") && <Chip name="OWN" selected onClick={() => tap("OWN")} onRemove={() => tap("OWN")}>{a.ownA} ↔ {a.ownB}</Chip>}
        {!a.pairs.includes("OWN") && !adding && <button type="button" className="stone chip" onClick={() => setAdding(true)}><Stone /><span>Add your own</span></button>}
      </div>
      {adding && (
        <div className="own-pair">
          <AutoInput className="field" maxLength={25} value={x} onChange={(e) => setX(e.target.value)} aria-label="First side" />
          <span aria-hidden="true">↔</span>
          <input className="field" maxLength={25} value={y} onChange={(e) => setY(e.target.value)} aria-label="Second side" onKeyDown={(e) => { if (e.key === "Enter") addOwn(); }} />
          <button type="button" className="add-btn" onClick={addOwn}>Add</button>
          <button type="button" className="linklike" onClick={() => { setAdding(false); setX(""); setY(""); }}>Cancel</button>
        </div>
      )}
      <Note text={msg} />
      {a.pairs.length > 0 && (
        <>
          <p className="hint" id="lean">{fill("Move the ball towards the side {name} leans to.", session)}</p>
          {a.pairs.map((c) => { const p = pairOf(c); return (
            <div className="sw-card" key={c}><Seesaw a={p.a} b={p.b} lean={a.lean[c] ?? 50} onChange={(v) => lean(c, v)} /></div>
          ); })}
          <label className="h2" htmlFor="tnote">Say more</label>
          <textarea id="tnote" className="field" rows={3} value={a.note} placeholder="What makes these hard to balance?" onChange={(e) => set({ note: e.target.value })} />
        </>
      )}
    </Frame>
  );
}
