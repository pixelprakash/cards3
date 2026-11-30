import Frame, { useFrame } from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";

// The grey words in the empty box. Not an example name: any sample, above all one starting "University of", would steer
// what people call their place, and what they take it to be (it may be a network, a space or something new).
// The spec's own example was "University of Elsewhere"; see README.
const EXAMPLE = "Any name you like";

// S03: working name. 2 to 46 characters. The grey placeholder is never saved as a name.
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
