import { useEffect, useMemo, useState } from "react";
import { BEGINS, CHOICE, ORDER, ASSESSMENT } from "../content/screens.js";
import * as M from "./metrics.js";
import { labelOf, optLabel, wide } from "./data.js";
import { deleteSession, loadEmails, loadSessions } from "./api.js";
import { downloadEmails, downloadJson, downloadLong, downloadWide, downloadXlsx } from "./exports.js";
import { makeSamples } from "./sample.js";

const TABS = [["overview", "Overview"], ["questions", "Questions"], ["activities", "Activities"], ["statements", "Statements"], ["words", "Words"], ["paradata", "Paradata"], ["people", "Participants"], ["download", "Download"]];
const SCREEN_NAMES = { S01: "Launch", S02: "Consent", S03: "Name", S04: "Opening", S05: "First learner", S06: "Decisions", S07: "Decisions (2)", S08: "Joining", S09: "Taking part", S10: "Who helps", S12: "Roles", S13: "Organisation", S15: "Spaces", S14: "Learning moment", S17: "Halfway", S18: "Subjects", S19: "Assessment", S20: "Credentials", S22: "Work", S24: "AI and tech", S25: "AI activities", S27: "Time", S29: "Anything else", S30: "Tokens", S31: "Practices", S32: "First practice", S33: "Tensions", S35: "How it begins", S36: "Statements 1–6", S37: "Statements 7–12", S38: "Meet [Name]", S39: "Looking back", S40: "Postcard", S42: "Alive" };

const Bar = ({ value, max, label, n, pctText }) => (
  <li className="barrow"><span className="bl">{label}</span><span className="bt"><i style={{ width: `${max ? Math.max(1, (value / max) * 100) : 0}%` }} /></span><span className="bn">{n ?? value}{pctText ? ` · ${pctText}` : ""}</span></li>
);
const Stat = ({ k, v, sub }) => <div className="stat"><p className="sv">{v}</p><p className="sk">{k}</p>{sub && <p className="ss">{sub}</p>}</div>;
const Card = ({ title, sub, children }) => <section className="card"><h3>{title}</h3>{sub && <p className="muted small">{sub}</p>}{children}</section>;
const Own = ({ list }) => (list.length ? <details><summary>{list.length} own {list.length === 1 ? "answer" : "answers"}</summary><ul className="plain">{list.map((t, i) => <li key={i}>{t}</li>)}</ul></details> : null);

function Overview({ list }) {
  const o = useMemo(() => M.overview(list), [list]);
  const max = Math.max(1, ...o.funnel.map((f) => f.n));
  return (
    <>
      <div className="stats">
        <Stat k="Started" v={o.started} /><Stat k="Agreed to take part" v={o.consented} /><Stat k="Reached halfway" v={o.halfway} sub={`${M.pct(o.halfway, o.consented)}% of those who agreed`} />
        <Stat k="Finished" v={o.submitted} sub={`${o.completion}% of those who agreed`} /><Stat k="Median time" v={`${o.medianMinutes} min`} sub="of those who finished" /><Stat k="Chose more detail" v={o.detail} sub="the S18–S29 path" />
      </div>
      <div className="grid2">
        <Card title="Where people stopped" sub="How many reached each screen. A tall drop shows a screen to look at.">
          <ul className="bars funnel">{o.funnel.map((f) => <Bar key={f.id} value={f.n} max={max} label={`${f.id} ${SCREEN_NAMES[f.id] || ""}`} />)}</ul>
        </Card>
        <div className="col">
          <Card title="By event"><ul className="bars">{o.byEvent.map(([k, n]) => <Bar key={k} value={n} max={o.byEvent[0][1]} label={k === "(none)" ? "No event tag" : k} />)}</ul></Card>
          <Card title="By role (those who agreed)"><ul className="bars">{o.byRole.map(([k, n]) => <Bar key={k} value={n} max={o.byRole[0][1]} label={{ STU: "Student", FAC: "Faculty or researcher", ADM: "Administrator", POL: "Policymaker", OTH: "Other", "(none)": "Not said" }[k] || k} />)}</ul></Card>
          <Card title="By device"><ul className="bars">{o.byDevice.map(([k, n]) => <Bar key={k} value={n} max={o.byDevice[0][1]} label={k} />)}</ul></Card>
          <Card title="The ending"><p>{o.emails} left an email · {o.invites} tapped invite</p><p className="muted small">Downloads: {o.downloads.map(([k, n]) => `${k === "(none)" ? "none" : k.toUpperCase()} ${n}`).join(" · ") || "none"}</p></Card>
        </div>
      </div>
    </>
  );
}

