// Which of the two designs is showing, for the A/B comparison.
//   A  "Light": the earlier look, white pages and the research pack's watercolour paintings
//   B  "New":   the current look
// Only the look differs. Questions, wording, spark prompts, rules and saving are one and the same, so switching keeps
// the person's answers. How the mode is set: DESIGN in content/landing.js.
import { useSyncExternalStore } from "react";
import { DESIGN, HERO } from "../content/landing.js";

const KEY = "ib.design.v1";
const other = { A: "B", B: "A" };
const fixed = () => (DESIGN.mode === "A" || DESIGN.mode === "B" ? DESIGN.mode : null);
const keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage can be blocked */ } };
const kept = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && other[v.look] ? v : null; } catch { return null; } };
const toss = () => (crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? "A" : "B");

// `how` says how this person came to the design, which decides what the comparison can tell us:
//   random  given by chance (the only kind that makes a fair A/B test)
//   link    the address asked for it (?design=a or ?design=b)
//   switch  chosen with the switch          default  what everyone starts with while the switch is on
//   fixed   everyone gets the same
function first() {
  if (typeof window === "undefined") return { look: fixed() || DESIGN.start, how: fixed() ? "fixed" : "default" };   // the page written at build time
  if (fixed()) return { look: fixed(), how: "fixed" };
  const asked = String(new URLSearchParams(location.search).get("design") || "").toUpperCase();
  if (other[asked]) { const v = { look: asked, how: "link" }; keep(v); return v; }
  const before = kept();
  if (DESIGN.mode === "split") {
    if (before && (before.how === "random" || before.how === "link")) return before;   // the same design on every visit
    const v = { look: toss(), how: "random" }; keep(v); return v;
  }
  return before || { look: DESIGN.start, how: "default" };
}

let state = first();
const listeners = new Set();
const show = () => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.design = state.look;
  document.documentElement.classList.toggle("has-ab", DESIGN.mode === "switch");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.look === "A" ? "#ffffff" : "#14307D");
};
show();

export const getDesign = () => state;
export const isLight = () => state.look === "A";
export function setDesign(look) {
  if (fixed() || !other[look] || look === state.look) return;
  state = { look, how: "switch" }; keep(state); show();
  listeners.forEach((f) => f());
}
export const onDesign = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const useDesign = () => useSyncExternalStore(onDesign, getDesign, getDesign);

// the opening picture of design B that this device is showing (1 to 4)
const openingNow = () => {
  let v = HERO.version;
  if (HERO.toggle) { try { v = Number(new URLSearchParams(location.search).get("hero") || localStorage.getItem("ib.hero")) || HERO.version; } catch { /* keep the default */ } }
  return HERO.looks.some((l) => l.v === v) ? v : HERO.version;
};

// What the response keeps: the design it began in, how that came about, every design it was seen in, and for B the
// opening picture. Returns the same object when there is nothing new, so that nothing is saved again.
export function designRecord(had) {
  const { look, how } = state;
  if (!had) return { start: look, how, seen: [look], opening: look === "B" ? openingNow() : 0 };
  return had.seen.includes(look) ? had : { ...had, seen: [...had.seen, look] };
}
