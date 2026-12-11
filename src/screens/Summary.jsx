// S38: Meet [Name]. First a short summary of the participant's answers, each with a way back to change it. Then, only if
// they ask, a design-fiction story: one possible day in the place they imagined. It is theirs to edit, rewrite or
// discard, their answers are never changed by it, and nothing is shown as a story unless the AI really wrote it.
// The research team's brief: "turn answers into design fiction" (30 November 2026). Also the only place to change the
// name (one time), just before the postcard.
import { useEffect, useMemo, useRef, useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { useNavigate } from "../router.jsx";
import { displayName } from "../state/model.js";
import { gather } from "../summary/answers.js";
import { STALE_MS, answersMark, useStory } from "../summary/useStory.js";
import { storyText, storyTitle, swap } from "../summary/text.js";
import { POSTCARD, STORY } from "../content/screens.js";
import { AutoInput, Pencil, Tick } from "../components/ui.jsx";
import Loader from "../components/Loader.jsx";

const named = (text, name) => text.replaceAll("{name}", name);

export default function Summary() {
  const { session, update, track, noteJump, reach, flush } = useSession();
  const { write, cancel } = useStory();
  const navigate = useNavigate();
  const name = displayName(session);
  const ai = session.ai;
  const items = useMemo(() => gather(session), [session.a, session.name]);
  const [editName, setEditName] = useState(false);
  const [editText, setEditText] = useState(false);
  const [val, setVal] = useState(name);
  const [mine, setMine] = useState(Boolean(ai?.includeReflection));
  const [replace, setReplace] = useState(false);
  const summary = useRef(null);
  const [, setTick] = useState(0);

  // a request cut off by closing the page would wait for ever
  const waiting = ai?.status === "pending" && Date.now() - Date.parse(ai.at || 0) < STALE_MS;
  const has = ai?.status === "done" && ai.use === "story";
  // also when a new story could not be made after an earlier one was removed
  const failed = !waiting && !has && (ai?.status === "failed" || ai?.status === "pending" || Boolean(ai?.problem));
  const text = storyText(session), title = storyTitle(session);
  const changed = has && ai.factsHash && ai.factsHash !== answersMark(session, ai.includeReflection);

  const patch = (more) => update((p) => ({ ...p, ai: { ...(p.ai || {}), ...more } }));
  const create = (mode = "new") => { setEditText(false); setReplace(false); track("S38", { changes: 1 }); write(mode, mine); };
  // keeping only the summary: the story, if there is one, is set aside and used nowhere, and the way goes on
  const summaryOnly = () => {
    cancel();
    track("S38", { changes: 1 });
    update((p) => {
      const onCard = p.a.S40?.headlineFrom === "story";
      const made = Boolean(p.ai?.text);
      // a story still being written is no longer wanted
      const status = p.ai?.status === "pending" ? (made ? "done" : "cancelled") : p.ai?.status;
      return { ...p, ai: { ...(p.ai || {}), status, problem: "", use: made ? "removed" : "summary only", onPostcard: false }, a: onCard ? { ...p.a, S40: { ...p.a.S40, headline: "", headlineFrom: "" } } : p.a };
    });
    flush();
  };

  // "Keep the summary only" in the page itself also goes on, as the button at the foot does
  const keepAndGo = () => { summaryOnly(); reach("S39"); navigate("/s/S39", { state: { fwd: true } }); };

  const edit = (screen) => { if (screen !== "S38") noteJump("S38", screen); navigate(`/s/${screen}`, { state: { fwd: false, review: true } }); };
  const toList = () => { summary.current?.scrollIntoView({ block: "start" }); summary.current?.querySelector("button")?.focus({ preventScroll: true }); };

  const saveText = (t) => { track("S38", { changes: 1 }); update((p) => ({ ...p, ai: { ...p.ai, editText: t, edited: t.trim() !== storyText({ ...p, ai: { ...p.ai, editText: "" } }).trim() } })); };
  const headline = title.slice(0, POSTCARD.max);
  const onCard = Boolean(ai?.onPostcard && session.a.S40?.headlineFrom === "story");
  const useOnCard = () => {
    track("S38", { changes: 1 });
    update((p) => (onCard
      ? { ...p, ai: { ...p.ai, onPostcard: false }, a: { ...p.a, S40: { ...(p.a.S40 || {}), headline: "", headlineFrom: "" } } }
      : { ...p, ai: { ...p.ai, onPostcard: true }, a: { ...p.a, S40: { ...(p.a.S40 || {}), headline, headlineFrom: "story" } } }));
  };
  const answer = (check) => { track("S38", { changes: 1 }); patch({ check }); if (check === "edit") setEditText(true); if (check === "remove") create("strict"); };

  const canRename = !session.name.changed;
  const saveName = () => {
    const n = val.trim().replace(/\s+/g, " ");
    setEditName(false);
    if (n.length < 2 || n.length > 46 || n === name) return;
    track("S38", { changes: 1 });
    update((p) => ({ ...p, name: { ...p.name, final: n, changed: true }, ai: p.ai ? { ...p.ai, editText: swap(p.ai.editText, name, n) } : p.ai }));
  };
  useEffect(() => { if (!has) setEditText(false); }, [has]);
  // a request cut off by a reload stops waiting when its time is up, and an earlier story comes back
  useEffect(() => {
    if (ai?.status !== "pending") return;
    if (!waiting) { if (ai.text) patch({ status: "done", problem: "unavailable" }); return; }
    const t = setTimeout(() => setTick((n) => n + 1), Math.max(0, Date.parse(ai.at) + STALE_MS - Date.now()) + 50);
    return () => clearTimeout(t);
  }, [ai?.status, ai?.at, waiting]);

  // the button at the foot is the one next step: make the story, or go on
  const offer = !has && !waiting && !failed;
  return (
    <Frame id="S38" band="first" skippable={false} primary={offer ? STORY.create : waiting ? STORY.waiting : has ? `This is ${name}` : STORY.goOn}
      onNext={offer ? () => { create(); scrollTo(0, 0); return false; } : waiting ? () => false : has ? undefined : () => { summaryOnly(); }}>
      <div className="meet-h">
        <h1 id="q" className="q" tabIndex={-1}>{named(STORY.heading, name)}</h1>
        {canRename && <button type="button" className="round-btn sm" onClick={() => { setVal(name); setEditName(true); }} aria-label="Edit name"><Pencil size={16} /></button>}
      </div>

      {editName && (
        <div className="editbox edit-name">
          <label htmlFor="nn">Would you like to change the name of {name}?</label>
          <AutoInput id="nn" className="field serif" value={val} maxLength={46} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveName(); }} />
          <p className="muted small">You can change it one time. Then it is used on the postcard.</p>
          <div><button type="button" className="btn pill small solid" onClick={saveName}>Save name</button> <button type="button" className="linklike" onClick={() => setEditName(false)}>Cancel</button></div>
        </div>
      )}

      <div className="story-area" aria-live="polite" aria-busy={waiting}>
        {waiting && (
          <>
            <Loader label={`Writing one possible day at ${name}…`} />
            <div className="skeleton" aria-hidden="true"><i /><i /><i /><i /></div>
            <p><button type="button" className="linklike" onClick={keepAndGo}>{STORY.keep}</button></p>
          </>
        )}
        {failed && (
          <div className="story-note" role="status">
            <p><b>{STORY.unavailable}</b></p>
            <p>{ai?.problem === "busy" ? STORY.busy : STORY.safe}</p>
            <p><button type="button" className="btn ghost small" onClick={() => create()}>Try again</button></p>
          </div>
        )}
        {has && (
          <article className="fiction" aria-labelledby="story-title">
            <p className="fiction-note">{STORY.fiction}</p>
            <h2 id="story-title">{title}</h2>
            {editText
              ? <textarea className="field serif-body" rows={14} maxLength={6000} value={text} onChange={(e) => saveText(e.target.value)} aria-label="Edit the story" />
              : text.split(/\n{2,}/).map((p, i) => <p key={i} className="story">{p}</p>)}
            {ai.problem && <p className="story-note" role="status">{ai.problem === "busy" ? STORY.busy : STORY.again}</p>}
            {changed && <p className="story-note">You changed answers after this story was written. “Try another version” includes them.</p>}

            <div className="story-actions">
              <button type="button" className="btn ghost small" aria-pressed={editText} onClick={() => setEditText((v) => !v)}>{editText ? "Done editing" : "Edit story"}</button>
              <button type="button" className="btn ghost small" onClick={() => (ai.edited && !replace ? setReplace(true) : create())}>{replace ? "Replace my edits with a new version" : "Try another version"}</button>
              <button type="button" className="btn ghost small" aria-pressed={onCard} onClick={useOnCard}>{onCard ? "✓ Title is on my postcard" : "Use this on my postcard"}</button>
            </div>
            {onCard && <p className="muted small" role="status">The title is your postcard headline. You can change it on the postcard.</p>}

            <fieldset className="story-check">
              <legend>{STORY.check}</legend>
              <div className="chips tight" role="radiogroup">
                {[["yes", "Yes"], ["edit", "Edit"], ["remove", "Remove details"]].map(([k, l]) => <button key={k} type="button" role="radio" className="chip" aria-checked={ai.check === k || (k === "remove" && ai.removedDetails && !ai.check)} onClick={() => answer(k)}>{l}</button>)}
              </div>
              {ai.removedDetails && <p className="muted small">The story was rewritten to leave out added details.</p>}
              {ai.review?.length > 0 && <div className="story-list"><h3>Please check: added or missing</h3><ul>{ai.review.map((r, i) => <li key={i}>{r}</li>)}</ul></div>}
              {ai.choices?.length > 0 && <div className="story-list"><h3>Choices shown in this story</h3><ul>{ai.choices.map((r, i) => <li key={i}>{r}</li>)}</ul></div>}
            </fieldset>
            <p><button type="button" className="linklike" onClick={() => { summaryOnly(); toList(); }}>Remove the story and keep the summary only</button></p>
          </article>
        )}
      </div>

      <section className="review-list" ref={summary} aria-labelledby="yours">
        <h2 id="yours" className="h2">{has ? "Your answers, to check the story against" : "Your answers"}</h2>
        <dl>
          {items.map((it) => (
            <div key={it.screen + it.key}>
              <dt>{it.label}</dt><dd>{it.shown}</dd>
              <button type="button" className="linklike" onClick={() => edit(it.screen)} aria-label={`Edit: ${it.label}`}>Edit</button>
            </div>
          ))}
        </dl>
        {items.length === 0 && <p className="muted">No answers to show yet.</p>}
      </section>

      {offer && (
        <section className="story-offer" aria-label="A story from your answers">
          <p className="lead">{STORY.intro}</p>
          <label className="check small">
            <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /><span className="box" aria-hidden="true">{mine && <Tick size={14} strokeWidth={3} />}</span>
            <span>Include my reflection in the story<span className="muted small"> It may quote words you typed. Without this, your written answers are not sent to the AI.</span></span>
          </label>
          <div className="story-actions">
            <button type="button" className="btn ghost small" onClick={toList}>Edit my choices</button>
            <button type="button" className="btn ghost small" onClick={keepAndGo}>{STORY.keep}</button>
          </div>
          {ai?.use === "removed" && <p className="muted small">You removed the story. Your summary is kept, and you can make a new one.</p>}
        </section>
      )}
    </Frame>
  );
}
