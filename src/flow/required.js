// Required answers. Used in the browser (hints on Next) and on the server (checked again on submit, spec section 14).
// No imports from the DOM here: this file also runs in the serverless function.
import { STATEMENTS, TOKENS } from "../content/screens.js";

const words = (t) => String(t || "").trim().split(/\s+/).filter(Boolean).length;
const picked = (x) => (x?.sel?.length || 0) > 0 && x.sel.every((c) => c !== "OWN" || String(x.own || "").trim());

// Has anything been answered here? (Skip is offered only while the screen is still empty.) Order and panel state do not count.
const NOT_AN_ANSWER = new Set(["shown", "open", "sparks", "seen", "whoPrefill"]);
const filled = (v) => (typeof v === "string" ? v.trim() !== "" : typeof v === "number" ? true : typeof v === "boolean" ? v
  : Array.isArray(v) ? v.some(filled) : v && typeof v === "object" ? Object.entries(v).some(([k, x]) => !NOT_AN_ANSWER.has(k) && filled(x)) : false);
export const hasAnswer = (id, s) => filled(s.a?.[id]);

// The rule behind a hint that does not spell it out. Shown quietly from the start; the hint keeps the spec's words.
export const RULES = { S03: "At least 2 characters", S04: "At least 3 words" };

export function check(id, s) {
  const a = s.a || {};
  switch (id) {
    case "S02": return s.consent?.ok ? null : "Tick the box to continue";
    case "S03": { const n = String(s.name?.first || "").trim().length; return n >= 2 && n <= 46 ? null : "Type a name to continue"; }
    case "S04": return words(a.S04?.text) >= 3 ? null : "Write a sentence to continue";
    case "S05": case "S13": case "S15": case "S10":
      return picked(a[id]) ? null : "Choose at least one to continue";
    case "S06": case "S08":
      return picked(a[id]) ? null : "Choose one to continue";
    case "S30": {
      const sum = Object.values(a.S30 || {}).reduce((t, n) => t + (Number(n) || 0), 0);
      return sum === TOKENS.total ? null : "Place all 20 tokens to continue";
    }
    case "S35": return picked(a.S35?.who) ? null : "Choose who starts it to continue";
    case "S36": case "S37": {
      const items = STATEMENTS.filter((_, i) => (id === "S36" ? i < 6 : i >= 6));
      const left = items.filter((it) => !(a[id]?.[it.code] >= 1 && a[id]?.[it.code] <= 5)).length;
      return left ? `Answer all 6 to continue (${left} left)` : null;
    }
    default: return null;
  }
}

export const REQUIRED_SCREENS = ["S02", "S03", "S04", "S05", "S06", "S08", "S10", "S13", "S15", "S30", "S35", "S36", "S37"];
export const missingRequired = (s) => REQUIRED_SCREENS.filter((id) => check(id, s));
