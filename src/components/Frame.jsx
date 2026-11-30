// One screen's frame: painting band, the question area, and the footer (Back, Skip, Next).
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { nextOf, prevOf, topicOf, stageOf, sceneFor, landmarks } from "../flow/flow.js";
import World from "./World.jsx";
import { useDesign } from "../state/design.js";
import { hasPainting } from "./LightArt.jsx";
import { useFreshLandmarks, useWide } from "../hooks.js";
import { check, hasAnswer, REQUIRED_SCREENS, RULES } from "../flow/required.js";
import { BAND, CHOICE, TOPICS } from "../content/screens.js";
import { fill, displayName } from "../state/model.js";
import { sceneURL, useReducedMotion } from "./ui.jsx";

export const FrameCtx = createContext(null);
export const useFrame = () => useContext(FrameCtx);
// One small warm light when a topic is finished (spec 5.1). It plays over the next screen and never holds it back.
function warmLight() {
  const el = document.createElement("span");
  el.className = "warm-light"; el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el); setTimeout(() => el.remove(), 700);
}
const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
let movedAt = 0;   // a quick double tap must not press Next on the screen that has just arrived
// Play a CSS animation again without re-creating the element (so typing and focus are not lost)
function retrigger(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

// The place, above the question on a phone. It scrolls away with the page: no script runs while scrolling.
function Band({ id, done, light }) {
  const fresh = useFreshLandmarks(done, id);
  const scene = light && hasPainting(id) ? id : sceneFor(id);   // design A has a painting of its own for each screen
  return (
    <div className="band">
      <World key={scene} scene={scene} done={done} fresh={fresh} />
    </div>
  );
}

export default function Frame({
  id, band = "first", noBand, children, primary = "Next", footer = true, skippable, onNext, hint: hintOverride, onInvalid, backLabel = "Back", noBack, extraRight, bodyClass = "", status,
}) {
  const { session, track, reach, flush, update, noteDevice } = useSession();
  const navigate = useNavigate();
  const { state } = useLocation();
  const reduce = useReducedMotion();
  const wide = useWide();
  const light = useDesign().look === "A";
  const pictureBand = !noBand && (!wide || light);   // design A keeps the painting above the question on every screen size
  const [hint, setHint] = useState("");
  const btn = useRef(null), bodyEl = useRef(null);
  const [arrival, setArrival] = useState("");

  const topic = topicOf(id);
  const review = Boolean(state?.review) && id !== "S38";
  // Skip is only a choice while there is nothing to keep: once something is answered, Next is the one way forward
  const optional = (skippable ?? !REQUIRED_SCREENS.includes(id)) && !hasAnswer(id, session);

  // arrival lines (spec section 7): shown once, for 2.5 s, then they fade
  useEffect(() => {
    const prev = prevOf(session, id);
    if (!state?.fwd) return;
    let text = "";
    if (id === "S06" && prev === "S05") text = fill("{name} has a name and a purpose.", session);
    if (id === "S36" && prev) text = "One last stretch: bring it to life.";
    if (!text) return;
    setArrival(text);
    const t = setTimeout(() => setArrival(""), 2500);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // the next screen's option pictures are fetched while this one is being read, so its cards never pop in
  useEffect(() => {
    const to = nextOf(session, id), cfg = CHOICE[to];
    if (cfg) for (const o of cfg.options) new Image().src = sceneURL(to, o.img);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // time on this screen, and a visit
  useEffect(() => {
    let start = performance.now(), live = true;
    track(id, { visits: 1 });
    noteDevice();   // the device at each change of screen, not only at the start (spec section 14)
    const stop = () => { if (!live) return; const ms = Math.round(performance.now() - start); live = false; if (ms > 0) track(id, { ms }); };
    const vis = () => { if (document.visibilityState === "hidden") stop(); else if (!live) { start = performance.now(); live = true; } };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); stop(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // move focus to the question when a screen opens, so keyboard and screen reader users start in the right place
  useEffect(() => { document.getElementById("q")?.focus({ preventScroll: true }); scrollTo(0, 0); }, [id]);

  const go = useCallback((to, fwd = true) => navigate(to === "/" ? "/" : `/s/${to}`, { state: { fwd } }), [navigate]);

  const next = useCallback(async () => {
    if (performance.now() - movedAt < 350) return;
    const bad = hintOverride?.() ?? check(id, session);
    if (bad) {
      setHint(bad); retrigger(btn.current, "shake"); retrigger(bodyEl.current, "pulse");
      track(id, { vtaps: 1 });
      onInvalid?.(bad);
      return;
    }
    if (onNext) { const r = await onNext(); if (r === false) return; if (typeof r === "string") { go(r); return; } }
    if (review) { movedAt = performance.now(); flush(); go("S38"); return; }   // they came from their summary to change this
    const to = nextOf(session, id);
    if (!to) return;
    movedAt = performance.now();
    reach(to);
    flush();
    if (topic && topic.screens[topic.screens.length - 1] === id && !reduce) warmLight();
    go(to);
  }, [id, session, hintOverride, onNext, onInvalid, topic, reduce, go, reach, track, flush, review]);

  const skip = useCallback(() => {
    track(id, { skips: 1 });
    if (review) { flush(); go("S38"); return; }
    const to = nextOf(session, id);
    if (!to) return;
    reach(to); flush(); go(to);
  }, [id, session, go, reach, track, flush, review]);

  const back = useCallback(() => { if (review) { go("S38", false); return; } const p = prevOf(session, id); if (p) go(p, false); else navigate("/"); }, [session, id, go, navigate, review]);

  // the hint goes away when the participant answers
  useEffect(() => { if (hint && !check(id, session)) setHint(""); }, [session, id, hint]);

  // Keyboard: Ctrl or ⌘ with Enter is Next from anywhere, including inside a text box. Enter on its own is Next only when
  // nothing that Enter would press has the focus (just after the page opens), so it never overrides a card or a button.
  const nextRef = useRef(next); nextRef.current = next;
  useEffect(() => {
    if (!footer) return;
    const onKey = (e) => {
      if (e.key !== "Enter" || e.repeat || e.isComposing || e.defaultPrevented || document.querySelector("dialog[open]")) return;
      const resting = e.target === document.body || e.target.id === "q" || e.target.id === "main";
      if (!(e.ctrlKey || e.metaKey) && !resting) return;
      e.preventDefault(); nextRef.current();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [footer]);

  // what this screen still needs, said quietly before Next is pressed (pressing it too early turns it into the alert)
  const need = REQUIRED_SCREENS.includes(id) && check(id, session) ? RULES[id] || check(id, session) : null;

  const ctx = { next, skip, back, go, setHint, hint };
  return (
    <FrameCtx.Provider value={ctx}>
      <section className={`screen ${pictureBand ? "" : "noband"} ${bodyClass}`} style={{ "--share": BAND[band] }} data-screen={id} aria-labelledby="q" key={id}>
        {pictureBand && <Band id={id} done={landmarks(session)} light={light} />}
          {arrival && <p className="arrival" role="status">{arrival}</p>}
        <div className="body" ref={bodyEl}>{children}</div>
        {footer && (
          <footer className="foot">
            {hint ? <p className="hintline" id="hintline" role="alert">{hint}</p>
              : status !== undefined || REQUIRED_SCREENS.includes(id) ? <p className="statusline" role="status">{status || need || ""}</p> : <span />}
            <div className="foot-row">
              {!noBack ? <button type="button" className="back" onClick={back}><span className="back-arrow" aria-hidden="true">←</span>{backLabel}</button> : <span />}
              <span className="foot-right">
                {extraRight}
                {optional && <button type="button" className="skip" onClick={skip}>Skip</button>}
                <span className="keyhint" aria-hidden="true">{MOD} + Enter</span>
                <button type="button" ref={btn} className="btn primary go" onClick={next} aria-keyshortcuts="Control+Enter Meta+Enter">{review ? "Back to my summary" : primary}<span className="arrow" aria-hidden="true">→</span></button>
              </span>
            </div>
          </footer>
        )}
      </section>
    </FrameCtx.Provider>
  );
}

export { displayName, TOPICS, stageOf };
