import { STUDY } from "../content/landing.js";
import { useSession } from "../state/SessionContext.jsx";
import World from "../components/World.jsx";

// S43: About this study, opened from the Help button. The full study paragraph is shown only to someone who has finished
// (see the research note in content/landing.js). No withdrawal section and no code box (batch item 22).
export function About({ onClose }) {
  const { session } = useSession();
  const finished = Boolean(session.submittedAt);
  return (
    <div className="about">
      <div className="about-band"><World scene="study" /></div>
      <div className="about-body">
        <h2 className="q">About this study</h2>
        <section><h3>The study</h3><p className="muted">{finished ? STUDY.full : STUDY.neutral}</p></section>
        <section>
          <h3>Who is behind it</h3>
          <p className="muted">{STUDY.department}</p>
          <ul className="team">{STUDY.team.map((t) => <li key={t.name}>{t.name}{t.role ? `, ${t.role}` : ""}</li>)}</ul>
        </section>
        <section><h3>AI and your answers</h3><p className="muted">{STUDY.ai}</p></section>
        {STUDY.ethics && <section><h3>Ethics approval</h3><p className="muted">{STUDY.ethics}</p></section>}
        {STUDY.contact && <section><h3>Contact</h3><p className="muted"><a href={`mailto:${STUDY.contact}`}>{STUDY.contact}</a></p></section>}
      </div>
      <div className="sheet-foot"><button type="button" className="btn primary" onClick={onClose}>Close</button></div>
    </div>
  );
}
