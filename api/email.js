// "Email it to me" (S42). The address goes in its own table with no session id, time or running number.
//   POST /api/email   { email }  ->  { ok: true }
import { addEmail, hasDb } from "./_db.js";
import { count, ipOf } from "./_limit.js";

const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("allow", "POST"); return json(res, 405, { error: "Method not allowed." }); }
  if (!hasDb()) return json(res, 503, { error: "The shared database is not connected." });
  let body; try { body = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json(res, 400, { error: "Not a valid email." });
  try {
    if ((await count(`mail:${ipOf(req)}`)) > 200)   // a whole room may share one address
      return json(res, 429, { error: "Too many requests for now." });
    await addEmail(email);
    return json(res, 200, { ok: true });
  } catch (e) { console.error("[email]", e); return json(res, 500, { error: "Something went wrong." }); }
}
