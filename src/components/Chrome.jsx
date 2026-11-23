import { useEffect, useRef, useState } from "react";
import { HashRouter, Navigate, useLocation } from "react-router-dom";
import { useSession } from "../state/SessionContext.jsx";
import { canOpen, themeOf } from "../flow/flow.js";
import { ORDER } from "../content/screens.js";
import { displayName } from "../state/model.js";
import { LeftPanel, ProgressLine, SaveDot, TopicsDrawer } from "./Panels.jsx";
import Dialog from "./Dialog.jsx";
import { About } from "../screens/About.jsx";
import { SCREENS } from "../screens/index.jsx";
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
  useEffect(() => { if (failures === 0) setKeepGoing(false); }, [failures]);
  const head = useRef(null);
  // the band pins under the top bar, so the bar's height is shared as a CSS variable
  useEffect(() => {
    const el = head.current; if (!el || typeof ResizeObserver === "undefined") return;
    const set = () => document.documentElement.style.setProperty("--chrome-h", `${el.offsetHeight}px`);
    set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
  });

  if (!ORDER.includes(id)) return <Navigate to="/" replace />;
  if (!canOpen(session, id)) return <Navigate to={session.furthest === "S01" ? "/" : `/s/${session.furthest}`} replace />;

  const Screen = SCREENS[id];
  const th = themeOf(id);
  const bare = BARE.has(id);
  const offline = failures >= 2 && !keepGoing && !bare;

  return (
    <div className={`app${bare ? " bare" : ""}`} style={{ "--t1": th.main, "--t2": th.second, "--t1t": th.text }}>
      {!bare && <LeftPanel id={id} />}
      <div className="main">
        {!bare && (
          <header className="chrome" ref={head}>
            <div className="chrome-row">
              <p className="who"><span className="nm">{displayName(session)}</span><SaveDot /></p>
              <div className="chrome-btns">
                <button type="button" className="pill-btn" onClick={() => setTopics(true)}>Topics</button>
                <button type="button" className="round-btn" onClick={() => setAbout(true)} aria-label="Help">?</button>
              </div>
            </div>
            <ProgressLine id={id} />
          </header>
        )}
        {bare && (id === "S01" || id === "S02" || id === "S03") && (
          <button type="button" className="round-btn corner" onClick={() => setAbout(true)} aria-label="Help">?</button>
        )}
        {offline ? <OfflineCard onRetry={flush} onKeepGoing={() => setKeepGoing(true)} /> : <Screen id={id} openAbout={() => setAbout(true)} />}
      </div>
      <Dialog open={topics} onClose={() => setTopics(false)} label="Topics"><TopicsDrawer id={id} onClose={() => setTopics(false)} /></Dialog>
      <Dialog open={about} onClose={() => setAbout(false)} label="About this study"><About onClose={() => setAbout(false)} /></Dialog>
    </div>
  );
}

export default function Chrome() {
  return <HashRouter><Inner /></HashRouter>;
}
