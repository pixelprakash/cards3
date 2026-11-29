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

// ---- page to page ----
// Where the browser can (View Transitions), it keeps a picture of the page being left and blends it into the next one:
// the header, the footer buttons and the picture panel stay where they are while the question changes (see app.css).
const hasTransitions = typeof document !== "undefined" && typeof document.startViewTransition === "function";
if (hasTransitions) document.documentElement.classList.add("has-vt");
const animate = () => hasTransitions && document.visibilityState === "visible" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const pageNow = () => document.querySelector("main .screen");
// Resolves once the next screen is on the page. Timers, not animation frames: frames are paused while the browser waits.
const drawn = (old) => new Promise((done) => {
  const start = performance.now();
  const look = () => { const el = pageNow(); if ((el && el !== old) || performance.now() - start > 300) setTimeout(done, 0); else setTimeout(look, 4); };
  look();
});

export function navigate(to, opts = {}) {
  nav = { to, state: opts.state ?? null };
  if (pathOf() === to) { dispatchEvent(new Event("hashchange")); return; }
  if (opts.replace) { location.replace(`#${to}`); return; }   // a redirect is not a page turn
  if (!animate()) { location.hash = to; return; }
  document.documentElement.dataset.dir = opts.state?.fwd === false ? "back" : "forward";
  const vt = document.startViewTransition(async () => {
    const old = pageNow();
    history.pushState(null, "", `#${to}`);
    dispatchEvent(new Event("hashchange"));   // now, not on a later turn, so the new page can be drawn straight away
    await drawn(old);
    scrollTo(0, 0);                            // before the browser looks at the new page, so nothing jumps afterwards
  });
  // on a device too slow to start it promptly, drop the animation: the next page matters more than how it arrives
  const slow = setTimeout(() => vt.skipTransition(), 500);
  // a transition that is cut short (a second tap, a hidden tab) still changes the page; there is nothing to report
  vt.ready.then(() => clearTimeout(slow), () => clearTimeout(slow)); vt.finished.catch(() => {});
}
export const useNavigate = () => navigate;

export function Navigate({ to, replace }) {
  useEffect(() => { navigate(to, { replace }); }, [to, replace]);
  return null;
}
