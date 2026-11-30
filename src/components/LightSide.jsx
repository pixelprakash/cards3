// Design A on a wide screen, as in the earlier version: a column on the left with the painting, the name of the place,
// the four stages, and the topics of the stage the person is in.
import { useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { STAGES } from "../content/screens.js";
import { canOpen, stageOf, topicState, topicsOf } from "../flow/flow.js";
import { displayName } from "../state/model.js";
import { SaveDot, TopicRow } from "./Panels.jsx";
import { paintingAlt, paintingURL } from "./LightArt.jsx";
import { Tick } from "./ui.jsx";

export default function LightSide({ id }) {
  const { session, noteJump } = useSession();
  const navigate = useNavigate();
  const here = Math.max(0, STAGES.findIndex((s) => s.id === stageOf(id)));
  const open = (topic) => { const to = topic.screens.find((s) => canOpen(session, s)); if (!to) return; if (to !== id) noteJump(id, to); navigate(`/s/${to}`, { state: { fwd: false } }); };
  return (
    <aside className="side-panel" aria-label="Your learning space">
      <div className="side-card">
        <img src={paintingURL(id)} alt={paintingAlt(id)} width="1000" height="1000" />
        <p className="pname"><span className="nm">{displayName(session)}</span><SaveDot /></p>
      </div>
      <nav aria-label="Stages">
        <ol className="side-stages">
          {STAGES.map((s, i) => (
            <li key={s.id} className={i === here ? "cur" : i < here ? "done" : ""}>
              <p className="side-stage" aria-current={i === here ? "step" : undefined}><span className="dot" aria-hidden="true">{i < here ? <Tick size={13} strokeWidth={3.5} /> : i + 1}</span>{s.name}</p>
              {i === here && <ul className="topics">{topicsOf(s.id, session).map((t) => <TopicRow key={t.id} t={t} state={topicState(t, session, id)} current={t.screens.includes(id)} onOpen={open} />)}</ul>}
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  );
}
