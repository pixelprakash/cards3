// The researcher portal: the records (responses, events, emails), the analysis over what is included, and downloads.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { makeStore } from "./api.js";
import { STATUS, inScope, refOf, tally } from "./records.js";
import { Confirm, Empty, PageHead, useToast, when } from "./ui.jsx";
import Responses from "./views/Responses.jsx";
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
  const [preset, setPreset] = useState({ n: 0, filters: {} });   // filters chosen on the Start page, handed to the list
  const [loadedAt, setLoadedAt] = useState(null);
  const go = (to, filters = {}) => { setPreset((p) => ({ n: p.n + 1, filters })); location.hash = to; };
  const [toasts, toast] = useToast();
  const nav = useRef(null), shownPage = useRef(page);
  // A new page starts at its top. On a phone the menu is one scrolling row, so bring the current page's entry into view.
  useEffect(() => {
    if (shownPage.current !== page) { shownPage.current = page; scrollTo(0, 0); }
    const bar = nav.current, here = bar?.querySelector('[aria-current="page"]');
    if (here) bar.scrollLeft += here.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - here.offsetWidth) / 2;
  }, [page, Boolean(data)]);

  const fail = useCallback((e) => { if (e.status === 401) onSignOut(); else toast.bad(e.message); return false; }, []);
  const load = useCallback(async () => {
    setErr(""); setLoading(true);
    try { setData(await store.load()); setLoadedAt(new Date()); } catch (e) { if (e.status === 401) onSignOut(); else setErr(e.message); }
    setLoading(false);
  }, [store]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const on = () => setPage(pageFromHash()); addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  useEffect(() => { document.title = `${NAV.flatMap(([, l]) => l).find(([k]) => k === page)?.[1]} · Researcher portal`; }, [page]);

  // Every change goes to the server first and is shown only once it has been accepted.
  const act = async (work, message) => { try { await work(); if (message) toast.ok(message); return true; } catch (e) { return fail(e); } };
  const reviewMany = (rows, patch, message) => act(async () => { const made = await store.saveReviews(rows.map((r) => r.id), patch); setData((d) => ({ ...d, reviews: { ...d.reviews, ...made } })); }, message);
  const many = (rows) => (rows.length === 1 ? (rows[0].name || rows[0].ref) : `${rows.length} responses`);
  const actions = {
    review: (row, patch) => reviewMany([row], patch, `Review saved for ${row.ref}.`),
    mark: (rows, status) => reviewMany(rows, { status }, `${many(rows)}: ${STATUS[status].toLowerCase()}.`),
    restore: (rows) => reviewMany(rows, { status: "include" }, `${many(rows)} restored and included.`),
    bin: (rows, after) => setAsk({ title: "Move to the bin?", action: "Move to bin", danger: true, body: <>{who(rows)}<p>Analysis and downloads will leave {rows.length === 1 ? "it" : "them"} out. You can restore from the bin.</p></>,
      run: async () => { const ok = await reviewMany(rows, { status: "bin" }, `${many(rows)} moved to the bin.`); if (ok) after?.(); return ok; } }),
    purge: (rows, after) => setAsk({ title: "Delete permanently?", action: "Delete permanently", danger: true, type: "DELETE", body: <>{who(rows)}<p>The answers and your review are erased from the database. <b>This cannot be undone.</b> An email, if one was left, is stored separately and stays.</p></>,
      run: async () => { const ids = rows.map((r) => r.id); const ok = await act(async () => { await store.deleteResponses(ids); setData((d) => ({ ...d, sessions: d.sessions.filter((s) => !ids.includes(s.id)), reviews: Object.fromEntries(Object.entries(d.reviews).filter(([k]) => !ids.includes(k))) })); }, `Deleted ${ids.length === 1 ? refOf(ids[0]) : `${ids.length} responses`} permanently.`); if (ok) after?.(); return ok; } }),
    saveEvent: (e, isNew) => act(async () => { const made = await (isNew ? store.createEvent(e) : store.updateEvent(e)); setData((d) => ({ ...d, events: isNew ? [made, ...d.events] : d.events.map((x) => (x.code === made.code ? made : x)) })); }, isNew ? "Event created." : "Event saved."),
    removeEvent: (e, n) => setAsk({ title: "Delete this event?", action: "Delete event", danger: true, body: <><p><b>{e.name || e.code}</b></p><p>{n ? `Its ${n} ${n === 1 ? "response stays" : "responses stay"}, still tagged ${e.code}.` : "No responses carry this tag."} Its link goes on working.</p></>,
      run: () => act(async () => { await store.deleteEvent(e.code); setData((d) => ({ ...d, events: d.events.filter((x) => x.code !== e.code) })); }, "Event deleted.") }),
    copy: async (link) => { try { await navigator.clipboard.writeText(link); toast.ok("Link copied."); } catch { toast.bad("Could not copy. Select the link and copy it by hand."); } },
    health: (ai) => store.health(ai).catch((e) => { if (e.status === 401) onSignOut(); throw e; }),
    emails: () => store.emails().catch((e) => { if (e.status === 401) onSignOut(); throw e; }),
    saveEmail: (id, email) => act(() => (id ? store.updateEmail(id, email) : store.addEmail(email)), id ? "Address corrected." : "Address added."),
    removeEmail: (m, after) => setAsk({ title: "Delete this address?", action: "Delete address", danger: true, body: <><p><b>{m.email}</b></p><p>It is erased from the database. This cannot be undone.</p></>,
      run: async () => { const ok = await act(() => store.deleteEmail(m.id), "Address deleted."); if (ok) after?.(); return ok; } }),
  };

  const counts = data ? tally(data.sessions, data.reviews) : null;
  const included = data ? inScope(data.sessions, data.reviews, "included") : [];
  const [aTitle, Analysis] = ANALYSIS[page] || [];

  return (
    <div className="portal">
      <a className="skip-link" href="#dash-main" onClick={(e) => { e.preventDefault(); document.getElementById("dash-main")?.focus(); }}>Skip to the content</a>
      <header className="top">
        <div className="brandline"><span className="mark" aria-hidden="true" /><div><h1>Futures of Learning</h1><p>Researcher portal{sample ? " · made-up data, nothing is saved" : ""}</p></div></div>
        <div className="who-bar">{loadedAt && <span className="muted small">Data as of {loadedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>}<span className="muted user">{user}</span><button type="button" className="btn small ghost" onClick={load} disabled={loading}>{loading ? "Loading…" : "Refresh"}</button><button type="button" className="btn small ghost" onClick={onSignOut}>Sign out</button></div>
      </header>
      <div className="shell">
        <nav className="side" aria-label="Sections" ref={nav}>
          {NAV.map(([group, list]) => (
            <div key={group} className="navgroup"><p>{group}</p>
              {list.map(([k, l]) => <a key={k} href={`#${k}`} onClick={() => setPreset((p) => ({ n: p.n + 1, filters: {} }))} aria-current={page === k ? "page" : undefined}>{l}{k === "responses" && counts ? <span className="n">{data.sessions.length - counts.bin}</span> : null}{k === "events" && data ? <span className="n">{data.events.length}</span> : null}</a>)}
            </div>
          ))}
        </nav>
        <main id="dash-main" tabIndex={-1}>
          {err && <p className="err" role="alert">{err} <button type="button" className="link" onClick={load}>Try again</button></p>}
          {!data && !err && <p className="muted">Loading…</p>}
          {data && page === "home" && <Home sessions={data.sessions} reviews={data.reviews} events={data.events} sample={sample} go={go} />}
          {data && page === "responses" && <Responses key={preset.n} preset={preset.filters} sessions={data.sessions} reviews={data.reviews} actions={actions} />}
          {page === "help" && <Help />}
          {page === "system" && <System actions={actions} />}
          {data && page === "events" && <Events sessions={data.sessions.filter((s) => data.reviews[s.id]?.status !== "bin")} events={data.events} actions={actions} />}
          {data && page === "emails" && <Emails actions={actions} />}
          {data && page === "export" && <Export sessions={data.sessions} reviews={data.reviews} />}
          {data && Analysis && (
            <>
              <PageHead title={aTitle} sub={`Counts the ${included.length} included ${included.length === 1 ? "response" : "responses"}. Left out: ${counts.exclude} excluded, ${counts.test} test, ${counts.bin} in the bin.`}><a className="link" href="#responses">Change what is included</a></PageHead>
              {included.length ? <Analysis list={included} /> : <Empty title="Nothing to analyse yet."><p className="muted">No response is included.</p></Empty>}
            </>
          )}
        </main>
      </div>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
      {toasts}
    </div>
  );
}
