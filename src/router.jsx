// A very small hash router (the app has one level of routes: "#/" and "#/s/S06"). It replaces react-router-dom,
// which was about a third of the JavaScript the first page had to download and run.
import { useEffect, useSyncExternalStore } from "react";

let nav = { to: "", state: null };   // the state passed with the last navigation, for the page it went to
const subscribe = (cb) => { addEventListener("hashchange", cb); return () => removeEventListener("hashchange", cb); };
const hash = () => location.hash;
const pathOf = () => location.hash.replace(/^#/, "") || "/";

export function useLocation() {
  useSyncExternalStore(subscribe, hash, () => "");
  const pathname = pathOf();
  // state belongs to the page it was sent to; a browser back or forward to another page does not inherit it
  return { pathname, state: nav.to === pathname ? nav.state : null };
}

export function navigate(to, opts = {}) {
  nav = { to, state: opts.state ?? null };
  if (pathOf() === to) { dispatchEvent(new Event("hashchange")); return; }
  if (opts.replace) location.replace(`#${to}`); else location.hash = to;
}
export const useNavigate = () => navigate;

export function Navigate({ to, replace }) {
  useEffect(() => { navigate(to, { replace }); }, [to, replace]);
  return null;
}
