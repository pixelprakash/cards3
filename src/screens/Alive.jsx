import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "../router.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { ALIVE } from "../content/screens.js";
import { BRAND, STUDY } from "../content/landing.js";
import World from "../components/World.jsx";
import { landmarks } from "../flow/flow.js";
import { useWide } from "../hooks.js";
import { useDesign } from "../state/design.js";
import { fill, displayName } from "../state/model.js";
import { FrontCanvas, usePostcard } from "../postcard/PostcardView.jsx";
import { jpeg, sheetPng, W, H } from "../postcard/compose.js";
import { pdfFromJpegs } from "../postcard/pdf.js";
import { Turn, useReducedMotion } from "../components/ui.jsx";
import Dialog from "../components/Dialog.jsx";
import { fallbackHeadline } from "./PostcardScreen.jsx";

// S42: [Name] is alive! The end. S41 is merged in. No participant code, no withdrawal. An internal session id is kept, never shown.
export default function Alive() {
  const { session, update, flush, startNew, submitState } = useSession();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const reduce = useReducedMotion();
  const wide = useWide();
  const light = useDesign().look === "A";
  const name = displayName(session);
  const headline = session.a.S40?.headlineUsed || session.a.S40?.headline?.trim() || fallbackHeadline(session);
  const { back, front } = usePostcard(session, headline);
  const [phase, setPhase] = useState(reduce ? "done" : "lights");   // lights appear one by one for 1.2 s, then the screen settles
  const [flip, setFlip] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [mailMsg, setMailMsg] = useState("");
  const [shareMsg, setShareMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (phase === "lights") { const t = setTimeout(() => setPhase("done"), 1200); return () => clearTimeout(t); } }, [phase]);
  useEffect(() => { if (phase === "done") document.getElementById("q")?.focus({ preventScroll: true }); }, [phase]);

  const download = async (fmt) => {
    if (!front || !back.current) return;
    setBusy(true);
    try {
      const file = `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "postcard"}-2040`;
      let blob, ext;
      if (fmt === "png") { blob = await sheetPng(front, back.current); ext = "png"; }
      else { blob = await pdfFromJpegs([await jpeg(front), await jpeg(back.current)], W, H); ext = "pdf"; }
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = `${file}.${ext}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      update((p) => ({ ...p, end: { ...p.end, download: fmt } })); flush();
    } finally { setBusy(false); setSheet(false); }
  };

  const send = async () => {
    const v = email.trim();
    if (!v) { setMailOpen(false); return; }                       // blank is fine
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { setMailMsg("That email does not look right."); return; }
    setBusy(true); setMailMsg("");
    try {
      // The email goes to its own table. It carries no session id, so it cannot be linked to the answers.
      const r = await fetch("/api/email", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: v }) });
      if (!r.ok) throw new Error();
      setMailMsg("Thank you. Your email is kept apart from your answers.");
      update((p) => ({ ...p, end: { ...p.end, emailLeft: 1 } })); flush(); setEmail("");
    } catch { setMailMsg("That did not send. Please try again."); } finally { setBusy(false); }
  };

  const invite = async () => {
    update((p) => ({ ...p, end: { ...p.end, invite: 1 } })); flush();
    const url = `${location.origin}${location.pathname}${session.event ? `?e=${encodeURIComponent(session.event)}` : ""}`;
    const data = { title: BRAND.name, text: BRAND.summary, url };
    try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); setShareMsg("Link copied."); } catch { setShareMsg(url); }
  };

  return (
    <section className={`screen alive ${phase}`} style={{ "--share": 0.4 }} aria-labelledby="q">
      {(!wide || light) && <div className="hero"><World scene="alive" done={landmarks(session)} /></div>}
      <div className={`body alive-body${phase === "done" ? " show" : ""}`}>
        <h1 id="q" className="q big" tabIndex={-1}>{fill(ALIVE.heading, session)}</h1>
        <p className="lead">{ALIVE.line}</p>
        {submitState === "failed" || submitState === "refused" ? (
          <div className="receipt warn" role="alert">
            {submitState === "failed" ? (
              <>
                <p><b>Your answers haven’t reached the research team yet.</b> They are kept on this device and we are still trying. Please keep this page open.</p>
                <p><button type="button" className="btn ghost small" onClick={flush}>Try again now</button></p>
              </>
            ) : <p><b>Your answers could not be saved.</b> Please tell the research team.</p>}
          </div>
        ) : (
          <p className="receipt" role="status">{submitState === "sent" ? "✓ Your answers have reached the research team." : "Sending your answers…"}</p>
        )}
        <div className={`flipper${flip ? " front" : ""}`}>
          <canvas ref={back} className="pc side-back" role="img" aria-label={`The back of the postcard. ${headline}. From ${name}, 2040. To Today.`} width="1500" height="1000" aria-hidden={flip} />
          <div className="side-front" aria-hidden={!flip}><FrontCanvas front={front} label="The front of the postcard, made from your answers" /></div>
        </div>
        <p><button type="button" className="linklike" onClick={() => setFlip((f) => !f)}><Turn size={14} /> Turn over</button></p>
        <div className="actions">
          <button type="button" className="btn primary wide tall" onClick={() => setSheet(true)} disabled={!front}>Download postcard</button>
          <div className="quiet">
            <button type="button" className="linklike" onClick={() => setMailOpen((v) => !v)} aria-expanded={mailOpen}>Email it to me</button>
            <button type="button" className="linklike" onClick={invite}>Invite another imaginator</button>
          </div>
          {mailOpen && (
            <div className="mailbox">
              <label htmlFor="em">Leave your email if you like.</label>
              <div className="mail-row">
                <input id="em" className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }} />
                <button type="button" className="btn pill small solid" onClick={send} disabled={busy}>Send</button>
              </div>
              <p className="muted small">Your email is kept apart from your answers.</p>
              {mailMsg && <p className="note" role="status">{mailMsg}</p>}
            </div>
          )}
          {shareMsg && <p className="note" role="status">{shareMsg}</p>}
          {/* on a shared phone or laptop, the next person must be able to begin without seeing this one's postcard */}
          <button type="button" className="btn ghost wide" onClick={() => setLeaving(true)}>Start a new one</button>
        </div>
        <section className="alive-study" aria-labelledby="alive-study">
          <h2 id="alive-study" className="h2">{STUDY.title}</h2>
          <p className="muted">{STUDY.full}</p>
          <p className="alive-team"><b>{STUDY.department}</b><br />{STUDY.team.map((t) => (t.role ? `${t.name}, ${t.role}` : t.name)).join(" · ")}</p>
        </section>
      </div>
      <Dialog open={leaving} onClose={() => setLeaving(false)} label="Start a new one" className="small-sheet">
        <div className="dl">
          <h2 className="h2">Start a new one?</h2>
          <p className="muted small">This postcard will be removed from this device. Download it first if you want to keep it.{submitState === "sent" ? "" : " Answers not yet sent stay on this device and will be sent later."}</p>
          <div className="dl-btns">
            <button type="button" className="btn ghost" onClick={() => setLeaving(false)}>Keep it</button>
            <button type="button" className="btn primary" onClick={() => { setLeaving(false); startNew(); navigate("/", { replace: true }); scrollTo(0, 0); }}>Start new</button>
          </div>
        </div>
      </Dialog>
      <Dialog open={sheet} onClose={() => setSheet(false)} label="Download postcard" className="small-sheet">
        <div className="dl">
          <h2 className="h2">Download postcard</h2>
          <p className="muted small">The front and the back.</p>
          <div className="dl-btns">
            <button type="button" className="btn ghost" onClick={() => download("png")} disabled={busy}>PNG</button>
            <button type="button" className="btn ghost" onClick={() => download("pdf")} disabled={busy}>PDF</button>
          </div>
          <button type="button" className="linklike" onClick={() => setSheet(false)}>Close</button>
        </div>
      </Dialog>
    </section>
  );
}
