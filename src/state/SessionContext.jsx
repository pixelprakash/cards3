import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { newSession, repair, deviceInfo } from "./model.js";
import { designRecord, onDesign } from "./design.js";
import { STORE, SENT, OUTBOX, store, flat, hashes, changed, deliver, leftover } from "./sync.js";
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
  const [refused, setRefused] = useState(false);        // the server will never accept the finished answers
  const sRef = useRef(session); sRef.current = session;
  const sent = useRef(store.get(SENT)?.id === session.id ? store.get(SENT).h : {});
  const rev = useRef(store.get(SENT)?.id === session.id ? store.get(SENT).rev || 0 : 0);
  const busy = useRef(false), again = useRef(false), timer = useRef(0), fails = useRef(0);

  // keep a copy in this browser (short delay so typing is not slowed down)
  const dirty = useRef(false);                          // a change not yet written
  useEffect(() => {
    dirty.current = true;
    const t = setTimeout(() => { store.put(STORE, session); dirty.current = false; }, 400);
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
    const res = await deliver({ id: s.id, rev: nextRev, set });
    busy.current = false;
    // "Start a new one" was chosen while this was on its way: it belongs to the old session, whose unsent parts are queued
    if (sRef.current.id !== s.id) { again.current = false; flushLater(150); return; }
    if (res.r === "ok" || res.r === "drop") {
      if (res.r === "drop" && "submittedAt" in set) setRefused(true);
      rev.current = res.rev;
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
  useEffect(() => { if (fails.current === 0 && allowed()) flushLater(1800); }, [session, flushLater]);
  useEffect(() => {
    const on = () => { fails.current = 0; flushLater(200); };   // the connection is back: try now
    const vis = () => { if (document.visibilityState === "visible") flushLater(200); };
    addEventListener("online", on); document.addEventListener("visibilitychange", vis);
    flushLater(600);
    return () => { removeEventListener("online", on); document.removeEventListener("visibilitychange", vis); clearTimeout(timer.current); };
  }, [flushLater]);

  // Sessions left behind by "Start a new one": sent when the app opens, when the connection returns, and every 20 s.
  const boxBusy = useRef(false);
  const sendBox = useCallback(async () => {
    const box = store.get(OUTBOX) || [];
    if (!box.length || boxBusy.current) return;
    boxBusy.current = true;
    try {
      for (const item of box) {
        const r = await deliver({ ...item, rev: item.rev || 1 });
        if (r.r === "retry") continue;
        const left = (store.get(OUTBOX) || []).filter((x) => !(x.id === item.id && x.rev === item.rev));
        left.length ? store.put(OUTBOX, left) : store.del(OUTBOX);
      }
    } finally { boxBusy.current = false; }
  }, []);
  useEffect(() => {
    sendBox();
    const every = setInterval(sendBox, 20_000);
    addEventListener("online", sendBox);
    return () => { clearInterval(every); removeEventListener("online", sendBox); };
  }, [sendBox]);

  // Has the finished set of answers really reached the server?
  const delivered = Boolean(session.submittedAt) && !refused && sent.current.submittedAt === hashes({ submittedAt: session.submittedAt }).submittedAt;
  const submitState = !session.submittedAt ? "" : refused ? "refused" : delivered ? "sent" : failures > 0 ? "failed" : "sending";

  // leaving the page: keep the very last keystrokes, and warn if finished answers have not been sent
  const unsent = useRef(false); unsent.current = Boolean(session.submittedAt) && !delivered && !refused;
  useEffect(() => {
    // only what has not been written yet: an old tab being closed must not overwrite newer answers with its own copy
    const keep = () => { if (dirty.current) { store.put(STORE, sRef.current); dirty.current = false; } };
    const hide = () => { if (document.visibilityState === "hidden") keep(); };
    const warn = (e) => { keep(); if (unsent.current) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("pagehide", keep); addEventListener("beforeunload", warn); document.addEventListener("visibilitychange", hide);
    return () => { removeEventListener("pagehide", keep); removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", hide); };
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

  // S44: a jump made from the topic list or the picture panel. S46: coming back to an unfinished session.
  const noteJump = useCallback((from, to) => update((p) => ({ ...p, para: { ...p.para, jumps: [...(p.para.jumps || []), { from, to }].slice(-80) } })), [update]);
  const noteResume = useCallback(() => update((p) => ({ ...p, para: { ...p.para, resumes: (p.para.resumes || 0) + 1 } })), [update]);
  const counted = useRef(false);   // the app was opened straight onto a screen of an unfinished session (a reload, a bookmark)
  useEffect(() => { if (!counted.current && resumed && location.hash.startsWith("#/s/")) { counted.current = true; noteResume(); } }, []);

  // paradata: time on a screen, visits, skips, changes, taps on Next without a required answer
  const track = useCallback((id, patch) => update((p) => {
    const cur = p.para.screens[id] || { ms: 0, visits: 0, skips: 0, changes: 0, vtaps: 0 };
    const nxt = { ...cur };
    for (const [k, v] of Object.entries(patch)) nxt[k] = (nxt[k] || 0) + v;
    return { ...p, para: { ...p.para, screens: { ...p.para.screens, [id]: nxt } } };
  }), [update]);

  const reach = useCallback((id) => update((p) => (idx(id) > idx(p.furthest) ? { ...p, furthest: id } : p)), [update]);

  // A response that has begun records a change of design the moment it is switched.
  useEffect(() => onDesign(() => update((p) => (p.design && designRecord(p.design) !== p.design ? { ...p, design: designRecord(p.design) } : p))), [update]);

  // The device is recorded on every save of a new screen, not only at the start (spec section 14), and so is the design.
  const noteDevice = useCallback(() => update((was) => {
    const design = designRecord(was.design);
    const p = design === was.design ? was : { ...was, design };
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
    const owed = leftover(s, sent.current, rev.current);
    if (owed) store.put(OUTBOX, [...(store.get(OUTBOX) || []), owed]);
    setRefused(false); setResumed(false);
    store.del(STORE); store.del(SENT);
    const n = newSession();
    sent.current = {}; rev.current = 0; fails.current = 0; setFailures(0);
    setSession(n); setSaveState("idle");
    flushLater(300); setTimeout(sendBox, 400);
  }, [flushLater, sendBox]);

  const value = useMemo(() => ({
    session, update, setA, track, reach, noteDevice, noteJump, noteResume, flush: () => flushLater(0), startNew, resumed, dismissResume: () => setResumed(false),
    saveState, failures, submitState,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [session, saveState, failures, submitState, resumed, update, setA, track, reach, noteDevice, noteJump, noteResume, startNew, flushLater]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
