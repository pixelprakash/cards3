// Asking for the story. It is written only when the participant asks (S38), never in the background, and nothing is shown
// that the AI did not finish: if it cannot be reached, the participant is told so and keeps their summary.
import { useCallback, useRef } from "react";
import { useSession } from "../state/SessionContext.jsx";
import { storyInput } from "./answers.js";
import { displayName } from "../state/model.js";

const hashOf = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h); };
// what the story was written from, so the page can tell when answers have changed since. A new name alone does not count.
export const answersMark = (s, includeReflection = false) => hashOf(JSON.stringify({ ...storyInput(s, { includeReflection }), learning_community_name: "" }).split(displayName(s) || "\u0000").join("[Name]"));
export const STALE_MS = 90_000;   // a request older than this was cut off (the page was closed): it can be asked again

export function useStory() {
  const { session, update, flush } = useSession();
  const ref = useRef(session); ref.current = session;
  const flight = useRef(null);   // the request now on its way, if any

  // mode "new" writes a first or another version; "strict" rewrites the present one without its added details
  const write = useCallback(async (mode = "new", includeReflection = false) => {
    if (flight.current) return;
    const ctl = new AbortController(); flight.current = ctl;
    const askedAt = new Date().toISOString();
    // a reply counts only while this request is still wanted: not after "Keep the summary only" or "Start a new one"
    const reply = (ai) => update((p) => (p.ai?.status === "pending" && p.ai.at === askedAt ? { ...p, ai: ai(p.ai) } : p));
    const s = ref.current, had = s.ai || {};
    const previous = mode === "strict" && had.text ? `TITLE: ${had.title}\nSTORY: ${had.editText?.trim() || had.text}\nNEEDS REVIEW:\n${(had.review || []).map((r) => `- ${r}`).join("\n")}` : "";
    const mark = answersMark(s, includeReflection);
    update((p) => ({ ...p, ai: { ...(p.ai || {}), status: "pending", includeReflection, problem: "", at: askedAt } }));
    try {
      const t = setTimeout(() => ctl.abort(), 58_000);   // longer than the server waits
      const res = await fetch("/api/summary", { method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
        body: JSON.stringify({ id: s.id, answers: storyInput(s, { includeReflection }), previous: previous || undefined }) });
      clearTimeout(t);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.story) { const e = new Error("no story"); e.status = res.status; throw e; }
      reply((now) => ({
        status: "done", use: "story", title: data.title, text: data.story, choices: data.choices || [], review: data.review || [], editText: "", edited: false, check: "",
        model: data.model || "", promptVersion: data.promptVersion || "", includeReflection, versions: (now.versions || 0) + 1, removedDetails: mode === "strict",
        factsHash: mark, at: new Date().toISOString(), generatedFor: displayName(s),
      }));
    } catch (e) {
      // an earlier finished story stays as it was (kept or removed); with none, the page says the preview is unavailable
      const problem = e.status === 429 ? "busy" : "unavailable";
      reply((now) => (had.text ? { ...had, status: "done", problem } : { ...now, status: "failed", problem, at: new Date().toISOString() }));
    } finally { if (flight.current === ctl) flight.current = null; flush(); }
  }, [update, flush]);
  const cancel = useCallback(() => { flight.current?.abort(); flight.current = null; }, []);
  return { write, cancel };
}
