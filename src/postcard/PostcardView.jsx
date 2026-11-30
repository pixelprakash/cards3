import { useEffect, useRef, useState } from "react";
import { drawBack, drawFront, resolve } from "./compose.js";
import { displayName } from "../state/model.js";
import Loader from "../components/Loader.jsx";
import { useDesign } from "../state/design.js";

// Draws the front (from the answers) and the back (headline, stamp, postmark, address lines) on two canvases.
// `side` is which one is on show; both stay mounted so a download can use them.
export function usePostcard(session, headline) {
  const back = useRef(null);
  const [front, setFront] = useState(null);
  const name = displayName(session);
  const combo = resolve(session);
  const { look } = useDesign();   // each design draws its own postcard
  const key = JSON.stringify([name, combo, look]);
  useEffect(() => { let live = true; drawFront(name, combo).then((c) => { if (live) setFront(c); }).catch(() => {}); return () => { live = false; }; /* eslint-disable-next-line */ }, [key]);
  useEffect(() => { if (back.current) drawBack(back.current, name, headline).catch(() => {}); }, [name, headline, look]);
  return { back, front, combo };
}

export function FrontCanvas({ front, label }) {
  const ref = useRef(null);
  useEffect(() => { const c = ref.current; if (!c || !front) return; c.width = front.width; c.height = front.height; c.getContext("2d").drawImage(front, 0, 0); }, [front]);
  return (
    <div className="pc-wrap" aria-busy={!front}>
      <canvas ref={ref} className="pc" role="img" aria-label={label} width="1500" height="1000" />
      {!front && <Loader label="Drawing your postcard…" className="over" />}
    </div>
  );
}
