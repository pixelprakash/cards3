// Browser tests: a real Chrome (headless, with a throwaway profile) takes the exercise at phone size, and the failures that
// matter are made to happen. Starts its own dev server with an in-memory database. No extra packages.
//   npm run e2e            (set CHROME=/path/to/chrome if it is not in the usual place on a Mac)
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (!existsSync(CHROME)) { console.error("Chrome was not found. Set CHROME to its path."); process.exit(2); }
const PORT = 5197, DEBUG = 9347, BASE = `http://localhost:${PORT}`;
const password = randomBytes(12).toString("hex");   // for this run only
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn, ms = 15_000) => { const end = Date.now() + ms; for (;;) { try { const v = await fn(); if (v) return v; } catch { /* not ready */ } if (Date.now() > end) throw new Error(`Timed out waiting for ${what}`); await sleep(150); } };

const profile = mkdtempSync(join(tmpdir(), "e2e-chrome-"));
const server = spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], { env: { ...process.env, LOCAL_DB: "1", RESEARCHER_PASSWORD: password }, stdio: "ignore", detached: true });
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
const stop = () => { try { process.kill(-server.pid); } catch { /* gone */ } chrome.kill(); };

const errors = [];
let ws, id = 0; const waiting = new Map();
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const page = async (code) => { const r = await send("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "page error"); return r.result.result.value; };
const open = async (path = "/") => { await send("Page.navigate", { url: `${BASE}${path}` }); await until("the app", () => page(`return !!document.querySelector('#root .screen')`)); await sleep(300); };
const reload = async () => { await send("Page.reload"); await sleep(500); await until("the app", () => page(`return !!document.querySelector('#root .screen')`)); await sleep(300); };
const block = (urls) => send("Network.setBlockedURLs", { urls });

// helpers that run in the page
const HELP = `
  const Q = (s) => document.querySelector(s), QA = (s) => [...document.querySelectorAll(s)], W = (ms) => new Promise((r) => setTimeout(r, ms));
  const type = (el, v) => { Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const press = (text) => QA('button').find((b) => b.textContent.trim().startsWith(text)).click();
  const at = () => location.hash.slice(4) || 'S01';
`;
const on = (code) => page(HELP + code);
const session = () => on(`return JSON.parse(localStorage.getItem('ib.session.v1') || 'null')`);
// Puts a participant at a chosen point. The app is closed first (a plain file of the same site is shown), so that nothing
// running can write its own copy over the one put here. Then open the app.
const seed = async (patch) => {
  await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(900);
  return page(`
    const m = await import('/src/state/model.js'); const s = m.newSession();
    Object.assign(s, { consent: { ok: true, at: s.startedAt }, name: { first: 'River School', final: 'River School', changed: false, example: false } });
    Object.assign(s, ${JSON.stringify(patch)});
    localStorage.clear(); localStorage.setItem('ib.session.v1', JSON.stringify(s)); return s.id;`);
};

let cookie = "";
const serverSessions = async () => {
  if (!cookie) { const r = await fetch(`${BASE}/api/session`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "Salil", password }) }); assert.equal(r.status, 200, "researcher sign-in"); cookie = r.headers.get("set-cookie").split(";")[0]; }
  return (await (await fetch(`${BASE}/api/sessions`, { headers: { cookie } })).json()).sessions;
};

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log(`  ok    ${name}`); } catch (e) { console.log(`  FAIL  ${name}\n        ${e.message}`); process.exitCode = 1; } };

