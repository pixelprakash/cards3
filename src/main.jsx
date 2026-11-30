import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Fraunces with its optical-size axis: at headline sizes it switches to its finer display cut
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource-variable/inter/wght.css";
import "./styles/app.css";
import "./styles/craft.css";   // the look: paper, ink and postcards
import "./styles/light.css";   // design A, for the A/B comparison
import "@fontsource/kalam/400.css";   // the handwriting of the place name and the postcard (fetched only where it is used)
import { SessionProvider } from "./state/SessionContext.jsx";
import Chrome from "./components/Chrome.jsx";
import Boundary from "./components/Boundary.jsx";

const el = document.getElementById("root");
el.replaceChildren();   // the page written at build time is replaced by the app in the same step, so nothing flashes
createRoot(el).render(<StrictMode><Boundary><SessionProvider><Chrome /></SessionProvider></Boundary></StrictMode>);
requestAnimationFrame(() => document.documentElement.classList.remove("resume"));
