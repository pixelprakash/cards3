import { lazy } from "react";
import Launch from "./Launch.jsx";
import Consent from "./Consent.jsx";
import NameScreen from "./Name.jsx";
import { CHOICE } from "../content/screens.js";

// The first three screens are in the first download. The rest load in two parts, in the background, while the participant
// reads the first screens, so nothing waits when they press Next.
export const loadJourney = () => import("./journey.jsx");
export const loadFinale = () => import("./finale.jsx");
const J = (name) => lazy(() => loadJourney().then((m) => ({ default: m[name] })));
const F = (name) => lazy(() => loadFinale().then((m) => ({ default: m[name] })));

const Choice = J("Choice"), Statements = J("Statements");
const withId = (Comp, id) => (props) => <Comp id={id} {...props} />;

export const SCREENS = {
  S01: Launch, S02: Consent, S03: NameScreen, S04: J("Opening"), S07: J("YesNoScreen"), S14: J("Pedagogy"), S17: J("Halfway"), S19: J("Assessment"),
  S29: J("More"), S30: J("Tokens"), S31: J("Practices"), S32: J("FirstPractice"), S33: J("Tensions"), S35: J("Begins"),
  S36: withId(Statements, "S36"), S37: withId(Statements, "S37"),
  S38: F("Summary"), S39: J("Reflection"), S40: F("PostcardScreen"), S42: F("Alive"),
  ...Object.fromEntries(Object.keys(CHOICE).map((id) => [id, withId(Choice, id)])),
};

// Called once the first screen is on show: fetch the rest quietly
export function warmUp(furthestIndex) {
  const idle = globalThis.requestIdleCallback || ((f) => setTimeout(f, 800));
  idle(() => { loadJourney(); idle(() => loadFinale(), { timeout: 6000 }); }, { timeout: 3000 });
}
