// Cleans an incoming patch and merges it into the stored session. Files starting with _ are not public routes.
// The browser sends only what changed: { set: { "a.S06": {...}, "name": {...}, "para.screens.S06": {...} } }.
import { missingRequired } from "../src/flow/required.js";

const TOP = new Set(["v", "event", "instrument", "promptVersion", "startedAt", "submittedAt", "furthest", "device", "devices", "design", "consent", "role", "name", "ai", "postcard", "end"]);
const PATH = /^(?:a\.S\d{2}|para\.screens\.S\d{2}|para\.saveFail|para\.resumes|para\.jumps|[A-Za-z]{1,20})$/;
const MAX_VALUE = 60_000;       // one part of the session
const MAX_PATCH = 400_000;      // one request
const MAX_TOTAL = 1_000_000;    // the whole stored session

const str = (s, n) => String(s).slice(0, n);
function clean(v, depth = 0, key = "") {
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string") return str(v, key === "text" || key === "editText" ? 20_000 : 6_000);
  if (depth > 6) return null;
  if (Array.isArray(v)) return v.slice(0, 80).map((x) => clean(x, depth + 1, key));
  if (typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v).slice(0, 120)) {
      if (!/^[A-Za-z0-9_.-]{1,40}$/.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") continue;
      o[k] = clean(x, depth + 1, k);
    }
    return o;
  }
  return null;
}

function setPath(obj, path, value) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!cur[p] || typeof cur[p] !== "object" || Array.isArray(cur[p])) cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
}

export function sanitisePatch(body) {
  if (!body || typeof body !== "object") return null;
  const { id, rev, set } = body;
  if (typeof id !== "string" || !/^[a-z0-9_-]{6,40}$/.test(id)) return null;
  if (!Number.isInteger(rev) || rev < 1 || rev > 1_000_000) return null;
  if (!set || typeof set !== "object" || Array.isArray(set)) return null;
  const out = {};
  for (const [p, v] of Object.entries(set).slice(0, 200)) {
    if (!PATH.test(p)) continue;
    if (!p.includes(".") && !TOP.has(p)) continue;
    const c = clean(v);
    if (JSON.stringify(c ?? null).length > MAX_VALUE) continue;
    out[p] = c;
  }
  if (JSON.stringify(out).length > MAX_PATCH) return null;
  return { id, rev, set: out };
}

// Merge into the stored data. A submit counts only when the required answers are there (checked here as well as in the browser).
export function merge(existing, patch) {
  const data = existing ? structuredClone(existing) : { id: patch.id, a: {}, para: { screens: {} } };
  data.id = patch.id;
  for (const [p, v] of Object.entries(patch.set)) setPath(data, p, v);
  const missing = missingRequired(data);
  if (data.submittedAt && missing.length) { data.incomplete = missing; data.submittedAt = null; } else delete data.incomplete;
  if (JSON.stringify(data).length > MAX_TOTAL) return { data: existing, tooBig: true, missing };
  return { data, missing, complete: Boolean(data.submittedAt) };
}
