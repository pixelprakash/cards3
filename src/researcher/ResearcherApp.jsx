import { useEffect, useState } from "react";
import { me, signIn, signOut } from "./api.js";
import Dashboard from "./Dashboard.jsx";

function SignIn({ onDone }) {
  const [user, setUser] = useState("");   // not filled in: this page is linked from the public landing page
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setMsg("");
    const r = await signIn(user, pw).catch(() => ({ ok: false, body: { error: "Could not reach the server." } }));
    setBusy(false);
    if (r.ok) onDone(r.body.user); else setMsg(r.body?.error || "The user ID or password is not right.");
  };
  return (
    <main className="signin">
      <form onSubmit={go}>
        <h1>Researcher portal</h1>
        <p className="muted">Futures of Learning</p>
        <label>User ID<input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
        <label>Password<input type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required /></label>
        <label className="switch"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="small"><a href="/">← Back to the study</a></p>
        {/* only while developing: the sample shows how the statements are scored, which a participant must not see beforehand */}
        {import.meta.env.DEV && <p className="muted small"><a href="?sample=1">Look at the portal with made-up data</a></p>}
      </form>
    </main>
  );
}

export default function App() {
  const sample = new URLSearchParams(location.search).get("sample") === "1";
  const [user, setUser] = useState(sample ? "sample" : undefined);
  useEffect(() => { if (!sample) me().then((r) => setUser(r.ok ? r.body.user : null)).catch(() => setUser(null)); }, [sample]);
  if (user === undefined) return <main className="signin"><p className="muted">Loading…</p></main>;
  if (!user) return <SignIn onDone={setUser} />;
  return <Dashboard user={user} sample={sample} onSignOut={async () => { await signOut(); setUser(null); }} />;
}
