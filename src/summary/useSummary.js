import { useCallback, useEffect, useRef } from "react";
import { useSession } from "../state/SessionContext.jsx";
import { facts } from "./facts.js";
import { displayName } from "../state/model.js";

// The AI summary is written while the participant answers the 12 statements (S36), and shown on S38.
const started = new Set();
const hashOf = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h); };
export function useSummary() {
  const { session, update } = useSession();
  const ref = useRef(session); ref.current = session;
  const run = useCallback(async (force = false) => {
    const s = ref.current;
    const st = s.ai?.status;
    const f = facts(s), fh = hashOf(f.join("\n").split(displayName(s)).join("[Name]"));   // a new name alone does not write the summary again
    const stale = st === "pending" && Date.now() - Date.parse(s.ai?.at || 0) > 90000;
    // answers changed after the summary was written (the participant went back): write it again, unless they already edited it
    const changed = (st === "done" || st === "failed") && s.ai?.factsHash && s.ai.factsHash !== fh && !s.ai.edited;
    if (!force && !stale && !changed) {
      if (started.has(`${s.id}:${fh}`)) return;
      if (st === "done" || st === "failed") return;
    }
    started.add(`${s.id}:${fh}`);
    update((p) => ({ ...p, ai: { ...(p.ai || {}), status: "pending", factsHash: fh, at: new Date().toISOString() } }));
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 58000);   // longer than the server waits
      const res = await fetch("/api/summary", { method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
        body: JSON.stringify({ name: displayName(s), facts: f, id: s.id }) });
      clearTimeout(t);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.text) throw new Error(data.error || "no text");
      update((p) => ({ ...p, ai: { status: "done", factsHash: fh, text: data.text, editText: "", edited: false, model: data.model || "", promptVersion: data.promptVersion || p.promptVersion, at: new Date().toISOString(), generatedFor: displayName(s) } }));
    } catch {
      update((p) => ({ ...p, ai: { ...(p.ai || {}), status: "failed", factsHash: fh, at: new Date().toISOString() } }));
    }
  }, [update]);
  useEffect(() => () => {}, []);
  return run;
}
