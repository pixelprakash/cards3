// Setup check, for the signed-in researcher: is everything the study needs connected? It reports yes or no, never a value.
//   GET /api/health        the database and the settings
//   GET /api/health?ai=1   also writes one real test story from made-up answers (a few cents at most)
import { currentUser } from "./_auth.js";
import { hasDb, hit } from "./_db.js";
import { count } from "./_limit.js";
import { writeStory } from "./_ai.js";

const json = (res, status, body) => { res.setHeader("cache-control", "no-store"); res.status(status).json(body); };
const TEST_ANSWERS = { learning_community_name: "Test School", opening_wish: { screen: "S04", own_words: "learning by repairing things together" }, first_learner: { screen: "S05", chosen: ["Coming back"] },
  governance: { screen: "S06", who_decides: "Everyone together" }, spaces: { screen: "S15", chosen: ["Community and public spaces"] }, include_open_reflection: false };

export default async function handler(req, res) {
  if (req.method !== "GET") { res.setHeader("allow", "GET"); return json(res, 405, { error: "Method not allowed." }); }
  if (!currentUser(req)) return json(res, 401, { error: "Sign in at /researcher first, then open this page again." });
  const checks = [];
  const add = (what, ok, help) => checks.push(ok ? { what, ok } : { what, ok, help });

  let database = false;
  if (hasDb()) { try { await hit("health"); database = true; } catch (e) { console.error("[health] database", e?.code || e?.name || e); } }   // creates the tables and writes
  add("Database connected and writable", database, hasDb() ? "DATABASE_URL is set but the database did not accept a write. Check the connection string." : "Set DATABASE_URL in the host's settings.");
  add("Researcher password is long (16 characters or more)", String(process.env.RESEARCHER_PASSWORD || "").length >= 16, "Use a longer RESEARCHER_PASSWORD.");
  add("Sign-in cookie secret is set (32 characters or more)", String(process.env.SESSION_SECRET || "").length >= 32, "Set SESSION_SECRET to a long random string.");
  const key = process.env.ANTHROPIC_API_KEY;
  add("AI key is set", Boolean(key), "Set ANTHROPIC_API_KEY. Without it no story can be written: participants are told so and keep their summary.");
  add("Public address is set", Boolean(process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL), "Set SITE_URL once the domain is connected.");

  const wantsAi = new URL(req.url || "/", "http://x").searchParams.get("ai") === "1";
  if (wantsAi && key) {
    if ((await count("health-ai", 3600)) > 10) add("Test story written", false, "Ten tests this hour already. Try again later.");
    else {
      const out = await writeStory(TEST_ANSWERS, key);
      add(out.error ? "Test story written" : `Test story written by ${out.model}`, !out.error, out.error);
    }
  }
  return json(res, 200, { ready: checks.every((c) => c.ok), serverRegion: process.env.VERCEL_REGION || "local", checks, next: wantsAi ? undefined : "Add ?ai=1 to the address to test the AI story too." });
}
