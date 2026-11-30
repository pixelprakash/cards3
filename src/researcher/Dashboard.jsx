// The researcher portal: the records (responses, events, emails), the analysis over what is included, and downloads.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { makeStore } from "./api.js";
import { STATUS, inScope, refOf, rowsOf, tally } from "./records.js";
import { reportDoc } from "./documents.js";
import { Confirm, DocButtons, Empty, PageHead, ToastContext, Toasts, useToast, when } from "./ui.jsx";
import Responses, { LIST_START } from "./views/Responses.jsx";
import ResponseSheet from "./views/ResponseSheet.jsx";
import Events from "./views/Events.jsx";
import Emails from "./views/Emails.jsx";
import Export from "./views/Export.jsx";
import Home from "./views/Home.jsx";
import Help from "./views/Help.jsx";
import System from "./views/System.jsx";
import { Activities, Overview, Paradata, Questions, Statements, Words } from "./views/Analysis.jsx";

const ANALYSIS = { overview: ["Overview", Overview], questions: ["Questions", Questions], activities: ["Activities", Activities], statements: ["Statements", Statements], words: ["Words", Words], paradata: ["Paradata", Paradata] };
const NAV = [["Records", [["home", "Start"], ["responses", "Responses"], ["events", "Events"], ["emails", "Emails"]]], ["Analysis", Object.entries(ANALYSIS).map(([k, [l]]) => [k, l])], ["Data", [["export", "Download"]]], ["Help", [["help", "Guide"], ["system", "Setup check"]]]];
const PAGES = NAV.flatMap(([, list]) => list.map(([k]) => k));
const pageFromHash = () => (PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home");

const who = (rows) => (rows.length === 1
  ? <p><b>{rows[0].name || "No name yet"}</b><br />{rows[0].ref}, started {when(rows[0].started)}{rows[0].same > 0 ? ". Another response has this name: check the reference." : ""}</p>
  : <p><b>{rows.length} responses</b>: {rows.slice(0, 6).map((r) => r.ref).join(", ")}{rows.length > 6 ? ` and ${rows.length - 6} more` : ""}</p>);

export default function Dashboard({ user, sample, onSignOut }) {
  const store = useMemo(() => makeStore(sample), [sample]);
  const [page, setPage] = useState(pageFromHash);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [ask, setAsk] = useState(null);
  const [loadedAt, setLoadedAt] = useState(null);
  const toasts = useToast(), say = toasts.say;

  // The list keeps its filters, sorting and page while the team looks at other pages. Coming from a shortcut sets them.
  const list = useRef(LIST_START()), [listKey, setListKey] = useState(0);
  const go = (to, filters) => { if (filters) { list.current = LIST_START(filters); setListKey((k) => k + 1); } location.hash = to; };

  // One response opened at the side, from any page. `queue` is what the arrows step through.
  const [opened, setOpened] = useState(null);
  const dirty = useRef(false), openedRef = useRef(null);
  openedRef.current = opened;
  const openResponse = (id, queue = [id]) => {
    if (!history.state?.sheet) history.pushState({ sheet: true }, "");   // so the browser's Back closes it
    dirty.current = false; setOpened({ id, queue });
  };
  const closeSheet = () => { dirty.current = false; setOpened(null); if (history.state?.sheet) history.back(); };
  // leaving a half-written note is easy to do by accident
  const unlessUnsaved = (next) => {
    if (!dirty.current) { next(); return; }
    setAsk({ title: "Leave without saving?", action: "Leave without saving", danger: true, body: <p>Your changes to this review are not saved yet.</p>, run: async () => { dirty.current = false; next(); return true; } });
  };
  useEffect(() => {
    const back = () => {
      if (!openedRef.current || history.state?.sheet) return;
      if (dirty.current) { history.pushState({ sheet: true }, ""); unlessUnsaved(closeSheet); } else setOpened(null);
    };
    const leaving = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("popstate", back); addEventListener("beforeunload", leaving);
    return () => { removeEventListener("popstate", back); removeEventListener("beforeunload", leaving); };
  }, []);

  const nav = useRef(null), shownPage = useRef(page);
  // A new page starts at its top. On a phone the menu is one scrolling row, so bring the current page's entry into view.
  useEffect(() => {
    if (shownPage.current !== page) { shownPage.current = page; scrollTo(0, 0); }
    const bar = nav.current, here = bar?.querySelector('[aria-current="page"]');
    if (here) bar.scrollLeft += here.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - here.offsetWidth) / 2;
  }, [page, Boolean(data)]);

  const fail = useCallback((e) => { if (e.status === 401) onSignOut(); else say.bad(e.message); return false; }, []);
  const load = useCallback(async () => {
    setErr(""); setLoading(true);
    try { setData(await store.load()); setLoadedAt(new Date()); } catch (e) { if (e.status === 401) onSignOut(); else setErr(e.message); }
    setLoading(false);
  }, [store]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const on = () => setPage(pageFromHash()); addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  useEffect(() => { document.title = `${NAV.flatMap(([, l]) => l).find(([k]) => k === page)?.[1]} · Researcher portal`; }, [page]);

  const rows = useMemo(() => (data ? rowsOf(data.sessions, data.reviews) : []), [data?.sessions, data?.reviews]);

  // Every change goes to the server first and is shown only once it has been accepted.
  const act = async (work, message, undo) => { try { await work(); if (message) say.ok(message, undo ? { label: "Undo", run: undo } : undefined); return true; } catch (e) { return fail(e); } };
  const merge = (made) => setData((d) => ({ ...d, reviews: { ...d.reviews, ...made } }));
  const forget = (ids) => setData((d) => ({ ...d, reviews: Object.fromEntries(Object.entries(d.reviews).filter(([k]) => !ids.includes(k))) }));
  // put each response back as it was: its earlier decision, or not reviewed at all
  const undoTo = (before) => () => act(async () => {
    const fresh = before.filter((r) => !r.reviewed).map((r) => r.id);
    if (fresh.length) { await store.unreview(fresh); forget(fresh); }
    for (const status of Object.keys(STATUS)) { const ids = before.filter((r) => r.reviewed && r.status === status).map((r) => r.id); if (ids.length) merge(await store.saveReviews(ids, { status })); }
  }, "Undone.");
  const many = (picked) => (picked.length === 1 ? (picked[0].name || picked[0].ref) : `${picked.length} responses`);
  const setStatus = (picked, status, message) => {
    const before = picked.map(({ id, status: was, reviewed }) => ({ id, status: was, reviewed }));
    return act(async () => merge(await store.saveReviews(picked.map((r) => r.id), { status })), message, undoTo(before));
  };
  const actions = {
    review: (row, patch) => act(async () => merge(await store.saveReviews([row.id], patch)), `Review saved for ${row.ref}.`),
    mark: (picked, status) => setStatus(picked, status, `${many(picked)}: ${STATUS[status].toLowerCase()}.`),
    restore: (picked) => setStatus(picked, "include", `${many(picked)} restored and included.`),
    bin: (picked, after) => setAsk({ title: "Move to the bin?", action: "Move to bin", danger: true, body: <>{who(picked)}<p>Analysis and downloads will leave {picked.length === 1 ? "it" : "them"} out. You can restore from the bin.</p></>,
      run: async () => { const ok = await setStatus(picked, "bin", `${many(picked)} moved to the bin.`); if (ok) after?.(); return ok; } }),
    purge: (picked, after) => setAsk({ title: "Delete permanently?", action: "Delete permanently", danger: true, type: "DELETE", body: <>{who(picked)}<p>The answers and your review are erased from the database. <b>This cannot be undone.</b> An email, if one was left, is stored separately and stays.</p></>,
      run: async () => { const ids = picked.map((r) => r.id); const ok = await act(async () => { await store.deleteResponses(ids); setData((d) => ({ ...d, sessions: d.sessions.filter((s) => !ids.includes(s.id)), reviews: Object.fromEntries(Object.entries(d.reviews).filter(([k]) => !ids.includes(k))) })); }, `Deleted ${ids.length === 1 ? refOf(ids[0]) : `${ids.length} responses`} permanently.`); if (ok) after?.(); return ok; } }),
    saveEvent: (e, isNew) => act(async () => { const made = await (isNew ? store.createEvent(e) : store.updateEvent(e)); setData((d) => ({ ...d, events: isNew ? [made, ...d.events] : d.events.map((x) => (x.code === made.code ? made : x)) })); }, isNew ? "Event created." : "Event saved."),
    removeEvent: (e, n) => setAsk({ title: "Delete this event?", action: "Delete event", danger: true, body: <><p><b>{e.name || e.code}</b></p><p>{n ? `Its ${n} ${n === 1 ? "response stays" : "responses stay"}, still tagged ${e.code}.` : "No responses carry this tag."} Its link goes on working.</p></>,
      run: () => act(async () => { await store.deleteEvent(e.code); setData((d) => ({ ...d, events: d.events.filter((x) => x.code !== e.code) })); }, "Event deleted.") }),
    copy: async (link) => { try { await navigator.clipboard.writeText(link); say.ok("Link copied."); } catch { say.bad("Could not copy. Select the link and copy it by hand."); } },
    health: (ai) => store.health(ai).catch((e) => { if (e.status === 401) onSignOut(); throw e; }),
    emails: () => store.emails().catch((e) => { if (e.status === 401) onSignOut(); throw e; }),
    saveEmail: (id, email) => act(() => (id ? store.updateEmail(id, email) : store.addEmail(email)), id ? "Address corrected." : "Address added."),
    removeEmail: (m, after) => setAsk({ title: "Delete this address?", action: "Delete address", danger: true, body: <><p><b>{m.email}</b></p><p>It is erased from the database. This cannot be undone.</p></>,
      run: async () => { const ok = await act(() => store.deleteEmail(m.id), "Address deleted."); if (ok) after?.(); return ok; } }),
  };

  const counts = data ? tally(data.sessions, data.reviews) : null;
  const included = useMemo(() => (data ? inScope(data.sessions, data.reviews, "included") : []), [data?.sessions, data?.reviews]);
  const unreviewed = included.filter((s) => !data.reviews[s.id]).length;
  const [aTitle, Analysis] = ANALYSIS[page] || [];
  const report = () => ({ doc: reportDoc(included, { counts, unreviewed }), name: "summary-report" });

  // the response that is open, and its neighbours among those it was opened with
  const openRow = opened ? rows.find((r) => r.id === opened.id) : null;
  const still = opened ? opened.queue.filter((id) => rows.some((r) => r.id === id)) : [];
  const place = opened ? still.indexOf(opened.id) : -1;
  const step = (d) => setOpened((o) => (still[place + d] ? { ...o, id: still[place + d] } : o));

  return (
    <ToastContext.Provider value={toasts}>
      <div className="portal">
        <a className="skip-link" href="#dash-main" onClick={(e) => { e.preventDefault(); document.getElementById("dash-main")?.focus(); }}>Skip to the content</a>
        <header className="top">
          <div className="brandline"><span className="mark" aria-hidden="true" /><div><h1>Futures of Learning</h1><p>Researcher portal{sample ? " · made-up data, nothing is saved" : ""}</p></div></div>
          <div className="who-bar">{loadedAt && <span className="muted small">Data as of {loadedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>}<span className="muted user">{user}</span><button type="button" className="btn small ghost" onClick={load} disabled={loading}>{loading ? "Loading…" : "Refresh"}</button><button type="button" className="btn small ghost" onClick={onSignOut}>Sign out</button></div>
        </header>
        <div className="shell">
          <nav className="side" aria-label="Sections" ref={nav}>
            {NAV.map(([group, items]) => (
              <div key={group} className="navgroup"><p>{group}</p>
                {items.map(([k, l]) => <a key={k} href={`#${k}`} aria-current={page === k ? "page" : undefined}>{l}{k === "responses" && counts ? <span className="n">{data.sessions.length - counts.bin}</span> : null}{k === "events" && data ? <span className="n">{data.events.length}</span> : null}</a>)}
              </div>
            ))}
          </nav>
          <main id="dash-main" tabIndex={-1}>
            {err && <p className="err" role="alert">{err} <button type="button" className="link" onClick={load}>Try again</button></p>}
            {!data && !err && <p className="muted">Loading…</p>}
            {data && page === "home" && <Home sessions={data.sessions} reviews={data.reviews} events={data.events} sample={sample} go={go} open={openResponse} />}
            {data && page === "responses" && <Responses key={listKey} memory={list} rows={rows} actions={actions} open={openResponse} />}
            {page === "help" && <Help />}
            {page === "system" && <System actions={actions} />}
            {data && page === "events" && <Events sessions={data.sessions.filter((s) => data.reviews[s.id]?.status !== "bin")} events={data.events} actions={actions} go={go} />}
            {data && page === "emails" && <Emails actions={actions} />}
            {data && page === "export" && <Export rows={rows} sessions={data.sessions} reviews={data.reviews} report={report} />}
            {data && Analysis && (
              <>
                <PageHead title={aTitle} sub={`Counts the ${included.length} included ${included.length === 1 ? "response" : "responses"}${unreviewed ? ` (${unreviewed} not reviewed yet)` : ""}. Left out: ${counts.exclude} excluded, ${counts.test} test, ${counts.bin} in the bin.`}>
                  <button type="button" className="link" onClick={() => go("responses", {})}>Change what is included</button>
                  <span className="report-get"><span className="muted small">Full report</span><DocButtons what="the summary report" make={report} disabled={!included.length} /></span>
                </PageHead>
                {included.length ? <Analysis list={included} rows={rows} open={openResponse} /> : <Empty title="Nothing to analyse yet."><p className="muted">No response is included.</p></Empty>}
              </>
            )}
          </main>
        </div>
        <ResponseSheet row={openRow || null} actions={actions} onClose={() => unlessUnsaved(closeSheet)} onClosed={closeSheet} onDirty={(v) => { dirty.current = v; }}
          position={place >= 0 && still.length > 1 ? `${place + 1} of ${still.length}` : ""}
          onPrev={place > 0 ? () => unlessUnsaved(() => step(-1)) : null} onNext={place >= 0 && place < still.length - 1 ? () => unlessUnsaved(() => step(1)) : null} />
        <Confirm ask={ask} onClose={() => setAsk(null)} />
        <Toasts page />
      </div>
    </ToastContext.Provider>
  );
}
