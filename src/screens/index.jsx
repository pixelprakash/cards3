import { lazy, useState } from "react";
import Launch from "./Launch.jsx";
import Consent from "./Consent.jsx";
import NameScreen from "./Name.jsx";
import { CHOICE } from "../content/screens.js";

// The first three screens are in the first download. The rest load in two parts, in the background, while the participant
// reads the first screens, so nothing waits when they press Next.
function part(load) {
  let mod = null, wait = null;
  const get = () => (wait ||= load().then((m) => (mod = m), (e) => { wait = null; throw e; }));
  // lazy() leaves one blank frame even when the code has already arrived, so it is only used when it has not
  const screen = (name) => {
    const Later = lazy(() => get().then((m) => ({ default: m[name] })));
    return function Part(props) { const [Screen] = useState(() => mod?.[name] || Later); return <Screen {...props} />; };
  };
  return { get, screen };
}
const journey = part(() => import("./journey.jsx")), finale = part(() => import("./finale.jsx"));
export const loadJourney = journey.get;
export const loadFinale = finale.get;
const J = journey.screen, F = finale.screen;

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
  idle(() => { loadJourney().catch(() => {}); idle(() => loadFinale().catch(() => {}), { timeout: 6000 }); }, { timeout: 3000 });
}
