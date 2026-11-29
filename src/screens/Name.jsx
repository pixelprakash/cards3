import Frame, { useFrame } from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";

const EXAMPLE = "University of Elsewhere";

// S03: working name. 2 to 46 characters. "University of Elsewhere" is grey placeholder text and is never saved as a name.
function Field() {
  const { session, update, track } = useSession();
  const { next, hint } = useFrame();
  const v = session.name.first;
  const set = (val) => {
    track("S03", { changes: 1 });
    update((p) => ({ ...p, name: { ...p.name, first: val, final: p.name.changed ? p.name.final : val, example: val.trim().toLowerCase() === EXAMPLE.toLowerCase() } }));
  };
  return (
    <>
      <h1 id="q" className="q" tabIndex={-1}>Give your learning space a working name</h1>
      <p className="muted">You can change it later.</p>
      <input className="field serif" type="text" value={v} maxLength={46} placeholder={EXAMPLE} autoComplete="off" autoCapitalize="words" spellCheck={false}
        aria-label="Working name" aria-invalid={hint ? true : undefined} aria-describedby={hint ? "hintline" : undefined} onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) next(); }} />
    </>
  );
}
export default function NameScreen() {
  return <Frame id="S03" band="first"><Field /></Frame>;
}
