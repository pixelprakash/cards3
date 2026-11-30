// Responses: find them, read them, and decide what analysis should count. The participant's answers are only ever read;
// what the research team changes (status, tags, note) is its own record, and deleting goes by way of the bin.
import { useEffect, useMemo, useRef, useState } from "react";
import { DESIGN_NAMES, ROLE_NAMES, STATUS, filterRows, inScope, sortRows, statusLabel, stoppedAt } from "../records.js";
import { responsesDoc } from "../documents.js";
import { downloadXlsx } from "../exports.js";
import { DocButtons, Empty, PageHead, when } from "../ui.jsx";

const PAGE = 50;
const START = { q: "", status: "open", progress: "", event: "", role: "", design: "", attention: "" };
// what the list remembers between visits
export const LIST_START = (filters = {}) => ({ f: { ...START, ...filters }, sort: { key: "started", dir: "desc" }, page: 0 });
// the quick views: what to look at, one tap each
const VIEWS = [["All", "open", ""], ["To review", "open", "new"], ["Warnings", "open", "warn"], ["Excluded", "exclude", ""], ["Test", "test", ""], ["Bin", "bin", ""]];
const SORTS = [["started|desc", "Newest first"], ["started|asc", "Oldest first"], ["name|asc", "Name, A to Z"], ["minutes|asc", "Quickest first"], ["minutes|desc", "Longest first"], ["progress|desc", "Progress, finished first"]];

