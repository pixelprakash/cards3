import Launch from "./Launch.jsx";
import Consent from "./Consent.jsx";
import NameScreen from "./Name.jsx";
import Opening from "./Opening.jsx";
import Choice from "./Choice.jsx";
import { YesNoScreen, More, FirstPractice, Reflection } from "./Simple.jsx";
import Pedagogy from "./Pedagogy.jsx";
import Halfway from "./Halfway.jsx";
import Assessment from "./Assessment.jsx";
import Tokens from "./Tokens.jsx";
import Practices from "./Practices.jsx";
import Tensions from "./Tensions.jsx";
import Begins from "./Begins.jsx";
import Statements from "./Statements.jsx";
import Summary from "./Summary.jsx";
import PostcardScreen from "./PostcardScreen.jsx";
import Alive from "./Alive.jsx";
import { CHOICE } from "../content/screens.js";

// screen id -> component
const C = (id) => (props) => <Choice id={id} {...props} />;
export const SCREENS = {
  S01: Launch, S02: Consent, S03: NameScreen, S04: Opening, S07: YesNoScreen, S14: Pedagogy, S17: Halfway, S19: Assessment,
  S29: More, S30: Tokens, S31: Practices, S32: FirstPractice, S33: Tensions, S35: Begins,
  S36: (p) => <Statements id="S36" {...p} />, S37: (p) => <Statements id="S37" {...p} />,
  S38: Summary, S39: Reflection, S40: PostcardScreen, S42: Alive,
  ...Object.fromEntries(Object.keys(CHOICE).map((id) => [id, C(id)])),
};
