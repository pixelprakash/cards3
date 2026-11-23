// Postgres store. Files starting with _ are not public routes.
//
// Production: a Postgres database reached over HTTP with @neondatabase/serverless (Neon, or any Postgres that speaks its protocol).
//   DATABASE_URL_POOLED, POSTGRES_URL or DATABASE_URL   the connection string (set it in the host's environment variables, never in the repo)
// Local testing without any account: LOCAL_DB=1 uses an in-memory Postgres (PGlite) that is empty on every start.
//
// Three tables: sessions (the answers, with no email in them), emails (kept apart, never linked to a session), and a small rate-limit counter.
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
  await run("CREATE TABLE IF NOT EXISTS ib_emails (id bigserial PRIMARY KEY, email text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())");
  await run("CREATE TABLE IF NOT EXISTS ib_rate (key text NOT NULL, bucket bigint NOT NULL, n integer NOT NULL DEFAULT 0, PRIMARY KEY (key, bucket))");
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

// Save the merged session. Only a newer revision replaces an older one.
export async function putSession(id, rev, data) {
  const rows = await query(
    `INSERT INTO ib_sessions (id, event, created_at, updated_at, submitted_at, rev, data)
     VALUES ($1, $2, $3, now(), $4, $5, $6::jsonb)
     ON CONFLICT (id) DO UPDATE SET event = EXCLUDED.event, updated_at = now(), submitted_at = EXCLUDED.submitted_at, rev = EXCLUDED.rev, data = EXCLUDED.data
     WHERE ib_sessions.rev < EXCLUDED.rev RETURNING id`,
    [id, data.event || "", data.startedAt || new Date().toISOString(), data.submittedAt || null, rev, JSON.stringify(data)],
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

export async function deleteSession(id) {
  const rows = await query("DELETE FROM ib_sessions WHERE id = $1 RETURNING id", [id]);
  return rows.length;
}

// Emails: their own table, no session id, so an email cannot be linked to answers.
export async function addEmail(email) { await query("INSERT INTO ib_emails (email) VALUES ($1)", [email]); }
export async function listEmails() {
  return query("SELECT email, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') AS at FROM ib_emails ORDER BY id");
}

// How many times a key (an IP address) has been seen in the current window
export async function hit(key, windowSeconds = 600) {
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  const rows = await query("INSERT INTO ib_rate (key, bucket, n) VALUES ($1, $2, 1) ON CONFLICT (key, bucket) DO UPDATE SET n = ib_rate.n + 1 RETURNING n", [key, bucket]);
  if (Math.random() < 0.02) await query("DELETE FROM ib_rate WHERE bucket < $1", [bucket - 2]);
  return Number(rows[0]?.n ?? 1);
}
