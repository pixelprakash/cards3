import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/kalam/400.css";
import "./styles/app.css";
import { SessionProvider } from "./state/SessionContext.jsx";
import Chrome from "./components/Chrome.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode><SessionProvider><Chrome /></SessionProvider></StrictMode>,
);
