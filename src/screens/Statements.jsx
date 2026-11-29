import { useEffect, useRef } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { useReducedMotion } from "../components/ui.jsx";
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
  const reduce = useReducedMotion();
  const done = items.filter((it) => a[it.code]).length;
  // After a tap or click on a first answer, the next open statement comes into view, so there is nothing to hunt for.
  // Keyboard answers never move the page: arrow keys change the answer while the person is still choosing.
  const tapped = useRef(false);
  const answer = (code, v) => {
    const first = !a[code], byTap = tapped.current;
    tapped.current = false;
    track(id, { changes: 1 }); setA(id, { ...a, [code]: v });
    if (!first || !byTap) return;
    const at = items.findIndex((it) => it.code === code);
    const open = items.slice(at + 1).find((it) => !a[it.code]);
    if (open) setTimeout(() => document.getElementById(`st-${open.code}`)?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }), 180);
  };
  const scroll = () => { const open = items.find((it) => !a[it.code]); if (open) { const el = document.getElementById(`st-${open.code}`); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.querySelector("input")?.focus({ preventScroll: true }); } };
  return (
    <Frame id={id} band="dense" onInvalid={scroll} status={done ? `${done} of ${items.length} answered` : ""}>
      <h1 id="q" className="q" tabIndex={-1}>{first ? <>Almost there. <span className="q-sub">{fill("While we bring {name} together, 12 quick questions about you.", session)}</span></> : "6 more"}</h1>
      <p className="hint">How much do you agree with each statement?</p>
      <ol className="stmts" start={first ? 1 : 7}>
        {items.map((it, k) => (
          <li key={it.code} id={`st-${it.code}`} className={`stmt${a[it.code] ? " done" : ""}`}>
            <fieldset>
              <legend><span className="num">{(first ? 0 : 6) + k + 1}.</span> {it.text}</legend>
              <div className="scale5">
                {SCALE.map((l, i) => (
                  <label key={l} className={`opt5${a[it.code] === i + 1 ? " on" : ""}`} onPointerUp={() => { tapped.current = true; }} onPointerCancel={() => { tapped.current = false; }}>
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
