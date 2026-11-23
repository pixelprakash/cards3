import { useEffect } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { SCALE, STATEMENTS } from "../content/screens.js";
import { fill } from "../state/model.js";
import { useSummary } from "../summary/useSummary.js";

// S36 and S37: six statements on each screen, all required. Fixed wording and order (do not change, do not shuffle).
export default function Statements({ id }) {
  const { session, setA, track } = useSession();
  const run = useSummary();
  const first = id === "S36";
  const items = STATEMENTS.filter((_, i) => (first ? i < 6 : i >= 6));
  const a = session.a[id] || {};
  useEffect(() => { if (first) run(); }, [first, run]);
  const answer = (code, v) => { track(id, { changes: 1 }); setA(id, { ...a, [code]: v }); };
  const scroll = () => { const open = items.find((it) => !a[it.code]); if (open) { const el = document.getElementById(`st-${open.code}`); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.querySelector("input")?.focus({ preventScroll: true }); } };
  return (
    <Frame id={id} band="dense" onInvalid={scroll}>
      <h1 id="q" className="q" tabIndex={-1}>{first ? fill("Almost there. While we bring {name} together, 12 quick questions about you.", session) : "6 more"}</h1>
      <p className="hint">How much do you agree with each statement?</p>
      <ol className="stmts" start={first ? 1 : 7}>
        {items.map((it, k) => (
          <li key={it.code} id={`st-${it.code}`} className="stmt">
            <fieldset>
              <legend><span className="num">{(first ? 0 : 6) + k + 1}.</span> {it.text}</legend>
              <div className="scale5">
                {SCALE.map((l, i) => (
                  <label key={l} className={`opt5${a[it.code] === i + 1 ? " on" : ""}`}>
                    <input type="radio" name={it.code} checked={a[it.code] === i + 1} onChange={() => answer(it.code, i + 1)} />
                    <span className="r" aria-hidden="true" /><span className="t">{l}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
    </Frame>
  );
}
