// The AI summary (S38): turns the participant's own choices and words into a short design fiction.
//   POST /api/summary   { name, facts: ["Label: value", ...], id }  ->  { text, model, promptVersion }
// Needs ANTHROPIC_API_KEY in the host's environment variables (never in the repo). Optional: ANTHROPIC_MODEL.
// Without a key the function answers 503 and the browser shows the answers as a short list (spec section 11).
import { writeSummary } from "./_ai.js";
import { count, ipOf, sameSite } from "./_limit.js";

const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
// Limits on what this can cost: per participant, per network address (a whole room may share one), and for the whole day.
const PER_SESSION_AN_HOUR = 8, PER_ADDRESS_10_MIN = 300;
const PER_DAY = Number(process.env.AI_DAILY_LIMIT) || 600;

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("allow", "POST"); return json(res, 405, { error: "Method not allowed." }); }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json(res, 503, { error: "The AI summary is not connected." });
  if (!sameSite(req)) return json(res, 403, { error: "Not allowed from here." });
  let body; try { body = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const name = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const facts = Array.isArray(body?.facts) ? body.facts.filter((f) => typeof f === "string").slice(0, 60).map((f) => f.slice(0, 1500)) : [];
  if (name.length < 2 || name.length > 46 || facts.length < 3 || facts.join("\n").length > 24_000) return json(res, 400, { error: "Not a valid request." });
  const id = typeof body?.id === "string" && /^[a-z0-9_-]{6,40}$/.test(body.id) ? body.id : "";
  if (!id) return json(res, 400, { error: "Not a valid request." });
  if ((await count(`ai:${ipOf(req)}`)) > PER_ADDRESS_10_MIN || (await count(`ai-s:${id}`, 3600)) > PER_SESSION_AN_HOUR || (await count("ai-day", 86_400)) > PER_DAY) {
    return json(res, 429, { error: "Too many requests for now." });
  }

  const out = await writeSummary(name, facts, key);
  return out.error ? json(res, 502, { error: "The summary could not be written." }) : json(res, 200, out);
}
