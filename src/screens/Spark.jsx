import { useMemo, useState } from "react";
import { promptsOf } from "../content/sparks.js";
import { useSession } from "../state/SessionContext.jsx";
import { displayName, shuffled } from "../state/model.js";
import { Cross, Turn } from "../components/ui.jsx";

// The sparks of one place (the documents in src/Prompts). A tap on "Need a spark?" opens one card above the box, one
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
            <button type="button" className="linklike" onClick={spark.show}><Turn size={14} /> Another spark</button>
            <button type="button" className="icon-plain" onClick={spark.close} aria-label="Close the spark"><Cross size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

export const SparkPill = ({ onClick }) => (
  <button type="button" className="spark-pill" onClick={onClick}>Need a spark?</button>
);
