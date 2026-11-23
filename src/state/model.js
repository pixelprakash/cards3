// The session: everything one participant has done. Kept in the browser and saved to the server as small patches.
import { INSTRUMENT, PROMPT_VERSION } from "../content/screens.js";

export const SCHEMA = 1;
const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";

// Internal id, used only to save and resume. Never shown (spec section 10).
export function makeId() {
  const a = new Uint8Array(14);
  (globalThis.crypto || {}).getRandomValues?.(a);
  return "s" + [...a].map((b) => ALPHA[b % ALPHA.length]).join("");
}

export function deviceInfo() {
  const w = typeof window !== "undefined" ? window : {};
  const ua = (w.navigator?.userAgent || "").slice(0, 200);
  const touch = "ontouchstart" in w || (w.navigator?.maxTouchPoints || 0) > 0;
  const width = w.innerWidth || 0, height = w.innerHeight || 0;
  const kind = /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) || (touch && width < 700) ? "phone" : "desktop";
  return { kind, width, height, touch, orient: width >= height ? "landscape" : "portrait", dpr: w.devicePixelRatio || 1, ua };
}

// The event tag from the link: ?e=EVENT-YEAR-CITY (for example ?e=AIU-2026-DEL)
export function eventFromUrl() {
  try {
    const e = new URLSearchParams(globalThis.location?.search || "").get("e") || "";
    return /^[A-Za-z0-9_-]{1,40}$/.test(e) ? e : "";
  } catch { return ""; }
}

export function newSession() {
  const now = new Date().toISOString();
  return {
    v: SCHEMA, id: makeId(), event: eventFromUrl(), instrument: INSTRUMENT, promptVersion: PROMPT_VERSION,
    startedAt: now, updatedAt: now, submittedAt: null, furthest: "S01",
    device: deviceInfo(), devices: [],
    consent: null, role: "",
    name: { first: "", final: "", changed: false, example: false },
    a: {},
    para: { screens: {}, saveFail: 0, resumes: 0 },
    ai: null, postcard: null,
    end: { download: "", invite: 0, emailLeft: 0 },
  };
}

export const displayName = (s) => (s.name?.final || s.name?.first || "").trim();
export const fill = (text, s) => String(text).replaceAll("{name}", displayName(s) || "your learning space");

// Conform a stored session to the current shape (a damaged or older copy must not crash the app).
export function repair(saved) {
  const base = newSession();
  if (!saved || typeof saved !== "object" || typeof saved.id !== "string") return base;
  const out = { ...base, ...saved };
  for (const k of ["name", "a", "para", "end"]) if (!saved[k] || typeof saved[k] !== "object" || Array.isArray(saved[k])) out[k] = base[k];
  out.name = { ...base.name, ...out.name };
  out.para = { ...base.para, ...out.para, screens: out.para.screens && typeof out.para.screens === "object" ? out.para.screens : {} };
  out.end = { ...base.end, ...out.end };
  if (!Array.isArray(out.devices)) out.devices = [];
  return out;
}

// Order of an unordered option list: shuffled once per participant and screen, then kept (the order shown is stored).
function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
export function shuffled(codes, seed) {
  const r = rng(seed), a = [...codes];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
