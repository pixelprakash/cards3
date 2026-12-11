import { useEffect, useMemo, useState } from "react";
import { promptsOf } from "../content/sparks.js";
import { useSession } from "../state/SessionContext.jsx";
import { displayName, shuffled } from "../state/model.js";
import { Cross, SparkMark } from "../components/ui.jsx";

// The sparks of one place (the documents in src/Prompts). A tap on the spark mark opens one card above the box, one
// prompt for each tap, in a random order (so the first in the list do not steer most answers). The number of each one
// seen is recorded. The order is fixed for each participant, so going back does not start it again: the next tap brings
// one not yet seen. `seen` holds the numbers in the order shown; `onSeen(id)` records one more.
export function useSpark(key, seen, onSeen) {
  const { session } = useSession();
  const all = useMemo(() => promptsOf(key), [key]);
  const order = useMemo(() => shuffled(all.map((p) => p.id), `${session.id}:spark:${key}`), [all, key, session.id]);
  const [current, setCurrent] = useState(null);
  const [open, setOpen] = useState(false);
  const show = () => {
    const unseen = order.find((id) => !(seen || []).includes(id));
    const next = unseen ?? order[(order.indexOf(current) + 1) % order.length];   // all seen: go round again
    setCurrent(next); setOpen(true); onSeen(next);
  };
  // each sentence exactly as numbered in its document, with the working name in place of <Name>
  const found = all.find((p) => p.id === current);
  const text = found ? found.text.replaceAll("<Name>", displayName(session) || "your learning space") : "";
  return { open, text, show, close: () => setOpen(false) };
}

// one more prompt seen: each ID once, in the order first shown
export const addSeen = (list, id) => ((list || []).includes(id) ? list : [...(list || []), id]);

export function SparkCard({ spark }) {
  return (
    <div className="spark-live" aria-live="polite">
      {spark.open && (
        <div className="spark-card">
          <p className="spark-text">{spark.text}</p>
          <div className="spark-actions">
            <SparkButton again onClick={spark.show} />
            <button type="button" className="icon-plain" onClick={spark.close} aria-label="Close the spark"><Cross size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

// The spark is only its mark. Its words show as a small hint beside it: for a few seconds when it first appears (a phone
// has no pointer to hover with), and whenever it is pointed at or reached with the keyboard. Escape puts the hint away.
export function SparkButton({ onClick, again }) {
  const [hint, setHint] = useState("intro");   // intro | auto (on hover or focus) | off (dismissed)
  useEffect(() => { const t = setTimeout(() => setHint((h) => (h === "intro" ? "auto" : h)), 4500); return () => clearTimeout(t); }, []);
  const rest = () => setHint((h) => (h === "off" ? "auto" : h));
  // listened for on the page, so it also works when the hint is open only because a mouse is over the mark
  useEffect(() => { const esc = (e) => { if (e.key === "Escape") setHint("off"); }; addEventListener("keydown", esc); return () => removeEventListener("keydown", esc); }, []);
  return (
    <button type="button" className={`spark-btn${again ? " again" : ""}`} data-hint={hint} onClick={() => { setHint("auto"); onClick(); }} onPointerLeave={rest} onBlur={rest}>
      <SparkMark /><span className="spark-hint">{again ? "Another spark" : "Need a spark?"}</span>
    </button>
  );
}