function Questions({ list }) {
  const qs = useMemo(() => M.questions(list), [list]);
  const asm = useMemo(() => M.assessment(list), [list]);
  return (
    <div className="grid2 wrap">
      {qs.map((q) => { const max = Math.max(1, ...q.rows.map((r) => r.n)); return (
        <Card key={q.id} title={`${q.id} · ${q.q}`} sub={`${q.n} answered`}>
          <ul className="bars">{q.rows.map((r) => <Bar key={r.code} value={r.n} max={max} label={r.label.replace("{name}", "[Name]")} n={r.n} pctText={`${M.pct(r.n, q.n)}%`} />)}</ul>
          {q.main && <p className="muted small">Main choice: {q.main.map(([c, n]) => `${c === "NONE" ? "No single group" : optLabel(q.id, c)} ${n}`).join(" · ")}</p>}
          <Own list={q.own} />
        </Card>); })}
      {asm.map((r) => { const max = Math.max(1, ...r.rows.map((x) => x.n)); return (
        <Card key={r.title} title={`S19 · ${r.title}`} sub={`${r.n} answered`}>
          <ul className="bars">{r.rows.map((x) => <Bar key={x.code} value={x.n} max={max} label={x.label} pctText={`${M.pct(x.n, r.n)}%`} />)}</ul><Own list={r.own} />
        </Card>); })}
    </div>
  );
}

function Activities({ list }) {
  const tk = M.tokens(list), pr = M.practices(list), tn = M.tensions(list), bg = M.begins(list);
  return (
    <div className="grid2 wrap">
      <Card title="S30 · Where effort and resources go" sub={`${tk.n} placed 20 tokens. Average tokens per jar; “top” = the jar with the most tokens (this picks the postcard colour).`}>
        <ul className="bars">{tk.rows.map((r) => <Bar key={r.code} value={r.mean} max={10} label={r.name} n={`${r.mean} avg`} pctText={`top for ${r.top}`} />)}</ul>
      </Card>
      <Card title="S31 · Familiar practices" sub={`${pr.n} took part. Keep / Change / Drop / left blank.`}>
        <table className="tbl"><thead><tr><th scope="col">Practice</th><th scope="col">Keep</th><th scope="col">Change</th><th scope="col">Drop</th><th scope="col">Blank</th></tr></thead><tbody>{pr.rows.map((r) => <tr key={r.code}><td>{r.label}</td><td>{r.K}</td><td>{r.C}</td><td>{r.D}</td><td>{r.blank}</td></tr>)}</tbody></table>
        {pr.changes.length > 0 && <details><summary>How they would change them ({pr.changes.length})</summary><ul className="plain">{pr.changes.map((c, i) => <li key={i}><b>{c.practice}:</b> {c.how}</li>)}</ul></details>}
        {pr.own.length > 0 && <details><summary>Practices people added ({pr.own.length})</summary><ul className="plain">{pr.own.map((c, i) => <li key={i}>{c.label} ({c.v || "blank"}){c.how ? `: ${c.how}` : ""}</li>)}</ul></details>}
      </Card>
      <Card title="S33 · Tensions" sub={`${tn.n} chose at least one pair. 0 = left pole, 100 = right pole, 50 = balanced. Dots show where people placed the ball (11 positions).`}>
        <table className="tbl"><thead><tr><th scope="col">Pair</th><th scope="col">Chosen</th><th scope="col">Mean lean</th><th scope="col">Moved ball</th><th scope="col">Spread</th></tr></thead><tbody>{tn.rows.map((r) => (
          <tr key={r.code}><td>{r.a} ↔ {r.b}</td><td>{r.n}</td><td>{r.n ? r.mean : "–"}</td><td>{r.moved}</td><td><span className="spark" aria-label={`Spread: ${r.bins.join(", ")}`}>{r.bins.map((b, i) => <i key={i} style={{ height: `${Math.min(26, 3 + b * 6)}px` }} />)}</span></td></tr>))}</tbody></table>
        {tn.own.length > 0 && <details><summary>Pairs people added ({tn.own.length})</summary><ul className="plain">{tn.own.map((t, i) => <li key={i}>{t.pair} (lean {t.lean})</li>)}</ul></details>}
      </Card>
      <Card title="S35 · How it begins" sub={`${bg.n} answered`}>
        <h4>Who starts it</h4><ul className="bars">{bg.who.map((o) => <Bar key={o.code} value={o.n} max={Math.max(1, ...bg.who.map((x) => x.n))} label={o.label} />)}</ul>
        <h4>Why it starts (main reason · any)</h4><ul className="bars">{bg.why.map((o) => <Bar key={o.code} value={o.n} max={Math.max(1, ...bg.why.map((x) => x.n))} label={o.label} n={`${o.main} main · ${o.n}`} />)}</ul>
        <Own list={bg.turning} />
      </Card>
    </div>
  );
}

