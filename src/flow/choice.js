// The rules for picking options (spec sections 6.2 and 9). Pure functions: they take the stored answer and return the new one.
//   answer = { sel: [codes in tap order, "OWN" for the participant's own], own: "text", none: bool }
export const OWN_MAX = 50;
export const empty = () => ({ sel: [], own: "", none: false });

const norm = (t) => String(t).trim().toLowerCase().replace(/\s+/g, " ");
const labelOf = (cfg, code, ans) => (code === "OWN" ? ans.own : cfg.options.find((o) => o.code === code)?.label ?? code);

// Pairs that cannot both be true (a contradiction the old app accepted). Kept to the one clear case.
const CONFLICTS = { S27: [["SET", "NONE"]] };

export function limit(cfg) { return cfg.kind === "single" ? 1 : cfg.max; }
export function atLimit(cfg, ans) { return ans.sel.length >= limit(cfg); }

export function toggle(cfg, ans, code, screen) {
  const a = { ...empty(), ...ans, sel: [...(ans?.sel || [])] };
  if (cfg.kind === "single") {
    if (a.sel[0] === code) return { ans: { ...a, sel: [], own: code === "OWN" ? "" : a.own }, msg: "" };
    return { ans: { ...a, sel: [code], own: "" }, msg: "" };
  }
  if (a.sel.includes(code)) {
    const sel = a.sel.filter((c) => c !== code);
    return { ans: { ...a, sel, own: code === "OWN" ? "" : a.own }, msg: "" };
  }
  if (a.sel.length >= cfg.max) return { ans: a, msg: cfg.keepHint ? cfg.hint : `Up to ${cfg.max}. Tap one to swap.` };
  const pair = (CONFLICTS[screen] || []).find((p) => p.includes(code) && a.sel.some((c) => p.includes(c) && c !== code));
  if (pair) {
    const other = pair.find((c) => c !== code);
    return { ans: { ...a, sel: [...a.sel.filter((c) => c !== other), code] }, msg: `Those two don't go together. “${labelOf(cfg, other, a)}” was replaced.` };
  }
  return { ans: { ...a, sel: [...a.sel, code] }, msg: "" };
}

// Add the participant's own option. It counts as one of the choices. One own option for each list.
export function addOwn(cfg, ans, text) {
  const t = String(text).trim().slice(0, OWN_MAX);
  const a = { ...empty(), ...ans, sel: [...(ans?.sel || [])] };
  if (!t) return { ans: a, msg: "", ok: false };
  const dup = cfg.options.find((o) => norm(o.label) === norm(t));
  if (dup) return { ans: a, msg: `That is already an option: “${dup.label}”.`, ok: false };
  if (cfg.kind === "single") {
    const prev = a.sel[0] && a.sel[0] !== "OWN" ? labelOf(cfg, a.sel[0], a) : "";
    return { ans: { ...a, sel: ["OWN"], own: t }, msg: prev ? `Your own option replaced “${prev}”.` : "", ok: true };
  }
  if (a.sel.includes("OWN")) return { ans: { ...a, own: t }, msg: "", ok: true };
  let msg = "";
  if (a.sel.length >= cfg.max) {
    const drop = a.sel[0];
    msg = `Up to ${cfg.max}. Your own option replaced “${labelOf(cfg, drop, a)}”.`;
    a.sel = a.sel.slice(1);
  }
  return { ans: { ...a, sel: [...a.sel, "OWN"], own: t }, msg, ok: true };
}
export const removeOwn = (ans) => ({ ...empty(), ...ans, sel: (ans?.sel || []).filter((c) => c !== "OWN"), own: "" });

// "No single group helps most often" (S10): keeps the choices, removes the "Most often" badge.
export const setNone = (ans, on) => ({ ...empty(), ...ans, none: on });

// Which badge a card shows when the rule is "first tap = main"
export function badgeFor(cfg, ans, code) {
  if (cfg.kind !== "main" || ans.none) return cfg.kind === "main" && ans.sel.includes(code) ? "Also" : "";
  const i = ans.sel.indexOf(code);
  return i === 0 ? cfg.badge : i > 0 ? "Also" : "";
}

// Stored form of a choice answer as export columns (0/1, or one code)
export function columns(cfg, ans) {
  const a = ans || empty(); const out = {};
  if (cfg.kind === "single") { out[cfg.col] = a.sel[0] ?? ""; if (cfg.ownCol || a.sel[0] === "OWN") out[cfg.ownCol || `${cfg.col}_OWN`] = a.own || ""; return out; }
  for (const o of cfg.options) out[`${cfg.prefix}_${o.code}`] = a.sel.includes(o.code) ? 1 : 0;
  out[`${cfg.prefix}_OWN`] = a.sel.includes("OWN") ? 1 : 0;
  if (a.sel.includes("OWN")) out[`${cfg.prefix}_OWN_text`] = a.own;
  if (cfg.kind === "main") out[cfg.mainCol] = a.none ? "NONE" : a.sel[0] ?? "";
  return out;
}
