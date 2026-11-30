// The analysis pages: counts and charts over the responses the team has chosen to include.
// A bar's length is always a share of a stated whole (never "the biggest one fills the row").
import { useEffect, useMemo, useState } from "react";
import * as M from "../metrics.js";
import { SCREEN_NAMES } from "../metrics.js";
import { optLabel } from "../data.js";
import { wordsDoc } from "../documents.js";
import { DESIGN_NAMES, ROLE_NAMES, refOf } from "../records.js";
import { DocButtons } from "../ui.jsx";

const Bar = ({ value, of, label, n, note }) => (
  <li className="barrow"><span className="bl">{label}</span><span className="bt" aria-hidden="true"><i style={{ width: `${of && value ? Math.max(1, Math.min(100, (value / of) * 100)) : 0}%` }} /></span><span className="bn">{n ?? `${value} · ${M.pct(value, of)}%`}{note}</span></li>
);
const Stat = ({ k, v, sub }) => <div className="stat"><p className="sv">{v}</p><p className="sk">{k}</p>{sub && <p className="ss">{sub}</p>}</div>;
const Card = ({ title, sub, id, children }) => <section className="card" id={id}><h3>{title}</h3>{sub && <p className="muted small">{sub}</p>}{children}</section>;
const Own = ({ list }) => (list.length ? <details><summary>{list.length} own {list.length === 1 ? "answer" : "answers"}</summary><ul className="plain">{list.map((t, i) => <li key={i}>{t}</li>)}</ul></details> : null);
// a wide table can be moved sideways (with a finger or the arrow keys), keeping its first column in view
const Wide = ({ label, children }) => (<><div className="wide" role="region" aria-label={label} tabIndex={0}>{children}</div><p className="swipe muted small">Move the table sideways to see every column.</p></>);

export function Overview({ list }) {
  const o = useMemo(() => M.overview(list), [list]);
  const ab = useMemo(() => M.designs(list), [list]);
  const lost = o.funnel.map((f, i) => (i < o.funnel.length - 1 ? f.n - o.funnel[i + 1].n : 0));
  const biggest = [...lost].sort((a, b) => b - a)[2] || 1;   // the three largest drops are marked
  const split = (rows, of, name) => <ul className="bars">{rows.map(([k, n]) => <Bar key={k} value={n} of={of} label={name(k)} />)}</ul>;
  return (
    <>
      <div className="stats">
        <Stat k="Started" v={o.started} /><Stat k="Agreed to take part" v={o.consented} /><Stat k="Reached halfway" v={o.halfway} sub={`${M.pct(o.halfway, o.consented)}% of those who agreed`} />
        <Stat k="Finished" v={o.submitted} sub={`${o.completion}% of those who agreed`} /><Stat k="Median time" v={`${o.medianMinutes} min`} sub="of those who finished" /><Stat k="Chose more detail" v={o.detail} sub="the S18–S29 path" />
      </div>
      {ab.recorded && (
        <div className="ab-card">
          <Card title="Designs A and B" sub={M.FAIRNESS(ab)}>
            <Wide label="Designs A and B"><table className="tbl"><thead><tr><th scope="col">Design</th><th scope="col">Started</th><th scope="col">Given by chance</th><th scope="col">Agreed</th><th scope="col">Reached halfway</th><th scope="col">Finished</th><th scope="col">Median minutes</th></tr></thead>
              <tbody>{ab.rows.map((r) => <tr key={r.key || "none"}><th scope="row">{DESIGN_NAMES[r.key]}</th><td>{r.started}</td><td>{r.random}</td><td>{r.consented}</td><td>{r.halfway}</td><td>{r.finished} · {r.completion}%</td><td>{r.finished ? r.minutes : "–"}</td></tr>)}</tbody></table></Wide>
          </Card>
        </div>
      )}
      <div className="grid2">
        <Card title="Where people stopped" sub="Each bar is the share of everyone who started who reached that screen. “Stopped here” counts those who got no further.">
          <ul className="bars funnel">{o.funnel.map((f, i) => <Bar key={f.id} value={f.n} of={o.started} label={`${f.id} ${SCREEN_NAMES[f.id] || ""}`} n={f.n} note={lost[i] > 0 ? <span className={`lost${lost[i] >= biggest ? " big" : ""}`}>{lost[i]} stopped here</span> : null} />)}</ul>
        </Card>
        <div className="col">
          <Card title="By event">{split(o.byEvent, o.started, (k) => (k === "(none)" ? "No event tag" : k))}</Card>
          <Card title="By role (those who agreed)">{split(o.byRole, o.consented, (k) => ROLE_NAMES[k] || "Not said")}</Card>
          <Card title="By device">{split(o.byDevice, o.started, (k) => (k === "(none)" ? "Not known" : k.replace(/^./, (c) => c.toUpperCase())))}</Card>
          <Card title="The ending"><p>{o.emails} left an email · {o.invites} tapped invite</p><p className="muted small">Downloads: {o.downloads.map(([k, n]) => `${k === "(none)" ? "none" : k.toUpperCase()} ${n}`).join(" · ") || "none"}</p></Card>
        </div>
      </div>
    </>
  );
}

