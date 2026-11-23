import { useState } from "react";
import { SPARKS } from "../content/screens.js";
import { Star, Cross, Turn } from "../components/ui.jsx";

// The gold "Need a spark?" pill sits inside the text box. A tap opens one spark card above the box (spec 6.3).
export function useSpark(onSeen) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(-1);
  const show = () => { setI((prev) => (prev < 0 ? Math.floor(Math.random() * SPARKS.length) : (prev + 1) % SPARKS.length)); setOpen(true); onSeen?.(); };
  return { open, i, show, close: () => setOpen(false) };
}

export function SparkCard({ spark }) {
  if (!spark.open) return null;
  return (
    <div className="spark-card" role="note">
      <p className="spark-text">{SPARKS[spark.i]}</p>
      <div className="spark-actions">
        <button type="button" className="linklike" onClick={spark.show}><Turn size={14} /> Another spark</button>
        <button type="button" className="icon-plain" onClick={spark.close} aria-label="Close the spark"><Cross size={16} /></button>
      </div>
    </div>
  );
}

export const SparkPill = ({ onClick }) => (
  <button type="button" className="spark-pill" onClick={onClick}><Star size={13} /> Need a spark?</button>
);
