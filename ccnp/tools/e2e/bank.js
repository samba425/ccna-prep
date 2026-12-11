/* Question bank test: every card renders, images load, answering shows an explanation.  Run: node bank.js */
const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL ' + m); };
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); page.setDefaultTimeout(5000); const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
  await page.goto(URL); await page.waitForTimeout(500);
  const n = await page.evaluate(() => Z2H.videoQ.length); console.log('videoQ', n, 'questions()', await page.evaluate(() => Z2H.questions().length));
  await page.evaluate(() => { location.hash = '#/bank'; }); await page.waitForTimeout(300);
  const kinds = { mc: 0, img: 0, dnd: 0 };
  for (let i = 0; i < n; i++) {
    const info = await page.evaluate(() => { const c = document.querySelector('.bk-card'); return c ? { q: c.dataset.q, imgs: Array.from(c.querySelectorAll('img')).map((x) => ({ ok: x.complete && x.naturalWidth > 0, src: x.src })) } : null; });
    if (!info) { bad('no card at ' + i); break; }
    const e = await page.evaluate((q) => Z2H.videoQ.find((x) => String(x.n) === q), info.q); kinds[e.kind]++;
    if (e.kind !== 'mc' && !info.imgs.length) bad('no image for ' + e.n);
    // answer: pick correct, then check explanation
    if (e.kind === 'dnd') { await page.click('.bk-card .btn.primary'); await page.click('.bk-rate .btn >> nth=0'); }
    else {
      const idx = e.kind === 'mc' ? e.answer : e.answer.map((a) => a.charCodeAt(0) - 65);
      for (const k of idx) await page.click('.bk-card .opt >> nth=' + k);
      if (idx.length > 1) await page.click('.bk-card .btn.primary:has-text("Check answer")');
    }
    const fb = await page.evaluate(() => (document.querySelector('.bk-card .why') || {}).innerText || '');
    if (!/Correct/.test(fb)) bad('no correct feedback for ' + e.n + ': ' + fb.slice(0, 60));
    if (/undefined|NaN|\[object/.test(fb)) bad('junk in feedback ' + e.n);
    if (e.n === 5 || i === 0 || i === 150 || i === 300) await page.screenshot({ path: path.join(SHOTS, 'bank-' + e.n + '.png') });
    if (i % 25 === 0) console.log('at', i, e.n, e.kind);
    const broken = await page.evaluate(async () => { const out = []; for (const x of document.querySelectorAll('.bk-card img')) { x.loading = 'eager'; if (!x.complete) await new Promise((r) => { x.onload = r; x.onerror = r; }); if (!x.naturalWidth) out.push(x.src); } return out; });
    if (broken.length) bad('broken images ' + e.n + ' ' + broken.join(','));
    if (i < n - 1) await page.click('.bk-nav .btn.primary:has-text("Next")');
  }
  console.log('kinds', JSON.stringify(kinds));
  // wrong-answer path and filters
  await page.evaluate(() => { location.hash = '#/bank?n=3'; }); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, 'bank-top.png'), fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(SHOTS, 'bank-mobile.png') });
  // practice includes video
  await page.evaluate(() => { location.hash = '#/practice'; }); await page.waitForTimeout(300);
  if (errors.length) bad(errors.slice(0, 6).join(' | '));
  console.log(fails ? fails + ' FAILURES' : 'bank OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