export default function Responses({ rows, actions, memory, open }) {
  const [f, setF] = useState(memory.current.f);
  const [sort, setSort] = useState(memory.current.sort);
  const [page, setPage] = useState(memory.current.page);
  const [picked, setPicked] = useState(() => new Set());
  const [more, setMore] = useState(Boolean(f.progress || f.event || f.role || f.design));
  useEffect(() => { memory.current = { f, sort, page }; }, [f, sort, page]);

  const shown = useMemo(() => sortRows(filterRows(rows, f), sort.key, sort.dir), [rows, f, sort]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), at = Math.min(page, pages - 1);
  const onPage = shown.slice(at * PAGE, (at + 1) * PAGE);
  const events = useMemo(() => [...new Set(rows.map((r) => r.event).filter(Boolean))].sort(), [rows]);
  const countFor = (status, attention) => filterRows(rows, { status, attention }).length;
  // a selection never reaches rows that the filters have hidden
  const selected = shown.filter((r) => picked.has(r.id));
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setPicked(new Set()); setPage(0); }, [f]);

  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const toggle = (id) => setPicked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const all = onPage.length > 0 && onPage.every((r) => picked.has(r.id));
  const toggleAll = () => setPicked((p) => { const n = new Set(p); for (const r of onPage) all ? n.delete(r.id) : n.add(r.id); return n; });
  const clear = () => setPicked(new Set());
  const done = (promise) => promise.then((ok) => { if (ok !== false) clear(); });
  const extra = [f.progress, f.event, f.role, f.design].filter(Boolean).length;
  const filtered = f.q || extra;
  const openRow = (id) => open(id, shown.map((r) => r.id));
  const excel = () => { const ids = new Set(selected.map((r) => r.id)); const reviews = Object.fromEntries(selected.filter((r) => r.reviewed).map((r) => [r.id, { id: r.id, status: r.status, tags: r.tags, note: r.note }])); downloadXlsx(rows.filter((r) => ids.has(r.id)).map((r) => r.s), reviews, `${selected.length} chosen responses`); };

  const Th = ({ k, children }) => (
    <th scope="col" aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="sort" onClick={() => setSort((s) => ({ key: k, dir: s.key === k && s.dir === "desc" ? "asc" : "desc" }))}>{children}<span aria-hidden="true">{sort.key === k ? (sort.dir === "asc" ? " ↑" : " ↓") : ""}</span></button>
    </th>
  );
  const sortValue = `${sort.key}|${sort.dir}`;

  return (
    <>
      <PageHead title="Responses" sub="One row for each person who started. Answers are never edited; your review is kept beside them." />
      <div className="views" role="group" aria-label="Which responses">
        {VIEWS.map(([name, status, attention]) => <button key={name} type="button" aria-pressed={f.status === status && f.attention === attention} onClick={() => set({ status, attention })}>{name} <span className="n">{countFor(status, attention)}</span></button>)}
      </div>
      <div className="find">
        <label className="grow"><span className="sr-only">Search</span><input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search names, words, tags…" /></label>
        <button type="button" className="btn ghost" aria-expanded={more} aria-controls="more-filters" onClick={() => setMore(!more)}>Filters{extra ? ` (${extra})` : ""}</button>
        <label className="sort-pick"><span className="sr-only">Sort by</span><select value={sortValue} onChange={(e) => { const [key, dir] = e.target.value.split("|"); setSort({ key, dir }); }}>{!SORTS.some(([v]) => v === sortValue) && <option value={sortValue}>Sorted by a column</option>}{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      {more && (
        <div className="toolbar" id="more-filters">
          <label>Progress<select value={f.progress} onChange={(e) => set({ progress: e.target.value })}><option value="">Any</option><option value="finished">Finished</option><option value="unfinished">Not finished</option></select></label>
          <label>Event<select value={f.event} onChange={(e) => set({ event: e.target.value })}><option value="">Any</option>{events.map((x) => <option key={x}>{x}</option>)}<option value="(none)">No event tag</option></select></label>
          <label>Role<select value={f.role} onChange={(e) => set({ role: e.target.value })}><option value="">Any</option>{Object.entries(ROLE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Design (A/B)<select value={f.design} onChange={(e) => set({ design: e.target.value })}><option value="">Any</option>{Object.entries(DESIGN_NAMES).map(([k, v]) => <option key={k || "none"} value={k || "none"}>{v}</option>)}</select></label>
        </div>
      )}
      <div className="count-line">
        <p role="status">{shown.length} {shown.length === 1 ? "response" : "responses"}{filtered ? (shown.length === 1 ? " matches" : " match") : ""}</p>
        {filtered ? <button type="button" className="link" onClick={() => set({ q: "", progress: "", event: "", role: "", design: "" })}>Clear search and filters</button> : null}
      </div>

      {selected.length > 0 && (
        <div className="bulk" role="region" aria-label="Selected responses">
          <p><b>{selected.length}</b> selected</p>
          {all && shown.length > selected.length && <button type="button" className="link" onClick={() => setPicked(new Set(shown.map((r) => r.id)))}>Select all {shown.length}</button>}
          {f.status === "bin" ? (<>
            <button type="button" className="btn small" onClick={() => done(actions.restore(selected))}>Restore</button>
            <button type="button" className="btn small danger" onClick={() => actions.purge(selected, clear)}>Delete permanently…</button>
          </>) : (<>
            <button type="button" className="btn small ghost" onClick={() => done(actions.mark(selected, "include"))}>Include</button>
            <button type="button" className="btn small ghost" onClick={() => done(actions.mark(selected, "exclude"))}>Exclude</button>
            <button type="button" className="btn small ghost" onClick={() => done(actions.mark(selected, "test"))}>Mark as test</button>
            <button type="button" className="btn small danger" onClick={() => actions.bin(selected, clear)}>Move to bin…</button>
            <span className="bulk-get"><span className="small">Download</span><DocButtons what="the chosen responses" make={() => ({ doc: responsesDoc(selected, { scope: "Chosen by the research team" }), name: "chosen-responses" })} /><button type="button" className="btn small ghost" onClick={excel}>Excel</button></span>
          </>)}
          <button type="button" className="link" onClick={clear}>Clear selection</button>
        </div>
      )}

      {rows.length === 0 ? <Empty title="Nobody has taken part yet."><p className="muted">Responses appear here as soon as someone agrees to take part.</p></Empty>
        : shown.length === 0 ? <Empty title={filtered ? "Nothing matches." : f.status === "bin" ? "The bin is empty." : f.attention === "new" ? "Every response has been reviewed." : "Nothing here."}>{filtered ? <button type="button" className="btn ghost" onClick={() => set({ q: "", progress: "", event: "", role: "", design: "" })}>Clear search and filters</button> : null}</Empty>
          : (
            <div className="table-wrap">
              <table className="tbl records">
                <thead><tr>
                  <th scope="col" className="tick"><label><input type="checkbox" checked={all} onChange={toggleAll} aria-label="Select all on this page" /><span className="tick-words" aria-hidden="true">Select all on this page</span></label></th>
                  <Th k="name">Response</Th><Th k="started">Started</Th><Th k="event">Event</Th><Th k="progress">Progress</Th><Th k="minutes">Minutes</Th><Th k="status">Review</Th>
                </tr></thead>
                <tbody>
                  {onPage.map((r) => (
                    <tr key={r.id} className={picked.has(r.id) ? "picked" : ""} onClick={(e) => { if (!e.target.closest("button, input, label, a, .tick") && !String(getSelection())) openRow(r.id); }}>
                      <td className="tick"><input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name || "response without a name"}, ${r.ref}`} /></td>
                      <td data-label="Response" className="who-cell">
                        <button type="button" className="open-row" onClick={() => openRow(r.id)}>{r.name || <i>No name yet</i>}</button>
                        <span className="meta"><span className="ref">{r.ref}</span>{r.role && <span>{ROLE_NAMES[r.role] || r.role}</span>}{r.design && <span>{r.design === "mixed" ? "Saw both designs" : `Design ${r.design}`}</span>}{r.same > 0 && <span className="shared">name shared with {r.same}</span>}{r.note && <span className="has-note">has a note</span>}</span>
                        {r.warnings.length > 0 && <span className="meta">{r.warnings.map((w) => <span className="warn-tag" key={w}>{w}</span>)}</span>}
                      </td>
                      <td data-label="Started" className="nowrap">{when(r.started)}</td>
                      <td data-label="Event" className="nowrap">{r.event || "–"}</td>
                      <td data-label="Progress">{r.finished ? <span className="state done">Finished</span> : <span className="state">Stopped: {stoppedAt(r.furthest)}</span>}</td>
                      <td data-label="Minutes">{r.minutes || "–"}</td>
                      <td data-label="Review"><span className={`pill ${r.status === "include" && !r.reviewed ? "todo" : r.status}`} title={r.reviewed ? STATUS[r.status] : "Not reviewed yet: analysis counts it"}>{statusLabel(r)}</span>{r.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="btn small ghost" disabled={at === 0} onClick={() => { setPage(at - 1); scrollTo(0, 0); }}>← Previous</button>
          <span>Page {at + 1} of {pages}</span>
          <button type="button" className="btn small ghost" disabled={at >= pages - 1} onClick={() => { setPage(at + 1); scrollTo(0, 0); }}>Next →</button>
        </nav>
      )}
    </>
  );
}