function Statements({ list }) {
  const st = useMemo(() => M.statements(list), [list]);
  return (
    <>
      <div className="stats"><Stat k="EEA score (items 1–6)" v={st.EEA.mean || "–"} sub={`SD ${st.EEA.sd} · ${st.EEA.n} complete`} /><Stat k="CIO score (items 7–12)" v={st.CIO.mean || "–"} sub={`SD ${st.CIO.sd} · ${st.CIO.n} complete`} /></div>
      <Card title="The 12 statements" sub="1 = Strongly disagree … 5 = Strongly agree. Scores are the mean of the six items on each scale.">
        <table className="tbl stm"><thead><tr><th scope="col">#</th><th scope="col">Statement</th><th scope="col">n</th><th scope="col">Mean</th><th scope="col">SD</th><th scope="col">1</th><th scope="col">2</th><th scope="col">3</th><th scope="col">4</th><th scope="col">5</th></tr></thead><tbody>{st.rows.map((r, i) => <tr key={r.code}><td>{i + 1}</td><td>{r.text}</td><td>{r.n}</td><td>{r.mean}</td><td>{r.sd}</td>{r.dist.map((d, k) => <td key={k}>{d}</td>)}</tr>)}</tbody></table>
        <p className="muted small">Item codes ({st.rows.map((r) => r.code).join(", ")}) are in the downloads only.</p>
      </Card>
    </>
  );
}

function Words({ list }) {
  const all = useMemo(() => M.words(list), [list]);
  const [f, setF] = useState(""); const [qq, setQ] = useState("");
  const fields = useMemo(() => [...new Set(all.map((w) => w.field))], [all]);
  const rows = all.filter((w) => (!f || w.field === f) && (!qq || w.text.toLowerCase().includes(qq.toLowerCase())));
  return (
    <>
      <div className="filters"><select value={f} onChange={(e) => setF(e.target.value)} aria-label="Question"><option value="">All questions</option>{fields.map((x) => <option key={x} value={x}>{labelOf(x)}</option>)}</select>
        <input placeholder="Search the words" value={qq} onChange={(e) => setQ(e.target.value)} aria-label="Search" /><span className="muted">{rows.length} of {all.length}</span></div>
      <ul className="words">{rows.slice(0, 400).map((w, i) => <li key={i}><p>{w.text}</p><p className="muted small">{labelOf(w.field)} · {w.name || "no name"}{w.event ? ` · ${w.event}` : ""}</p></li>)}</ul>
      {rows.length > 400 && <p className="muted">Showing the first 400. Download the answers to read them all.</p>}
    </>
  );
}

function Paradata({ list }) {
  const p = useMemo(() => M.paradata(list), [list]);
  return (
    <>
      <div className="stats"><Stat k="Save failures" v={p.saveFail} sub={`${p.withFail} participants`} /><Stat k="AI summaries written" v={p.aiDone} /><Stat k="AI failed" v={p.aiFailed} sub="answers were shown as a list" /><Stat k="AI text edited" v={p.aiEdited} /></div>
      <Card title="Each screen" sub="Median seconds, skips, taps on Next without a required answer (validation taps) and changes, summed over everyone.">
        <table className="tbl"><thead><tr><th scope="col">Screen</th><th scope="col">Seen</th><th scope="col">Median s</th><th scope="col">Skips</th><th scope="col">Validation taps</th><th scope="col">Changes</th><th scope="col">Went back</th></tr></thead>
          <tbody>{p.rows.filter((r) => r.seen).map((r) => <tr key={r.id}><td>{r.id} {SCREEN_NAMES[r.id] || ""}</td><td>{r.seen}</td><td>{r.medianSec}</td><td>{r.skips}</td><td>{r.vtaps}</td><td>{r.changes}</td><td>{r.revisits}</td></tr>)}</tbody></table>
      </Card>
    </>
  );
}

