// How many times something has happened in the current window. Uses the database when there is one (so the count is shared
// by every server instance); otherwise, or if the database cannot be reached, counts in this instance's memory.
import { createHmac } from "node:crypto";
import { hasDb, hit } from "./_db.js";

const memory = new Map();
function local(key, windowSeconds) {
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  const cur = memory.get(key);
  const n = cur?.bucket === bucket ? cur.n + 1 : 1;
  memory.set(key, { bucket, n });
  if (memory.size > 5000) memory.clear();
  return n;
}
export async function count(key, windowSeconds = 600) {
  if (hasDb()) { try { return await hit(key, windowSeconds); } catch { /* fall back to this instance */ } }
  return local(key, windowSeconds);
}
// A network address is personal data, and the participant is told none is asked for. Counting only needs to know whether
// two requests share one, so a keyed fingerprint is stored in its place and the address itself never is.
const KEY = process.env.SESSION_SECRET || process.env.RESEARCHER_PASSWORD || "ib-limits";
export const ipOf = (req) => createHmac("sha256", KEY).update(String(req.headers["x-forwarded-for"] || "local").split(",")[0].trim()).digest("base64url").slice(0, 22);

// A browser always says which site a POST comes from. Anything else (another website, a bare script) is turned away.
export function sameSite(req) {
  const origin = req.headers.origin, host = req.headers["x-forwarded-host"] || req.headers.host;
  try { return Boolean(origin) && new URL(origin).host === host; } catch { return false; }
}
