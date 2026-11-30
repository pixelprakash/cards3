// Postgres store. Files starting with _ are not public routes.
//
// Production: a Postgres database reached over HTTP with @neondatabase/serverless (Neon, or any Postgres that speaks its protocol).
//   DATABASE_URL_POOLED, POSTGRES_URL or DATABASE_URL   the connection string (set it in the host's environment variables, never in the repo)
// Local testing without any account: LOCAL_DB=1 uses an in-memory Postgres (PGlite) that is empty on every start.
//
// Three tables: sessions (the answers, with no email in them), contacts (emails only: no time, no order, no session id), and
// short-lived counters for the request limits.
import { neon } from "@neondatabase/serverless";

const URL_ = process.env.DATABASE_URL_POOLED || process.env.POSTGRES_URL || process.env.DATABASE_URL;
const LOCAL = process.env.LOCAL_DB === "1";
export const hasDb = () => Boolean(URL_) || LOCAL;

let runner;
async function run(text, params = []) {
  if (!runner) {
    if (!URL_ && LOCAL) {
      const { PGlite } = await import("@electric-sql/pglite");
      const db = new PGlite();
      runner = async (t, p) => (await db.query(t, p)).rows;
    } else {
      const sql = neon(URL_);
      runner = (t, p) => sql.query(t, p);
    }
  }
  return runner(text, params);
}

// Tables are created only when a query finds them missing, so the common path is one round trip.
let ready;
const setup = () => (ready ??= (async () => {
  await run(`CREATE TABLE IF NOT EXISTS ib_sessions (
    id text PRIMARY KEY, event text NOT NULL DEFAULT '', created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL,
    submitted_at timestamptz, rev integer NOT NULL DEFAULT 0, data jsonb NOT NULL)`);
  await run("CREATE INDEX IF NOT EXISTS ib_sessions_created ON ib_sessions (created_at, id)");
  // A random id and nothing else: a time or a running number would let an address be matched to the session saved at that moment
  await run("CREATE TABLE IF NOT EXISTS ib_contacts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL)");
  // The research team's own records. A review sits BESIDE a participant's answers, which are never changed.
  await run("CREATE TABLE IF NOT EXISTS ib_reviews (session_id text PRIMARY KEY, status text NOT NULL, tags jsonb NOT NULL, note text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())");
  await run("CREATE TABLE IF NOT EXISTS ib_events (code text PRIMARY KEY, name text NOT NULL, held_on text NOT NULL, notes text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())");
  await run("CREATE TABLE IF NOT EXISTS ib_limits (key text NOT NULL, bucket bigint NOT NULL, n integer NOT NULL DEFAULT 0, expires timestamptz NOT NULL, PRIMARY KEY (key, bucket))");
})().catch((e) => { ready = undefined; throw e; }));

const missing = (e) => e?.code === "42P01" || /does not exist/i.test(String(e?.message));
async function query(text, params) {
  try { return await run(text, params); }
  catch (e) { if (!missing(e)) throw e; await setup(); return run(text, params); }
}

export async function getSession(id) {
  const rows = await query("SELECT data, rev FROM ib_sessions WHERE id = $1", [id]);
  if (!rows[0]) return null;
  const d = rows[0].data;
  return { data: typeof d === "string" ? JSON.parse(d) : d, rev: Number(rows[0].rev) };
}

// Save the merged session, but only if the stored copy is still the one it was merged from (`baseRev`; -1 when there
// was none). Without this, two saves arriving together would each build on the same copy and one would erase the other.
export async function putSession(id, rev, data, baseRev = -1) {
  const rows = await query(
    `INSERT INTO ib_sessions (id, event, created_at, updated_at, submitted_at, rev, data)
     VALUES ($1, $2, $3, now(), $4, $5, $6::jsonb)
     ON CONFLICT (id) DO UPDATE SET event = EXCLUDED.event, updated_at = now(), submitted_at = EXCLUDED.submitted_at, rev = EXCLUDED.rev, data = EXCLUDED.data
     WHERE ib_sessions.rev = $7 RETURNING id`,
    [id, data.event || "", data.startedAt || new Date().toISOString(), data.submittedAt || null, rev, JSON.stringify(data), baseRev],
  );
  return rows.length > 0;
}

