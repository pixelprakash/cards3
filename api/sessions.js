// Shared store for participant sessions (Vercel serverless function, Node runtime).
//   POST   /api/sessions   a participant's browser saves the changed parts of its session (no login; cleaned here; rate limited)
//   GET    /api/sessions   the researcher view reads every session, in pages; needs the signed-in researcher cookie (api/session.js)
//   DELETE /api/sessions   a researcher deletes sessions for good: { id } or { ids } (signed in)
// Without a database the function answers 503 and each browser keeps its own copy.
import { currentUser } from "./_auth.js";
import { sanitisePatch, merge } from "./_record.js";
import { deleteSession, getSession, hasDb, listSessions, putSession, validCursor } from "./_db.js";
import { count, ipOf, sameSite } from "./_limit.js";

const MAX_BODY = 600_000;
// Limits for each 10 minutes. A room of participants on one Wi-Fi shares one address, so what is held tight is each
// session, and how many NEW sessions an address may start; the ceiling on all its saves is only against a flood.
export const LIMITS = { savesPerSession: 600, newSessionsPerAddress: 500, savesPerAddress: 60_000 };
const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
const parse = (b) => { if (typeof b === "string") { try { return JSON.parse(b); } catch { return null; } } return b ?? null; };

export default async function handler(req, res) {
  if ((req.method === "GET" || req.method === "DELETE") && !currentUser(req)) return json(res, 401, { error: "Sign in first." });
  if (req.method === "DELETE" && !sameSite(req)) return json(res, 403, { error: "Not allowed from here." });
  if (!hasDb()) return json(res, 503, { error: "The shared database is not connected." });
  try {
    if (req.method === "POST") {
      let sent; try { sent = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
      const raw = typeof sent === "string" ? sent : JSON.stringify(sent ?? {});
      if (raw.length > MAX_BODY) return json(res, 413, { error: "Too large." });
      const patch = sanitisePatch(parse(sent));
      if (!patch) return json(res, 400, { error: "Not a valid save." });
      const tooMany = () => json(res, 429, { error: "Too many requests for now." });
      if ((await count(`post:${ipOf(req)}`)) > LIMITS.savesPerAddress || (await count(`post-s:${patch.id}`)) > LIMITS.savesPerSession) return tooMany();
      let counted = false;
      // read, merge, write; if another save for this session landed in between, do it again on top of that one
      for (let attempt = 0; attempt < 5; attempt++) {
        const cur = await getSession(patch.id);
        if (cur && patch.rev <= cur.rev) return json(res, 200, { ok: true, duplicate: true, rev: cur.rev });   // not newer: not applied
        if (!cur && !counted) { counted = true; if ((await count(`new:${ipOf(req)}`)) > LIMITS.newSessionsPerAddress) return tooMany(); }
        const out = merge(cur?.data, patch);
        if (out.tooBig) return json(res, 413, { error: "Too large." });
        if (await putSession(patch.id, patch.rev, out.data, cur?.rev ?? -1)) return json(res, 200, { ok: true, complete: out.complete, missing: out.missing });
      }
      return json(res, 503, { error: "Busy. Please try again." });   // the browser keeps its copy and retries
    }
    if (req.method === "GET") {
      const after = new URL(req.url || "/", "http://x").searchParams.get("after") || "";
      if (after && !validCursor(after)) return json(res, 400, { error: "Not a valid page." });
      return json(res, 200, await listSessions({ after }));
    }
    if (req.method === "DELETE") {
      let sent; try { sent = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
      const b = parse(sent) || {};
      const ids = Array.isArray(b.ids) ? b.ids : [b.id];
      if (!ids.length || ids.length > 500 || !ids.every((id) => typeof id === "string" && /^[a-z0-9_-]{6,40}$/.test(id))) return json(res, 400, { error: "Not a valid session." });
      let deleted = 0; for (const id of ids) deleted += await deleteSession(id);
      return json(res, 200, { deleted });
    }
    res.setHeader("allow", "GET, POST, DELETE");
    return json(res, 405, { error: "Method not allowed." });
  } catch (e) {
    console.error("[sessions]", e);
    return json(res, 500, { error: "Something went wrong." });
  }
}
