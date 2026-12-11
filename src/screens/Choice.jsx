import { useEffect, useMemo, useState } from "react";
import Frame, { useFrame } from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { CHOICE, TOPICS } from "../content/screens.js";
import { fill, shuffled } from "../state/model.js";
import { topicOf } from "../flow/flow.js";
import { addOwn, atLimit, badgeFor, empty, limit, removeOwn, setNone, toggle } from "../flow/choice.js";
import { ChoiceCard, Heading, Note, Scene, Stone, StoneAdd, Tick, Cross } from "../components/ui.jsx";

// The order shown: shuffled once for unordered lists and kept (the order shown is stored); ordered scales keep their order.
export function useOrder(id, codes, ordered, key = "shown") {
  const { session, setA } = useSession();
  const stored = key === "shown" ? session.a[id]?.shown : session.a[id]?.shown?.[key];
  const order = useMemo(() => {
    if (ordered) return codes;
    if (stored && stored.length === codes.length && codes.every((c) => stored.includes(c))) return stored;
    return shuffled(codes, `${session.id}:${id}:${key}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, key, ordered, codes.join(","), stored?.join(",")]);
  useEffect(() => {
    if (ordered) return;
    if (!stored || stored.join(",") !== order.join(",")) {
      setA(id, (cur) => (key === "shown" ? { ...(cur || empty()), shown: order } : { ...(cur || empty()), shown: { ...(cur?.shown || {}), [key]: order } }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.join(",")]);
  return order;
}

// The groups chosen on S10, in the order chosen with the "Most often" group first (shown on S12 as "You chose: ...")
export function chosenGroups(session) {
  const cfg = CHOICE.S10, a = session.a.S10; if (!a) return [];
  return a.sel.map((c) => (c === "OWN" ? a.own : cfg.options.find((o) => o.code === c)?.label)).filter(Boolean);
}

// The group of options; when Next is tapped without an answer it is marked invalid and linked to the hint line
function Cards({ single, one, children }) {
  const { hint } = useFrame();
  return <div className={`cards${one ? " one" : ""}`} role={single ? "radiogroup" : "group"} aria-labelledby="q" aria-invalid={hint ? true : undefined} aria-describedby={hint ? "hintline" : undefined}>{children}</div>;
}

export default function Choice({ id }) {
  const cfg = CHOICE[id];
  const { session, setA, track } = useSession();
  const ans = session.a[id] ? { ...empty(), ...session.a[id] } : empty();
  const [msg, setMsg] = useState("");
  const topic = topicOf(id);
  const order = useOrder(id, cfg.options.map((o) => o.code), cfg.ordered);
  const byCode = Object.fromEntries(cfg.options.map((o) => [o.code, o]));
  const limited = cfg.kind !== "single" && atLimit(cfg, ans);
  const ownOn = ans.sel.includes("OWN");

  const save = (next) => { track(id, { changes: 1 }); setA(id, (cur) => ({ ...(cur || {}), ...next })); };
  const tap = (code) => { const r = toggle(cfg, ans, code, id); setMsg(r.msg); if (r.ans !== ans) save({ sel: r.ans.sel, own: r.ans.own }); };
  const add = (text) => { const r = addOwn(cfg, ans, text); setMsg(r.msg); if (r.ok) save({ sel: r.ans.sel, own: r.ans.own }); return r.ok; };
  const drop = () => { setMsg(""); const r = removeOwn(ans); save({ sel: r.sel, own: r.own }); };
  const none = (on) => { save({ none: on }); };

  const chose = cfg.youChose ? chosenGroups(session) : null;
  const hint = limited && cfg.kind !== "single" && !cfg.keepHint && !cfg.all ? `Up to ${cfg.max}. Tap one to swap.` : cfg.hint;

  return (
    <Frame id={id} band={cfg.band} status={cfg.kind === "single" ? undefined : ans.sel.length ? `${ans.sel.length}${cfg.all ? "" : ` of ${limit(cfg)}`} chosen` : ""}>
      <Heading>{fill(cfg.q, session)}</Heading>
      <p className="hint">{hint}</p>
      {chose && chose.length > 0 && <p className="youchose">You chose: {chose.join(" · ")}</p>}
      <Cards single={cfg.kind === "single"} one={cfg.ordered || cfg.options.some((o) => o.sub)}>
        {order.map((code) => {
          const o = byCode[code];
          const sel = ans.sel.includes(code);
          return (
            <ChoiceCard key={code} name={code} role={cfg.kind === "single" ? "radio" : "checkbox"} selected={sel} faded={limited && !sel && cfg.kind !== "single"}
              badge={sel ? badgeFor(cfg, ans, code) : ""} label={fill(o.label, session)} sub={o.sub}
              scene={<Scene screen={id} n={o.img} />} onClick={() => tap(code)} />
          );
        })}
        {cfg.kind === "main" && cfg.noneLabel && (
          <label className="check small">
            <input type="checkbox" checked={ans.none} onChange={(e) => none(e.target.checked)} />
            <span className="box" aria-hidden="true">{ans.none && <Tick size={14} strokeWidth={3} />}</span>
            <span>{cfg.noneLabel}</span>
          </label>
        )}
        {ownOn && (
          <div className="card on own-card" role="group" aria-label="Your own option">
            <span className="stone-scene"><Stone size={34} /></span>
            <span className="card-text"><span className="card-label">{ans.own}</span></span>
            {badgeFor(cfg, ans, "OWN") && <span className="badge">{badgeFor(cfg, ans, "OWN")}</span>}
            <button type="button" className="own-x" onClick={drop} aria-label={`Remove “${ans.own}”`}><Cross size={16} /></button>
            <span className="tickdot" aria-hidden="true"><Tick size={16} strokeWidth={3} /></span>
          </div>
        )}
        {!cfg.noOwn && !ownOn && <StoneAdd variant="card" label={cfg.own} onAdd={add} />}
      </Cards>
      <Note text={msg} />
    </Frame>
  );
}
export { TOPICS };
