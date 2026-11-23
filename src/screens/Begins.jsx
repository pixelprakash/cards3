import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { BEGINS } from "../content/screens.js";
import { fill } from "../state/model.js";
import { Cross, Heading, Stone } from "../components/ui.jsx";
import { ChipRow } from "./Assessment.jsx";

// S35: how it begins and grows. Who starts (required, up to 2), why (first tap = MAIN, then up to 2 ALSO), turning points (up to 3).
export default function Begins() {
  const { session, setA, track } = useSession();
  const a = { who: { sel: [], own: "" }, why: { sel: [], own: "" }, tp: [""], ...(session.a.S35 || {}) };
  const set = (patch) => { track("S35", { changes: 1 }); setA("S35", (c) => ({ ...a, ...(c || {}), ...patch })); };
  const T = BEGINS.turning;
  return (
    <Frame id="S35" band="dense">
      <section className="row-block">
        <Heading label="WHERE THE RIVER BEGINS">{fill(BEGINS.who.title, session)}</Heading>
        <p className="hint">{BEGINS.who.hint}</p>
        <ChipRow id="S35" rowKey="who" row={BEGINS.who} ans={a.who} onChange={(v) => set({ who: { ...a.who, ...v } })} />
      </section>
      <section className="row-block">
        <h2 className="h2">{fill(BEGINS.why.title, session)}</h2>
        <p className="hint">{BEGINS.why.hint}</p>
        <ChipRow id="S35" rowKey="why" row={BEGINS.why} ans={a.why} badge onChange={(v) => set({ why: { ...a.why, ...v } })} />
      </section>
      <section className="row-block">
        <p className="label">{T.label}</p>
        {a.tp.map((t, i) => (
          <div className="tp" key={i}>
            <label className="h2" htmlFor={`tp${i}`}>Turning point {i + 1}</label>
            <div className="area row">
              <textarea id={`tp${i}`} className="field" rows={2} value={t} placeholder={i === 0 ? T.example : ""} onChange={(e) => set({ tp: a.tp.map((x, j) => (j === i ? e.target.value : x)) })} />
              {a.tp.length > 1 && <button type="button" className="row-x" aria-label={`Remove turning point ${i + 1}`} onClick={() => set({ tp: a.tp.filter((_, j) => j !== i) })}><Cross size={14} /></button>}
            </div>
          </div>
        ))}
        {a.tp.length < T.max && <button type="button" className="stone chip-wide" onClick={() => set({ tp: [...a.tp, ""] })}><Stone /><span>Add turning point</span></button>}
      </section>
    </Frame>
  );
}
