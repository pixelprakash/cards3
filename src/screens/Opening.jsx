import Frame, { useFrame } from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { OPENING } from "../content/screens.js";
import { fill } from "../state/model.js";
import { qClass } from "../components/ui.jsx";
import { addSeen, SparkCard, SparkButton, useSpark } from "./Spark.jsx";

// S04: opening question. Free text, at least 3 words. A starter chip puts its words at the start of the box.
export default function Opening() {
  const { session, setA, track } = useSession();
  const a = session.a.S04 || { text: "", chip: "", sparks: 0 };
  const spark = useSpark("S04", a.seen, (n) => setA("S04", (c) => ({ ...(c || a), sparks: ((c || a).sparks || 0) + 1, seen: addSeen((c || a).seen, n) })));
  const set = (text) => { track("S04", { changes: 1 }); setA("S04", (c) => ({ ...(c || a), text })); };
  const chip = (c) => {
    const words = c.replace(/\.\.\.$/, "");
    setA("S04", (cur) => { const x = cur || a; const t = x.text.trim(); return { ...x, chip: c, text: t ? `${words} ${t}` : `${words} ` }; });
  };
  return (
    <Frame id="S04" band="first">
      <h1 id="q" className={qClass(fill(OPENING.q, session))} tabIndex={-1}>{fill(OPENING.q, session)}</h1>
      <SparkCard spark={spark} />
      <div className="area">
        <OpeningBox value={a.text} onChange={set} />
        <SparkButton onClick={spark.show} />
      </div>
      <div className="chips tight">{OPENING.chips.map((c) => <button key={c} type="button" className="chip" onClick={() => chip(c)}>{c}</button>)}</div>
    </Frame>
  );
}

function OpeningBox({ value, onChange }) {
  const { hint } = useFrame();
  return <textarea className="field" rows={5} value={value} placeholder={OPENING.placeholder} aria-labelledby="q" aria-invalid={hint ? true : undefined} aria-describedby={hint ? "hintline" : undefined} onChange={(e) => onChange(e.target.value)} />;
}
