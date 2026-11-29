import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.BASE_URL || 'http://127.0.0.1:4182/';
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true });
async function context(options = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', ...options });
  if (process.env.ONLINE_FETCH) await (await import('../work/trusted-online-fetch.mjs')).attach(c);
  // Fixtures can still test logic independently; release checks use REAL_ASSETS=1.
  if (!process.env.REAL_ASSETS) await c.route('**/intro/crests/*.png', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="130"><path d="M10 10H90V85L50 120 10 85Z" fill="#c2a76b"/></svg>' }));
  await c.addInitScript(() => { const Original = window.Audio; window.crestTestAudio = []; window.Audio = function (...args) { const a = new Original(...args); window.crestTestAudio.push(a); return a; }; });
  return c;
}
const c = await context(), p = await c.newPage();
await p.goto(`${base}?preview=crest`);
await p.locator('.crest-transition[data-started=true]').waitFor();
await p.waitForTimeout(1000);
const positions = await p.locator('.crest-traveller').evaluateAll(elements => elements.map(el => { const r = el.getBoundingClientRect(); return { id: el.dataset.house, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
assert.deepEqual(positions.map(e => e.id), ['gryffindor', 'slytherin', 'ravenclaw', 'hufflepuff']);
assert(positions[0].x < positions[1].x && positions[0].y < positions[2].y && positions[2].x < positions[3].x);
await p.mouse.click(195, 420); assert.equal(await p.locator('.crest-transition').count(), 1, 'early click cannot advance');
await p.locator('.crest-transition[data-ready=true]').waitFor({ timeout: 12000 });
await p.waitForTimeout(1200); assert.equal(await p.locator('.crest-transition').count(), 1, 'final crest holds');
await p.locator('.crest-transition').focus(); await p.keyboard.press('Enter');
await p.getByText('人物介绍已播放完毕').waitFor(); assert.equal(await p.evaluate(() => localStorage.length), 0);
const c2 = await context(), g = await c2.newPage();
await g.goto(base); await g.getByRole('button', { name: '推开霍格沃茨的大门' }).click();
for (const id of ['jacob', 'younghoon', 'hyunjae', 'juyeon', 'q', 'sunwoo', 'eric']) {
  await g.locator(`[data-student=${id}]`).waitFor({ timeout: 15000 });
  await g.waitForFunction(id => window.crestTestAudio.some(a => a.src.endsWith(`${id}-voice.m4a`) && !a.paused), id);
  await g.evaluate(id => { const a = window.crestTestAudio.find(a => a.src.endsWith(`${id}-voice.m4a`)); a.currentTime = a.duration - .1; }, id);
}
await g.locator('.crest-transition[data-started=true]').waitFor({ timeout: 10000 });
assert.equal(await g.evaluate(() => window.crestTestAudio.find(a => a.src.endsWith('opening-music.m4a'))?.paused), false);
await g.locator('.crest-transition[data-ready=true]').waitFor({ timeout: 12000 });
await g.waitForTimeout(1000); assert.equal(await g.getByRole('region', { name: '霍格沃茨入学登记' }).count(), 0);
await g.mouse.click(15, 30); await g.getByRole('region', { name: '霍格沃茨入学登记' }).waitFor();
assert.equal(await g.evaluate(() => window.crestTestAudio.every(a => a.paused)), true);
assert.equal(await g.evaluate(() => localStorage.getItem('foundphone-hogwarts-identity-v1')), null);
const c3 = await context({ reducedMotion: 'reduce' }), r = await c3.newPage();
await r.goto(`${base}?preview=crest`); await r.locator('.crest-transition[data-ready=true]').waitFor({ timeout: 6000 });
assert.equal(await r.locator('.crest-transition').count(), 1); await r.mouse.click(10, 10); await r.getByText('人物介绍已播放完毕').waitFor();
await browser.close(); console.log(`PASS ${process.env.REAL_ASSETS ? 'actual crest assets' : 'fixture-only'}: corner order, early-click guard, held final crest, keyboard/tap continuation, seven-person handoff, music through transition and silent registration, preview isolation, reduced motion`);
