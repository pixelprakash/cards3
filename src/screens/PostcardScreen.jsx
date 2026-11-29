import { useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { POSTCARD } from "../content/screens.js";
import { fill, displayName } from "../state/model.js";
import { FrontCanvas, usePostcard } from "../postcard/PostcardView.jsx";
import { summaryText } from "../summary/text.js";
import { addSeen, SparkCard, SparkPill, useSpark } from "./Spark.jsx";

// A line from the summary, used if the participant skips the headline (spec 12.2)
export function fallbackHeadline(s) {
  const t = summaryText(s).replace(/\s+/g, " ").trim();
  if (t) { const first = t.match(/[^.!?]+[.!?]/)?.[0]?.trim() || t; return first.length > POSTCARD.max ? first.slice(0, POSTCARD.max - 1).trimEnd() + "…" : first; }
  return `${displayName(s)} is alive`;
}

// S40: A postcard from 2040. One job: write the headline. The back updates while the participant types.
export default function PostcardScreen() {
  const { session, setA, update, track, flush } = useSession();
  const a = session.a.S40 || { headline: "" };
  const shown = a.headline.trim() || "";
  const spark = useSpark("S40", a.seen, (n) => setA("S40", (c) => { const x = { headline: "", ...(c || {}) }; return { ...x, sparks: (x.sparks || 0) + 1, seen: addSeen(x.seen, n) }; }));
  const { back, front, combo } = usePostcard(session, shown || "Your headline will appear here");   // never the example: it would look already written
  const [, force] = useState(0);
  const done = () => {
    const used = a.headline.trim() || fallbackHeadline(session);
    update((p) => ({ ...p, submittedAt: p.submittedAt || new Date().toISOString(), postcard: { place: combo.place, people: combo.people, gov: combo.gov, jar: combo.jar, seed: combo.seed },
      a: { ...p.a, S40: { ...(p.a.S40 || {}), headline: a.headline, headlineUsed: used, fallback: !a.headline.trim() } } }));
    flush(); force((n) => n + 1);
  };
  return (
    <Frame id="S40" noBand skippable={false} primary="Bring it to life" onNext={done}>
      <h1 id="q" className="q" tabIndex={-1}>A postcard from 2040</h1>
      <p className="hint">{fill(POSTCARD.hint, session)}</p>
      <label className="h2" htmlFor="hl">{POSTCARD.label}</label>
      <SparkCard spark={spark} />
      <div className="area has-spark">
        <textarea id="hl" className="field" rows={3} maxLength={POSTCARD.max} value={a.headline} placeholder={POSTCARD.example}
          onChange={(e) => { track("S40", { changes: 1 }); setA("S40", { ...a, headline: e.target.value.replace(/\n/g, " ") }); }} />
        <SparkPill onClick={spark.show} />
      </div>
      <p className="muted small"><span>{a.headline.length} / {POSTCARD.max}</span> · {POSTCARD.skip}</p>
      <div className="pc-pair">
        <canvas ref={back} className="pc" role="img" aria-label={`The back of the postcard. ${shown || "Your headline will appear here"}. From ${displayName(session)}, 2040. To Today.`} width="1500" height="1000" />
        <FrontCanvas front={front} label="The front of the postcard, made from your answers" />
      </div>
    </Frame>
  );
}