export function Questions({ list }) {
  const qs = useMemo(() => M.questions(list), [list]);
  const asm = useMemo(() => M.assessment(list), [list]);
  const jump = (e) => { const card = document.getElementById(e.target.value); e.target.value = ""; if (card) { card.scrollIntoView(); card.focus({ preventScroll: true }); } };
  return (
    <>
      <label className="jump">Jump to a question<select onChange={jump} defaultValue=""><option value="" disabled>Choose…</option>{qs.map((q) => <option key={q.id} value={`q-${q.id}`}>{q.id} · {q.q}</option>)}{asm.map((r, i) => <option key={r.title} value={`q-S19-${i}`}>S19 · {r.title}</option>)}</select></label>
      <div className="grid2 wrap">
        {qs.map((q) => (
          <section className="card" key={q.id} id={`q-${q.id}`} tabIndex={-1}>
            <h3>{q.q}</h3><p className="muted small">{q.n} answered · screen {q.id}{q.rows.reduce((t, r) => t + r.n, 0) > q.n ? " · people could choose more than one" : ""}</p>
            <ul className="bars">{q.rows.map((r) => <Bar key={r.code} value={r.n} of={q.n} label={r.label.replace("{name}", "[Name]")} />)}</ul>
            {q.main && <p className="muted small">Main choice: {q.main.map(([c, n]) => `${c === "NONE" ? "No single one" : optLabel(q.id, c)} ${n}`).join(" · ")}</p>}
            <Own list={q.own} />
          </section>))}
        {asm.map((r, i) => (
          <section className="card" key={r.title} id={`q-S19-${i}`} tabIndex={-1}>
            <h3>S19 · {r.title}</h3><p className="muted small">{r.n} answered · people could choose more than one</p>
            <ul className="bars">{r.rows.map((x) => <Bar key={x.code} value={x.n} of={r.n} label={x.label} />)}</ul><Own list={r.own} />
          </section>))}
      </div>
    </>
  );
}

