// One screen's frame: painting band, the question area, and the footer (Back, Skip, Next).
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { nextOf, prevOf, topicOf, stageOf } from "../flow/flow.js";
import { check, REQUIRED_SCREENS } from "../flow/required.js";
import { BAND, TOPICS } from "../content/screens.js";
import { fill, displayName } from "../state/model.js";
import { useReducedMotion } from "./ui.jsx";

const MOTIF = {
  start: "soft hills and a river under a rising sun", gov: "a round table with people", mem: "an open doorway", people: "a tree with people under it",
  org: "steps of blocks", spaces: "a house, a workshop and a tree", ped: "a lamp over an open book", dis: "three circles that overlap",
  show: "an easel with a ribbon", work: "a water wheel", tech: "a network of lights over a person", time: "a path under three suns",
  else: "a seedling", act: "jars, pillars, one tree, a seesaw and a spring", life: "a river landscape at dusk",
};

export const FrameCtx = createContext(null);
export const useFrame = () => useContext(FrameCtx);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Play a CSS animation again without re-creating the element (so typing and focus are not lost)
function retrigger(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

export function paintingAlt(id) {
  const t = topicOf(id);
  const m = MOTIF[t?.theme] ?? MOTIF.start;
  return `Watercolour painting: ${m}`;
}

function Band({ id, light, arrival }) {
  const el = useRef(null);
  const reduce = useReducedMotion();
  // The band collapses to 64 px as the page is scrolled (spec 5.1). It stays pinned under the top bar.
  // Its full height is measured once (and on resize); a scroll only sets one CSS variable, so it never forces a layout.
  useLayoutEffect(() => {
    let raf = 0, H = 0, room = 0;
    const measure = () => {
      const b = el.current; if (!b) return;
      b.style.removeProperty("--bh"); H = b.offsetHeight;
      room = document.documentElement.scrollHeight - innerHeight;   // a short page does not collapse
      apply();
    };
    const apply = () => {
      raf = 0;
      const b = el.current; if (!b) return;
      const y = Math.min(scrollY, Math.max(0, Math.min(Math.max(0, H - 64), room - 4)));
      b.style.setProperty("--bh", `${H - y}px`);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(apply); };
    measure();
    const t = setTimeout(measure, 400);   // the page may have grown after fonts and images arrived
    addEventListener("scroll", on, { passive: true }); addEventListener("resize", measure);
    return () => { clearTimeout(t); removeEventListener("scroll", on); removeEventListener("resize", measure); cancelAnimationFrame(raf); };
  }, [id]);
  return (
    <div className="band" ref={el}>
      <img src={`/img/paintings/${id}.webp`} alt={paintingAlt(id)} width="1000" height="1000" fetchPriority="high" decoding="async" />
      {light && !reduce && <span className="warm-light" aria-hidden="true" />}
      {arrival && <p className="arrival" role="status">{arrival}</p>}
    </div>
  );
}

export default function Frame({
  id, band = "first", noBand, children, primary = "Next", footer = true, skippable, onNext, hint: hintOverride, onInvalid, backLabel = "Back", noBack, extraRight, bodyClass = "",
}) {
  const { session, track, reach, flush, update } = useSession();
  const navigate = useNavigate();
  const { state } = useLocation();
  const reduce = useReducedMotion();
  const [hint, setHint] = useState("");
  const btn = useRef(null), bodyEl = useRef(null);
  const [light, setLight] = useState(false);
  const busy = useRef(false);
  const [arrival, setArrival] = useState("");

  const topic = topicOf(id);
  const optional = skippable ?? !REQUIRED_SCREENS.includes(id);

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

  // time on this screen, and a visit
  useEffect(() => {
    let start = performance.now(), live = true;
    track(id, { visits: 1 });
    const stop = () => { if (!live) return; const ms = Math.round(performance.now() - start); live = false; if (ms > 0) track(id, { ms }); };
    const vis = () => { if (document.visibilityState === "hidden") stop(); else if (!live) { start = performance.now(); live = true; } };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); stop(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // fetch the next screen's painting quietly, so it is on show when the participant presses Next
  useEffect(() => {
    const to = nextOf(session, id);
    if (!to || to === "S40") return;
    const t = setTimeout(() => { const i = new Image(); i.decoding = "async"; i.src = `/img/paintings/${to}.webp`; }, 700);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // move focus to the question when a screen opens, so keyboard and screen reader users start in the right place
  useEffect(() => { document.getElementById("q")?.focus({ preventScroll: true }); scrollTo(0, 0); }, [id]);

  const go = useCallback((to, fwd = true) => navigate(to === "/" ? "/" : `/s/${to}`, { state: { fwd } }), [navigate]);

  const next = useCallback(async () => {
    if (busy.current) return;
    const bad = hintOverride?.() ?? check(id, session);
    if (bad) {
      setHint(bad); retrigger(btn.current, "shake"); retrigger(bodyEl.current, "pulse");
      track(id, { vtaps: 1 });
      onInvalid?.(bad);
      return;
    }
    if (onNext) { const r = await onNext(); if (r === false) return; if (typeof r === "string") { go(r); return; } }
    const to = nextOf(session, id);
    if (!to) return;
    busy.current = true;
    reach(to);
    flush();
    const last = topic && topic.screens[topic.screens.length - 1] === id;
    if (last && !reduce) { setLight(true); await sleep(600); }   // one small warm light for 0.6 s (spec 5.1)
    busy.current = false;
    go(to);
  }, [id, session, hintOverride, onNext, onInvalid, topic, reduce, go, reach, track, flush]);

  const skip = useCallback(() => {
    track(id, { skips: 1 });
    const to = nextOf(session, id);
    if (!to) return;
    reach(to); flush(); go(to);
  }, [id, session, go, reach, track, flush]);

  const back = useCallback(() => { const p = prevOf(session, id); if (p) go(p, false); else navigate("/"); }, [session, id, go, navigate]);

  // the hint goes away when the participant answers
  useEffect(() => { if (hint && !check(id, session)) setHint(""); }, [session, id, hint]);

  const ctx = { next, skip, back, go, setHint, hint };
  return (
    <FrameCtx.Provider value={ctx}>
      <section className={`screen ${noBand ? "noband" : ""} ${bodyClass}`} style={{ "--share": BAND[band] }} data-screen={id} aria-labelledby="q" key={id}>
        {!noBand && <Band id={id} light={light} arrival={arrival} />}
        <div className="body" ref={bodyEl}>{children}</div>
        {footer && (
          <footer className="foot">
            {hint ? <p className="hintline" id="hintline" role="alert">{hint}</p> : <span />}
            <div className="foot-row">
              {!noBack ? <button type="button" className="back" onClick={back}>‹ {backLabel}</button> : <span />}
              <span className="foot-right">
                {extraRight}
                {optional && <button type="button" className="skip" onClick={skip}>Skip</button>}
                <button type="button" ref={btn} className="btn primary" onClick={next}>{primary}</button>
              </span>
            </div>
          </footer>
        )}
      </section>
    </FrameCtx.Provider>
  );
}

export { displayName, TOPICS, stageOf };
