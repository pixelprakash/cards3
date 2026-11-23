import { useRef } from "react";
import { haptic, useReducedMotion } from "../components/ui.jsx";

export const statusFor = (lean, a, b) => {
  const d = Math.abs(lean - 50);
  if (d === 0) return "Balanced";
  const pole = lean < 50 ? a : b;
  return d >= 30 ? `Strongly towards ${pole}` : `Leans towards ${pole}`;
};

// A seesaw: drag the ball or tap the plank. 11 positions (0, 10 ... 100). The plank tilts down towards the ball, up to about 12 degrees.
// It is also a slider for screen readers; the arrow keys move one step.
export default function Seesaw({ a, b, lean, onChange }) {
  const track = useRef(null);
  const reduce = useReducedMotion();
  const snap = (clientX) => {
    const r = track.current.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left - r.width * 0.05) / (r.width * 0.9)));   // the plank spans 5% to 95%
    return Math.round(f * 10) * 10;
  };
  const set = (v) => { v = Math.max(0, Math.min(100, v)); if (v !== lean) { haptic(v === 50 ? 16 : 8); } onChange(v); };
  const down = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    set(snap(e.clientX));
    const move = (ev) => set(snap(ev.clientX));
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  };
  const key = (e) => {
    const step = { ArrowLeft: -10, ArrowDown: -10, ArrowRight: 10, ArrowUp: 10 }[e.key];
    if (e.key === "Home") { e.preventDefault(); set(0); } else if (e.key === "End") { e.preventDefault(); set(100); } else if (step) { e.preventDefault(); set(lean + step); }
  };
  const tilt = ((lean - 50) / 50) * 12;   // positive: the right side goes down
  const text = statusFor(lean, a, b);
  return (
    <div className="seesaw">
      <div className="poles"><strong>{a}</strong><strong>{b}</strong></div>
      <div className="sw" ref={track} onPointerDown={down} style={{ touchAction: "pan-y" }}>
        <div className={`plank${reduce ? " still" : ""}`} style={{ transform: `rotate(${tilt}deg)` }}>
          {Array.from({ length: 11 }, (_, i) => <i key={i} className={`tickm${i === 5 ? " mid" : ""}`} style={{ left: `${i * 10}%` }} />)}
          <button type="button" className="ball" role="slider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={lean}
            aria-valuetext={`${a} or ${b}, ${text.charAt(0).toLowerCase()}${text.slice(1)}, ${lean}`} aria-label={`${a} or ${b}`}
            style={{ left: `${lean}%` }} onKeyDown={key} />
        </div>
        <i className="fulcrum" aria-hidden="true" />
      </div>
      <p className="swstatus" aria-hidden="true">{text}</p>
    </div>
  );
}