export function Activities({ list }) {
  const tk = M.tokens(list), pr = M.practices(list), tn = M.tensions(list), bg = M.begins(list);
  return (
    <div className="grid2 wrap">
      <Card title="S30 · Where effort and resources go" sub={`${tk.n} placed 20 tokens. A full bar would be 10 tokens, the most one jar holds. “Top for” counts the people who gave that jar the most.`}>
        <ul className="bars">{tk.rows.map((r) => <Bar key={r.code} value={r.mean} of={10} label={r.name} n={`${r.mean} avg · top for ${r.top}`} />)}</ul>
      </Card>
      <Card title="S31 · Familiar practices" sub={`${pr.n} took part. Keep / Change / Drop / left blank.`}>
        <Wide label="Familiar practices"><table className="tbl"><thead><tr><th scope="col">Practice</th><th scope="col">Keep</th><th scope="col">Change</th><th scope="col">Drop</th><th scope="col">Blank</th></tr></thead><tbody>{pr.rows.map((r) => <tr key={r.code}><th scope="row">{r.label}</th><td>{r.K}</td><td>{r.C}</td><td>{r.D}</td><td>{r.blank}</td></tr>)}</tbody></table></Wide>
        {pr.changes.length > 0 && <details><summary>How they would change them ({pr.changes.length})</summary><ul className="plain">{pr.changes.map((c, i) => <li key={i}><b>{c.practice}:</b> {c.how}</li>)}</ul></details>}
        {pr.own.length > 0 && <details><summary>Practices people added ({pr.own.length})</summary><ul className="plain">{pr.own.map((c, i) => <li key={i}>{c.label} ({c.v || "blank"}){c.how ? `: ${c.how}` : ""}</li>)}</ul></details>}
      </Card>
      <Card title="S33 · Tensions" sub={`${tn.n} chose at least one pair. “Average lean” is where the ball sat on average. The small bars count people at each of 11 positions, from the first side (left) to the second (right).`}>
        <Wide label="Tensions"><table className="tbl"><thead><tr><th scope="col">Pair</th><th scope="col">Chosen</th><th scope="col">Average lean</th><th scope="col">Moved ball</th><th scope="col">Spread</th></tr></thead><tbody>{tn.rows.map((r) => (
          <tr key={r.code}><th scope="row">{r.a} ↔ {r.b}</th><td>{r.n}</td><td>{r.n ? M.leanWords(r.mean, r.a, r.b) : "–"}</td><td>{r.moved}</td><td><span className="spread" role="img" aria-label={`From ${r.a} to ${r.b}: ${r.bins.join(", ")}`}>{r.bins.map((b, i) => <i key={i} style={{ height: `${2 + (b / Math.max(1, ...r.bins)) * 24}px` }} />)}</span></td></tr>))}</tbody></table></Wide>
        {tn.own.length > 0 && <details><summary>Pairs people added ({tn.own.length})</summary><ul className="plain">{tn.own.map((t, i) => <li key={i}>{t.pair} (position {t.lean} of 100)</li>)}</ul></details>}
      </Card>
      <Card title="S35 · How it begins" sub={`${bg.n} answered`}>
        <h4>Who starts it</h4><ul className="bars">{bg.who.map((o) => <Bar key={o.code} value={o.n} of={bg.n} label={o.label} />)}</ul>
        <h4>Why it starts (chosen at all, and as the main reason)</h4><ul className="bars">{bg.why.map((o) => <Bar key={o.code} value={o.n} of={bg.n} label={o.label} n={`${o.n} · ${o.main} main`} />)}</ul>
        <Own list={bg.turning} />
      </Card>
    </div>
  );
}

export function Statements({ list }) {
  const st = useMemo(() => M.statements(list), [list]);
  const two = (s, v) => (s.n ? v.toFixed(2) : "–");
  return (
    <>
      <div className="stats"><Stat k="EEA score (items 1–6)" v={two(st.EEA, st.EEA.mean)} sub={`SD ${two(st.EEA, st.EEA.sd)} · ${st.EEA.n} complete`} /><Stat k="CIO score (items 7–12)" v={two(st.CIO, st.CIO.mean)} sub={`SD ${two(st.CIO, st.CIO.sd)} · ${st.CIO.n} complete`} /></div>
      <Card title="The 12 statements" sub="1 = Strongly disagree … 5 = Strongly agree. The columns 1 to 5 count the people who gave that answer. Scores are the mean of the six items on each scale.">
        <table className="tbl stm"><thead><tr><th scope="col">#</th><th scope="col">Statement</th><th scope="col">n</th><th scope="col">Mean</th><th scope="col">SD</th><th scope="col">1</th><th scope="col">2</th><th scope="col">3</th><th scope="col">4</th><th scope="col">5</th></tr></thead><tbody>{st.rows.map((r, i) => <tr key={r.code}><td>{i + 1}</td><th scope="row">{r.text}</th><td data-label="n">{r.n}</td><td data-label="Mean">{two(r, r.mean)}</td><td data-label="SD">{two(r, r.sd)}</td>{r.dist.map((d, k) => <td key={k} data-label={k + 1}>{d}</td>)}</tr>)}</tbody></table>
        <p className="muted small">Item codes ({st.rows.map((r) => r.code).join(", ")}) are in the downloads only.</p>
      </Card>
    </>
  );
}

