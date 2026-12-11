import { useEffect, useRef, useState } from "react";
import { OWN_MAX } from "../flow/choice.js";

export const useReducedMotion = () => {
  const [r, setR] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setR(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, []);
  return r;
};

export const haptic = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

// ---- Icons (decorative; the button carries the label) ----
const sv = ({ size = 20, ...p }) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: false, ...p });
// a tick drawn the way a pen makes one: a short press down, then a longer, slightly curved flick up
export const Tick = (p) => <svg {...sv(p)}><path d="M4.4 13.1c1.8 1.3 3.2 3 4.4 4.9 2.7-5.200 6.300-9.100 11-12.200" /></svg>;
export const Cross = (p) => <svg {...sv(p)}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const Pencil = (p) => <svg {...sv(p)}><path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 7l3 3" /></svg>;
export const Turn = (p) => <svg {...sv(p)}><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4h-4" /></svg>;
// the spark: a short diamond with gently drawn-in sides, and a tiny one beside it
export const SparkMark = ({ size = 30 }) => (
  <svg className="spark-mark" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M10 5Q11.8 11.2 17.2 13.5Q11.8 15.8 10 22Q8.2 15.8 2.8 13.5Q8.2 11.2 10 5Z" />
    <path className="small-one" d="M19 2L21.4 5.3L19 8.6L16.6 5.3Z" />
  </svg>
);
// The river stone: an ellipse with a plus sign. Colour = main colour of the topic (set by the parent through `color`).
export const Stone = ({ size = 26, ...p }) => (
  <svg width={size} height={size * 0.78} viewBox="0 0 28 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" focusable="false" {...p}>
    <ellipse cx="14" cy="11" rx="12.2" ry="9.2" /><path d="M14 6.6v8.8M9.6 11h8.8" />
  </svg>
);

export const sceneURL = (screen, n) => `/img/scenes/${screen}/${String(n).padStart(2, "0")}.webp`;
export const Scene = ({ screen, n }) => (
  <span className="tile"><img className="scene" src={sceneURL(screen, n)} alt="" width="64" height="64" decoding="async" /></span>
);

// A choice card: scene, label, optional second line, badge, tick when selected.
export function ChoiceCard({ selected, faded, badge, label, sub, scene, onClick, role = "checkbox", children, name }) {
  return (
    <button type="button" role={role} aria-checked={selected} aria-disabled={faded || undefined} className={`card${selected ? " on" : ""}${faded ? " faded" : ""}`} onClick={onClick} data-opt={name}>
      {scene}
      <span className="card-text"><span className="card-label">{label}</span>{sub && <span className="card-sub">{sub}</span>}</span>
      {badge && <span className="badge">{badge}</span>}
      {selected && <span className="tickdot" aria-hidden="true"><Tick size={16} strokeWidth={3} /></span>}
      {children}
    </button>
  );
}

export function Chip({ selected, faded, badge, children, onClick, onRemove, name }) {
  return (
    <span className={`chip-wrap${selected ? " on" : ""}${faded ? " faded" : ""}`}>
      <button type="button" role="checkbox" aria-checked={!!selected} aria-disabled={faded || undefined} className={`chip${selected ? " on" : ""}`} onClick={onClick} data-opt={name}>
        {badge && <span className="chip-badge">{badge}</span>}{children}
      </button>
      {onRemove && <button type="button" className="chip-x" onClick={onRemove} aria-label={`Remove ${typeof children === "string" ? children : "this option"}`}><Cross size={14} /></button>}
    </span>
  );
}

// "Add your own": the river stone, as a dashed ghost card (card lists) or a dashed chip (chip lists). Never a plain link.
// A tap opens a typing field with an Add button and a counter "n / 50".
export function StoneAdd({ variant = "card", label = "Add your own", max = OWN_MAX, onAdd, children, disabled, placeholder }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const ref = useRef(null);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  const close = () => { setOpen(false); setText(""); };
  const add = () => { const t = text.trim(); if (!t) return; const ok = onAdd(t); if (ok !== false) close(); };
  if (open) return (
    <div className={`stone-field ${variant}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget) && !text.trim()) close(); }}>
      <Stone />
      <input ref={ref} value={text} maxLength={max} placeholder={placeholder || ""} aria-label={label}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } if (e.key === "Escape") close(); }} />
      <span className="count" aria-live="off">{text.length} / {max}</span>
      <button type="button" className="add-btn" onClick={add}>Add</button>
    </div>
  );
  return (
    <button type="button" className={`stone ${variant}`} onClick={() => setOpen(true)} disabled={disabled}>
      <Stone /><span>{label}</span>{children}
    </button>
  );
}

// A one-line message that replaces the old text (never red)
export const Note = ({ text, id }) => (text ? <p className="note" role="status" id={id}>{text}</p> : null);

export const qClass = (text) => { const n = String(text).length; return n > 84 ? "q long xlong" : n > 46 ? "q long" : "q"; };
export const Heading = ({ children, id = "q" }) => (
  <div className="qhead">
    <h1 id={id} className={qClass(children)} tabIndex={-1}>{children}</h1>
  </div>
);

// An input that takes focus when it appears (used where the participant has just asked to type)
export function AutoInput(props) {
  const r = useRef(null);
  useEffect(() => { r.current?.focus(); }, []);
  return <input ref={r} {...props} />;
}
