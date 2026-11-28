import { useNavigate } from "../router.jsx";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { CHOICE, HALFWAY, SENTENCES } from "../content/screens.js";
import { fill } from "../state/model.js";
import { Tick } from "../components/ui.jsx";
import World from "../components/World.jsx";
import { landmarks } from "../flow/flow.js";
import { useWide } from "../hooks.js";

const own = (a) => a?.own || "";
const low = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);   // an own answer in the middle of a sentence
// Three summary lines from the answers so far. Rule-based, no AI (spec S17).
export function summaryLines(s) {
  const a = s.a, lines = [];
  const g = a.S06; if (g?.sel[0]) lines.push(g.sel[0] === "OWN" ? `${own(g)} makes most decisions.` : SENTENCES.GOV_Q1[g.sel[0]]);
  const m = a.S08, m2 = a.S09;
  if (m?.sel[0]) {
    let t = m.sel[0] === "OWN" ? `${own(m)} can join.` : SENTENCES.MEM_Q1[m.sel[0]];
    const how = (m2?.sel || []).map((c) => (c === "OWN" ? low(own(m2)) : SENTENCES.MEM_Q2[c])).filter(Boolean);
    if (how.length) t += ` People take part ${how.join(" and ")}.`;
    lines.push(t);
  }
  const o = a.S13, p = a.S15;
  const org = (o?.sel || []).map((c) => (c === "OWN" ? low(own(o)) : SENTENCES.ORG[c])).filter(Boolean)[0];
  const place = p?.sel?.[0] ? (p.sel[0] === "OWN" ? low(own(p)) : SENTENCES.PLC[p.sel[0]]) : "";
  if (org || place) lines.push(`Learning happens ${[org, place && `mostly ${place}`].filter(Boolean).join(", ")}.`);
  return lines;
}

// S17: Halfway. Shape complete. The only screen with the time left.
export default function Halfway() {
  const { session, setA, reach, flush } = useSession();
  const navigate = useNavigate();
  const wide = useWide();
  const detail = () => { setA("S17", { path: "DETAIL" }); reach("S18"); flush(); navigate("/s/S18", { state: { fwd: true } }); };
  const lines = summaryLines(session);
  return (
    <Frame id="S17" noBand primary={HALFWAY.cont} skippable={false} onNext={() => { setA("S17", { path: "CONTINUE" }); reach("S30"); flush(); return "S30"; }} bodyClass="halfway">
      <p className="badge-out"><Tick size={14} strokeWidth={3} /> {HALFWAY.badge}</p>
      <h1 id="q" className="q big" tabIndex={-1}>{fill(HALFWAY.heading, session)}</h1>
      <p className="lead">{HALFWAY.line}</p>
      {!wide && <World scene="halfway" done={landmarks(session)} fresh={landmarks(session)} className="halfway-art" />}
      <ul className="bullets">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="muted">{HALFWAY.ask}</p>
      <button type="button" className="btn ghost wide" onClick={detail}>{HALFWAY.detail}</button>
    </Frame>
  );
}
export { CHOICE };
