import { Suspense, useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { canOpen, themeOf } from "../flow/flow.js";
import { ORDER } from "../content/screens.js";
import { displayName } from "../state/model.js";
import Loader from "./Loader.jsx";
import Boundary from "./Boundary.jsx";
import { ProgressLine, SaveDot, TopicsDrawer } from "./Panels.jsx";
import WorldPane from "./WorldPane.jsx";
import DesignBar from "./DesignBar.jsx";
import LightSide from "./LightSide.jsx";
import { useDesign } from "../state/design.js";
import { BrandMark } from "./World.jsx";
import { useWide } from "../hooks.js";
import Dialog from "./Dialog.jsx";
import { About } from "../screens/About.jsx";
import { SCREENS, warmUp } from "../screens/index.jsx";
import OfflineCard from "../screens/Offline.jsx";

// Screens with no left panel, progress line or top bar (spec section 8)
const BARE = new Set(["S01", "S02", "S03", "S42"]);

function Inner() {
  const { pathname } = useLocation();
  const { session, failures, flush } = useSession();
  const id = pathname.startsWith("/s/") ? pathname.slice(3) : "S01";
  const [topics, setTopics] = useState(false);
  const [about, setAbout] = useState(false);
  const [keepGoing, setKeepGoing] = useState(false);
  const wide = useWide();
  const light = useDesign().look === "A";
  useEffect(() => { if (failures === 0) setKeepGoing(false); }, [failures]);
  const head = useRef(null);
  useEffect(() => { warmUp(); }, []);
  // the band pins under the top bar, so the bar's height is shared as a CSS variable
  const isBare = BARE.has(id);
  useEffect(() => {
    const el = head.current; if (!el || typeof ResizeObserver === "undefined") { document.documentElement.style.setProperty("--chrome-h", "0px"); return; }
    const set = () => document.documentElement.style.setProperty("--chrome-h", `${el.offsetHeight}px`);
    set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
  }, [isBare]);
  // every screen has its own page title (WCAG 2.4.2): the question, then the study name. Screens load in the background,
  // so the title follows the heading as it appears.
  useEffect(() => {
    const site = "Futures of Learning";
    let raf = 0;
    const set = () => { raf = 0; const h = document.getElementById("q")?.textContent?.trim(); document.title = h && h !== site ? `${h.slice(0, 90)} · ${site}` : `${site} | A speculative design space`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(set); };
    on();
    const root = document.getElementById("root");
    const mo = new MutationObserver(on); mo.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  if (!ORDER.includes(id)) return <Navigate to="/" replace />;
  if (!canOpen(session, id)) return <Navigate to={session.furthest === "S01" ? "/" : `/s/${session.furthest}`} replace />;

  const Screen = SCREENS[id];
  const th = themeOf(id);
  const bare = BARE.has(id);
  const offline = failures >= 2 && !keepGoing && !bare;

  return (
    <>
    <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById("main"); m?.focus(); document.getElementById("q")?.focus(); }}>Skip to the question</a>
    <DesignBar />
    <div className={`app${bare ? " bare" : ""}${id === "S01" ? " landing" : ""}`} style={{ "--t1": th.main, "--t2": th.second, "--t1t": th.text }}>
      {light && wide && !bare && <LightSide id={offline ? "S45" : id} />}
      <main className="main" id="main" tabIndex={-1}>
        {!bare && (
          <header className="chrome" ref={head}>
            <div className="chrome-row">
              {wide ? <BrandMark /> : <p className="who"><span className={`nm${displayName(session).length > 22 ? " long" : ""}`}>{displayName(session)}</span><SaveDot /></p>}
              <div className="chrome-btns">
                <button type="button" className="pill-btn" onClick={() => setTopics(true)} aria-haspopup="dialog">Topics</button>
                <button type="button" className="round-btn" onClick={() => setAbout(true)} aria-label="Help" aria-haspopup="dialog">?</button>
              </div>
            </div>
            <ProgressLine id={id} />
          </header>
        )}
        {bare && wide && id !== "S01" && <div className="bare-brand"><BrandMark /></div>}
        {(id === "S01" || id === "S02" || id === "S03") && (
          <button type="button" className="round-btn corner" onClick={() => setAbout(true)} aria-label="Help" aria-haspopup="dialog">?</button>
        )}
        {offline ? <OfflineCard onRetry={flush} onKeepGoing={() => setKeepGoing(true)} /> : <Boundary key={id}><Suspense fallback={<div className="screen" aria-busy="true"><Loader className="fill" /></div>}><Screen id={id} openAbout={() => setAbout(true)} /></Suspense></Boundary>}
      </main>
      {wide && !light && id !== "S01" && <WorldPane id={offline ? "S45" : id} nav={!bare} />}
      <Dialog open={topics} onClose={() => setTopics(false)} label="Topics"><TopicsDrawer id={id} onClose={() => setTopics(false)} /></Dialog>
      <Dialog open={about} onClose={() => setAbout(false)} label="About this study"><About onClose={() => setAbout(false)} /></Dialog>
    </div>
    </>
  );
}

export default Inner;
