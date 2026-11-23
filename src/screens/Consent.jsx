import { useRef, useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { CONSENT_BULLETS, ROLES } from "../content/screens.js";
import { Chip, Tick } from "../components/ui.jsx";

// S02: information, consent and role. Order: information, consent, then role. The word "optional" is allowed here only.
export default function Consent({ openAbout }) {
  const { session, update, track } = useSession();
  const ok = Boolean(session.consent?.ok);
  const tick = () => update((p) => ({ ...p, consent: p.consent?.ok ? null : { ok: true, time: new Date().toISOString() } }));
  return (
    <Frame id="S02" band="first" primary="Continue">
      <h1 id="q" className="q" tabIndex={-1}>Before you start</h1>
      <ul className="bullets">{CONSENT_BULLETS.map((b) => <li key={b}>{b}</li>)}</ul>
      <label className="check">
        <input type="checkbox" checked={ok} onChange={tick} />
        <span className="box" aria-hidden="true">{ok && <Tick size={16} strokeWidth={3} />}</span>
        <span>I am 18 or older and agree to take part.</span>
      </label>
      {ok && (
        <div className="role" aria-live="polite">
          <h2 className="h2">Which describes you best?</h2>
          <p className="muted small">Shown after you agree.</p>
          <div className="chips" role="radiogroup" aria-label="Which describes you best?">
            {ROLES.map((r) => (
              <button key={r.code} type="button" role="radio" aria-checked={session.role === r.code} className={`chip${session.role === r.code ? " on" : ""}`}
                onClick={() => { track("S02", { changes: 1 }); update((p) => ({ ...p, role: p.role === r.code ? "" : r.code })); }}>{r.label}</button>
            ))}
          </div>
        </div>
      )}
      <p className="below"><button type="button" className="linklike" onClick={openAbout}>About this study</button></p>
    </Frame>
  );
}
