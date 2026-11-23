import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { newSession, repair, deviceInfo } from "./model.js";
import { STORE, SENT, OUTBOX, store, flat, hashes, changed, post } from "./sync.js";
import { idx } from "../flow/flow.js";

const Ctx = createContext(null);
export const useSession = () => useContext(Ctx);

const BACKOFF = [4, 12, 30, 60, 120, 300];

export function SessionProvider({ children }) {
  const [session, setSession] = useState(() => {
    const saved = store.get(STORE);
    return saved ? repair(saved) : newSession();
  });
  const [resumed, setResumed] = useState(() => Boolean(store.get(STORE)?.consent?.ok && !store.get(STORE)?.submittedAt));
  const [saveState, setSaveState] = useState("idle");   // idle | saving | saved | failed
  const [failures, setFailures] = useState(0);
  const sRef = useRef(session); sRef.current = session;
  const sent = useRef(store.get(SENT)?.id === session.id ? store.get(SENT).h : {});
  const rev = useRef(store.get(SENT)?.id === session.id ? store.get(SENT).rev || 0 : 0);
  const busy = useRef(false), again = useRef(false), timer = useRef(0), fails = useRef(0);

  // keep a copy in this browser (short delay so typing is not slowed down)
  useEffect(() => {
    const t = setTimeout(() => store.put(STORE, session), 400);
    return () => clearTimeout(t);
  }, [session]);

  // Nothing is saved to the server until the participant has agreed to take part (the consent tick on S02).
  const allowed = () => Boolean(sRef.current.consent?.ok);
  const pendingNow = () => allowed() && Object.keys(changed(flat(sRef.current), sent.current)).length > 0;

  const flush = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    if (!allowed()) return;
    const s = sRef.current;
    const map = flat(s);
    const set = changed(map, sent.current);
    if (!Object.keys(set).length) { return; }
    busy.current = true; setSaveState("saving");
    const nextRev = rev.current + 1;
    const res = await post({ id: s.id, rev: nextRev, set });
    busy.current = false;
    if (res.r === "ok" || res.r === "drop") {
      rev.current = nextRev;
      sent.current = { ...sent.current, ...hashes(Object.fromEntries(Object.keys(set).map((p) => [p, map[p]]))) };
      store.put(SENT, { id: s.id, h: sent.current, rev: rev.current });
      fails.current = 0; setFailures(0);
      setSaveState("saved");
      if (again.current || pendingNow()) { again.current = false; flushLater(150); }
    } else {
      fails.current += 1; setFailures(fails.current); setSaveState("failed");
      const wait = BACKOFF[Math.min(fails.current - 1, BACKOFF.length - 1)] * 1000;
      flushLater(wait);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flushLater = useCallback((ms) => { clearTimeout(timer.current); timer.current = setTimeout(flush, ms); }, [flush]);

  // saving follows every change, after a short pause
  // while saves are failing, the back-off timer decides when to try again (a new change must not reset it and make the app hammer the server)
  useEffect(() => { if (fails.current === 0 && pendingNow()) flushLater(1800); }, [session, flushLater]);
  useEffect(() => {
    const on = () => { fails.current = 0; flushLater(200); };   // the connection is back: try now
    const vis = () => { if (document.visibilityState === "visible") flushLater(200); };
    addEventListener("online", on); document.addEventListener("visibilitychange", vis);
    flushLater(600);
    return () => { removeEventListener("online", on); document.removeEventListener("visibilitychange", vis); clearTimeout(timer.current); };
  }, [flushLater]);

  // a session that was left behind when "Start a new one instead" was chosen
  useEffect(() => {
    const box = store.get(OUTBOX) || [];
    if (!box.length) return;
    (async () => {
      const rest = [];
      for (const item of box) { const r = await post({ id: item.id, rev: 1, set: item.set }); if (r.r === "retry") rest.push(item); }
      rest.length ? store.put(OUTBOX, rest) : store.del(OUTBOX);
    })();
  }, []);

  const update = useCallback((fn) => {
    setSession((prev) => {
      const next = typeof fn === "function" ? fn(prev) : { ...prev, ...fn };
      return next === prev ? prev : { ...next, updatedAt: new Date().toISOString() };
    });
  }, []);
  const setA = useCallback((id, fn) => update((p) => {
    const cur = p.a[id];
    const val = typeof fn === "function" ? fn(cur) : fn;
    return { ...p, a: { ...p.a, [id]: val } };
  }), [update]);

  // paradata: time on a screen, visits, skips, changes, taps on Next without a required answer
  const track = useCallback((id, patch) => update((p) => {
    const cur = p.para.screens[id] || { ms: 0, visits: 0, skips: 0, changes: 0, vtaps: 0 };
    const nxt = { ...cur };
    for (const [k, v] of Object.entries(patch)) nxt[k] = (nxt[k] || 0) + v;
    return { ...p, para: { ...p.para, screens: { ...p.para.screens, [id]: nxt } } };
  }), [update]);

  const reach = useCallback((id) => update((p) => (idx(id) > idx(p.furthest) ? { ...p, furthest: id } : p)), [update]);

  // The device is recorded on every save of a new screen, not only at the start (spec section 14).
  const noteDevice = useCallback(() => update((p) => {
    const d = deviceInfo();
    const key = `${d.kind}|${d.width}x${d.height}|${d.orient}`;
    const have = new Set(p.devices.map((x) => x.key));
    if (have.has(key) || p.devices.length >= 8) return { ...p, device: d };
    return { ...p, device: d, devices: [...p.devices, { key, at: new Date().toISOString(), kind: d.kind, width: d.width, height: d.height, orient: d.orient }] };
  }), [update]);

  const noteSaveFail = useCallback(() => update((p) => ({ ...p, para: { ...p.para, saveFail: (p.para.saveFail || 0) + 1 } })), [update]);
  useEffect(() => { if (failures > 0) noteSaveFail(); }, [failures, noteSaveFail]);

  // "Start again" always works, even while a save is waiting: whatever is unsent is queued, then a fresh session begins.
  const startNew = useCallback(() => {
    const s = sRef.current;
    const set = changed(flat(s), sent.current);
    if (Object.keys(set).length) store.put(OUTBOX, [...(store.get(OUTBOX) || []), { id: s.id, set }]);
    setResumed(false);
    store.del(STORE); store.del(SENT);
    const n = newSession();
    sent.current = {}; rev.current = 0; fails.current = 0; setFailures(0);
    setSession(n); setSaveState("idle");
    flushLater(300);
  }, [flushLater]);

  const value = useMemo(() => ({
    session, update, setA, track, reach, noteDevice, flush: () => flushLater(0), startNew, resumed, dismissResume: () => setResumed(false),
    saveState, failures, pending: pendingNow(),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [session, saveState, failures, resumed, update, setA, track, reach, noteDevice, startNew, flushLater]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
