import { useEffect, useState } from "react";
import { me, signIn, signOut } from "./api.js";
import Dashboard from "./Dashboard.jsx";

function SignIn({ onDone }) {
  const [user, setUser] = useState("Salil");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setMsg("");
    const r = await signIn(user, pw).catch(() => ({ ok: false, body: { error: "Could not reach the server." } }));
    setBusy(false);
    if (r.ok) onDone(r.body.user); else setMsg(r.body?.error || "The user ID or password is not right.");
  };
  return (
    <main className="signin">
      <form onSubmit={go}>
        <h1>Researcher dashboard</h1>
        <p className="muted">Imagine new ways and places for learning</p>
        <label>User ID<input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" /></label>
        <label>Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="muted small"><a href="?sample=1">Look at the dashboard with made-up data</a></p>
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
