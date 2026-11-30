// Emails: the people who asked to hear about the work. Kept apart from the answers, so there is deliberately no time,
// no order and no way from an address to a response.
import { useCallback, useEffect, useState } from "react";
import { downloadEmails } from "../exports.js";
import { Empty, Modal, PageHead } from "../ui.jsx";

const OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Form({ editing, onClose, onSave }) {
  const [email, setEmail] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (editing) { setEmail(editing.email || ""); setBusy(false); } }, [editing]);
  const submit = async (e) => { e.preventDefault(); if (!OK.test(email.trim())) return; setBusy(true); if (await onSave(editing.id, email.trim())) onClose(); setBusy(false); };
  return (
    <Modal open={Boolean(editing)} onClose={onClose} label={editing?.id ? "Correct an address" : "Add an address"} className="popup">
      <form className="pad" onSubmit={submit}>
        <h2>{editing?.id ? "Correct an address" : "Add an address"}</h2>
        <label className="field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} autoComplete="off" /></label>
        {!editing?.id && <p className="muted small">Add only someone who has asked to receive updates.</p>}
        <div className="actions end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn" disabled={busy || !OK.test(email.trim())}>{busy ? "Saving…" : "Save"}</button></div>
      </form>
    </Modal>
  );
}

export default function Emails({ actions }) {
  const [list, setList] = useState(null), [error, setError] = useState(""), [q, setQ] = useState(""), [editing, setEditing] = useState(null);
  const load = useCallback(() => { setError(""); actions.emails().then(setList).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const shown = (list || []).filter((x) => x.email.includes(q.trim().toLowerCase()));
  return (
    <>
      <PageHead title="Emails" sub="Kept apart from the answers. Listed alphabetically: nothing links an address to a response.">
        <button type="button" className="btn ghost" disabled={!list?.length} onClick={() => downloadEmails(list)}>Download CSV</button>
        <button type="button" className="btn" onClick={() => setEditing({})}>Add address</button>
      </PageHead>
      {error && <p className="err" role="alert">{error} <button type="button" className="link" onClick={load}>Try again</button></p>}
      {!list && !error && <p className="muted">Loading…</p>}
      {list && list.length === 0 && <Empty title="No one has left an email yet." />}
      {list && list.length > 0 && (
        <>
          <div className="toolbar"><label className="grow">Search<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
          <p className="count-line" role="status">{shown.length} of {list.length}</p>
          <ul className="mail-list">
            {shown.map((m) => (
              <li key={m.id}><span>{m.email}</span><span className="actions">
                <button type="button" className="btn small ghost" onClick={() => setEditing(m)} aria-label={`Edit ${m.email}`}>Edit</button>
                <button type="button" className="btn small danger" onClick={() => actions.removeEmail(m, load)} aria-label={`Delete ${m.email}`}>Delete…</button>
              </span></li>
            ))}
          </ul>
        </>
      )}
      <Form editing={editing} onClose={() => setEditing(null)} onSave={async (id, email) => { const ok = await actions.saveEmail(id, email); if (ok) load(); return ok; }} />
    </>
  );
}
