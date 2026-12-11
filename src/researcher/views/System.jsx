// Setup check, in plain words: is everything the study needs connected? Values and secrets are never shown.
import { useCallback, useEffect, useState } from "react";
import { PageHead } from "../ui.jsx";

export default function System({ actions }) {
  const [report, setReport] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState("");
  const run = useCallback(async (ai) => {
    setBusy(ai ? "ai" : "check"); setError("");
    try { setReport(await actions.health(ai)); } catch (e) { setError(e.message); }
    setBusy("");
  }, []);
  useEffect(() => { run(false); }, [run]);
  return (
    <>
      <PageHead title="Setup check" sub="Run this after any change in the hosting settings, and before an event.">
        <button type="button" className="btn ghost" onClick={() => run(false)} disabled={Boolean(busy)}>{busy === "check" ? "Checking…" : "Check again"}</button>
        <button type="button" className="btn" onClick={() => run(true)} disabled={Boolean(busy)}>{busy === "ai" ? "Writing a test story…" : "Also test the AI story"}</button>
      </PageHead>
      {error && <p className="err" role="alert">{error}</p>}
      {!report && !error && <p className="muted">Checking…</p>}
      {report && (
        <>
          <p className={`verdict${report.ready ? " good" : ""}`} role="status">{report.ready ? "Everything checked is in place." : "Something needs attention."}</p>
          <ul className="checks">{report.checks.map((c) => (
            <li key={c.what} className={c.ok ? "good" : "bad"}><span className="sign" aria-hidden="true">{c.ok ? "✓" : "!"}</span><div><p><b>{c.what}</b><span className="sr-only">: {c.ok ? "yes" : "no"}</span></p>{!c.ok && c.help && <p className="muted">{c.help}</p>}</div></li>
          ))}</ul>
          <p className="muted">Server region: {report.serverRegion}. The test story uses made-up answers and costs a little API credit. The Gemini key must belong to a project with billing turned on: on the free tier Google may use, and people may read, what participants send. This check cannot tell which tier a key is on. This check cannot see your database plan or backups: look at those with the database provider.</p>
        </>
      )}
    </>
  );
}
