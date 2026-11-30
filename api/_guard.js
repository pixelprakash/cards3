// What every researcher endpoint asks first: signed in; and for anything that changes data, sent by this site's own page.
import { currentUser } from "./_auth.js";
import { hasDb } from "./_db.js";
import { sameSite } from "./_limit.js";

export const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
export const bodyOf = (req) => { try { const b = req.body; return typeof b === "string" ? JSON.parse(b) : b ?? null; } catch { return null; } };
export const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// handlers = { GET: async (req, res) => ..., POST: ... }
export const researcher = (handlers) => async function handler(req, res) {
  const run = handlers[req.method];
  if (!run) { res.setHeader("allow", Object.keys(handlers).join(", ")); return json(res, 405, { error: "Method not allowed." }); }
  if (!currentUser(req)) return json(res, 401, { error: "Sign in first." });
  if (req.method !== "GET" && !sameSite(req)) return json(res, 403, { error: "Not allowed from here." });
  if (!hasDb()) return json(res, 503, { error: "The shared database is not connected." });
  try { return await run(req, res); } catch (e) { console.error("[researcher]", e?.code || e?.name || e); return json(res, 500, { error: "Something went wrong." }); }
};
