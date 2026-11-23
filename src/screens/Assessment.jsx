import { useState } from "react";
import Frame from "../components/Frame.jsx";
import { useSession } from "../state/SessionContext.jsx";
import { ASSESSMENT } from "../content/screens.js";
import { fill } from "../state/model.js";
import { addOwn, atLimit, empty, removeOwn, toggle } from "../flow/choice.js";
import { Chip, Heading, Note, StoneAdd } from "../components/ui.jsx";
import { useOrder } from "./Choice.jsx";

// A row of text chips with the river-stone chip at the end. Used on S19 (two rows) and S35 (who, why).
export function ChipRow({ id, rowKey, row, ans, onChange, badge, stoneLabel = "Add your own" }) {
  const cfg = { kind: badge ? "main" : "multi", max: row.max, options: row.options, badge: "MAIN" };
  const [msg, setMsg] = useState("");
  const order = useOrder(id, row.options.map((o) => o.code), false, rowKey);
  const byCode = Object.fromEntries(row.options.map((o) => [o.code, o]));
  const a = { ...empty(), ...ans };
  const limited = atLimit(cfg, a);
  const tap = (c) => { const r = toggle(cfg, a, c, id); setMsg(r.msg); onChange({ sel: r.ans.sel, own: r.ans.own }); };
  const add = (t) => { const r = addOwn(cfg, a, t); setMsg(r.msg); if (r.ok) onChange({ sel: r.ans.sel, own: r.ans.own }); return r.ok; };
  const drop = () => { setMsg(""); const r = removeOwn(a); onChange({ sel: r.sel, own: r.own }); };
  const label = (c) => (c === "OWN" ? a.own : byCode[c]?.label);
  const bdg = (c) => { if (!badge) return ""; const i = a.sel.indexOf(c); return i === 0 ? "MAIN" : i > 0 ? "ALSO" : ""; };
  return (
    <>
      <div className="chips" role="group">
        {order.map((c) => <Chip key={c} name={c} selected={a.sel.includes(c)} faded={limited && !a.sel.includes(c)} badge={bdg(c)} onClick={() => tap(c)}>{label(c)}</Chip>)}
        {a.sel.includes("OWN") && <Chip name="OWN" selected badge={bdg("OWN")} onRemove={drop} onClick={() => tap("OWN")}>{a.own}</Chip>}
        {!a.sel.includes("OWN") && <StoneAdd variant="chip" label={stoneLabel} onAdd={add} />}
      </div>
      <Note text={msg} />
    </>
  );
}

// S19: assessment. Two rows of chips: what people show, who judges it.
export default function Assessment() {
  const { session, setA, track } = useSession();
  const a = session.a.S19 || {};
  const set = (key, v) => { track("S19", { changes: 1 }); setA("S19", (c) => ({ ...(c || {}), [key]: { ...((c || {})[key] || {}), ...v } })); };
  return (
    <Frame id="S19" band="follow">
      <Heading label="ASSESSMENT">{fill(ASSESSMENT.q, session)}</Heading>
      {ASSESSMENT.rows.map((r) => (
        <section key={r.id} className="row-block">
          <h2 className="h2">{r.title}</h2>
          <p className="hint">{r.hint}</p>
          <ChipRow id="S19" rowKey={r.id} row={r} ans={a[r.id]} onChange={(v) => set(r.id, v)} />
        </section>
      ))}
    </Frame>
  );
}
