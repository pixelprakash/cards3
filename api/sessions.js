// Shared store for participant sessions (Vercel serverless function, Node runtime).
//   POST   /api/sessions   a participant's browser saves the changed parts of its session (no login; cleaned here; rate limited)
//   GET    /api/sessions   the researcher view reads every session, in pages; needs the signed-in researcher cookie (api/session.js)
//   DELETE /api/sessions   a researcher deletes one session by id (signed in)
// Without a database the function answers 503 and each browser keeps its own copy.
import { currentUser } from "./_auth.js";
import { sanitisePatch, merge } from "./_record.js";
import { deleteSession, getSession, hasDb, hit, listSessions, putSession, validCursor } from "./_db.js";

const MAX_BODY = 600_000;
const POSTS_PER_10_MIN = 900;   // per IP: a whole class behind one school network address stays well under this
const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
const ip = (req) => String(req.headers["x-forwarded-for"] || "local").split(",")[0].trim().slice(0, 64);
const parse = (b) => { if (typeof b === "string") { try { return JSON.parse(b); } catch { return null; } } return b ?? null; };

export default async function handler(req, res) {
  if ((req.method === "GET" || req.method === "DELETE") && !currentUser(req)) return json(res, 401, { error: "Sign in first." });
  if (!hasDb()) return json(res, 503, { error: "The shared database is not connected." });
  try {
    if (req.method === "POST") {
      let sent; try { sent = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
      const raw = typeof sent === "string" ? sent : JSON.stringify(sent ?? {});
      if (raw.length > MAX_BODY) return json(res, 413, { error: "Too large." });
      if ((await hit(`post:${ip(req)}`)) > POSTS_PER_10_MIN) return json(res, 429, { error: "Too many requests for now." });
      const patch = sanitisePatch(parse(sent));
      if (!patch) return json(res, 400, { error: "Not a valid save." });
      const cur = await getSession(patch.id);
      if (cur && patch.rev <= cur.rev) return json(res, 200, { ok: true, duplicate: true, rev: cur.rev });   // not newer: not applied
      const out = merge(cur?.data, patch);
      if (out.tooBig) return json(res, 413, { error: "Too large." });
      if (!(await putSession(patch.id, patch.rev, out.data))) {   // a newer save landed in between
        return json(res, 200, { ok: true, duplicate: true, rev: (await getSession(patch.id))?.rev ?? patch.rev });
      }
      return json(res, 200, { ok: true, complete: out.complete, missing: out.missing });
    }
    if (req.method === "GET") {
      const after = new URL(req.url || "/", "http://x").searchParams.get("after") || "";
      if (after && !validCursor(after)) return json(res, 400, { error: "Not a valid page." });
      return json(res, 200, await listSessions({ after }));
    }
    if (req.method === "DELETE") {
      let sent; try { sent = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
      const id = String(parse(sent)?.id || "");
      if (!/^[a-z0-9_-]{6,40}$/.test(id)) return json(res, 400, { error: "Not a valid session." });
      return json(res, 200, { deleted: await deleteSession(id) });
    }
    res.setHeader("allow", "GET, POST, DELETE");
    return json(res, 405, { error: "Method not allowed." });
  } catch (e) {
    console.error("[sessions]", e);
    return json(res, 500, { error: "Something went wrong." });
  }
}
