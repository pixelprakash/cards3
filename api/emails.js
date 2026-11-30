// The email list for the researcher (signed in). Kept apart from the answers.
//   GET /api/emails  ->  { emails: [{ email }] }, alphabetical (no times: see api/_db.js)
import { currentUser } from "./_auth.js";
import { hasDb, listEmails } from "./_db.js";

const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
export default async function handler(req, res) {
  if (req.method !== "GET") { res.setHeader("allow", "GET"); return json(res, 405, { error: "Method not allowed." }); }
  if (!currentUser(req)) return json(res, 401, { error: "Sign in first." });
  if (!hasDb()) return json(res, 503, { error: "The shared database is not connected." });
  try { return json(res, 200, { emails: await listEmails() }); } catch (e) { console.error("[emails]", e); return json(res, 500, { error: "Something went wrong." }); }
}
