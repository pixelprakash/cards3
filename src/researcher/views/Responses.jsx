// Responses: find them, read them, and decide what analysis should count. The participant's answers are only ever read;
// what the research team changes (status, tags, note) is its own record, and deleting goes by way of the bin.
import { useEffect, useMemo, useState } from "react";
import { ROLE_NAMES, STATUS, filterRows, rowsOf, sortRows, stoppedAt } from "../records.js";
import { Empty, PageHead, when } from "../ui.jsx";
import ResponseSheet from "./ResponseSheet.jsx";

const PAGE = 50;
const START = { q: "", status: "open", progress: "", event: "", role: "", attention: "" };

export default function Responses({ sessions, reviews, actions, preset }) {
  const rows = useMemo(() => rowsOf(sessions, reviews), [sessions, reviews]);
  const [f, setF] = useState(() => ({ ...START, ...preset }));
  const [sort, setSort] = useState({ key: "started", dir: "desc" });
  const [picked, setPicked] = useState(() => new Set());
  const [openId, setOpenId] = useState(null);
  const [queue, setQueue] = useState([]);
  const [page, setPage] = useState(0);

  const shown = useMemo(() => sortRows(filterRows(rows, f), sort.key, sort.dir), [rows, f, sort]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), at = Math.min(page, pages - 1);
  const onPage = shown.slice(at * PAGE, (at + 1) * PAGE);
  const events = useMemo(() => [...new Set(rows.map((r) => r.event).filter(Boolean))].sort(), [rows]);
  const inBin = rows.filter((r) => r.status === "bin").length;
  // a selection never reaches rows that the filters have hidden
  const selected = shown.filter((r) => picked.has(r.id));
  useEffect(() => { setPicked(new Set()); setPage(0); }, [f]);

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (id) => setPicked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const all = onPage.length > 0 && onPage.every((r) => picked.has(r.id));
  const toggleAll = () => setPicked((p) => { const n = new Set(p); for (const r of onPage) all ? n.delete(r.id) : n.add(r.id); return n; });
  const done = (promise) => promise.then((ok) => { if (ok !== false) setPicked(new Set()); });
  const filtered = f.q || f.progress || f.event || f.role || f.attention || f.status !== "open";

  const Th = ({ k, children }) => (
    <th scope="col" aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="sort" onClick={() => setSort((s) => ({ key: k, dir: s.key === k && s.dir === "desc" ? "asc" : "desc" }))}>{children}<span aria-hidden="true">{sort.key === k ? (sort.dir === "asc" ? " ↑" : " ↓") : ""}</span></button>
    </th>
  );

  const open = openId && rows.find((r) => r.id === openId);
  const openRow = (id) => { setQueue(shown.map((r) => r.id)); setOpenId(id); };
  const still = queue.filter((id) => id === openId || rows.some((r) => r.id === id));
  const place = openId ? still.indexOf(openId) : -1;
  const step = (d) => { if (still[place + d]) setOpenId(still[place + d]); };

  return (
    <>
      <PageHead title="Responses" sub="One row for each person who started. Answers are never edited; your review is kept beside them." />
      <div className="toolbar">
        <label className="grow">Search<input type="search" value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="Name, reference, tag, note or their words" /></label>
        <label>Review<select value={f.status} onChange={(e) => set("status", e.target.value)}><option value="open">Not in the bin</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{k === "bin" ? `${v} (${inBin})` : v}</option>)}</select></label>
        <label>Show<select value={f.attention} onChange={(e) => set("attention", e.target.value)}><option value="">Everything</option><option value="new">Not reviewed yet</option><option value="warn">With a warning</option></select></label>
        <label>Progress<select value={f.progress} onChange={(e) => set("progress", e.target.value)}><option value="">Any</option><option value="finished">Finished</option><option value="unfinished">Not finished</option></select></label>
        <label>Event<select value={f.event} onChange={(e) => set("event", e.target.value)}><option value="">Any</option>{events.map((x) => <option key={x}>{x}</option>)}<option value="(none)">No event tag</option></select></label>
        <label>Role<select value={f.role} onChange={(e) => set("role", e.target.value)}><option value="">Any</option>{Object.entries(ROLE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
      <div className="count-line">
        <p role="status">{shown.length} {shown.length === 1 ? "response" : "responses"}{filtered ? " match" : ""}</p>
        {filtered ? <button type="button" className="link" onClick={() => setF(START)}>Clear filters</button> : null}
      </div>

      {selected.length > 0 && (
        <div className="bulk" role="region" aria-label="Selected responses">
          <p><b>{selected.length}</b> selected</p>
          {f.status === "bin" ? (<>
            <button type="button" className="btn small" onClick={() => done(actions.restore(selected))}>Restore</button>
            <button type="button" className="btn small danger" onClick={() => actions.purge(selected, () => setPicked(new Set()))}>Delete permanently…</button>
          </>) : (<>
            <button type="button" className="btn small ghost" onClick={() => done(actions.mark(selected, "include"))}>Include</button>
            <button type="button" className="btn small ghost" onClick={() => done(actions.mark(selected, "exclude"))}>Exclude</button>
            <button type="button" className="btn small ghost" onClick={() => done(actions.mark(selected, "test"))}>Mark as test</button>
            <button type="button" className="btn small danger" onClick={() => actions.bin(selected, () => setPicked(new Set()))}>Move to bin…</button>
          </>)}
          <button type="button" className="link" onClick={() => setPicked(new Set())}>Clear selection</button>
        </div>
      )}

      {rows.length === 0 ? <Empty title="Nobody has taken part yet."><p className="muted">Responses appear here as soon as someone agrees to take part.</p></Empty>
        : shown.length === 0 ? <Empty title={f.status === "bin" ? "The bin is empty." : "Nothing matches these filters."}>{filtered && <button type="button" className="btn ghost" onClick={() => setF(START)}>Clear filters</button>}</Empty>
          : (
            <div className="table-wrap">
              <table className="tbl records">
                <thead><tr>
                  <th scope="col" className="tick"><input type="checkbox" checked={all} onChange={toggleAll} aria-label="Select all on this page" /></th>
                  <Th k="name">Response</Th><Th k="started">Started</Th><Th k="event">Event</Th><Th k="role">Role</Th><Th k="progress">Progress</Th><Th k="minutes">Minutes</Th><Th k="status">Review</Th>
                </tr></thead>
                <tbody>
                  {onPage.map((r) => (
                    <tr key={r.id} className={picked.has(r.id) ? "picked" : ""}>
                      <td className="tick"><input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name || "response without a name"}, ${r.ref}`} /></td>
                      <td data-label="Response" className="who-cell">
                        <button type="button" className="open-row" onClick={() => openRow(r.id)}>{r.name || <i>No name yet</i>}</button>
                        <span className="meta"><span className="ref">{r.ref}</span>{r.same > 0 && <span className="flag">same name as {r.same} other{r.same === 1 ? "" : "s"}</span>}{r.note && <span className="has-note">note</span>}{r.warnings.map((w) => <span className="warn-tag" key={w}>{w}</span>)}</span>
                      </td>
                      <td data-label="Started">{when(r.started)}</td>
                      <td data-label="Event">{r.event || "–"}</td>
                      <td data-label="Role">{ROLE_NAMES[r.role] || "–"}</td>
                      <td data-label="Progress">{r.finished ? <span className="state done">Finished</span> : <span className="state">Stopped: {stoppedAt(r.furthest)}</span>}</td>
                      <td data-label="Minutes">{r.minutes || "–"}</td>
                      <td data-label="Review"><span className={`pill ${r.status}`}>{STATUS[r.status]}</span>{!r.reviewed && <span className="unreviewed">not reviewed</span>}{r.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="btn small ghost" disabled={at === 0} onClick={() => setPage(at - 1)}>← Previous</button>
          <span>Page {at + 1} of {pages}</span>
          <button type="button" className="btn small ghost" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next →</button>
        </nav>
      )}

      <ResponseSheet row={open || null} actions={actions} onClose={() => setOpenId(null)}
        position={place >= 0 ? `${place + 1} of ${still.length}` : ""} onPrev={place > 0 ? () => step(-1) : null} onNext={place >= 0 && place < still.length - 1 ? () => step(1) : null} />
    </>
  );
}
