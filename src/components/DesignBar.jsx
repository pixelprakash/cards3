// The A/B switch: a slim bar above every screen while the research team is comparing the two designs.
// It sits above the page rather than over it, so it never covers a question or a button.
import { DESIGN } from "../content/landing.js";
import { setDesign, useDesign } from "../state/design.js";

export default function DesignBar() {
  const { look } = useDesign();
  if (DESIGN.mode !== "switch") return null;
  return (
    <div className="ab-bar" role="group" aria-label="Design version, for comparison">
      <span className="ab-title" aria-hidden="true">Design</span>
      <div className="ab-seg">
        {DESIGN.versions.map((v) => <button key={v.id} type="button" aria-pressed={look === v.id} aria-label={`Design ${v.id}: ${v.name}`} onClick={() => setDesign(v.id)}><b>{v.id}</b> {v.short}</button>)}
      </div>
    </div>
  );
}
