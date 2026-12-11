// Browser tests: a real Chrome (headless, with a throwaway profile) takes the exercise at phone size, and the failures that
// matter are made to happen. Starts its own dev server with an in-memory database. No extra packages.
//   npm run e2e            (set CHROME=/path/to/chrome if it is not in the usual place on a Mac)
import { spawn } from "node:child_process";
import { createServer } from "node:http";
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

// A stand-in for the AI service on this machine: no key, no cost. It can be switched off, and keeps what it was asked.
const ai = { down: false, slow: 0, asked: [], count: 0 };
const fakeAi = createServer((req, res) => {
  let raw = ""; req.on("data", (d) => (raw += d)); req.on("end", () => {
    const body = JSON.parse(raw || "{}");
    if (ai.down) { res.writeHead(400, { "content-type": "application/json" }); res.end(JSON.stringify({ error: { code: 400, message: "switched off for the test", status: "INVALID_ARGUMENT" } })); return; }
    ai.asked.push(body); const n = ++ai.count;
    const text = `TITLE: A Morning at River School, draft ${n}\nSTORY: By late morning the learners had spread their map across the long table. A neighbour checked one name and asked what had not been measured yet.\n\nWhen they disagreed, everyone sat down together. No one called the map finished.\nCHOICES SHOWN:\n- open access\n- shared decisions\n- project-based learning\nNEEDS REVIEW:\n- The long table is an added scene detail.`;
    setTimeout(() => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ modelVersion: "gemini-3.8-flash", candidates: [{ index: 0, finishReason: "STOP", content: { role: "model", parts: [{ text }] } }] })); }, ai.slow);
  });
});
await new Promise((r) => fakeAi.listen(0, "127.0.0.1", r));
const profile = mkdtempSync(join(tmpdir(), "e2e-chrome-"));
const server = spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], { env: { ...process.env, LOCAL_DB: "1", RESEARCHER_PASSWORD: password, GEMINI_API_KEY: "test-only-not-a-key", GEMINI_BASE_URL: `http://127.0.0.1:${fakeAi.address().port}`, GEMINI_MODEL: "" }, stdio: "ignore", detached: true });
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
const stop = () => { try { process.kill(-server.pid); } catch { /* gone */ } chrome.kill(); fakeAi.close(); };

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
const test = async (name, fn) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return;   // ONLY="part of a name" runs just those
  try { await fn(); passed++; console.log(`  ok    ${name}`); } catch (e) { console.log(`  FAIL  ${name}\n        ${e.message}`); process.exitCode = 1; } };

