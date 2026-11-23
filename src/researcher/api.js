// Talking to the server: sign-in, the list of sessions (in pages) and the email list.
const j = async (res) => { let b = null; try { b = await res.json(); } catch { /* no body */ } return { ok: res.ok, status: res.status, body: b }; };
export const me = () => fetch("/api/session").then(j);
export const signIn = (user, password) => fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user, password }) }).then(j);
export const signOut = () => fetch("/api/session", { method: "DELETE" }).then(j);

// All sessions, page by page (one response from the server is limited in size)
export async function loadSessions() {
  const out = []; let after = "";
  for (let i = 0; i < 400; i++) {
    const r = await fetch(`/api/sessions${after ? `?after=${encodeURIComponent(after)}` : ""}`).then(j);
    if (!r.ok) { const e = new Error(r.body?.error || "Could not load the sessions."); e.status = r.status; throw e; }
    out.push(...(r.body.sessions || []));
    if (!r.body.next) break;
    after = r.body.next;
  }
  return out;
}
export const loadEmails = () => fetch("/api/emails").then(j).then((r) => { if (!r.ok) throw new Error(r.body?.error || "Could not load the emails."); return r.body.emails || []; });
export const deleteSession = (id) => fetch("/api/sessions", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).then(j);
