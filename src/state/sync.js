// Saving to the server. Only the changed parts of the session are sent (spec section 10), one request at a time and in order.
// No "keepalive": a save that fails is kept and tried again later (spec section 14).

const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h) + ":" + str.length; };

// The session as a flat list of paths. Each path is the smallest part that is saved as a unit.
export function flat(s) {
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === "updatedAt" || k === "id") continue;
    if (k === "a") { for (const [sk, sv] of Object.entries(v || {})) out[`a.${sk}`] = sv; }
    else if (k === "para") {
      for (const [sk, sv] of Object.entries(v.screens || {})) out[`para.screens.${sk}`] = sv;
      out["para.saveFail"] = v.saveFail || 0; out["para.resumes"] = v.resumes || 0; out["para.jumps"] = v.jumps || [];
    } else out[k] = v;
  }
  return out;
}
export const hashes = (map) => Object.fromEntries(Object.entries(map).map(([p, v]) => [p, hash(JSON.stringify(v ?? null))]));

export function changed(map, sent) {
  const set = {};
  for (const [p, v] of Object.entries(map)) if (sent[p] !== hash(JSON.stringify(v ?? null))) set[p] = v;
  return set;
}

// "ok", "retry" (try again later) or "drop" (the server will never accept it: do not loop forever)
export async function post(body) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const res = await fetch("/api/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal });
    if (res.ok) return { r: "ok", data: await res.json().catch(() => ({})) };
    if (res.status === 400 || res.status === 413 || res.status === 422) return { r: "drop" };
    if (res.status === 503) return { r: "retry", offlineDb: true };
    return { r: "retry" };
  } catch { return { r: "retry" }; }
  finally { clearTimeout(t); }
}

// Send one patch and make sure it was really applied. The server ignores a patch whose number is not newer than what it
// holds (a repeat, an old queued save, or a second tab) and says which number it has: send again with a newer one.
export async function deliver(item, send = post) {
  let rev = item.rev;
  for (let i = 0; i < 4; i++) {
    const res = await send({ id: item.id, rev, set: item.set });
    if (res.r === "ok" && res.data?.duplicate && res.data.rev >= rev) { rev = res.data.rev + 1; continue; }
    return { ...res, rev };
  }
  return { r: "retry", rev };
}

// What a session that is being left behind still owes the server. Nothing, ever, without consent.
export function leftover(session, sent, rev) {
  if (!session.consent?.ok) return null;
  const set = changed(flat(session), sent);
  return Object.keys(set).length ? { id: session.id, rev: rev + 2, set } : null;   // + 2: one save may be on its way
}

export const STORE = "ib.session.v1";
export const SENT = "ib.sent.v1";
export const OUTBOX = "ib.outbox.v1";
const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage can be blocked */ } };
const del = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };
export const store = { get, put, del };
