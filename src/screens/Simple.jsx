import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { FIRST_PRACTICE, MORE, REFLECTION, YESNO } from "../content/screens.js";
import { fill } from "../state/model.js";
import { topicOf } from "../flow/flow.js";
import { Heading } from "../components/ui.jsx";

// A free-text question. The example is grey placeholder text that goes away when the person types.
function Text({ id, band, q, hint, placeholder, rows = 4 }) {
  const { session, setA, track } = useSession();
  const text = session.a[id]?.text || "";
  return (
    <Frame id={id} band={band}>
      <Heading label={topicOf(id)?.label}>{fill(q, session)}</Heading>
      <p className="hint">{hint}</p>
      <textarea className="field" rows={rows} value={text} placeholder={placeholder} aria-labelledby="q"
        onChange={(e) => { track(id, { changes: 1 }); setA(id, { text: e.target.value }); }} />
    </Frame>
  );
}
export const More = () => <Text id="S29" band="first" q={MORE.q} hint={MORE.hint} placeholder={MORE.placeholder} />;
export const FirstPractice = () => <Text id="S32" band="first" q={FIRST_PRACTICE.q} hint={FIRST_PRACTICE.hint} placeholder={FIRST_PRACTICE.placeholder} />;

// S07: Yes or No. The text box appears after Yes.
export function YesNoScreen() {
  const { session, setA, track } = useSession();
  const a = session.a.S07 || { yn: "", text: "" };
  const set = (patch) => { track("S07", { changes: 1 }); setA("S07", { ...a, ...patch }); };
  return (
    <Frame id="S07" band="follow">
      <Heading label="GOVERNANCE">{fill(YESNO.q, session)}</Heading>
      <div className="yn" role="radiogroup" aria-labelledby="q">
        {[["Y", "Yes"], ["N", "No"]].map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={a.yn === v} className={`btn pill${a.yn === v ? " solid" : " ghost"}`} onClick={() => set({ yn: a.yn === v ? "" : v })}>{l}</button>
        ))}
      </div>
      {a.yn === "Y" && (
        <div className="reveal">
          <label className="h2" htmlFor="s07t">{YESNO.follow}</label>
          <textarea id="s07t" className="field" rows={4} value={a.text} placeholder={YESNO.placeholder} onChange={(e) => set({ text: e.target.value })} />
        </div>
      )}
    </Frame>
  );
}

// S39: two reflection questions
export function Reflection() {
  const { session, setA, track } = useSession();
  const a = session.a.S39 || { pos: "", diff: "" };
  const set = (patch) => { track("S39", { changes: 1 }); setA("S39", { ...a, ...patch }); };
  return (
    <Frame id="S39" band="first">
      <Heading label="REFLECTION">Looking back on your re/imagining</Heading>
      <p className="hint">{REFLECTION.hint}</p>
      <div className="qpair">
        <label className="h2" htmlFor="rp">{REFLECTION.q1}</label>
        <textarea id="rp" className="field" rows={4} value={a.pos} onChange={(e) => set({ pos: e.target.value })} />
        <label className="h2" htmlFor="rd">{REFLECTION.q2}</label>
        <textarea id="rd" className="field" rows={4} value={a.diff} onChange={(e) => set({ diff: e.target.value })} />
      </div>
    </Frame>
  );
}
