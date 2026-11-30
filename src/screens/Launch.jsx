import { useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { topicOf } from "../flow/flow.js";
import { fill, displayName } from "../state/model.js";
import LandingView from "./LandingView.jsx";

// S01 Landing page, and S46 Welcome back (shown on it when a saved session exists)
export default function Launch({ openAbout }) {
  const { session, resumed, startNew, reach, flush, noteDevice, noteResume, dismissResume } = useSession();
  const navigate = useNavigate();
  const stopped = topicOf(session.furthest);
  const back = resumed && session.consent?.ok && !session.submittedAt && session.furthest !== "S01";

  const start = () => {
    if (session.submittedAt) startNew();
    noteDevice();
    reach("S02"); flush();
    navigate("/s/S02", { state: { fwd: true } });
  };
  const cont = () => { dismissResume(); noteResume(); navigate(`/s/${session.furthest}`, { state: { fwd: true } }); };

  return (
    <LandingView
      welcome={back ? { name: displayName(session) || "your learning space", stopped: fill(stopped?.title ?? "the start", session) } : null}
      onBegin={start} onContinue={cont} onStartNew={() => { dismissResume(); startNew(); scrollTo(0, 0); }} onAbout={openAbout}
    />
  );
}
