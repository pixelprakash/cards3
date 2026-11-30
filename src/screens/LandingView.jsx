// The landing page, as plain markup with no browser-only code, so it can also be written into index.html at build time
// (search engines and first paint see the real words before any JavaScript runs). Wording: src/content/landing.js.
import { useState } from "react";
import { BRAND, HERO, INQUIRY, QUOTE, STUDY } from "../content/landing.js";
import World, { BrandMark, PlaceIcon } from "../components/World.jsx";
import HeroTwo from "../components/HeroTwo.jsx";
import { useDesign } from "../state/design.js";

const Arrow = () => (
  <span className="arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
);
export const BeginButton = ({ onClick, label = BRAND.begin }) => (
  <button type="button" className="btn lime begin" onClick={onClick}>{label}<Arrow /></button>
);

// Which opening picture: 1 (the sunrise, as in the research pack), 2 or 3 (a university, painted two ways), or 4 (a paper
// university rising from an open book).
// With the switch on, a visitor's choice is remembered on their device, and ?hero=1 to 4 in the address picks one.
// With it off (HERO.toggle in content/landing.js), everyone sees HERO.version.
const HERO_KEY = "ib.hero";
const firstHero = (prebuilt) => {
  if (prebuilt || !HERO.toggle || typeof window === "undefined") return HERO.version;
  const asked = new URLSearchParams(location.search).get("hero");
  let kept = null; try { kept = localStorage.getItem(HERO_KEY); } catch { /* storage can be blocked */ }
  const v = Number(asked || kept);
  return HERO.looks.some((l) => l.v === v) ? v : HERO.version;
};

// `prebuilt` is the copy written into index.html: it leaves out the picture far down the page (the app draws it).
export default function LandingView({ welcome, onBegin, onContinue, onStartNew, onAbout, prebuilt = false }) {
  const [hero, setHero] = useState(() => firstHero(prebuilt));
  const light = useDesign().look === "A";   // design A has one opening picture: the pack's launch painting
  const painted = !light && hero > 1;
  const pickHero = (v) => { setHero(v); try { localStorage.setItem(HERO_KEY, String(v)); } catch { /* storage can be blocked */ } };
  return (
    <div className="screen landing-page">
      <section className={`hero-screen look-${light ? 1 : hero}${painted ? " painted" : ""}`} aria-labelledby="q">
        {painted ? <HeroTwo key={hero} look={hero} /> : <World scene="launch" uid="hero" className="hero-art" />}
        <div className="hero-top">{welcome && <BrandMark light={!light} />}</div>
        <div className="hero-copy">
          {welcome ? (
            <>
              <h1 id="q" className="hero-title welcome" tabIndex={-1}>Welcome back to <em>{welcome.name}</em></h1>
              <p className="hero-lead">You stopped at: {welcome.stopped}.</p>
            </>
          ) : (
            <>
              <h1 id="q" className="hero-title" tabIndex={-1}>Futures of <em>Learning</em></h1>
              <p className="hero-lead">{BRAND.summary}</p>
            </>
          )}
        </div>
        <div className="hero-cta">
          {welcome ? (
            <>
              <BeginButton onClick={onContinue} label="Continue" />
              <button type="button" className="pill-link" onClick={onStartNew}>Start a new one instead</button>
            </>
          ) : (
            <>
              <BeginButton onClick={onBegin} />
              <p className="time-note">{BRAND.time}</p>
            </>
          )}
        </div>
        {HERO.toggle && !prebuilt && !light && (
          <div className="hero-switch" role="group" aria-label="Opening picture">
            {HERO.looks.map((look) => <button key={look.v} type="button" aria-pressed={hero === look.v} aria-label={`Version ${look.v}: ${look.name}`} title={look.name} onClick={() => pickHero(look.v)}>V{look.v}</button>)}
          </div>
        )}
      </section>

      <section className="band-inquiry" aria-labelledby="inq">
        <div className="wrap">
          <div className="inquiry-grid">
            <div>
              <h2 id="inq" className="statement">{INQUIRY.line} <em>{INQUIRY.accent}</em></h2>
              <p className="statement-note">{INQUIRY.note}</p>
            </div>
            <div className="stamps" aria-hidden="true">
              {["mem", "people", "opening"].map((p) => <span className="stamp" key={p}>{!prebuilt && <PlaceIcon scene={p} />}<i /></span>)}
              <span className="stamp blank"><span /><i /></span>
            </div>
          </div>
        </div>
      </section>

      <section className="band-study" aria-labelledby="study">
        <div className="wrap study-grid">
        <div className="study-intro">
          <h2 id="study" className="section-title">{STUDY.title}</h2>
          <p className="section-lead">{STUDY.neutral}</p>
        </div>
        <div className="study-people">
          <p className="dept">{STUDY.department}</p>
          <ul>{STUDY.team.map((t) => <li key={t.name}><span className="who-name">{t.name}</span>{t.role && <span className="who-role">{t.role}</span>}</li>)}</ul>
        </div>
        </div>
      </section>

      <section className="band-quote" aria-label="Quote">
        <figure className="wrap">
          <blockquote><p>“{QUOTE.text}”</p></blockquote>
          <figcaption><b>{QUOTE.by}</b>, {QUOTE.role}</figcaption>
        </figure>
      </section>

      <section className="band-final" aria-label={BRAND.begin}>
        {!prebuilt && <World scene="opening" uid="final" className="final-art" decorative />}
        <div className="final-cta">
          {welcome ? <BeginButton onClick={onContinue} label="Continue" /> : <BeginButton onClick={onBegin} />}
          {!welcome && <p className="time-note">{BRAND.time}</p>}
        </div>
      </section>

      <footer className="site-foot">
        <p><b>{BRAND.name}</b><br />{STUDY.department}</p>
        <div className="foot-links">
          <button type="button" className="foot-link" onClick={onAbout}>About this study</button>
          {/* for the research team: the page asks for a password, and search engines are told to leave it out */}
          <a className="foot-link" href="/researcher" rel="nofollow">Researcher sign-in</a>
        </div>
      </footer>
    </div>
  );
}
