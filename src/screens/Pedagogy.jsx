import { useEffect } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { PEDAGOGY } from "../content/screens.js";
import { fill } from "../state/model.js";
import { Chip, Cross, Heading, Stone, StoneAdd, useReducedMotion } from "../components/ui.jsx";
import { chosenGroups } from "./Choice.jsx";
import { addSeen, SparkCard, SparkButton, useSpark } from "./Spark.jsx";

const P = PEDAGOGY;
const blank = () => ({ ideas: [""], who: null, whoPrefill: [], outcome: "", chips: [], sparks: 0, open: 1 });

const count = (n, unit) => `${n} ${n === 1 ? unit[0] : unit[1]}`;

// S14: a learning moment. Three parts as panels, one open at a time. Every part can be skipped.
export default function Pedagogy() {
  const { session, setA, track } = useSession();
  const a = { ...blank(), ...(session.a.S14 || {}) };
  const set = (patch) => { track("S14", { changes: 1 }); setA("S14", (c) => ({ ...blank(), ...(c || {}), ...patch })); };
  const prefill = chosenGroups(session);
  const who = a.who ?? prefill;
  const whoTouched = a.who !== null;
  const reduce = useReducedMotion();
  const seeSpark = (part) => (n) => { track("S14", { changes: 1 }); setA("S14", (c) => { const x = { ...blank(), ...(c || {}) }; return { ...x, sparks: (x.sparks || 0) + 1, seen: { ...(x.seen || {}), [part]: addSeen(x.seen?.[part], n) } }; }); };
  const spark1 = useSpark("S14P1", a.seen?.p1, seeSpark("p1"));
  const spark4 = useSpark("S14P4", a.seen?.p4, seeSpark("p4"));

  // keep the record of what was filled in from earlier answers (to compare with the final list)
  useEffect(() => { if (a.whoPrefill.join("|") !== prefill.join("|") && !whoTouched) set({ whoPrefill: prefill }); /* eslint-disable-next-line */ }, [prefill.join("|")]);

  const filled = {
    1: a.ideas.filter((x) => x.trim()).length,
    2: who.length,
    3: a.outcome.trim() ? 1 : 0,
  };
  const status = (n) => {
    const part = P.parts[n - 1];
    if (n === 2 && !whoTouched && who.length) return P.parts[1].prefill;
    if (n === 3) return filled[3] ? "Described" : part.empty;
    return filled[n] ? count(filled[n], part.unit) : part.empty;
  };
  const open = (n) => set({ open: a.open === n ? 0 : n });
  // while a later part is still to come, the footer button opens it; the last one leaves the screen
  const stepping = a.open >= 1 && a.open < 3;
  const nextPart = () => {
    const n = a.open + 1;
    set({ open: n });
    setTimeout(() => { const h = document.querySelector(`#h${n} button`); h?.focus({ preventScroll: true }); h?.closest(".pnl")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }); }, 80);
    return false;
  };

  return (
    <Frame id="S14" band="first" primary={stepping ? "Next part" : "Next"} onNext={stepping ? nextPart : undefined}>
      <Heading>{fill(P.q, session)}</Heading>
      <div className="panels">
        {P.parts.map((part) => {
          const n = part.id, isOpen = a.open === n;
          return (
            <section key={n} className={`pnl${isOpen ? " open" : ""}`}>
              <h2 className="pnl-h" id={`h${n}`}>
                <button type="button" aria-expanded={isOpen} aria-controls={`p${n}`} onClick={() => open(n)}>
                  <span className="pnl-t">{n}. {part.title}</span>
                  {!isOpen && <span className="pnl-s">{status(n)}</span>}
                  <i className="chev" aria-hidden="true" />
                </button>
              </h2>
              {isOpen && (
                <div id={`p${n}`} className="pnl-b">
                  {n === 1 && (<>
                    <SparkCard spark={spark1} />
                    {a.ideas.map((t, i) => (
                      <div className={`area row${i === 0 ? " has-spark" : ""}`} key={i}>
                        <textarea className="field" rows={i === 0 ? 3 : 2} value={t} aria-label={`Idea ${i + 1}`}
                          onChange={(e) => set({ ideas: a.ideas.map((x, j) => (j === i ? e.target.value : x)) })} />
                        {i === 0 && <SparkButton onClick={spark1.show} />}
                        {a.ideas.length > 1 && <button type="button" className="row-x" aria-label={`Remove idea ${i + 1}`} onClick={() => set({ ideas: a.ideas.filter((_, j) => j !== i) })}><Cross size={14} /></button>}
                      </div>
                    ))}
                    {a.ideas.length < 3 && <button type="button" className="stone chip-wide" onClick={() => set({ ideas: [...a.ideas, ""] })}><Stone /><span>Add an idea</span></button>}
                  </>)}
                  {n === 2 && (<>
                    <p className="muted small">{P.whoNote}</p>
                    {who.length === 0 && <p className="muted">{P.whoEmpty}</p>}
                    <div className="chips">
                      {who.map((w) => <Chip key={w} selected onRemove={() => set({ who: who.filter((x) => x !== w) })} onClick={() => set({ who: who.filter((x) => x !== w) })}>{w}</Chip>)}
                      {!who.includes("AI tools") && <button type="button" className="chip suggest" onClick={() => set({ who: [...who, "AI tools"] })}>+ AI tools</button>}
                      <StoneAdd variant="chip" onAdd={(t) => { if (who.some((x) => x.toLowerCase() === t.toLowerCase())) return false; set({ who: [...who, t] }); return true; }} />
                    </div>
                  </>)}
                  {n === 3 && (<>
                    <SparkCard spark={spark4} />
                    <div className="area has-spark">
                      <textarea className="field" rows={4} value={a.outcome} aria-label={part.title} onChange={(e) => set({ outcome: e.target.value })} />
                      <SparkButton onClick={spark4.show} />
                    </div>
                    <div className="chips tight">
                      {P.outcomeChips.map((c) => (
                        <button key={c} type="button" className="chip" onClick={() => {
                          const w = c.replace(/…$/, ""); const t = a.outcome.trim();
                          set({ outcome: t ? `${a.outcome.replace(/\s*$/, "")}${/[.!?]$/.test(t) ? " " : ". "}${w}` : `${w} `, chips: [...new Set([...a.chips, c])] });
                        }}>{c}</button>
                      ))}
                    </div>
                  </>)}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Frame>
  );
}
