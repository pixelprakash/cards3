import { useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { STAGES } from "../content/screens.js";
import { PlaceIcon } from "./World.jsx";
import { canOpen, progress, stageOf, themeOf, topicNote, topicState, topicsOf } from "../flow/flow.js";
import { displayName, fill } from "../state/model.js";
import { Tick, Cross } from "./ui.jsx";
import { useEffect, useRef, useState } from "react";

export function SaveDot() {
  const { saveState } = useSession();
  const [show, setShow] = useState(0);
  const prev = useRef(saveState);
  useEffect(() => { if (prev.current === "saving" && saveState === "saved") setShow((n) => n + 1); prev.current = saveState; }, [saveState]);
  return (
    <span className={`savedot ${saveState}`}>
      <i aria-hidden="true" />
      <span key={show} className={show ? "saved-text fade" : "saved-text"} aria-live="polite">{show ? "Saved" : ""}</span>
    </span>
  );
}

export function ProgressLine({ id }) {
  const { session } = useSession();
  const fills = progress(session, id);
  const cur = STAGES.findIndex((s) => s.id === stageOf(id));
  const theme = themeOf(id);
  return (
    <div className="progress" role="img" aria-label={cur >= 0 ? `Stage ${cur + 1} of 4: ${STAGES[cur].name}` : "Progress"}>
      {STAGES.map((s, i) => (
        <div key={s.id} className={`seg${i === cur ? " cur" : ""}${i < cur ? " done" : ""}`}>
          <span className="bar"><span style={{ width: `${Math.round(fills[i] * 100)}%`, background: i === cur ? theme.main : "var(--accent)" }} /></span>
          <span className="seg-name" aria-hidden="true">{s.name}</span>
        </div>
      ))}
    </div>
  );
}

// A topic row with a small picture of its place: full colour when finished or current, pale when not visited yet
export function TopicRow({ t, state, onOpen, current }) {
  const { session } = useSession();
  const open = state !== "todo";
  const note = topicNote(t, session, state);
  return (
    <li>
      <button type="button" className={`trow ${state}${current ? " here" : ""}`} onClick={() => open && onOpen(t)} aria-current={current ? "step" : undefined} aria-disabled={!open || undefined}>
        <PlaceIcon scene={t.id === "meet" ? "meet" : t.id === "about" ? "about" : t.id === "look" ? "look" : t.id === "card" ? "launch" : t.id} />
        <span className="ttl">{fill(t.title, session)}</span>
        {note && <span className={`done-tag${note === "Done" ? "" : " quiet-tag"}`}>{note}</span>}
      </button>
    </li>
  );
}

// S44: the Topics drawer. A small gallery that fills as the person works.
export function TopicsDrawer({ id, onClose }) {
  const { session, noteJump } = useSession();
  const navigate = useNavigate();
  const stage = stageOf(id) ?? "imagine";
  const sIdx = Math.max(0, STAGES.findIndex((s) => s.id === stage));
  const groups = STAGES.slice(0, sIdx + 1).map((s) => ({ s, topics: topicsOf(s.id, session) }));
  const open = (topic) => { const to = topic.screens.find((x) => canOpen(session, x)) ?? topic.screens[0]; onClose(); if (to !== id) noteJump(id, to); navigate(`/s/${to}`, { state: { fwd: false } }); };
  return (
    <div className="drawer">
      <header className="sheet-head"><h2>Topics</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Cross size={18} /></button></header>
      {groups.map(({ s, topics }) => (
        <div key={s.id}>
          {groups.length > 1 && <h3 className="drawer-stage">{s.name}</h3>}
          <ul className="topics wide">{topics.map((tp) => <TopicRow key={tp.id} t={tp} state={topicState(tp, session, id)} current={tp.screens.includes(id)} onOpen={open} />)}</ul>
        </div>
      ))}
      {stage === "shape" && <p className="muted">More detail opens after these six.</p>}
    </div>
  );
}
