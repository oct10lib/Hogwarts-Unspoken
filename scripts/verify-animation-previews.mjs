import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.BASE_URL || 'http://127.0.0.1:4182/';
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true });
const failures = [];
const viewport = process.env.DESKTOP ? { width: 1440, height: 900 } : { width: 390, height: 844 };
const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
if (process.env.ONLINE_FETCH) await (await import('../work/live-fetch.mjs')).attach(context);
await context.addInitScript(() => {
  localStorage.setItem('foundphone-hogwarts-identity-v1', JSON.stringify({ name: '真实进度核验', house: 'ravenclaw', year: 7, loveInterest: 'eric', runId: 'unchanged-preview-test' }));
  localStorage.setItem('hogwarts-eric-v1:unchanged-preview-test', JSON.stringify({ day: 22, affinity: 98, ericBirthdayCard: { draft: '真实存档生日贺卡', done: true } }));
  window.__beforePreview = JSON.stringify(Object.entries(localStorage).sort());
});
const click = locator => locator.evaluate(element => element.click());
const directory = await context.newPage();
await directory.goto(base + '?preview=animations');
await directory.getByRole('heading', { name: '动画预览目录' }).waitFor();
const entries = await directory.locator('.animation-directory li a').evaluateAll(links => links.map(link => ({ id: new URL(link.href).searchParams.get('preview').slice(10) })));
await directory.close();
assert(entries.length >= 59, 'catalog must include all route animations and ending variants');
const seedEntries = process.env.ONLY ? entries.filter(e => process.env.ONLY.split(',').includes(e.id)) : entries;
for (const entry of seedEntries) {
  const p = await context.newPage(); await p.clock.install();
  const errors = [], requests = [], failedAssets = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => { if (r.url().includes('/api/cards/')) requests.push(r.url()); });
  p.on('response', r => { if (r.status() >= 400) failedAssets.push(r.url() + ' ' + r.status()); });
  try {
    await p.goto(base + '?preview=animation-' + entry.id);
    await p.locator('[data-animation-preview="' + entry.id + '"]').waitFor();
    await p.waitForFunction(() => document.querySelectorAll('dialog[open],.winter-cover,.student-archive,.crest-transition,.marauder-stage,.curtain-page,.hogwarts-ending').length > 0);
    await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
    assert.deepEqual(await p.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.src)), []);
  } catch (error) { failures.push({ id: entry.id, error: error.message, errors }); await p.close(); continue; }
  try {
    const id = entry.id;
    if (id === 'intro') { await click(p.getByRole('button', { name: '▷ 播放本页' })); }
    else if (id === 'cover') { await click(p.getByRole('button', { name: '推开霍格沃茨的大门' })); await p.clock.runFor(1500); }
    else if (id === 'map') { await p.getByRole('button', { name: '展开羊皮卷轴' }).click(); await p.clock.runFor(4000); await p.getByRole('button', { name: '我庄严宣誓，我不干好事', exact: true }).click(); await p.clock.runFor(4000); assert.equal(await p.locator('.marauder-stage').getAttribute('data-stage'), 'map'); await p.getByRole('button', { name: '恶作剧完毕' }).click(); await p.clock.runFor(4000); }
    else if (id.startsWith('ending-')) { await click(p.getByRole('button', { name: '盖上结局印章' })); assert.equal(await p.locator('.ending-seal').getAttribute('aria-pressed'), 'true'); assert(await p.locator('.ending-seal-caption').textContent()); }
    else if (id === 'curtain') { await p.waitForFunction(() => document.querySelector('.curtain-roll')?.getAnimations().length); await p.locator('.curtain-roll').evaluate(e => e.getAnimations().forEach(a => a.finish())); await p.clock.runFor(3500); }
    else if (id === 'thanks') { await p.clock.runFor(7000); }
    else if (id === 'jacob-card-maker') { await p.getByLabel('羊皮纸颜色', { exact: true }).selectOption('浅蓝色'); await p.getByLabel('装饰图案', { exact: true }).selectOption('雪花'); await p.getByLabel('贺卡内容', { exact: true }).fill('仅预览，不应写入正式存档'); await click(p.getByRole('button', { name: '收好贺卡，圣诞节再交换' })); }
    else if (id === 'jacob-frog') { assert.equal(await p.locator('.jacob-trading-cards button').count(), 3); await click(p.locator('.jacob-trading-cards button').filter({ hasText: '纽特·斯卡曼德' })); }
    else if (id === 'hyunjae-wish') { await p.getByRole('textbox', { name: '你的愿望' }).fill('预览愿望'); await click(p.getByRole('button', { name: '将愿望挂上圣诞树' })); await p.clock.runFor(2000); }
    else if (id === 'younghoon-wish') { await p.getByRole('textbox', { name: '写下你的愿望' }).fill('预览愿望'); await click(p.getByRole('button', { name: '提交', exact: true })); await p.clock.runFor(4500); }
    else if (id === 'sunwoo-write-star') { await p.getByRole('textbox', { name: '你的愿望' }).fill('预览纸星星'); await click(p.getByRole('button', { name: '写好了' })); await p.clock.runFor(3000); }
    else if (id === 'eric-birthday') { await p.getByRole('textbox', { name: '生日祝福' }).fill('预览生日快乐，不可发送'); await click(p.getByRole('button', { name: '提交', exact: true })); assert.equal(await p.locator('.eric-birthday-message').textContent(), '预览生日快乐，不可发送'); assert.equal(await p.getByRole('button', { name: '发送贺卡' }).count(), 0); await click(p.getByRole('button', { name: '继续', exact: true })); }
    else if (id === 'wager') { await click(p.getByRole('button', { name: '斯莱特林', exact: true })); await click(p.getByRole('button', { name: '就押这个' })); await click(p.getByRole('button', { name: '收下饮料券' })); }
    else if (id === 'wager-win' || id === 'wager-lose') { await click(p.getByRole('button', { name: id === 'wager-win' ? '收下饮料券' : '把纸条折起来' })); }
    else if (id.includes('gingerbread')) { await click(p.locator('.jacob-gingerbread-picture')); }
    else {
      await p.clock.runFor(40000);
      if (await p.locator('dialog[open]').count()) {
        const dialog = p.locator('dialog[open]').last();
        if (await dialog.locator('.library-paper-note-sheet').count()) await click(dialog.locator('.library-paper-note-sheet'));
        else if (await dialog.locator('.jacob-checklist-sheet').count()) await click(dialog.locator('.jacob-checklist-sheet'));
        else if (await dialog.locator('.q-match-checklist-paper').count()) await click(dialog.locator('.q-match-checklist-paper'));
        else if (await dialog.locator('.jacob-letter-stage').count()) await click(dialog.locator('.jacob-letter-stage'));
        else if (await dialog.locator('.chart-continue').count()) await click(dialog.locator('.chart-continue'));
        else if (await dialog.locator('.greeting-card-stage').count()) await dialog.locator('.greeting-card-stage').press('Enter');
        else await click(dialog);
      } else if (id === 'crests') await click(p.locator('.crest-transition'));
    }
    assert.deepEqual(errors, []); assert.deepEqual(requests, [], 'previews must not contact card backend'); assert.deepEqual(failedAssets, []);
    assert.equal(await p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()) === window.__beforePreview), true, 'formal saves changed');
    if (!['intro','map','curtain','thanks'].includes(id) && !id.startsWith('ending-')) await p.locator('.animation-complete').waitFor();
    if (process.env.SHOTS) await p.screenshot({ path: 'work/preview-'+id+'-'+viewport.width+'.png' });
    console.log('PASS', entry.id, viewport.width, 'render/interaction; saves intact; no uploads');
  } catch (error) { failures.push({ id: entry.id, error: error.message, errors }); }
  await p.close();
}
const p = await context.newPage(); await p.goto(base+'?preview=animations'); await p.getByRole('heading', { name: '动画预览目录' }).waitFor(); assert.equal(await p.locator('.animation-directory li a').count(), entries.length); await p.screenshot({ path:'work/animation-directory-'+viewport.width+'.png', fullPage: false }); await browser.close();
if (failures.length) { console.error(JSON.stringify(failures,null,2)); process.exit(1); }
console.log('PASS catalog and', seedEntries.length, 'isolated previews');
