import { useRef } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { JARS, TOKENS } from "../content/screens.js";
import { fill } from "../state/model.js";
import { Heading, haptic, useReducedMotion } from "../components/ui.jsx";
import { useState } from "react";

// S30: 20 tokens in 6 jars. Every jar starts at 0. A token leaves the row at the top and moves into the jar (about 0.3 s).
export default function Tokens() {
  const { session, setA, track } = useSession();
  const reduce = useReducedMotion();
  const a = session.a.S30 || {};
  const live = useRef(a); live.current = a;   // always the latest counts, even for very fast taps
  const val = (c) => Number(a[c]) || 0;
  const used = JARS.reduce((t, j) => t + val(j.code), 0);
  const left = TOKENS.total - used;
  const [note, setNote] = useState("");
  const top = useRef(null), dots = useRef({});

  const fly = (code, dir) => {
    if (reduce || !top.current) return;
    const topDots = top.current.querySelectorAll(".tk");
    const from = topDots[dir > 0 ? used : used - 1], to = dots.current[code]?.querySelectorAll(".jd")[dir > 0 ? val(code) : val(code) - 1];
    if (!from || !to) return;
    const f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
    const ghost = document.createElement("i");
    ghost.className = "ghost-token"; Object.assign(ghost.style, { left: `${f.left}px`, top: `${f.top}px` });
    document.body.appendChild(ghost);
    const [x0, y0, x1, y1] = dir > 0 ? [0, 0, t.left - f.left, t.top - f.top] : [t.left - f.left, t.top - f.top, 0, 0];
    ghost.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${x1}px,${y1}px)` }], { duration: 300, easing: "ease-in-out" }).onfinish = () => ghost.remove();
  };
  const change = (code, d) => {
    const cur = live.current, v = Number(cur[code]) || 0;
    const free = TOKENS.total - JARS.reduce((t, j) => t + (Number(cur[j.code]) || 0), 0);
    if (d > 0 && free <= 0) { setNote("All 20 tokens are placed. Take one out to move it."); return; }
    if (d > 0 && v >= TOKENS.perJar) { setNote(`Up to ${TOKENS.perJar} in one jar.`); return; }
    if (d < 0 && v <= 0) return;
    setNote(""); fly(code, d); haptic(8); track("S30", { changes: 1 });
    live.current = { ...cur, [code]: v + d };
    setA("S30", live.current);
  };
  return (
    <Frame id="S30" band="dense" status={left === 0 ? "All 20 tokens placed" : `${left} ${left === 1 ? "token" : "tokens"} left to place`}>
      <Heading>{fill("Where does {name} put its effort and resources?", session)}</Heading>
      <p className="hint">Place all 20 tokens. Give more to what matters most. One priority can get up to 10.</p>
      <div className="toprow">
        <div className="tokens" ref={top} aria-hidden="true">{Array.from({ length: TOKENS.total }, (_, i) => <i key={i} className={`tk${i < used ? " used" : ""}`} />)}</div>
        <p className="left" aria-hidden="true">{left} {left === 1 ? "token" : "tokens"} left</p>
      </div>
      <ul className="jars">
        {JARS.map((j) => (
          <li key={j.code} className="jar">
            <div className="jar-t"><strong>{j.name}</strong><span className="muted">{j.sub}</span>
              <span className="jd-row" ref={(el) => { dots.current[j.code] = el; }} aria-hidden="true">{Array.from({ length: val(j.code) }, (_, i) => <i key={i} className="jd" />)}</span></div>
            <div className="stepper" role="group" aria-label={j.name}>
              <button type="button" className="round" onClick={() => change(j.code, -1)} aria-label={`Take a token out of ${j.name}`}>−</button>
              <output aria-live="polite">{val(j.code)}</output>
              <button type="button" className="round" onClick={() => change(j.code, 1)} aria-label={`Add a token to ${j.name}`}>+</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="note-line" role="status">{note}</p>
      <button type="button" className="linklike" onClick={() => { setNote(""); track("S30", { changes: 1 }); live.current = {}; setA("S30", {}); }}>Start over</button>
    </Frame>
  );
}