// Sessions come back in pages, oldest first: one response from a serverless function is limited to about 4.5 MB.
const CURSOR = /^\d{4}-\d\d-\d\dT[\d:.]+Z\|[a-z0-9_-]{1,40}$/;
export const validCursor = (c) => typeof c === "string" && CURSOR.test(c);
export async function listSessions({ after = "", budget = 2_500_000, step = 100 } = {}) {
  const [at, id] = validCursor(after) ? after.split("|") : [null, null];
  const rows = await query(
    `SELECT id, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS c, length(data::text) AS n, data
     FROM ib_sessions WHERE ($1::timestamptz IS NULL OR (created_at, id) > ($1::timestamptz, $2::text))
     ORDER BY created_at, id LIMIT $3`,
    [at, id, step],
  );
  const out = []; let size = 0; let last = null; let cut = false;
  for (const r of rows) {
    const n = Number(r.n) || 0;
    if (out.length && size + n > budget) { cut = true; break; }
    out.push(typeof r.data === "string" ? JSON.parse(r.data) : r.data); size += n; last = `${r.c}|${r.id}`;
  }
  return { sessions: out, next: cut || rows.length === step ? last : null };
}

// For good: the answers, and the review kept beside them.
export async function deleteSession(id) {
  const rows = await query("DELETE FROM ib_sessions WHERE id = $1 RETURNING id", [id]);
  await query("DELETE FROM ib_reviews WHERE session_id = $1", [id]);
  return rows.length;
}

// ---- reviews ----
const review = (r) => ({ id: r.session_id, status: r.status, tags: typeof r.tags === "string" ? JSON.parse(r.tags) : r.tags, note: r.note, updatedAt: new Date(r.updated_at).toISOString() });
export async function listReviews() { return (await query("SELECT session_id, status, tags, note, updated_at FROM ib_reviews ORDER BY session_id")).map(review); }
// Only the parts given are changed; the rest stays as it was. (null means "leave it")
export async function saveReview(id, { status = null, tags = null, note = null }) {
  const rows = await query(
    `INSERT INTO ib_reviews (session_id, status, tags, note) VALUES ($1, COALESCE($2, 'include'), COALESCE($3, '[]')::jsonb, COALESCE($4, ''))
     ON CONFLICT (session_id) DO UPDATE SET status = COALESCE($2, ib_reviews.status), tags = COALESCE($3::jsonb, ib_reviews.tags), note = COALESCE($4, ib_reviews.note), updated_at = now()
     RETURNING session_id, status, tags, note, updated_at`,
    [id, status, tags === null ? null : JSON.stringify(tags), note],
  );
  return review(rows[0]);
}

// Back to "not reviewed". Only the team's record goes; the response is untouched.
export async function deleteReviews(ids) { return (await query("DELETE FROM ib_reviews WHERE session_id = ANY($1) RETURNING session_id", [ids])).length; }

// ---- events (the ?e= links given out at conferences) ----
export async function listEvents() { return query("SELECT code, name, held_on, notes FROM ib_events ORDER BY held_on DESC, code"); }
export async function createEvent(e) { return (await query("INSERT INTO ib_events (code, name, held_on, notes) VALUES ($1, $2, $3, $4) ON CONFLICT (code) DO NOTHING RETURNING code", [e.code, e.name, e.held_on, e.notes])).length > 0; }
export async function updateEvent(e) { return (await query("UPDATE ib_events SET name = $2, held_on = $3, notes = $4 WHERE code = $1 RETURNING code", [e.code, e.name, e.held_on, e.notes])).length > 0; }
export async function deleteEvent(code) { return (await query("DELETE FROM ib_events WHERE code = $1 RETURNING code", [code])).length; }

// Emails: their own table, with nothing that could tie one to a session. Listed alphabetically, never in arrival order.
// The id is random, so it says nothing about when an address arrived.
export async function addEmail(email) { return (await query("INSERT INTO ib_contacts (email) VALUES ($1) RETURNING id, email", [email]))[0]; }
export async function listEmails() { return query("SELECT id, email FROM ib_contacts ORDER BY lower(email), id"); }
export async function updateEmail(id, email) { return (await query("UPDATE ib_contacts SET email = $2 WHERE id = $1 RETURNING id", [id, email])).length > 0; }
export async function deleteEmail(id) { return (await query("DELETE FROM ib_contacts WHERE id = $1 RETURNING id", [id])).length; }

// How many times a key has been seen in the current window. Each row says when it may be thrown away: windows of
// different lengths share the table, so one window's tidy-up must never remove another's count.
export async function hit(key, windowSeconds = 600) {
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  const expires = new Date((bucket + 2) * windowSeconds * 1000).toISOString();
  const rows = await query("INSERT INTO ib_limits (key, bucket, n, expires) VALUES ($1, $2, 1, $3) ON CONFLICT (key, bucket) DO UPDATE SET n = ib_limits.n + 1 RETURNING n", [key, bucket, expires]);
  if (Math.random() < 0.02) await query("DELETE FROM ib_limits WHERE expires < now()");
  return Number(rows[0]?.n ?? 1);
}
