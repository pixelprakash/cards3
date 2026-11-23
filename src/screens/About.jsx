import { ABOUT } from "../content/screens.js";

// S43: About this study. Opens from the Help button. The footer pages are merged here. No withdrawal section, no code box.
export function About({ onClose }) {
  return (
    <div className="about">
      <div className="about-band"><img src="/img/paintings/S43.webp" alt="Watercolour painting: soft grey-blue hills" width="1000" height="1000" /></div>
      <div className="about-body">
        <h2 className="q">About this study</h2>
        {ABOUT.map((s) => <section key={s.h}><h3>{s.h}</h3><p className="muted">{s.p}</p></section>)}
      </div>
      <div className="sheet-foot"><button type="button" className="btn primary" onClick={onClose}>Close</button></div>
    </div>
  );
}