try {
  await until("the dev server", async () => (await fetch(BASE)).ok, 30_000);
  const target = await until("Chrome", async () => (await (await fetch(`http://127.0.0.1:${DEBUG}/json`)).json()).find((t) => t.type === "page"));
  ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.split("\n")[0] || d.params.exceptionDetails.text); waiting.get(d.id)?.(d); };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.onbeforeunload = null; addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true);" });

  await test("a whole journey at phone size: every screen fits, the answers arrive, no errors", async () => {
    await open("/"); await on(`localStorage.clear()`); await reload();
    await on(`press('Begin')`);
    const seen = [], sideways = [];
    for (let step = 0; step < 60; step++) {
      await sleep(550);
      const now = await on(`return at()`);
      if (now === "S42") break;
      if (!seen.includes(now)) seen.push(now);
      const over = await on(`return document.documentElement.scrollWidth - document.documentElement.clientWidth`);
      if (over > 0) sideways.push(`${now} +${over}px`);
      if (now === "S17") { await on(`Q('.halfway .btn.ghost').click()`); continue; }
      await on(`
        const id = at();
        if (id === 'S02') { const c = Q('.check input'); if (!c.checked) c.click(); }
        if (id === 'S03') type(Q('.screen input.field'), 'River School');
        if (id === 'S04') type(Q('.screen textarea'), 'Learning by doing things together');
        if (['S05','S06','S08','S10','S13','S15','S18','S22'].includes(id)) { const c = Q('.cards .card'); if (c.getAttribute('aria-checked') !== 'true') c.click(); }
        if (id === 'S30') { const plus = QA('.stepper').map((s) => s.querySelectorAll('button')[1]); for (let k = 0; k < 20; k++) { plus[k % 6].click(); await W(25); } }
        if (id === 'S35') { const c = Q('.chips .chip'); c.click(); }
        if (id === 'S36' || id === 'S37') for (const f of QA('.stmt')) { f.querySelectorAll('input')[3].click(); await W(30); }
        await W(450); Q('.btn.go')?.click();`);
    }
    assert.equal(await on(`return at()`), "S42", `stopped after ${seen.join(" ")}`);
    assert.deepEqual(sideways, []);
    await until("the receipt", () => on(`return Q('.receipt')?.textContent.includes('reached the research team')`));
    const mine = (await session()).id;
    assert.ok((await serverSessions()).find((s) => s.id === mine)?.submittedAt, "this session is on the server, submitted");
  });

  await test("the learning moment: the footer button walks through its four parts before leaving", async () => {
    await seed({ furthest: "S14" }); await open("/#/s/S14");
    const labels = [];
    for (let i = 0; i < 4; i++) { labels.push(await on(`return Q('.btn.go').textContent.replace('→','').trim() + ' ' + (Q('.pnl.open .pnl-t')?.textContent[0] || '-')`)); await on(`Q('.btn.go').click()`); await sleep(600); }
    assert.deepEqual(labels, ["Next part 1", "Next part 2", "Next part 3", "Next 4"]);
    assert.notEqual(await on(`return at()`), "S14");
  });

  await test("sparks: in every one of the 8 places, a tap shows a new prompt from its own set, and the IDs are kept", async () => {
    const places = [["S04", "S04", null], ["S14", "S14P1", "p1"], ["S14", "S14P2", "p2"], ["S14", "S14P4", "p4"], ["S29", "S29", null], ["S32", "S32", null], ["S35", "S35", null], ["S40", "S40", null]];
    for (const [screen, set, part] of places) {
      await seed({ furthest: "S40", a: { S17: { path: "DETAIL" } } }); await open(`/#/s/${screen}`);
      if (part && part !== "p1") { await on(`QA('.pnl-h button')[${part === "p2" ? 1 : 3}].click()`); await sleep(500); }
      const shown = [];
      for (let i = 0; i < 4; i++) { await on(`(i => i === 0 ? Q('.spark-pill').click() : press('Another spark'))(${i})`); await sleep(250); shown.push(await on(`return Q('.spark-text').textContent`)); }
      assert.equal(new Set(shown).size, 4, `${set}: four taps, four different prompts`);
      assert.ok(shown.every((t) => !t.includes("<Name>")), `${set}: the name is filled in`);
      await sleep(600);
      const a = (await session()).a[screen]; const ids = part ? a.seen[part] : a.seen;
      const texts = await on(`const m = await import('/src/content/sparks.js'); return ${JSON.stringify(ids)}.map((n) => m.promptsOf('${set}').find((p) => p.id === n).text.replaceAll('<Name>', 'River School'))`);
      assert.deepEqual(texts, shown, `${set}: the saved IDs are the prompts shown, in order`);
      assert.ok(await on(`return Q('.spark-pill') && Q('.spark-card').getBoundingClientRect().height > 0`), set);
      const over = await on(`return document.documentElement.scrollWidth - document.documentElement.clientWidth`); assert.ok(over <= 0, `${set}: fits the phone`);
    }
  });

  await test("after finishing, the next person can start fresh and sees nothing of the last one", async () => {
    await seed({ furthest: "S42", submittedAt: new Date().toISOString() }); await open("/#/s/S42");
    await on(`press('Start a new one'); await W(400); press('Start new')`); await sleep(900);
    assert.equal(await on(`return at()`), "S01");
    assert.ok(!(await on(`return document.body.innerText`)).includes("River School"));
  });

  await test("if the answers cannot be sent, the ending says so, and says when they have arrived", async () => {
    await seed({ furthest: "S40" }); await block(["*/api/sessions*"]); await open("/#/s/S40");
    await on(`await W(500); Q('.btn.go').click()`);
    await until("the warning", () => on(`return Q('.receipt.warn')?.textContent.includes('haven’t reached')`));
    await block([]); await on(`press('Try again now')`);
    await until("the receipt", () => on(`return Q('.receipt')?.textContent.includes('reached the research team') && !Q('.receipt.warn')`));
  });

  await test("answers still unsent when someone starts a new one are delivered later, even over an earlier save", async () => {
    await block([]); const mine = await seed({ furthest: "S39" }); await open("/#/s/S39");
    await until("the first save", async () => (await serverSessions()).some((s) => s.id === mine));
    await block(["*/api/sessions*"]);
    await on(`type(QA('.screen textarea')[0], 'words typed while offline'); await W(2600); location.hash = '#/'; await W(900); (QA('button').find((b) => b.textContent.includes('Start a new one instead')))?.click();`);
    await sleep(500);
    if ((await session())?.id === mine) { await reload(); await on(`press('Start a new one instead')`); await sleep(500); }
    assert.notEqual((await session())?.id, mine, "a new session began");
    await block([]); await reload();
    await until("the late words on the server", async () => (await serverSessions()).find((s) => s.id === mine)?.a?.S39?.pos === "words typed while offline", 30_000);
  });

  const before = errors.length;
  await test("a screen that cannot be loaded gives a way back, not a blank page", async () => {
    await seed({ furthest: "S04" }); await block(["*journey.jsx*"]); await send("Network.setCacheDisabled", { cacheDisabled: true });
    await send("Page.navigate", { url: `${BASE}/?crash=1#/s/S04` });
    await until("the recovery screen", () => on(`return Q('.crashed h1')?.textContent.includes('didn’t load')`));
    await block([]); await send("Network.setCacheDisabled", { cacheDisabled: false }); await on(`press('Reload')`);
    await until("the question", () => on(`return !!Q('.screen[data-screen="S04"] textarea')`));
  });
  errors.length = before;   // the blocked file raises errors on purpose

  await test("topic jumps, coming back, and the device at each screen change are recorded", async () => {
    await block([]); await seed({ furthest: "S10" }); await open("/#/s/S10"); await sleep(700);   // opened straight onto a screen: a resume
    await on(`Q('.chrome .pill-btn').click(); await W(600); QA('dialog[open] .trow').find((b) => b.textContent.includes('How decisions are made')).click()`); await sleep(700);
    await send("Emulation.setDeviceMetricsOverride", { width: 740, height: 360, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    await on(`Q('.cards .card').click(); await W(500); Q('.btn.go').click()`); await sleep(900);   // this screen needs an answer first
    assert.equal(await on(`return at()`), "S07");
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
    const x = await session();
    assert.deepEqual(x.para.jumps, [{ from: "S10", to: "S06" }]); assert.equal(x.para.resumes, 1);
    assert.deepEqual(x.devices.map((d) => d.orient), ["portrait", "landscape"], JSON.stringify(x.devices));
  });

  await test("researcher portal: every create, update and delete is made through the screens and survives a reload", async () => {
    await block([]); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const origin = { "content-type": "application/json", origin: BASE };
    const make = async (id, words) => { const r = await fetch(`${BASE}/api/sessions`, { method: "POST", headers: origin, body: JSON.stringify({ id, rev: 1, set: { consent: { ok: true }, startedAt: new Date().toISOString(), role: "STU", name: { first: "Twin School", final: "Twin School" }, "a.S04": { text: words } } }) }); assert.equal(r.status, 200); };
    await make("sportal000001", "the first twin's words"); await make("sportal000002", "the second twin's words");
    await send("Page.navigate", { url: `${BASE}/researcher` }); await until("the sign-in form", () => page(`return !!document.querySelector('.signin input')`));
    const P = `const Q=(s)=>document.querySelector(s), QA=(s)=>[...document.querySelectorAll(s)], W=(ms)=>new Promise((r)=>setTimeout(r,ms));
      const dlg=()=>QA('dialog[open]').at(-1); const btn=(t,root=document)=>[...root.querySelectorAll('button')].find((b)=>b.textContent.trim().startsWith(t));
      const type=(el,v)=>{Object.getOwnPropertyDescriptor(el.constructor.prototype,'value').set.call(el,v); el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));};
      const row=(ref)=>QA('.records tbody tr').find((r)=>r.textContent.includes(ref));`;
    const ui = (code) => page(P + code);
    const ready = (sel) => until(sel, () => ui(`return !!Q(${JSON.stringify(sel)})`));
    await ui(`const [u,p]=QA('.signin input'); type(u,'Salil'); type(p,${JSON.stringify(password)}); await W(150); btn('Sign in').click()`);
    await ready(".home-grid");
    assert.match(await ui(`return Q('.backup').textContent`), /No copy has been downloaded/);
    await ui(`btn('Show them',Q('.todo')).click(); await W(600)`);
    await ready(".records");
    const twins = await ui(`return ['R-000001','R-000002'].map((r)=>row(r)?.textContent||'')`);
    assert.ok(twins.every((t) => t.includes("Twin School") && t.includes("same name as 1 other")), "two of the same name are told apart");

    // working through the unreviewed list: reviewing one does not lose the place in it
    assert.equal(await ui(`row('R-000002').querySelector('.open-row').click(); await W(500); btn('Mark as reviewed',dlg()).click(); await W(800); const arrows=[...Q('dialog.side .sheet-bar .stepper').querySelectorAll('button')].map((b)=>!b.disabled); const place=Q('dialog.side .sheet-bar .stepper span').textContent; btn('Close',dlg()).click(); await W(300); return arrows.includes(true) && /of \\d/.test(place)`), true);

    // review: create, then update
    await ui(`row('R-000001').querySelector('.open-row').click(); await W(500);
      QA('dialog.side .choices-row input')[2].click(); type(Q('dialog.side .review input:not([type=radio])'),'pilot'); type(Q('dialog.side .review textarea'),'first note'); await W(150); btn('Mark as reviewed',dlg()).click(); await W(700);
      type(Q('dialog.side .review textarea'),'corrected note'); await W(150); btn('Save review',dlg()).click(); await W(700); btn('Close',dlg()).click()`);
    await send("Page.reload"); await sleep(500); await ready(".records");
    await ui(`type(Q('.toolbar select'),'open')`);
    assert.match(await ui(`return row('R-000001').querySelector('[data-label=Review]').textContent`), /Test.*pilot/);
    assert.equal(await ui(`row('R-000001').querySelector('.open-row').click(); await W(500); const v=Q('dialog.side .review textarea').value; const a=Q('dialog.side .stage').textContent; btn('Close',dlg()).click(); return v + ' | ' + a.includes("the first twin's words")`), "corrected note | true");

    // events and emails
    await ui(`location.hash='#events'; await W(600); btn('New event').click(); await W(300); const f=dlg().querySelectorAll('input'); type(f[0],'E2E-2026'); type(f[1],'Test meet'); await W(150); btn('Create event',dlg()).click(); await W(700);
      btn('Edit',Q('.record-card')).click(); await W(300); type(dlg().querySelectorAll('input')[1],'Test meet, renamed'); await W(150); btn('Save changes',dlg()).click(); await W(700)`);
    await ui(`location.hash='#emails'; await W(800); btn('Add address').click(); await W(300); type(dlg().querySelector('input'),'first@example.org'); await W(150); btn('Save',dlg()).click(); await W(900);
      btn('Edit',Q('.mail-list li')).click(); await W(300); type(dlg().querySelector('input'),'second@example.org'); await W(150); btn('Save',dlg()).click(); await W(900)`);
    await send("Page.reload"); await sleep(500); await ready(".mail-list");
    assert.deepEqual(await ui(`return QA('.mail-list li > span:first-child').map((x)=>x.textContent)`), ["second@example.org"]);
    await ui(`btn('Delete',Q('.mail-list li')).click(); await W(300); btn('Delete address',dlg()).click(); await W(900)`);
    assert.equal(await ui(`return QA('.mail-list li').length`), 0);
    await ui(`location.hash='#events'; await W(700)`);
    assert.match(await ui(`return Q('.record-card h3').textContent`), /renamed/);
    await ui(`btn('Delete',Q('.record-card')).click(); await W(300); btn('Delete event',dlg()).click(); await W(700)`);
    assert.equal(await ui(`return QA('.record-card').length`), 0);

    // bin, restore, then delete for good: only the one chosen goes
    await ui(`location.hash='#responses'; await W(700); row('R-000002').querySelector('input[type=checkbox]').click(); await W(150); btn('Move to bin',Q('.bulk')).click(); await W(300); btn('Move to bin',dlg()).click(); await W(800)`);
    assert.equal(await ui(`return !!row('R-000002')`), false);
    assert.ok((await serverSessions()).some((s) => s.id === "sportal000002"), "the bin keeps the answers");
    await ui(`type(Q('.toolbar select'),'bin'); await W(400); row('R-000002').querySelector('input[type=checkbox]').click(); await W(150); btn('Delete permanently',Q('.bulk')).click(); await W(300);
      type(dlg().querySelector('input'),'DELETE'); await W(150); btn('Delete permanently',dlg()).click(); await W(900)`);
    const left = (await serverSessions()).map((s) => s.id);
    assert.ok(left.includes("sportal000001") && !left.includes("sportal000002"), "only the chosen response is erased");
    await ui(`type(Q('.toolbar select'),'open'); location.hash='#export'; await W(600)`);
    assert.equal(await ui(`return QA('.download').length`), 4);
    await ui(`location.hash='#system'; await W(1500)`);
    assert.match(await ui(`return Q('.checks').textContent`), /Database connected and writable/);
    await ui(`location.hash='#help'; await W(600); type(Q('.columns input'),'TOK_P'); await W(300)`);
    assert.match(await ui(`return Q('.cols').textContent`), /Tokens in People/);
    await ui(`btn('Sign out').click(); await W(800)`);
    assert.ok(await ui(`return !!Q('.signin')`));
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  });

  await test("password guessing is cut off", async () => {
    let last = 0;
    for (let i = 0; i < 12 && last !== 429; i++) last = (await fetch(`${BASE}/api/session`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "Salil", password: `wrong-guess-${i}` }) })).status;
    assert.equal(last, 429);
  });

  await test("another website cannot ask for an AI summary", async () => {
    const r = await fetch(`${BASE}/api/summary`, { method: "POST", headers: { "content-type": "application/json", origin: "https://elsewhere.example" }, body: "{}" });
    assert.ok([403, 503].includes(r.status), String(r.status));   // 503 when no AI key is set at all
  });

  await test("no JavaScript errors during the ordinary journeys", async () => assert.deepEqual(errors, []));
} finally {
  stop(); await sleep(600); rmSync(profile, { recursive: true, force: true });
  console.log(process.exitCode ? `${passed} passed, some failed.` : `All ${passed} browser tests passed.`);
}
