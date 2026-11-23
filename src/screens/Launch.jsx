import { useNavigate } from "react-router-dom";
import { useSession } from "../state/SessionContext.jsx";
import { topicOf } from "../flow/flow.js";
import { fill, displayName } from "../state/model.js";

// S01 Launch, and S46 Welcome back (shown on the launch screen when a saved session exists)
export default function Launch() {
  const { session, resumed, startNew, reach, flush, noteDevice, dismissResume } = useSession();
  const navigate = useNavigate();
  const stopped = topicOf(session.furthest);
  const welcome = resumed && session.consent?.ok && !session.submittedAt && displayName(session) && session.furthest !== "S01";

  const start = () => {
    if (session.submittedAt) startNew();
    noteDevice();
    reach("S02"); flush();
    navigate("/s/S02", { state: { fwd: true } });
  };
  const cont = () => { dismissResume(); navigate(`/s/${session.furthest}`, { state: { fwd: true } }); };

  return (
    <section className="screen launch" style={{ "--share": 0.5 }} aria-labelledby="q">
      <div className="hero"><img src="/img/paintings/S01.webp" alt="Watercolour painting: a sun rising through coloured layers of mist, with two small green bushes" width="1000" height="1000" fetchPriority="high" /></div>
      <div className="body launch-body">
        {welcome ? (
          <>
            <h1 id="q" className="q big" tabIndex={-1}>{fill("Welcome back to {name}", session)}</h1>
            <p className="lead">You stopped at: {fill(stopped?.title ?? "the start", session)}.</p>
            <p><button type="button" className="linklike" onClick={() => { dismissResume(); startNew(); }}>Start a new one instead</button></p>
            <div className="thumb"><button type="button" className="btn primary wide" onClick={cont}>Continue</button></div>
          </>
        ) : (
          <>
            <p className="eyebrow">A speculative design space for new learning models in higher education</p>
            <h1 id="q" className="q big" tabIndex={-1}>Imagine new ways and places for learning</h1>
            <p className="lead">It can be a college, a university, a network, a space, or something new.</p>
            <div className="thumb">
              <button type="button" className="btn primary wide tall" onClick={start}>Start designing</button>
              <p className="under">About 25–35 minutes</p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
