// Talking to the server: sign-in, and the records the portal creates, reads, updates and deletes.
// `makeStore(sample)` gives the same actions either way: on the server, or on made-up data kept in memory, so every
// action can be tried without touching anything real.
import { makeSamples, sampleRecords } from "./sample.js";

const j = async (res) => { let b = null; try { b = await res.json(); } catch { /* no body */ } return { ok: res.ok, status: res.status, body: b }; };
export const me = () => fetch("/api/session").then(j);
export const signIn = (user, password) => fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user, password }) }).then(j);
export const signOut = () => fetch("/api/session", { method: "DELETE" }).then(j);

async function call(path, method = "GET", body) {
  let r;
  try { r = await fetch(path, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined }).then(j); }
  catch { throw new Error("Could not reach the server. Check your connection and try again."); }
  if (!r.ok) { const e = new Error(r.body?.error || "That did not work. Please try again."); e.status = r.status; throw e; }
  return r.body;
}

// All sessions, page by page (one response from the server is limited in size)
async function loadSessions() {
  const out = []; let after = "";
  for (let i = 0; i < 400; i++) {
    const b = await call(`/api/sessions${after ? `?after=${encodeURIComponent(after)}` : ""}`);
    out.push(...(b.sessions || []));
    if (!b.next) break;
    after = b.next;
  }
  return out;
}
const byId = (list) => Object.fromEntries(list.map((r) => [r.id, r]));
const chunks = (ids) => Array.from({ length: Math.ceil(ids.length / 500) }, (_, i) => ids.slice(i * 500, i * 500 + 500));

const server = {
  async load() {
    const [sessions, reviews, events] = await Promise.all([loadSessions(), call("/api/reviews"), call("/api/events")]);
    return { sessions, reviews: byId(reviews.reviews), events: events.events };
  },
  async saveReviews(ids, patch) { const out = []; for (const part of chunks(ids)) out.push(...(await call("/api/reviews", "PUT", { ids: part, ...patch })).reviews); return byId(out); },
  async unreview(ids) { for (const part of chunks(ids)) await call("/api/reviews", "DELETE", { ids: part }); },
  async deleteResponses(ids) { for (const part of chunks(ids)) await call("/api/sessions", "DELETE", { ids: part }); },
  createEvent: (e) => call("/api/events", "POST", e).then((b) => b.event),
  updateEvent: (e) => call("/api/events", "PUT", e).then((b) => b.event),
  deleteEvent: (code) => call("/api/events", "DELETE", { code }),
  health: (ai) => call(`/api/health${ai ? "?ai=1" : ""}`),
  emails: () => call("/api/emails").then((b) => b.emails),
  addEmail: (email) => call("/api/emails", "POST", { email }).then((b) => b.email),
  updateEmail: (id, email) => call("/api/emails", "PUT", { id, email }).then((b) => b.email),
  deleteEmail: (id) => call("/api/emails", "DELETE", { id }),
};

function memory() {
  const sessions = makeSamples(80);
  const made = sampleRecords(sessions);
  let { reviews, events, emails } = made, n = 100;
  const fail = (m) => { throw new Error(m); };
  return {
    async load() { return { sessions: [...made.sessions], reviews: { ...reviews }, events: [...events] }; },
    async saveReviews(ids, patch) {
      const out = Object.fromEntries(ids.map((id) => [id, { id, status: "include", tags: [], note: "", ...reviews[id], ...patch, updatedAt: new Date().toISOString() }]));
      reviews = { ...reviews, ...out }; return out;
    },
    async unreview(ids) { reviews = Object.fromEntries(Object.entries(reviews).filter(([k]) => !ids.includes(k))); },
    async deleteResponses(ids) { made.sessions = made.sessions.filter((s) => !ids.includes(s.id)); },
    async createEvent(e) { if (events.some((x) => x.code === e.code)) fail("An event with this code already exists."); events = [e, ...events]; return e; },
    async updateEvent(e) { events = events.map((x) => (x.code === e.code ? e : x)); return e; },
    async deleteEvent(code) { events = events.filter((x) => x.code !== code); },
    async health() { return { ready: false, serverRegion: "made-up", checks: [{ what: "This is made-up data: nothing is connected to check", ok: false, help: "Sign in to the real portal to run the check." }] }; },
    async emails() { return [...emails].sort((a, b) => a.email.localeCompare(b.email)); },
    async addEmail(email) { const e = { id: `sample-${n++}`, email: email.trim().toLowerCase() }; emails = [...emails, e]; return e; },
    async updateEmail(id, email) { emails = emails.map((x) => (x.id === id ? { id, email } : x)); return { id, email }; },
    async deleteEmail(id) { emails = emails.filter((x) => x.id !== id); },
  };
}
export const makeStore = (sample) => (sample ? memory() : server);
