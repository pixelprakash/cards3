// Events: each conference or workshop gets a link that tags its responses (?e=CODE). Deleting an event only removes its
// record here; responses keep their tag.
import { useEffect, useMemo, useState } from "react";
import { Empty, Modal, PageHead } from "../ui.jsx";

const BLANK = { code: "", name: "", held_on: "", notes: "" };
const linkOf = (code) => `${location.origin}/?e=${encodeURIComponent(code)}`;

function Form({ editing, onClose, onSave }) {
  const [e, setE] = useState(BLANK), [busy, setBusy] = useState(false);
  useEffect(() => { if (editing) { setE({ ...BLANK, ...editing }); setBusy(false); } }, [editing]);
  const isNew = editing?.isNew;
  const bad = e.code && !/^[A-Za-z0-9_-]{1,40}$/.test(e.code);
  const field = (k) => ({ value: e[k], onChange: (x) => setE((v) => ({ ...v, [k]: x.target.value })) });
  const submit = async (ev) => { ev.preventDefault(); if (!e.code || bad) return; setBusy(true); const { isNew: _, ...clean } = e; if (await onSave(clean, isNew)) onClose(); setBusy(false); };
  return (
    <Modal open={Boolean(editing)} onClose={onClose} label={isNew ? "New event" : "Edit event"} className="popup">
      <form className="pad" onSubmit={submit}>
        <h2>{isNew ? "New event" : "Edit event"}</h2>
        <label className="field">Code<input {...field("code")} readOnly={!isNew} maxLength={40} placeholder="AIU-2026-DEL" required aria-invalid={bad || undefined} aria-describedby="code-help" /></label>
        <p id="code-help" className={bad ? "err" : "muted small"}>{bad ? "Use letters, numbers, - and _ only. No spaces." : isNew ? "Event, year and city. It becomes part of the link, and cannot be changed afterwards." : "The code is part of the link already given out, so it stays."}</p>
        <label className="field">Name<input {...field("name")} maxLength={120} placeholder="Annual meet, Delhi" /></label>
        <label className="field">Date<input type="date" {...field("held_on")} /></label>
        <label className="field">Notes<textarea rows={3} {...field("notes")} maxLength={1000} /></label>
        <div className="actions end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn" disabled={busy || !e.code || bad}>{busy ? "Saving…" : isNew ? "Create event" : "Save changes"}</button></div>
      </form>
    </Modal>
  );
}

export default function Events({ sessions, events, actions, go }) {
  const [editing, setEditing] = useState(null);
  const counts = useMemo(() => sessions.reduce((m, s) => { if (s.event) { const c = (m[s.event] ||= { all: 0, done: 0 }); c.all++; if (s.submittedAt) c.done++; } return m; }, {}), [sessions]);
  const unrecorded = Object.keys(counts).filter((c) => !events.some((e) => e.code === c)).sort();
  return (
    <>
      <PageHead title="Events" sub="Give each conference or workshop its own link, so its responses can be told apart.">
        <button type="button" className="btn" onClick={() => setEditing({ isNew: true })}>New event</button>
      </PageHead>
      {events.length === 0 && <Empty title="No events yet."><p className="muted">Create one to get its link.</p></Empty>}
      <ul className="record-cards">
        {events.map((e) => {
          const c = counts[e.code] || { all: 0, done: 0 };
          return (
            <li key={e.code} className="record-card">
              <div className="record-top"><h3>{e.name || e.code}</h3><p className="muted">{[e.name ? e.code : "", e.held_on && new Date(`${e.held_on}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })].filter(Boolean).join(" · ")}</p></div>
              <p className="record-count"><b>{c.all}</b> started · <b>{c.done}</b> finished</p>
              {e.notes && <p className="record-notes">{e.notes}</p>}
              <div className="linkbox"><code>{linkOf(e.code)}</code><button type="button" className="btn small ghost" onClick={() => actions.copy(linkOf(e.code))}>Copy link</button></div>
              <div className="actions">{c.all > 0 && <button type="button" className="btn small ghost" onClick={() => go("responses", { event: e.code })}>See its responses</button>}<button type="button" className="btn small ghost" onClick={() => setEditing(e)}>Edit</button><button type="button" className="btn small danger" onClick={() => actions.removeEvent(e, c.all)}>Delete…</button></div>
            </li>
          );
        })}
      </ul>
      {unrecorded.length > 0 && (
        <section className="unrecorded"><h3>Tags seen in responses, with no record yet</h3>
          <ul>{unrecorded.map((code) => <li key={code}><span><b>{code}</b> · {counts[code].all} started</span><button type="button" className="btn small ghost" onClick={() => setEditing({ isNew: true, code })}>Add details</button></li>)}</ul>
        </section>
      )}
      <Form editing={editing} onClose={() => setEditing(null)} onSave={actions.saveEvent} />
    </>
  );
}
