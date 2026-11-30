// The first page: how the study is going, what is waiting for the team, and whether there is a recent copy of the data.
import { useMemo, useState } from "react";
import { rowsOf, tally } from "../records.js";
import { downloadBackup } from "../exports.js";
import { PageHead, when } from "../ui.jsx";

const KEY = "fol.portal.lastBackup";
const lastBackup = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
export const BACKUP_DAYS = 7;

export default function Home({ sessions, reviews, events, sample, go, open }) {
  const rows = useMemo(() => rowsOf(sessions, reviews).filter((r) => r.status !== "bin"), [sessions, reviews]);
  const counts = tally(sessions, reviews);
  const finished = rows.filter((r) => r.finished).length;
  const waiting = rows.filter((r) => !r.reviewed).length, warned = rows.filter((r) => r.warnings.length && !r.reviewed).length;
  const recent = [...rows].sort((a, b) => (a.started < b.started ? 1 : -1)).slice(0, 6);
  const [backedUp, setBackedUp] = useState(lastBackup);
  const days = backedUp ? Math.floor((Date.now() - Date.parse(backedUp)) / 86_400_000) : null;
  const due = sessions.length > 0 && (days === null || days >= BACKUP_DAYS);
  const backup = () => {
    downloadBackup(sessions, reviews, events);
    if (sample) return;
    const now = new Date().toISOString(); try { localStorage.setItem(KEY, now); } catch { /* private window */ } setBackedUp(now);
  };

  return (
    <>
      <PageHead title="Start" sub="How the study is going, and what is waiting for you." />
      <div className="stats">
        <button type="button" className="stat act" onClick={() => go("responses", {})}><span className="sv">{rows.length}</span><span className="sk">Started</span><span className="ss">not counting the bin</span></button>
        <button type="button" className="stat act" onClick={() => go("responses", { progress: "finished" })}><span className="sv">{finished}</span><span className="sk">Finished</span><span className="ss">{rows.length ? `${Math.round((finished / rows.length) * 100)}% of those who started` : "none yet"}</span></button>
        <button type="button" className="stat act" onClick={() => go("overview")}><span className="sv">{counts.include}</span><span className="sk">Counted in analysis</span><span className="ss">{counts.exclude} excluded · {counts.test} test · {counts.bin} in the bin</span></button>
      </div>

      <div className="home-grid">
        <section className="card" aria-labelledby="todo">
          <h3 id="todo">Waiting for you</h3>
          {waiting === 0 ? <p>Every response has been reviewed.</p> : (
            <ul className="todo">
              <li><span><b>{waiting}</b> to review</span><button type="button" className="btn small ghost" onClick={() => go("responses", { attention: "new" })}>Show them</button></li>
              {warned > 0 && <li><span><b>{warned}</b> of those have a warning, such as a very quick finish</span><button type="button" className="btn small ghost" onClick={() => go("responses", { attention: "warn" })}>Show warnings</button></li>}
            </ul>
          )}
          <p className="muted small">Not reviewing a response does not hide it: it counts in analysis until you exclude it, mark it as a test or bin it.</p>
        </section>

        <section className={`card backup${due ? " due" : ""}`} aria-labelledby="bk">
          <h3 id="bk">Your own copy of the data</h3>
          <p>{sample ? "With made-up data, a copy can be downloaded to see what it holds." : backedUp ? <>Last copy from this browser: <b>{when(backedUp)}</b>{days > 0 ? ` (${days} ${days === 1 ? "day" : "days"} ago)` : ""}.</> : <b>No copy has been downloaded from this browser yet.</b>}</p>
          {due && !sample && <p>Download one after each event, and at least every {BACKUP_DAYS} days while collecting. Keep it where the research team controls access.</p>}
          <div className="actions"><button type="button" className="btn" disabled={!sessions.length} onClick={backup}>Download a full copy</button><button type="button" className="link" onClick={() => go("help")}>What is in it?</button></div>
          <p className="muted small">All responses, reviews and events, including the bin. Emails are not in it: download them from the Emails page. This is a safeguard beside the database backups, not instead of them.</p>
        </section>
      </div>

      <section className="card" aria-labelledby="recent">
        <h3 id="recent">Latest responses</h3>
        {recent.length === 0 ? <p className="muted">Nobody has taken part yet.</p> : (
          <ul className="recent">{recent.map((r) => (
            <li key={r.id}><button type="button" className="open-row" onClick={() => open(r.id, recent.map((x) => x.id))}>{r.name || "No name yet"}</button><span className="muted">{r.ref} · {when(r.started)} · {r.finished ? "finished" : "not finished"}{r.event ? ` · ${r.event}` : ""}</span></li>
          ))}</ul>
        )}
        <p><button type="button" className="link" onClick={() => go("responses", {})}>All responses</button></p>
      </section>
    </>
  );
}
