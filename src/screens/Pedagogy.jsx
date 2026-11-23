import { useEffect, useRef, useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { PEDAGOGY } from "../content/screens.js";
import { fill } from "../state/model.js";
import { Chip, Cross, Heading, Stone, StoneAdd } from "../components/ui.jsx";
import { chosenGroups } from "./Choice.jsx";
import { SparkCard, SparkPill, useSpark } from "./Spark.jsx";

const P = PEDAGOGY;
const blank = () => ({ ideas: [""], steps: ["", ""], who: null, whoPrefill: [], outcome: "", chips: [], sparks: 0, open: 1 });

const count = (n, unit) => `${n} ${n === 1 ? unit[0] : unit[1]}`;

// S14: a learning moment. Four parts as panels, one open at a time. Every part can be skipped.
export default function Pedagogy() {
  const { session, setA, track } = useSession();
  const a = { ...blank(), ...(session.a.S14 || {}) };
  const set = (patch) => { track("S14", { changes: 1 }); setA("S14", (c) => ({ ...blank(), ...(c || {}), ...patch })); };
  const prefill = chosenGroups(session);
  const who = a.who ?? prefill;
  const whoTouched = a.who !== null;
  const spark = useSpark(() => set({ sparks: (a.sparks || 0) + 1 }));

  // keep the record of what was filled in from earlier answers (to compare with the final list)
  useEffect(() => { if (a.whoPrefill.join("|") !== prefill.join("|") && !whoTouched) set({ whoPrefill: prefill }); /* eslint-disable-next-line */ }, [prefill.join("|")]);

  const filled = {
    1: a.ideas.filter((x) => x.trim()).length,
    2: a.steps.filter((x) => x.trim()).length,
    3: who.length,
    4: a.outcome.trim() ? 1 : 0,
  };
  const status = (n) => {
    const part = P.parts[n - 1];
    if (n === 3 && !whoTouched && who.length) return P.parts[2].prefill;
    if (n === 4) return filled[4] ? "Described" : part.empty;
    return filled[n] ? count(filled[n], part.unit) : part.empty;
  };
  const open = (n) => set({ open: a.open === n ? 0 : n });
  const advance = (n) => { if (filled[n]) set({ open: n < 4 ? n + 1 : 0 }); };

  return (
    <Frame id="S14" band="first">
      <Heading label="PEDAGOGY">{fill(P.q, session)}</Heading>
      <div className="panels">
        {P.parts.map((part) => {
          const n = part.id, isOpen = a.open === n;
          return (
            <section key={n} className={`pnl${isOpen ? " open" : ""}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget) && isOpen && n !== 3) advance(n); }}>
              <h2 className="pnl-h">
                <button type="button" aria-expanded={isOpen} aria-controls={`p${n}`} onClick={() => open(n)}>
                  <span className="pnl-t">{n}. {part.title}</span>
                  {!isOpen && <span className="pnl-s">{status(n)}</span>}
                  <i className="chev" aria-hidden="true" />
                </button>
              </h2>
              {isOpen && (
                <div id={`p${n}`} className="pnl-b">
                  {n === 1 && (<>
                    <SparkCard spark={spark} />
                    {a.ideas.map((t, i) => (
                      <div className="area row" key={i}>
                        <textarea className="field" rows={i === 0 ? 3 : 2} value={t} aria-label={`Idea ${i + 1}`}
                          onChange={(e) => set({ ideas: a.ideas.map((x, j) => (j === i ? e.target.value : x)) })} />
                        {i === 0 && <SparkPill onClick={spark.show} />}
                        {a.ideas.length > 1 && <button type="button" className="row-x" aria-label={`Remove idea ${i + 1}`} onClick={() => set({ ideas: a.ideas.filter((_, j) => j !== i) })}><Cross size={14} /></button>}
                      </div>
                    ))}
                    {a.ideas.length < 3 && <button type="button" className="stone chip-wide" onClick={() => set({ ideas: [...a.ideas, ""] })}><Stone /><span>Add an idea</span></button>}
                  </>)}
                  {n === 2 && (<>
                    <Steps steps={a.steps} onChange={(steps) => set({ steps })} />
                    {a.steps.length < 5 && <button type="button" className="stone chip-wide" onClick={() => set({ steps: [...a.steps, ""] })}><Stone /><span>Add a step</span></button>}
                  </>)}
                  {n === 3 && (<>
                    <p className="muted small">{P.whoNote}</p>
                    {who.length === 0 && <p className="muted">{P.whoEmpty}</p>}
                    <div className="chips">
                      {who.map((w) => <Chip key={w} selected onRemove={() => set({ who: who.filter((x) => x !== w) })} onClick={() => set({ who: who.filter((x) => x !== w) })}>{w}</Chip>)}
                      {!who.includes("AI tools") && <button type="button" className="chip suggest" onClick={() => set({ who: [...who, "AI tools"] })}>+ AI tools</button>}
                      <StoneAdd variant="chip" onAdd={(t) => { if (who.some((x) => x.toLowerCase() === t.toLowerCase())) return false; set({ who: [...who, t] }); return true; }} />
                    </div>
                  </>)}
                  {n === 4 && (<>
                    <textarea className="field" rows={4} value={a.outcome} aria-label={part.title} onChange={(e) => set({ outcome: e.target.value })} />
                    <div className="chips tight">
                      {P.outcomeChips.map((c) => (
                        <button key={c} type="button" className="chip" onClick={() => {
                          const w = c.replace(/…$/, ""); const t = a.outcome.trim();
                          set({ outcome: t ? `${a.outcome.replace(/\s*$/, "")}${/[.!?]$/.test(t) ? " " : ". "}${w}` : `${w} `, chips: [...new Set([...a.chips, c])] });
                        }}>{c}</button>
                      ))}
                    </div>
                  </>)}
                  {n < 4 && <button type="button" className="linklike next-part" onClick={() => advance(n) || set({ open: n + 1 })}>Next part</button>}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Frame>
  );
}

// Numbered steps. Drag to reorder (mouse), or use the arrows (touch and keyboard). × removes; numbers update.
function Steps({ steps, onChange }) {
  const drag = useRef(-1);
  const move = (i, j) => { if (j < 0 || j >= steps.length) return; const a = [...steps]; const [x] = a.splice(i, 1); a.splice(j, 0, x); onChange(a); };
  return (
    <ol className="steps">
      {steps.map((t, i) => (
        <li key={i} draggable onDragStart={() => { drag.current = i; }} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag.current >= 0) move(drag.current, i); drag.current = -1; }}>
          <span className="grip" aria-hidden="true">⋮⋮</span>
          <label className="step-l" htmlFor={`st${i}`}>Step {i + 1}</label>
          <input id={`st${i}`} className="field" value={t} placeholder={i === 0 ? P.stepExample : ""} onChange={(e) => onChange(steps.map((x, j) => (j === i ? e.target.value : x)))} />
          <span className="step-btns">
            <button type="button" aria-label={`Move step ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" aria-label={`Move step ${i + 1} down`} disabled={i === steps.length - 1} onClick={() => move(i, i + 1)}>↓</button>
            {steps.length > 1 && <button type="button" aria-label={`Remove step ${i + 1}`} onClick={() => onChange(steps.filter((_, j) => j !== i))}><Cross size={14} /></button>}
          </span>
        </li>
      ))}
    </ol>
  );
}
