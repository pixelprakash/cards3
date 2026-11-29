// How many times something has happened in the current window. Uses the database when there is one (so the count is shared
// by every server instance); otherwise, or if the database cannot be reached, counts in this instance's memory.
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
export const ipOf = (req) => String(req.headers["x-forwarded-for"] || "local").split(",")[0].trim().slice(0, 64);

// A browser always says which site a POST comes from. Anything else (another website, a bare script) is turned away.
export function sameSite(req) {
  const origin = req.headers.origin, host = req.headers["x-forwarded-host"] || req.headers.host;
  try { return Boolean(origin) && new URL(origin).host === host; } catch { return false; }
}