function People({ list, onDelete, canDelete }) {
  const [open, setOpen] = useState(null);
  const rows = useMemo(() => list.map((s) => ({ s, w: wide(s) })).sort((a, b) => Date.parse(b.w.started) - Date.parse(a.w.started)), [list]);
  const sel = open && rows.find((r) => r.s.id === open);
  return (
    <div className="people">
      <table className="tbl"><thead><tr><th scope="col">Started</th><th scope="col">Name</th><th scope="col">Event</th><th scope="col">Role</th><th scope="col">Device</th><th scope="col">Reached</th><th scope="col">Minutes</th></tr></thead><tbody>
        {rows.map(({ s, w }) => <tr key={s.id} className={open === s.id ? "on" : ""} onClick={() => setOpen(s.id)}>
          <td>{w.started.slice(0, 16).replace("T", " ")}</td><td><button type="button" className="rowbtn" aria-expanded={open === s.id} onClick={(e) => { e.stopPropagation(); setOpen(s.id); }}>{w.name_final || w.name_first || "No name yet"}</button></td><td>{w.event || "–"}</td><td>{w.role || "–"}</td><td>{w.device || "–"}</td><td>{w.submitted ? "Finished" : w.furthest}</td><td>{w.total_seconds ? Math.round(w.total_seconds / 6) / 10 : "–"}</td></tr>)}
      </tbody></table>
      {sel && (
        <aside className="sheet" aria-label="Participant">
          <header><h3>{sel.w.name_final || sel.w.name_first || "No name yet"}</h3><button className="btn ghost small" onClick={() => setOpen(null)}>Close</button></header>
          <p className="muted small">{sel.s.id}</p>
          <dl>{Object.entries(sel.w).filter(([k, v]) => v !== "" && !/^(t_|visits_|skips_|vtaps_|changes_|order_)/.test(k)).map(([k, v]) => <div key={k}><dt>{labelOf(k)}</dt><dd>{String(v)}</dd></div>)}</dl>
          {canDelete && <button className="btn danger small" onClick={() => { if (confirm("Delete this participant's answers? This cannot be undone.")) { onDelete(sel.s.id); setOpen(null); } }}>Delete this participant</button>}
        </aside>
      )}
    </div>
  );
}

function Download({ list, sample }) {
  const [emails, setEmails] = useState(null); const [err, setErr] = useState("");
  const getMails = async () => { try { setEmails(await loadEmails()); setErr(""); } catch (e) { setErr(e.message); } };
  return (
    <div className="grid2 wrap">
      <Card title="Answers" sub={`${list.length} participants. Cells that start with = + - or @ are made safe, and the files open in Excel with every script showing correctly.`}>
        <div className="btns"><button className="btn" onClick={() => downloadXlsx(list)}>Excel (.xlsx)</button><button className="btn ghost" onClick={() => downloadWide(list)}>CSV: one row per participant</button><button className="btn ghost" onClick={() => downloadLong(list)}>CSV: one row per answer</button><button className="btn ghost" onClick={() => downloadJson(list)}>JSON</button></div>
        <p className="muted small">Codes follow the design spec (GOV_Q1, PEO_MAIN, TOK_P, TRD_OPEN_lean, IDEA_EEA …). Time on each screen, skips, validation taps and the order options were shown are included.</p>
      </Card>
      <Card title="Emails" sub="Kept apart from the answers. They carry no session id, so they cannot be matched to anyone's answers.">
        {sample ? <p className="muted">Not available with made-up data.</p> : emails ? <button className="btn ghost" onClick={() => downloadEmails(emails)}>Download {emails.length} emails (CSV)</button> : <button className="btn ghost" onClick={getMails}>Load the email list</button>}
        {err && <p className="err">{err}</p>}
      </Card>
    </div>
  );
}

export default function Dashboard({ user, sample, onSignOut }) {
  const [tab, setTab] = useState("overview");
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const load = async () => { setErr(""); try { setList(sample ? makeSamples(80) : await loadSessions()); } catch (e) { if (e.status === 401) onSignOut(); else setErr(e.message); } };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  const remove = async (id) => { if (!sample) await deleteSession(id); setList((l) => l.filter((s) => s.id !== id)); };
  return (
    <div className="dash">
      <a className="skip-link" href="#dash-main">Skip to the content</a>
      <header className="top"><div><h1>Imagine new ways and places for learning</h1><p className="muted small">Researcher dashboard{sample ? " · made-up data" : ""}</p></div>
        <div className="who"><span className="muted small">{user}</span><button className="btn ghost small" onClick={load}>Refresh</button><button className="btn ghost small" onClick={onSignOut}>Sign out</button></div></header>
      <nav className="tabs" aria-label="Sections">{TABS.map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k} onClick={() => setTab(k)}>{l}</button>)}</nav>
      <main id="dash-main" tabIndex={-1}>
        {err && <p className="err" role="alert">{err}</p>}
        {!list && !err && <p className="muted">Loading…</p>}
        {list && list.length === 0 && <p className="muted">Nobody has taken part yet.</p>}
        {list && list.length > 0 && (<>
          {tab === "overview" && <Overview list={list} />}
          {tab === "questions" && <Questions list={list} />}
          {tab === "activities" && <Activities list={list} />}
          {tab === "statements" && <Statements list={list} />}
          {tab === "words" && <Words list={list} />}
          {tab === "paradata" && <Paradata list={list} />}
          {tab === "people" && <People list={list} onDelete={remove} canDelete />}
        </>)}
        {list && tab === "download" && <Download list={list} sample={sample} />}
      </main>
    </div>
  );
}
export { BEGINS, CHOICE, ORDER, ASSESSMENT };