const STEP = 200;
export function Words({ list, open }) {
  const all = useMemo(() => M.words(list).map((w) => ({ ...w, ref: refOf(w.id) })), [list]);
  const [f, setF] = useState(""), [qq, setQ] = useState(""), [ai, setAi] = useState(false), [limit, setLimit] = useState(STEP);
  useEffect(() => setLimit(STEP), [f, qq, ai]);
  const mine = useMemo(() => all.filter((w) => ai || !w.ai), [all, ai]);
  const labels = useMemo(() => [...new Set(mine.map((w) => w.label))], [mine]);
  const find = qq.trim().toLowerCase();
  const chosen = labels.includes(f) ? f : "";
  const rows = mine.filter((w) => (!chosen || w.label === chosen) && (!find || w.text.toLowerCase().includes(find)));
  const scope = [chosen && `Question: ${chosen}`, find && `Containing “${qq.trim()}”`].filter(Boolean).join(". ");
  const queue = () => [...new Set(rows.slice(0, limit).map((w) => w.id))];
  return (
    <>
      <div className="toolbar">
        <label className="wide-pick">Question<select value={chosen} onChange={(e) => setF(e.target.value)}><option value="">All questions</option>{labels.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="grow">Search the words<input type="search" value={qq} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      <label className="switch"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} />Also show the AI-written stories (not the participant’s own words)</label>
      <div className="count-line">
        <p role="status">{rows.length} written {rows.length === 1 ? "answer" : "answers"}</p>
        <span className="report-get"><span className="muted small">Download these</span><DocButtons what="these written answers" disabled={!rows.length} make={() => ({ doc: wordsDoc([...rows].sort((a, b) => labels.indexOf(a.label) - labels.indexOf(b.label)), { scope, withAi: ai }), name: "written-answers" })} /></span>
      </div>
      <ul className="words">{rows.slice(0, limit).map((w, i) => (
        <li key={`${w.id}-${w.field}-${i}`} className={w.ai ? "by-ai" : ""}>
          {w.ai && <p className="ai-mark">AI text: do not code as the participant’s words</p>}
          <p className="said">{w.text}</p>
          <p className="muted small">{w.label} · <button type="button" className="link" onClick={() => open(w.id, queue())} aria-label={`Open the response ${w.ref}`}>{w.name || "No name"} ({w.ref})</button>{w.event ? ` · ${w.event}` : ""}</p>
        </li>))}</ul>
      {rows.length > limit && <p className="more"><button type="button" className="btn ghost" onClick={() => setLimit(limit + STEP)}>Show {Math.min(STEP, rows.length - limit)} more</button> <span className="muted">{limit} of {rows.length} shown</span></p>}
    </>
  );
}

export function Paradata({ list }) {
  const p = useMemo(() => M.paradata(list), [list]);
  return (
    <>
      <div className="stats"><Stat k="Save failures" v={p.saveFail} sub={`${p.withFail} participants`} /><Stat k="Stories written" v={p.aiDone} sub="asked for by the participant" /><Stat k="Story not available" v={p.aiFailed} sub="they kept their summary" /><Stat k="Stories edited" v={p.aiEdited} /></div>
      <Card title="Each screen" sub="Median seconds, skips, taps on Next without a required answer (validation taps) and changes, summed over everyone.">
        <Wide label="Each screen"><table className="tbl"><thead><tr><th scope="col">Screen</th><th scope="col">Seen</th><th scope="col">Median s</th><th scope="col">Skips</th><th scope="col">Validation taps</th><th scope="col">Changes</th><th scope="col">Went back</th></tr></thead>
          <tbody>{p.rows.filter((r) => r.seen).map((r) => <tr key={r.id}><th scope="row">{r.id} {SCREEN_NAMES[r.id] || ""}</th><td>{r.seen}</td><td>{r.medianSec}</td><td>{r.skips}</td><td>{r.vtaps}</td><td>{r.changes}</td><td>{r.revisits}</td></tr>)}</tbody></table></Wide>
      </Card>
    </>
  );
}
