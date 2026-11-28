import { useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { STAGES, TOPICS } from "../content/screens.js";
import { canOpen, landmarks, sceneFor, stageOf, topicOf, topicState, topicsOf } from "../flow/flow.js";
import { displayName, fill } from "../state/model.js";
import World, { BrandMark, PlaceIcon } from "./World.jsx";
import { useFreshLandmarks } from "../hooks.js";
import { SaveDot } from "./Panels.jsx";
import { Tick } from "./ui.jsx";

// The wide layout's left side: the place the participant is in, as a window onto their world. On question screens it also
// carries the navigation (spec 8): the name, the four stages, and the places of the current stage.
export default function WorldPane({ id, nav }) {
  const { session } = useSession();
  const navigate = useNavigate();
  const done = landmarks(session);
  const fresh = useFreshLandmarks(done, id);
  const curStage = stageOf(id);
  const curIdx = STAGES.findIndex((s) => s.id === curStage);
  const here = topicOf(id);
  const topics = curStage ? topicsOf(curStage, session) : [];
  const open = (t) => { const to = t.screens.find((s) => canOpen(session, s)); if (to) navigate(`/s/${to}`, { state: { fwd: false } }); };
  return (
    <aside className="pane" aria-label="Your learning space">
      <World key={sceneFor(id)} scene={sceneFor(id)} done={done} fresh={fresh} className="pane-art" />
      <div className="pane-top">
        <BrandMark light />
        {nav && (
          <div className="glass pane-name">
            <p className="cap">Your learning space</p>
            <p className="pname"><span className="nm">{displayName(session)}</span><SaveDot /></p>
          </div>
        )}
      </div>
      {nav && (
        <nav className="glass pane-nav" aria-label="Stages and places">
          <ol className="trail">
            {STAGES.map((s, i) => {
              const state = i < curIdx ? "done" : i === curIdx ? "cur" : "todo";
              return (
                <li key={s.id} className={`trail-i ${state}`} aria-current={state === "cur" ? "step" : undefined}>
                  <span className="dot" aria-hidden="true">{state === "done" ? <Tick size={13} strokeWidth={3.4} /> : i + 1}</span>
                  <span className="trail-n">{s.name}</span>
                  {state === "done" && <span className="sr-only">, finished</span>}
                </li>
              );
            })}
          </ol>
          {topics.length > 0 && (
            <>
              <ul className="places">
                {topics.map((t) => {
                  const st = topicState(t, session, id);
                  const cur = t.screens.includes(id);
                  const label = `${fill(t.title, session)}${st === "done" ? ", done" : cur ? ", current" : st === "todo" ? ", not visited yet" : ""}`;
                  return (
                    <li key={t.id}>
                      <button type="button" className={`place ${st}${cur ? " here" : ""}`} onClick={() => open(t)} aria-label={label} aria-disabled={st === "todo" || undefined} aria-current={cur ? "page" : undefined} title={fill(t.title, session)}>
                        <PlaceIcon scene={t.id} />
                        {st === "done" && <span className="place-tick" aria-hidden="true"><Tick size={11} strokeWidth={4} /></span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="now" aria-hidden="true">{fill(here?.title ?? (id === "S17" ? "Shape complete" : TOPICS[0].title), session)}</p>
            </>
          )}
        </nav>
      )}
    </aside>
  );
}
