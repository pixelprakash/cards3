import { useState } from "react";
import { useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { TOPICS } from "../content/screens.js";
import { canOpen, landmarks, sceneFor, stageOf, topicNote, topicOf, topicState, topicsOf } from "../flow/flow.js";
import { displayName, fill } from "../state/model.js";
import World, { PlaceIcon } from "./World.jsx";
import { useFreshLandmarks } from "../hooks.js";
import { SaveDot } from "./Panels.jsx";
import { Tick } from "./ui.jsx";

// The wide layout's right side: the place the participant is in, as a window onto their world. On question screens it also
// carries the navigation (spec 8): the name, the four stages, and the places of the current stage.
export default function WorldPane({ id, nav }) {
  const { session, noteJump } = useSession();
  const navigate = useNavigate();
  const done = landmarks(session);
  const fresh = useFreshLandmarks(done, id);
  const curStage = stageOf(id);
  // the place before stays underneath while the new one fades in over it
  const scene = sceneFor(id);
  const [layers, setLayers] = useState([scene]);
  if (layers[layers.length - 1] !== scene) setLayers([layers[layers.length - 1], scene]);
  const here = topicOf(id);
  const topics = curStage ? topicsOf(curStage, session) : [];
  const open = (t) => { const to = t.screens.find((s) => canOpen(session, s)); if (!to) return; if (to !== id) noteJump(id, to); navigate(`/s/${to}`, { state: { fwd: false } }); };
  return (
    <aside className="pane" aria-label="Your learning space">
      <div className="pane-print">
        {layers.map((s) => <World key={s} scene={s} done={done} fresh={s === scene ? fresh : []} decorative={s !== scene} className={layers.length > 1 && s === scene ? "pane-art fade" : "pane-art"} />)}
      </div>
      {nav && (
        <div className="pane-caption">
          <p className="pname"><span className="nm">{displayName(session)}</span><SaveDot /></p>
          {topics.length > 0 && (
            <nav className="pane-nav" aria-label="Places in this stage">
              <p className="now" aria-hidden="true">{fill(here?.title ?? (id === "S17" ? "Shape complete" : TOPICS[0].title), session)}</p>
              <ul className="places">
                {topics.map((t) => {
                  const st = topicState(t, session, id);
                  const cur = t.screens.includes(id);
                  const note = topicNote(t, session, st);
                  const label = `${fill(t.title, session)}${st === "done" ? `, ${note.toLowerCase()}` : cur ? ", current" : st === "todo" ? ", not visited yet" : ""}`;
                  return (
                    <li key={t.id}>
                      <button type="button" className={`place ${st}${cur ? " here" : ""}`} onClick={() => open(t)} aria-label={label} aria-disabled={st === "todo" || undefined} aria-current={cur ? "page" : undefined} title={fill(t.title, session)}>
                        <PlaceIcon scene={t.id} />
                        {note === "Done" && <span className="place-tick" aria-hidden="true"><Tick size={11} strokeWidth={4} /></span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>
      )}
    </aside>
  );
}