try {
  await until("the dev server", async () => (await fetch(BASE)).ok, 30_000);
  const target = await until("Chrome", async () => (await (await fetch(`http://127.0.0.1:${DEBUG}/json`)).json()).find((t) => t.type === "page"));
  ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description?.split("\n")[0] || d.params.exceptionDetails.text); waiting.get(d.id)?.(d); };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.onbeforeunload = null; addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true);" });

  // A real click, where a finger or a mouse would land: it fails if anything else is lying over the control.
  const tap = async (finder, what = finder) => {
    const at = await on(`const el = ${finder}; if (!el) return null; el.scrollIntoView({ block: 'center' }); await W(140);
      const face = el.matches('input') ? el.closest('label') || el : el; const r = face.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y);
      return { x, y, clear: !!hit && (face === hit || face.contains(hit)), by: hit ? hit.tagName + '.' + String(hit.className) : 'nothing' };`);
    assert.ok(at, `there is nothing to tap: ${what}`);
    assert.ok(at.clear, `${what} is covered by ${at.by}`);
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
  };
  // how a choice looks: the colours of the thing that shows it (and of the pill round it, if it has one)
  const looks = (finder) => on(`const el = ${finder}; const one = (e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.borderTopColor, c.borderTopWidth, c.boxShadow, c.color].join('|'); }; const wrap = el.closest('.chip-wrap'); return one(el) + (wrap ? ' / ' + one(wrap) : '');`);
  // a tick box or a dot has to stand out from the page once it is chosen (3:1, WCAG 1.4.11)
  const standsOut = (finder) => on(`const c = getComputedStyle(${finder}).backgroundColor.match(/[\\d.]+/g).map(Number); const L = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }; return c.length === 4 && c[3] < 0.5 ? 1 : (1.05) / (L(c) + 0.05);`);

  const journey = async (design, size) => {
    const phone = size === "phone";
    await send("Emulation.setDeviceMetricsOverride", phone ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(600); await page(`localStorage.clear()`);
    await open(`/?design=${design.toLowerCase()}`);
    assert.equal(await on(`return document.documentElement.dataset.design`), design);
    await sleep(500);
    await tap(`QA('button.begin')[0]`, "Begin");
    const seen = [], sideways = [], unseen = [];
    // choose something, and make sure it can be seen that it was chosen
    const choose = async (control, face, label, box = false) => {
      const before = await looks(face);
      await tap(control, label); await sleep(450); await on(`document.activeElement?.blur?.(); await W(250)`);
      if ((await looks(face)) === before) unseen.push(`${label}: looks the same after choosing`);
      if (box && (await standsOut(face)) < 3) unseen.push(`${label}: the chosen mark does not stand out`);
    };
    for (let step = 0; step < 60; step++) {
      await sleep(550);
      const now = await on(`return at()`);
      if (now === "S42") break;
      if (!seen.includes(now)) seen.push(now);
      const over = await on(`return document.documentElement.scrollWidth - document.documentElement.clientWidth`);
      if (over > 0) sideways.push(`${now} +${over}px`);
      if (now === "S17") { await tap(`Q('.halfway .btn.ghost')`, "S17 Add more detail"); continue; }
      if (now === "S02" && !(await on(`return Q('.check input').checked`))) {
        await choose(`Q('.check input')`, `Q('.check .box')`, "S02 I am 18 or older", true);
        assert.equal(await on(`return Q('.check input').checked`), true, "the consent box is ticked");
        await choose(`QA('.role .chip')[0]`, `QA('.role .chip')[0]`, "S02 role");
      }
      if (now === "S03") await on(`type(Q('.screen input.field'), 'River School')`);
      if (now === "S04") await on(`type(Q('.screen textarea'), 'Learning by doing things together')`);
      if (["S05", "S06", "S08", "S10", "S13", "S15", "S18", "S22"].includes(now) && (await on(`return Q('.cards .card').getAttribute('aria-checked') !== 'true'`))) await choose(`Q('.cards .card')`, `Q('.cards .card')`, `${now} first answer`);
      if (now === "S30") for (let k = 0; k < 20; k++) { await tap(`QA('.stepper')[${k % 6}].querySelectorAll('button')[1]`, "S30 add a token"); await sleep(40); }
      if (now === "S35") await choose(`Q('.chips .chip')`, `Q('.chips .chip')`, "S35 who starts it");
      if (now === "S36" || now === "S37") {
        const n = await on(`return QA('.stmt').length`);
        assert.equal(n, 6, `${now} shows six statements`);
        for (let i = 0; i < n; i++) await choose(`QA('.stmt')[${i}].querySelectorAll('input')[3]`, `QA('.stmt')[${i}].querySelectorAll('.r')[3]`, `${now} statement ${i + 1}`, true);
      }
      if (now === "S38" && (await on(`return !Q('.fiction')`))) {
        assert.ok(await on(`return QA('.review-list dl > div').length >= 10 && !!Q('.story-offer') && Q('.btn.go').textContent.includes('Create my story')`), "S38 first shows the summary, then offers a story");
        await tap(`Q('.btn.go')`, "S38 Create my story");
        await until("the story", () => on(`return !!Q('.fiction h2')`), 30_000); await sleep(500);
        await choose(`QA('.story-check .chip')[0]`, `QA('.story-check .chip')[0]`, "S38 the story reflects my choices: yes");
        await tap(`QA('.story-actions button').find((b) => b.textContent.includes('Use this on my postcard'))`, "S38 Use this on my postcard"); await sleep(400);
      }
      await sleep(500);
      await tap(`Q('.btn.go')`, `${now} Next`);
    }
    assert.equal(await on(`return at()`), "S42", `stopped after ${seen.join(" ")}`);
    assert.deepEqual(unseen, []);
    assert.deepEqual(sideways, []);
    await until("the receipt", () => on(`return Q('.receipt')?.textContent.includes('reached the research team')`));
    const s = await session();
    const sent = (await serverSessions()).find((x) => x.id === s.id);
    assert.ok(sent?.submittedAt, "this response is on the server, submitted");
    assert.deepEqual([sent.consent?.ok, sent.design?.start, sent.design?.how, Object.keys(sent.a.S36 || {}).length, Object.keys(sent.a.S37 || {}).length], [true, design, "link", 6, 6], "consent, design and all twelve statements arrived");
    assert.ok(seen.length >= 25, `the long path was taken (${seen.length} screens)`);
    assert.deepEqual([sent.ai?.status, sent.ai?.use, sent.ai?.check, sent.ai?.promptVersion, sent.a.S40?.headlineFrom], ["done", "story", "yes", "F1", "story"], "the story and what they did with it arrived");
    assert.equal(sent.a.S40.headlineUsed, sent.ai.title);
    // the postcard can be taken away, as a picture and as a PDF
    await page(`window.files = []; const make = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { window.lastBlob = b; return make(b); }; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { files.push({ name: this.download, size: window.lastBlob.size }); return; } return click.call(this); };`);
    for (const [i, kind] of ["png", "pdf"].entries()) {
      await until("the Download postcard button", () => on(`return QA('button').some((b) => b.textContent.trim().startsWith('Download postcard'))`));
      await tap(`QA('button').find((b) => b.textContent.trim().startsWith('Download postcard'))`, "Download postcard"); await sleep(700);
      await tap(`QA('dialog[open] button').find((b) => b.textContent.trim().toLowerCase().includes('${kind}'))`, `download as ${kind}`);
      await until(`the ${kind} file`, () => page(`return window.files.length > ${i}`), 30_000);
      await sleep(600);
      if (await on(`return !!Q('dialog[open]')`)) await on(`Q('dialog[open]').close(); await W(300)`);
    }
    const files = await page(`return window.files`);
    assert.ok(files[0].name.endsWith(".png") && files[1].name.endsWith(".pdf") && files.every((f) => f.size > 40_000), JSON.stringify(files));
  };

  for (const [design, size] of [["B", "phone"], ["A", "phone"], ["A", "laptop"], ["B", "laptop"]]) {
    await test(`a whole journey in design ${design} on a ${size}, with real clicks: every choice shows, every screen fits, the answers arrive`, () => journey(design, size));
  }
  // (between tests: open a page of the site first, so this works even when only some tests are run)
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(600); await page(`localStorage.clear()`);

  await test("every kind of choice looks chosen, in both designs", async () => {
    const unseen = [];
    // [what, screen, the thing tapped, the thing that shows it, is it a mark that must stand out]
    for (const design of ["A", "B"]) for (const [what, screen, control, face, mark] of [
      ["consent box", "S02", `Q('.check input')`, `Q('.check .box')`, true], ["answer card", "S06", `Q('.cards .card')`, `Q('.cards .card')`], ["yes or no", "S07", `Q('.yn .btn')`, `Q('.yn .btn')`],
      ["assessment chip", "S19", `Q('.chips .chip[aria-checked]')`, `Q('.chips .chip[aria-checked]')`], ["keep, change, drop", "S31", `Q('.s3')`, `Q('.s3')`], ["tension", "S33", `Q('.chips .chip')`, `Q('.chips .chip')`],
      ["how it begins", "S35", `Q('.chips .chip[aria-checked]')`, `Q('.chips .chip[aria-checked]')`], ["statement", "S36", `Q('.opt5 input')`, `Q('.opt5 .r')`, true], ["include my reflection", "S38", `Q('.story-offer .check input')`, `Q('.story-offer .check .box')`, true],
    ]) {
      await seed({ furthest: screen === "S02" ? "S02" : "S40", a: { S17: { path: "DETAIL" } }, ...(screen === "S02" ? { consent: null } : {}) });
      await page(`localStorage.setItem('ib.design.v1', JSON.stringify({ look: '${design}', how: 'switch' }))`);
      await open(`/#/s/${screen}`);
      const before = await looks(face);
      await tap(control, `${design} ${what}`); await sleep(600); await on(`document.activeElement?.blur?.(); await W(300)`);
      if ((await looks(face)) === before) unseen.push(`${design} ${what}: looks the same`);
      if (mark && (await standsOut(face)) < 3) unseen.push(`${design} ${what}: the mark does not stand out`);
    }
    assert.deepEqual(unseen, []);
    await page(`localStorage.clear()`);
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
      for (let i = 0; i < 4; i++) { await on(`(i => i === 0 ? Q('.spark-btn').click() : press('Another spark'))(${i})`); await sleep(250); shown.push(await on(`return Q('.spark-text').textContent`)); }
      assert.equal(new Set(shown).size, 4, `${set}: four taps, four different prompts`);
      assert.ok(shown.every((t) => !t.includes("<Name>")), `${set}: the name is filled in`);
      await sleep(600);
      const a = (await session()).a[screen]; const ids = part ? a.seen[part] : a.seen;
      const texts = await on(`const m = await import('/src/content/sparks.js'); return ${JSON.stringify(ids)}.map((n) => m.promptsOf('${set}').find((p) => p.id === n).text.replaceAll('<Name>', 'River School'))`);
      assert.deepEqual(texts, shown, `${set}: the saved IDs are the prompts shown, in order`);
      assert.ok(await on(`return Q('.spark-btn') && Q('.spark-card').getBoundingClientRect().height > 0`), set);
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
    assert.ok(twins.every((t) => t.includes("Twin School") && t.includes("name shared with 1") && t.includes("To review")), "two of the same name are told apart");

    // working through the "to review" list: "Save and next" moves on, from the top, and says so on top of the panel
    const moved = await ui(`row('R-000002').querySelector('.open-row').click(); await W(500); const first=Q('dialog.drawer .ref').textContent; Q('dialog.drawer .sheet-body').scrollTop=600; btn('Save and next',dlg()).click(); await W(900);
      const t=Q('dialog.drawer .toast'); const r=t.getBoundingClientRect(); return { moved: Q('dialog.drawer .ref').textContent!==first, top: Q('dialog.drawer .sheet-body').scrollTop, seen: t.contains(document.elementFromPoint(r.left+30,r.top+r.height/2)) }`);
    assert.deepEqual(moved, { moved: true, top: 0, seen: true });
    // the browser's Back closes the open response and stays in the list
    assert.equal(await ui(`history.back(); await W(700); return !Q('dialog[open]') && location.hash`), "#responses");

    // a half-written note is not lost by accident
    assert.equal(await ui(`row('R-000001').querySelector('.open-row').click(); await W(500); type(Q('dialog.drawer .review textarea'),'half written'); await W(150); btn('Close',dlg()).click(); await W(400);
      const asked=dlg().textContent.includes('Leave without saving?'); btn('Cancel',dlg()).click(); await W(400); return asked && Q('dialog.drawer .review textarea').value`), "half written");

    // review: create, then update
    await ui(`QA('dialog.drawer .choices-row input')[2].click(); type(Q('dialog.drawer .review input:not([type=radio])'),'pilot'); type(Q('dialog.drawer .review textarea'),'first note'); await W(150); btn('Mark as reviewed',dlg()).click(); await W(700);
      type(Q('dialog.drawer .review textarea'),'corrected note'); await W(150); btn('Save review',dlg()).click(); await W(700); btn('Close',dlg()).click(); await W(300)`);
    await send("Page.reload"); await sleep(500); await ready(".records");
    assert.match(await ui(`return row('R-000001').querySelector('[data-label=Review]').textContent`), /Test.*pilot/);
    assert.equal(await ui(`row('R-000001').querySelector('.open-row').click(); await W(500); const v=Q('dialog.drawer .review textarea').value; const a=Q('dialog.drawer .stage').textContent; btn('Close',dlg()).click(); await W(300); return v + ' | ' + a.includes("the first twin's words")`), "corrected note | true");

    // one tap changes several, one tap puts them back as they were (one reviewed, one not)
    await ui(`row('R-000002').querySelector('input[type=checkbox]').click(); await W(150); btn('Mark as test',Q('.bulk')).click(); await W(800)`);
    assert.match(await ui(`return row('R-000002').querySelector('[data-label=Review]').textContent`), /Test/);
    const before = await ui(`const t=row('R-000002').querySelector('[data-label=Review]').textContent; btn('Undo',Q('.toasts.on-page')).click(); await W(900); return t`);
    assert.equal(before, "Test");
    assert.equal(await ui(`return row('R-000002').querySelector('[data-label=Review]').textContent`), "Included");
    // the list remembers its view while another page is open
    assert.equal(await ui(`btn('Test',Q('.views')).click(); await W(300); location.hash='#events'; await W(500); location.hash='#responses'; await W(600); const k=Q('.views [aria-pressed=true]').textContent; btn('All',Q('.views')).click(); await W(300); return k.startsWith('Test')`), true);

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
    await ui(`btn('Bin',Q('.views')).click(); await W(400); row('R-000002').querySelector('input[type=checkbox]').click(); await W(150); btn('Delete permanently',Q('.bulk')).click(); await W(300);
      type(dlg().querySelector('input'),'DELETE'); await W(150); btn('Delete permanently',dlg()).click(); await W(900)`);
    const left = (await serverSessions()).map((s) => s.id);
    assert.ok(left.includes("sportal000001") && !left.includes("sportal000002"), "only the chosen response is erased");
    await ui(`btn('All',Q('.views')).click(); await W(300); location.hash='#export'; await W(600)`);
    assert.equal(await ui(`return QA('.download').length`), 4);
    assert.equal(await ui(`return QA('.doc-row').length`), 4);
    await ui(`location.hash='#system'; await W(1500)`);
    assert.match(await ui(`return Q('.checks').textContent`), /Database connected and writable/);
    await ui(`location.hash='#help'; await W(600); type(Q('.columns input'),'TOK_P'); await W(300)`);
    assert.match(await ui(`return Q('.cols').textContent`), /Tokens in People/);
    // on every page, down to its end: no closed panel or pop-up is left showing, and a pop-up's text is full size
    assert.deepEqual(await ui(`const bad=[]; for (const p of ['home','responses','events','emails','overview','questions','activities','statements','words','paradata','export','help','system']) { location.hash='#'+p; await W(450);
      const shown=QA('dialog:not([open])').filter((d)=>d.getClientRects().length).length; if (shown) bad.push(p+': '+shown+' closed dialog showing'); } return bad;`), []);
    assert.deepEqual(await ui(`location.hash='#events'; await W(500); btn('New event').click(); await W(400); const sizes=[getComputedStyle(dlg()).fontSize, getComputedStyle(document.body).fontSize]; btn('Cancel',dlg()).click(); await W(300); return sizes[0]===sizes[1]`), true);
    await ui(`btn('Sign out').click(); await W(800)`);
    assert.ok(await ui(`return !!Q('.signin')`));
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  });

  await test("documents: Word and PDF download from the screens, and writing in other scripts is not lost", async () => {
    await block([]); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `${BASE}/researcher?sample=1#export` }); await until("the download page", () => page(`return document.querySelectorAll('.doc-row').length === 4`));
    // catch the files instead of saving them
    await page(`window.files=[]; const make=URL.createObjectURL.bind(URL); URL.createObjectURL=(b)=>{window.lastBlob=b; return make(b)}; const click=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ if(this.download){ files.push({name:this.download, blob:window.lastBlob}); return; } return click.call(this) };`);
    const got = await page(`const W=(ms)=>new Promise((r)=>setTimeout(r,ms)); const out=[];
      for (const row of document.querySelectorAll('.doc-row')) for (const b of row.querySelectorAll('.doc-buttons button')) { const n=files.length; b.click(); for (let i=0;i<200&&files.length===n;i++) await W(100); const f=files.at(-1); if (files.length===n) { out.push('none'); continue; } const head=new Uint8Array(await f.blob.slice(0,5).arrayBuffer()); out.push(f.name.replace(/-\\d{4}-\\d\\d-\\d\\d/,'') + ' ' + String.fromCharCode(...head.slice(0,f.name.endsWith('pdf')?5:2)) + (f.blob.size>3000?'':' TOO SMALL')); }
      return out;`);
    assert.deepEqual(got, ["summary-report.docx PK", "summary-report.pdf %PDF-", "responses-in-full.docx PK", "responses-in-full.pdf %PDF-", "written-answers.docx PK", "written-answers.pdf %PDF-", "column-guide.docx PK", "column-guide.pdf %PDF-"]);
    // other scripts: the browser draws them into the PDF, and none is turned into "?"
    const mixed = await page(`const { renderPdf } = await import('/src/researcher/pdfdoc.js'); const { canvasRaster } = await import('/src/researcher/raster.js'); let drawn=[];
      const raster=(t,o)=>{ const lines=canvasRaster(t,o); drawn.push({t, lines: lines.length, inked: lines.every((l)=>l.jpeg.length>600 && l.jpeg[0]===255 && l.jpeg[1]===216 && l.w<=o.width+3)}); return lines; };
      const long='నేర్చుకోవడం నది పక్కన మరియు బజారులో జరుగుతుంది. '.repeat(6);
      const pdf=renderPdf({ title:'Other scripts \u2013 తెలుగు', blocks:[{t:'title',text:'Other scripts'},{t:'p',text:'English stays as text.'},{t:'p',text:long},{t:'bullets',items:['सीखना नदी के किनारे होता है','Learning \ud83c\udf31 grows','المعرفة للجميع']},{t:'table',head:['Option','People'],rows:[['కొత్త ఎంపిక','1']],widths:[0.8,0.2]}] }, { raster });
      let b=''; for (const x of pdf) b+=String.fromCharCode(x); return { drawn: drawn.length, wrapped: drawn[0].lines>1, inked: drawn.every((d)=>d.inked), images: (b.match(/\\/Subtype \\/Image/g)||[]).length, b64: btoa(b) };`);
    if (process.env.E2E_OUT) (await import("node:fs")).writeFileSync(join(process.env.E2E_OUT, "other-scripts.pdf"), Buffer.from(mixed.b64, "base64"));
    assert.deepEqual([mixed.drawn, mixed.wrapped, mixed.inked, mixed.images >= 6], [5, true, true, true]);
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  });

  await test("the landing page switch: version 4 by default; every version draws, comes to rest, and a choice is remembered", async () => {
    await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(900); await page(`localStorage.clear()`);
    await open("/");
    const look = () => on(`return { v2: !!Q('.hero-two'), v1: !!Q('.hero-art'), pressed: Q('.hero-switch [aria-pressed=true]').textContent }`);
    assert.deepEqual(await look(), { v2: true, v1: false, pressed: "V4" });
    await until("the opening picture", () => on(`return !!Q('.hero-two.ready')`));
    await sleep(5600);
    const four = await on(`const c=Q('.hero-two'); const a=c.toDataURL(); await W(900); return { rest: a===c.toDataURL(), url: a, label: c.getAttribute('aria-label') }`);
    assert.deepEqual([four.rest, four.label.includes("open book")], [true, true]);
    await on(`QA('.hero-switch button')[0].click()`); await sleep(400); assert.deepEqual(await look(), { v2: false, v1: true, pressed: "V1" });
    await on(`QA('.hero-switch button')[1].click()`);
    await until("the second picture", () => on(`return !!Q('.hero-two.ready')`));
    assert.deepEqual(await look(), { v2: true, v1: false, pressed: "V2" });
    // it is a real picture, it stops moving within 5 seconds, and the words stay clear of the switch and Help
    await sleep(5600);
    const still = await on(`const c=Q('.hero-two'); const a=c.toDataURL(); await W(900); const colours=new Set(); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; for(let i=0;i<d.length;i+=4003*4) colours.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);
      const box=(s)=>Q(s).getBoundingClientRect(); const hit=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
      return { rest: a===c.toDataURL(), painted: colours.size>25, clear: !hit(box('.hero-switch'),box('.round-btn.corner')) && !hit(box('.hero-switch'),box('.hero-title')), sideways: document.documentElement.scrollWidth-document.documentElement.clientWidth }`);
    assert.deepEqual(still, { rest: true, painted: true, clear: true, sideways: 0 });
    // version 3 is its own picture, and rests too
    const two = await on(`return Q('.hero-two').toDataURL()`);
    await on(`QA('.hero-switch button')[2].click()`); await sleep(6200);
    const three = await on(`const c=Q('.hero-two.ready'); const a=c.toDataURL(); await W(900); return { rest: a===c.toDataURL(), url: a, label: c.getAttribute('aria-label') }`);
    assert.deepEqual([three.rest, three.url !== two, three.label.includes("turning into glass"), (await look()).pressed], [true, true, true, "V3"]);
    // someone coming back, on a narrow phone: the switch does not cover the study's name, Help or the greeting
    await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
    await seed({ furthest: "S08" }); await page(`localStorage.setItem('ib.hero','3')`); await open("/"); await sleep(900);
    assert.deepEqual(await on(`const box=(s)=>Q(s).getBoundingClientRect(); const hit=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom); const sw=box('.hero-switch');
      return { welcome: !!Q('.hero-title.welcome'), clear: !['.hero-top > *','.round-btn.corner','.hero-title','.hero-lead'].some((s)=>hit(sw,box(s))), sideways: document.documentElement.scrollWidth-document.documentElement.clientWidth }`), { welcome: true, clear: true, sideways: 0 });
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
    await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(700); await page(`localStorage.clear(); localStorage.setItem('ib.hero','2')`); await open("/");
    await reload(); assert.equal((await look()).pressed, "V2", "remembered");
    assert.notEqual(two, four.url);
    await on(`QA('.hero-switch button')[0].click()`); await sleep(400); assert.deepEqual(await look(), { v2: false, v1: true, pressed: "V1" });
    await open("/?hero=2"); assert.equal((await look()).pressed, "V2", "a link can pick a version");
    // with reduced motion the finished picture is there at once, unmoving
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await reload(); await until("the picture", () => on(`return !!Q('.hero-two.ready')`)); await sleep(700);
    assert.equal(await on(`const c=Q('.hero-two'); const a=c.toDataURL(); await W(900); return a===c.toDataURL()`), true);
    await send("Emulation.setEmulatedMedia", { features: [] });
    await on(`localStorage.clear()`);
  });

  await test("A/B: the switch changes only the look, keeps the answers, and the response records both designs", async () => {
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
    await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(700); await page(`localStorage.clear()`);
    await open("/?design=a");
    const state = () => on(`return { design: document.documentElement.dataset.design, art: !!Q('.world.light img'), switch: QA('.ab-seg [aria-pressed=true]').map((b)=>b.textContent.trim()), picker: !!Q('.hero-switch'), sideways: document.documentElement.scrollWidth-document.documentElement.clientWidth }`);
    assert.deepEqual(await state(), { design: "A", art: true, switch: ["A Light"], picker: false, sideways: 0 });
    // every painting the light design can ask for is there
    assert.deepEqual(await page(`const m = await import('/src/components/LightArt.jsx'); const { TOPICS } = await import('/src/content/screens.js'); const ids = [...new Set([...TOPICS.flatMap((t) => t.screens).map((s) => m.paintingURL(s)), ...TOPICS.map((t) => m.paintingURL(t.id)), ...['launch','opening','study','halfway','alive','offline'].map((x) => m.paintingURL(x)), '/img/light/postcard-sky.webp', '/img/light/stamp.webp'])];
      const bad = []; for (const u of ids) await new Promise((res) => { const i = new Image(); i.onload = res; i.onerror = () => { bad.push(u); res(); }; i.src = u; }); return bad;`), []);
    await seed({ furthest: "S04", design: { start: "A", how: "link", seen: ["A"], opening: 0 }, a: { S04: { text: "kept through the switch" } } });
    await page(`localStorage.setItem('ib.design.v1', JSON.stringify({ look: 'A', how: 'link' }))`);
    await open("/#/s/S04");
    const there = () => on(`return { words: Q('.screen textarea').value, design: document.documentElement.dataset.design, band: !!Q('.band .world.light') }`);
    assert.deepEqual(await there(), { words: "kept through the switch", design: "A", band: true });
    await on(`QA('.ab-seg button')[1].click()`); await sleep(600);
    assert.deepEqual(await there(), { words: "kept through the switch", design: "B", band: false });
    assert.deepEqual((await session()).design, { start: "A", how: "link", seen: ["A", "B"], opening: 0 });
    // the server keeps it with the response
    const mine = (await session()).id;
    await until("the record on the server", async () => (await serverSessions()).find((s) => s.id === mine)?.design?.seen?.length === 2, 20_000);
    // every screen of the light design fits a phone, and its postcard is drawn
    await on(`QA('.ab-seg button')[0].click()`); await sleep(300);
    const sideways = [];
    for (const screen of ["S02", "S06", "S14", "S19", "S30", "S31", "S33", "S36", "S40"]) {
      await seed({ furthest: "S40", a: { S17: { path: "DETAIL" } } }); await page(`localStorage.setItem('ib.design.v1', JSON.stringify({ look: 'A', how: 'switch' }))`);
      await open(`/#/s/${screen}`); const over = await on(`return document.documentElement.scrollWidth - document.documentElement.clientWidth`); if (over > 0) sideways.push(`${screen} +${over}`);
    }
    assert.deepEqual(sideways, []);
    await until("the light postcard", () => on(`return QA('canvas.pc').length > 0 && !Q('.pc-wrap[aria-busy=true]')`));
    // a first visit with the switch showing starts with the new design, and says it was the default
    await send("Page.navigate", { url: `${BASE}/manifest.webmanifest` }); await sleep(700); await page(`localStorage.clear()`);
    await open("/"); assert.equal((await state()).design, "B");
    await on(`press('Begin')`); await sleep(900);
    assert.deepEqual((await session()).design, { start: "B", how: "default", seen: ["B"], opening: 4 });
    await page(`localStorage.clear()`);
  });

  await test("the story (S38): summary first, only when asked, honest when unavailable, and editable, rewritable and removable, in both designs", async () => {
    // the app writes to the phone a moment after a change, so wait for what is expected rather than for a fixed time
    const saved = (what, check) => until(what, async () => check(await session()));
    const answersOf = async () => JSON.stringify((await session()).a.S08);
    for (const design of ["B", "A"]) {
      await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
      await seed({ furthest: "S38", a: { S04: { text: "a school that follows the monsoon" }, S06: { sel: ["ALL"], shown: [] }, S08: { sel: ["ANY"], shown: [] }, S15: { sel: ["PUBLIC"], shown: [] }, S17: { path: "CONTINUE" } } });
      await page(`localStorage.setItem('ib.design.v1', JSON.stringify({ look: '${design}', how: 'switch' }))`);
      ai.down = false; const asked = ai.asked.length;
      await open("/#/s/S38"); await sleep(900);
      const first = await on(`return { story: !!Q('.fiction'), summary: QA('.review-list dt').map((x) => x.textContent), offer: Q('.story-offer')?.textContent, go: Q('.btn.go').textContent, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, order: !!(Q('.review-list').compareDocumentPosition(Q('.story-offer')) & 4) }`);
      assert.deepEqual([first.story, first.order, first.sideways], [false, true, 0], `${design}: no story until asked; the summary comes first`);
      assert.ok(first.summary.includes("Who can join") && first.offer.includes("It is fiction, not a prediction") && first.offer.includes("Keep the summary only") && first.go.includes("Create my story"));
      assert.equal(ai.asked.length, asked, `${design}: nothing is sent to the AI until asked`);

      // the AI cannot be reached: no made-up story, a plain explanation, and the summary
      ai.down = true; await tap(`Q('.btn.go')`, "Create my story"); await until("the unavailable message", () => on(`return Q('.story-area')?.textContent.includes('not available right now')`), 40_000);
      assert.deepEqual(await on(`return { story: !!Q('.fiction'), summary: QA('.review-list dt').length >= 3, go: Q('.btn.go').textContent.includes('Continue with my summary') }`), { story: false, summary: true, go: true });
      ai.down = false; const before = await answersOf();
      await tap(`QA('.story-area button').find((b) => b.textContent.trim() === 'Try again')`, "Try again"); await until("the story", () => on(`return !!Q('.fiction h2')`), 30_000); await sleep(600);
      const shown = await on(`return { title: Q('.fiction h2').textContent, note: Q('.fiction-note').textContent, check: Q('.story-check legend').textContent, lists: QA('.story-list h3').map((x) => x.textContent), paragraphs: QA('.fiction .story').length, summaryBelow: !!(Q('.fiction').compareDocumentPosition(Q('.review-list')) & 4), buttons: QA('.story-actions button').map((b) => b.textContent), go: Q('.btn.go').textContent, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }`);
      assert.match(shown.title, /A Morning at River School/);
      assert.deepEqual([shown.note, shown.check, shown.paragraphs, shown.summaryBelow, shown.sideways], ["A story, not a prediction.", "Does this story reflect your choices?", 2, true, 0]);
      assert.deepEqual(shown.buttons, ["Edit story", "Try another version", "Use this on my postcard"]);
      assert.deepEqual(shown.lists, ["Please check: added or missing", "Choices shown in this story"]); assert.ok(shown.go.includes("This is River School"));
      let sent = ai.asked.at(-1).contents[0].parts[0].text;
      assert.ok(sent.includes('"include_open_reflection": false') && sent.includes('"screen": "S08"') && !sent.includes("a school that follows the monsoon"), "what they wrote is not sent unless they tick the box");
      assert.ok(!sent.includes((await session()).id), "no id goes to the AI");
      if (design === "A") continue;   // the same page in the other design: what follows is behaviour, tried once

      // edit, then another version: the edit is not thrown away without being asked
      await tap(`QA('.story-actions button')[0]`, "Edit story"); await sleep(300); await on(`type(Q('.fiction textarea'), 'My own telling of the day.'); await W(300)`); await tap(`QA('.story-actions button')[0]`, "Done editing"); await sleep(300);
      await saved("the edit to be saved", (x) => x.ai.edited === true && x.ai.editText === "My own telling of the day.");
      const calls = ai.asked.length; await tap(`QA('.story-actions button')[1]`, "Try another version"); await sleep(500);
      assert.deepEqual([ai.asked.length, await on(`return QA('.story-actions button')[1].textContent`)], [calls, "Replace my edits with a new version"]);
      await tap(`QA('.story-actions button')[1]`, "Replace my edits"); await until("version 2", () => session().then((x) => x.ai?.versions === 2), 30_000); await sleep(500);
      // remove added details: the earlier story goes back to be rewritten
      await tap(`QA('.story-check .chip')[2]`, "Remove details"); await until("version 3", () => session().then((x) => x.ai?.versions === 3), 30_000); await sleep(500);
      sent = ai.asked.at(-1).contents[0].parts[0].text; assert.ok(sent.includes("added details to be removed") && sent.includes("EARLIER_STORY") && sent.includes("The long table is an added scene detail."));
      assert.equal((await session()).ai.removedDetails, true);
      // its title on the postcard, and off again
      await tap(`QA('.story-actions button')[2]`, "Use this on my postcard");
      await saved("the title on the postcard", (x) => x.a.S40?.headlineFrom === "story" && x.a.S40.headline === x.ai.title.slice(0, 90));
      await sleep(400); await tap(`QA('.story-actions button')[2]`, "take it off the postcard");
      await saved("the title off the postcard", (x) => x.a.S40?.headline === "" && x.ai.onPostcard === false);
      await sleep(400); await tap(`QA('.story-actions button')[2]`, "Use this on my postcard");
      await saved("the title on the postcard again", (x) => x.a.S40?.headlineFrom === "story" && Boolean(x.a.S40.headline));
      assert.equal(await answersOf(), before, "the story never changes the answers");

      // an Edit link goes to that screen and straight back
      await tap(`QA('.review-list button').find((b) => b.getAttribute('aria-label') === 'Edit: Who can join')`, "Edit: Who can join"); await sleep(900);
      assert.deepEqual(await on(`return [at(), Q('.btn.go').textContent.includes('Back to my summary')]`), ["S08", true]);
      await tap(`QA('.cards .card').find((c) => c.getAttribute('aria-checked') !== 'true')`, "another answer"); await sleep(600); await tap(`Q('.btn.go')`, "Back to my summary"); await sleep(900);
      assert.equal(await on(`return at()`), "S38"); assert.notEqual(await answersOf(), before);
      assert.ok(await on(`return Q('.fiction').textContent.includes('You changed answers after this story was written')`));
      await saved("the jump", (x) => x.para.jumps?.at(-1)?.from === "S38" && x.para.jumps.at(-1).to === "S08");

      // remove the story: it leaves the postcard too, and a new one can be made, this time allowed to quote
      await tap(`QA('.fiction button').find((b) => b.textContent.startsWith('Remove the story'))`, "Remove the story"); await sleep(700);
      await saved("the removal", (x) => x.ai.use === "removed" && x.a.S40.headline === "");
      assert.equal(await on(`return !!Q('.fiction')`), false);
      await tap(`Q('.story-offer .check input')`, "Include my reflection"); await sleep(300); await tap(`Q('.btn.go')`, "Create my story again");
      await until("a new story", () => on(`return !!Q('.fiction h2')`), 30_000); const told = ai.asked.at(-1).contents[0].parts[0].text; assert.ok(told.includes('"include_open_reflection": true') && told.includes("a school that follows the monsoon"));
      await sleep(500); await tap(`QA('.fiction button').find((b) => b.textContent.startsWith('Remove the story'))`, "Remove the story"); await sleep(500);
      await tap(`QA('.story-offer button').find((b) => b.textContent.trim() === 'Keep the summary only')`, "Keep the summary only"); await sleep(900);
      assert.equal(await on(`return at()`), "S39");
      for (let i = 0; i < 6 && (await on(`return at()`)) !== "S40"; i++) { await on(`(Q('.skip') || Q('.btn.go')).click()`); await sleep(700); }
      await until("the postcard", () => on(`return !!Q('#hl')`));
      assert.ok(await on(`return Q('#hl').value === ''`), "a removed story is not on the postcard");
    }
    ai.down = false; await page(`localStorage.clear()`);
  });

  await test("the story (S38): the wait can be left, a late reply is ignored, a failed new try says so, and a cut-off wait ends", async () => {
    const saved = (what, check) => until(what, async () => check(await session()));
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
    const a = { S06: { sel: ["ALL"], shown: [] }, S08: { sel: ["ANY"], shown: [] }, S15: { sel: ["PUBLIC"], shown: [] }, S17: { path: "CONTINUE" } };
    await seed({ furthest: "S38", a }); ai.down = false; ai.slow = 2500;
    await open("/#/s/S38"); await sleep(900);
    // keeping the summary while the story is being written goes on, and the reply that arrives later changes nothing
    await tap(`Q('.btn.go')`, "Create my story"); await until("the wait", () => on(`return Q('.story-area')?.textContent.includes('Keep the summary only')`));
    const asked = ai.count; await sleep(500);
    await tap(`QA('.story-area button').find((b) => b.textContent.trim() === 'Keep the summary only')`, "Keep the summary only, while writing"); await sleep(900);
    assert.equal(await on(`return at()`), "S39");
    await sleep(3000); assert.ok(ai.count >= asked);
    await saved("the cancelled wait", (x) => x.ai.status === "cancelled" && x.ai.use === "summary only" && !x.ai.text);
    await open("/#/s/S38"); await sleep(900);
    assert.deepEqual(await on(`return [!!Q('.fiction'), !!Q('.story-offer'), !!Q('.skeleton')]`), [false, true, false]);
    // asking again works; after removing that story, a new try that fails says so instead of doing nothing
    ai.slow = 0; await tap(`Q('.btn.go')`, "Create my story"); await until("the story", () => on(`return !!Q('.fiction h2')`), 30_000); await sleep(600);
    await tap(`QA('.fiction button').find((b) => b.textContent.startsWith('Remove the story'))`, "Remove the story"); await sleep(600);
    ai.down = true; await tap(`Q('.btn.go')`, "Create my story"); await until("the unavailable message", () => on(`return Q('.story-area')?.textContent.includes('not available right now')`), 40_000);
    assert.deepEqual(await on(`return [!!Q('.fiction'), Q('.btn.go').textContent.includes('Continue with my summary')]`), [false, true]);
    await sleep(500); await tap(`Q('.btn.go')`, "Continue with my summary"); await sleep(900);
    assert.equal(await on(`return at()`), "S39");
    await saved("the summary kept", (x) => x.ai.use === "removed" && x.ai.problem === "" && Boolean(x.ai.text));
    // the page was closed while a story was being written: the wait ends by itself
    await seed({ furthest: "S38", a, ai: { status: "pending", at: new Date(Date.now() - 86_000).toISOString() } });
    await open("/#/s/S38");
    assert.ok(await on(`return !!Q('.skeleton')`), "still waiting");
    await until("the end of the wait", () => on(`return !Q('.skeleton') && Q('.story-area').textContent.includes('not available right now')`), 20_000);
    ai.down = false; ai.slow = 0; await page(`localStorage.clear()`);
  });

  await test("password guessing is cut off", async () => {
    let last = 0;
    for (let i = 0; i < 12 && last !== 429; i++) last = (await fetch(`${BASE}/api/session`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "Salil", password: `wrong-guess-${i}` }) })).status;
    assert.equal(last, 429);
  });

  await test("another website cannot ask for an AI summary", async () => {
    const r = await fetch(`${BASE}/api/summary`, { method: "POST", headers: { "content-type": "application/json", origin: "https://elsewhere.example" }, body: "{}" });
    assert.equal(r.status, 403);
  });

  await test("no JavaScript errors during the ordinary journeys", async () => assert.deepEqual(errors, []));
} finally {
  stop(); await sleep(600); rmSync(profile, { recursive: true, force: true });
  console.log(process.exitCode ? `${passed} passed, some failed.` : `All ${passed} browser tests passed.`);
}
