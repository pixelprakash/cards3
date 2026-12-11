// The design-fiction story (S38): one possible day in the learning place a participant imagined, written from their own
// answers, only when they ask for it.
//   POST /api/summary   { id, answers: {...}, previous? }  ->  { title, story, choices, review, model, promptVersion }
// `previous` is an earlier story whose added details the participant asked to have removed.
// Needs GEMINI_API_KEY in the host's environment variables (never in the repo). Optional: GEMINI_MODEL.
// Without a key the function answers 503 and the participant is told the preview is unavailable: no story is made up.
import { writeStory } from "./_ai.js";
import { count, ipOf, sameSite } from "./_limit.js";

const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
// Limits on what this can cost: per participant, per network address (a whole room may share one), and for the whole day.
const PER_SESSION_AN_HOUR = 8, PER_ADDRESS_10_MIN = 300;
const PER_DAY = Number(process.env.AI_DAILY_LIMIT) || 600;
const MAX_ANSWERS = 24_000;

// only plain words and numbers, a few levels deep
function clean(v, depth = 0) {
  if (typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v))) return v;
  if (typeof v === "string") return v.slice(0, 1500);
  if (depth > 4 || !v || typeof v !== "object") return undefined;
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => clean(x, depth + 1)).filter((x) => x !== undefined);
  const out = {};
  for (const [k, x] of Object.entries(v).slice(0, 50)) {
    if (!/^[A-Za-z0-9_]{1,48}$/.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") continue;
    const c = clean(x, depth + 1);
    if (c !== undefined) out[k] = c;
  }
  return out;
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("allow", "POST"); return json(res, 405, { error: "Method not allowed." }); }
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json(res, 503, { error: "The AI summary is not connected." });
  if (!sameSite(req)) return json(res, 403, { error: "Not allowed from here." });
  let body; try { body = req.body; } catch { return json(res, 400, { error: "Not valid JSON." }); }
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const answers = body?.answers && typeof body.answers === "object" && !Array.isArray(body.answers) ? clean(body.answers) : null;
  const name = typeof answers?.learning_community_name === "string" ? answers.learning_community_name.trim() : "";
  const size = answers ? JSON.stringify(answers).length : 0;
  const previous = typeof body?.previous === "string" ? body.previous.slice(0, 6000) : "";
  if (!answers || name.length < 2 || name.length > 46 || Object.keys(answers).length < 4 || size > MAX_ANSWERS) return json(res, 400, { error: "Not a valid request." });
  const id = typeof body?.id === "string" && /^[a-z0-9_-]{6,40}$/.test(body.id) ? body.id : "";
  if (!id) return json(res, 400, { error: "Not a valid request." });
  if ((await count(`ai:${ipOf(req)}`)) > PER_ADDRESS_10_MIN || (await count(`ai-s:${id}`, 3600)) > PER_SESSION_AN_HOUR || (await count("ai-day", 86_400)) > PER_DAY) {
    return json(res, 429, { error: "Too many requests for now." });
  }

  const out = await writeStory(answers, key, { previous });
  // `why` is a short code for the kind of failure (busy, limit, timeout...), so it can be traced without the host's logs
  return out.error ? json(res, 502, { error: "The story could not be written.", why: out.why }) : json(res, 200, out);
}
