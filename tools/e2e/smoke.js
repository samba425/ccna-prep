/* Browser smoke test: every route renders, no console errors, every lesson, animation and lab works.
   Run: cd tools/e2e && npm i && node smoke.js */
const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL ' + m); };

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const flush = (where) => { if (errors.length) { bad(where + ' -> ' + errors.join(' | ')); errors.length = 0; } };
  const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(250); };
  const text = () => page.evaluate(() => document.querySelector('#view').innerText);
  /* rendered text must never contain object/undefined/NaN leftovers (the [object Object] bug) */
  const JUNK = /\[object [A-Za-z]+\]|\bundefined\b|\bNaN\b/;
  const junk = async (where) => { const t = await text(); const m = t.match(JUNK); if (m) { const i = t.indexOf(m[0]); bad('junk text "' + m[0] + '" on ' + where + ': ..."' + t.slice(Math.max(0, i - 40), i + 40).replace(/\n/g, ' ') + '"...'); } };

  await page.goto(URL); await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await page.waitForTimeout(600); flush('load');
  const info = await page.evaluate(() => ({ lessons: Z2H.lessonList.length, bodies: Z2H.lessonList.filter((l) => Z2H.body(l.id)).length, q: Z2H.questions().length, cards: Z2H.cards().length, labs: Z2H.labs.length }));
  console.log('loaded', JSON.stringify(info));
  if (info.bodies !== info.lessons) bad('lesson bodies missing');

  /* every route */
  const routes = ['#/', '#/learn', '#/learn?f=todo', '#/animations', '#/revision', '#/revision?t=cmd', '#/revision?t=term', '#/flashcards', '#/practice', '#/mock', '#/subnet', '#/subnet?t=vlsm', '#/subnet?t=drill', '#/subnet?t=binary', '#/subnet?t=visual', '#/cli', '#/cli?d=switch', '#/labs', '#/bookmarks', '#/progress', '#/nope'];
  for (const r of routes) { await go(r); const t = await text(); if (t.length < 120 && r !== '#/nope') bad('thin page ' + r + ' (' + t.length + ')'); if (/Something went wrong/.test(t)) bad('error page ' + r + ': ' + t.slice(0, 200)); await junk(r); flush(r); }

  /* every lesson: sections exist, no errors, animation mounts */
  const ids = await page.evaluate(() => Z2H.lessonList.map((l) => l.id));
  for (const id of ids) {
    await go('#/lesson/' + id);
    const r = await page.evaluate(() => ({ secs: document.querySelectorAll('.lsec').length, h1: (document.querySelector('h1') || {}).innerText, toc: document.querySelectorAll('.toc a').length, err: /Something went wrong/.test(document.body.innerText) }));
    if (r.err || r.secs < 12) bad('lesson ' + id + ' sections=' + r.secs);
    const hasAnim = await page.evaluate(() => !!document.querySelector('.anim-slot'));
    if (hasAnim) { await page.evaluate(() => document.querySelector('.anim-slot').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(450); const m = await page.evaluate(() => !!document.querySelector('.anim-slot .an')); if (!m) bad('animation did not mount on ' + id); }
    await junk('lesson ' + id);
    flush('lesson ' + id);
  }
  console.log('lessons checked:', ids.length);

  /* every animation in the gallery: mount, play a few steps, click a node */
  await go('#/animations'); const keys = await page.evaluate(() => Array.from(document.querySelectorAll('.acard')).map((c) => c.dataset.k));
  for (const k of keys) {
    await page.evaluate((x) => document.querySelector('.acard[data-k="' + x + '"]').click(), k); await page.waitForTimeout(200);
    const ok = await page.evaluate(() => { const v = document.querySelector('.viewer'); return !!v.querySelector('.an') ; });
    if (!ok) { bad('anim ' + k + ' no .an'); continue; }
    const hasNext = await page.evaluate(() => !!document.querySelector('.viewer .cb[aria-label="Next step"]'));
    if (hasNext) { for (let i = 0; i < 12; i++) { const dis = await page.evaluate(() => { const b = document.querySelector('.viewer .cb[aria-label="Next step"]'); if (b.disabled) return true; b.click(); return false; }); await page.waitForTimeout(60); if (dis) break; } await page.evaluate(() => { const n = document.querySelector('.viewer .n'); if (n) n.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await page.evaluate(() => { const b = document.querySelector('.viewer .cb.play'); if (b) b.click(); }); await page.waitForTimeout(300); await page.evaluate(() => { const b = document.querySelector('.viewer .cb.play'); if (b && b.classList.contains('on')) b.click(); }); }
    flush('anim ' + k);
  }
  console.log('animations checked:', keys.length);

  /* labs: run the model solution through the real terminal UI and expect every task ticked */
  const labs = await page.evaluate(() => Z2H.labs.map((l) => ({ id: l.id, sol: l.solution, n: l.tasks.length })));
  for (const l of labs) {
    await go('#/lab/' + l.id); await page.waitForTimeout(150);
    for (const c of l.sol) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); }
    await page.waitForTimeout(200);
    const done = await page.evaluate(() => document.querySelectorAll('.task.ok').length);
    if (done !== l.n) bad('lab ' + l.id + ' ticked ' + done + '/' + l.n);
    await junk('lab ' + l.id);
    flush('lab ' + l.id);
  }
  console.log('labs checked:', labs.length);

  /* terminal niceties: ?, Tab, history */
  await go('#/cli'); await page.fill('.term-in', 'en'); await page.press('.term-in', 'Enter'); await page.fill('.term-in', 'sh'); await page.press('.term-in', 'Tab');
  await page.fill('.term-in', 'show '); await page.press('.term-in', '?');
  const out = await page.evaluate(() => document.querySelector('.term-out').innerText); if (!/ip\s*\n?.*interface|running-config|version/i.test(out)) bad('show ? help missing');

  /* quiz interaction in a lesson, flashcard flip, mock exam start */
  await go('#/lesson/osi-model'); await page.evaluate(() => document.querySelector('#s-quiz').scrollIntoView()); await page.click('#s-quiz .opt'); await page.waitForTimeout(200);
  if (!(await page.evaluate(() => !!document.querySelector('#s-quiz .why')))) bad('quiz feedback missing');
  await junk('lesson quiz feedback');
  await page.click('.l-meta .btn.primary'); await page.waitForTimeout(200);
  if (!(await page.evaluate(() => Z2H.isDone('osi-model')))) bad('mark complete failed');
  await go('#/flashcards'); await page.click('.fc'); await page.waitForTimeout(100); await page.click('.fc-rate .btn.primary'); await page.waitForTimeout(100);
  await go('#/mock'); await page.click('.size >> nth=0'); await page.waitForTimeout(200);
  for (let i = 0; i < 20; i++) { await page.click('.qz-opts .opt >> nth=1'); const last = await page.evaluate(() => /Finish and submit/.test(document.querySelector('.mk-cols').innerText)); if (last) break; await page.click('text=Next'); }
  page.once('dialog', (d) => d.accept()); await page.click('.mk-side .btn.primary'); await page.waitForTimeout(500);
  if (!(await page.evaluate(() => /Score by domain/.test(document.body.innerText)))) bad('mock result missing');
  await junk('mock result'); flush('interactions');
  await go('#/practice?lesson=vlans'); await page.click('text=Start practice'); await page.waitForTimeout(200); if (!(await page.evaluate(() => !!document.querySelector('.qz-opts')))) bad('practice did not start'); await junk('practice'); flush('practice');
  await go('#/subnet?t=drill'); await page.fill('.inp.lg', '1'); await page.press('.inp.lg', 'Enter'); flush('drill');
  await go('#/subnet'); await page.fill('.inp.lg', '10.1.1.130/27'); await page.waitForTimeout(100);
  if (!(await page.evaluate(() => /10\.1\.1\.128/.test(document.querySelector('#view').innerText)))) bad('subnet calc wrong'); flush('calc');
  await page.keyboard.press('Control+k'); await page.keyboard.type('ospf'); await page.waitForTimeout(150);
  if (!(await page.evaluate(() => document.querySelectorAll('.pal-i').length > 0))) bad('search gave nothing'); await page.keyboard.press('Escape');
  const th0 = await page.evaluate(() => document.documentElement.dataset.theme); await page.click('#theme-btn'); await page.waitForTimeout(100); const th1 = await page.evaluate(() => document.documentElement.dataset.theme); if (th0 !== 'dark' || th1 !== 'light') bad('theme cycle expected dark then light, got ' + th0 + ' then ' + th1); flush('theme');

  /* screenshots */
  const shot = async (name, hash, fn) => { await go(hash); if (fn) await fn(); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  await page.evaluate(() => Z2H.setTheme('dark')); // back to the default theme
  await shot('01-dashboard', '#/'); await shot('02-roadmap', '#/learn');
  await shot('03-lesson-top', '#/lesson/ospf-basics');
  await shot('04-lesson-anim', '#/lesson/ospf-basics', async () => { await page.evaluate(() => document.querySelector('#s-anim').scrollIntoView()); await page.waitForTimeout(500); await page.click('.an .cb.play'); await page.waitForTimeout(2500); });
  await shot('05-lesson-cli', '#/lesson/vlans?s=cli'); await shot('06-subnet', '#/subnet'); await shot('07-labs', '#/labs');
  await shot('08-lab', '#/lab/ospf', async () => { for (const c of ['en', 'conf t', 'router ospf 1', 'network 10.0.12.0 0.0.0.3 area 0', 'end', 'show ip ospf neighbor']) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); } });
  await shot('09-osi-widget', '#/lesson/osi-model', async () => { await page.evaluate(() => document.querySelector('#s-anim').scrollIntoView()); });
  await shot('10-mock', '#/mock'); await shot('11-progress', '#/progress');
  await shot('14-flashcards', '#/flashcards', async () => { await page.click('.fc'); await page.waitForTimeout(800); });
  await shot('15-gallery', '#/animations?a=s:life-of-packet'); await shot('16-binary', '#/subnet?t=binary'); await shot('17-visual', '#/subnet?t=visual');
  await shot('18-practice', '#/practice?lesson=subnetting', async () => { await page.click('text=Start practice'); await page.waitForTimeout(200); await page.click('.qz-opts .opt >> nth=0'); });
  await shot('19-cli', '#/cli'); await shot('20-osi', '#/animations?a=c:osi', async () => { await page.click('.viewer .cb.play'); await page.waitForTimeout(3000); });
  await shot('21-lesson-quiz', '#/lesson/subnetting', async () => { await page.evaluate(() => document.querySelector('#s-quiz').scrollIntoView()); });
  await shot('22-lesson-trouble', '#/lesson/vlans', async () => { await page.evaluate(() => document.querySelector('#s-trouble').scrollIntoView()); });
  await shot('23-vlsm', '#/subnet?t=vlsm'); await shot('24-revision', '#/revision');
  await ctx.close();
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }); const mp = await m.newPage(); const merr = [];
  mp.on('pageerror', (e) => merr.push(e.message)); await mp.goto(URL); await mp.waitForTimeout(500);
  await mp.screenshot({ path: path.join(SHOTS, '12-mobile-home.png') });
  await mp.evaluate(() => { location.hash = '#/lesson/subnetting'; }); await mp.waitForTimeout(500); await mp.screenshot({ path: path.join(SHOTS, '13-mobile-lesson.png') });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); if (overflow) bad('mobile horizontal overflow on lesson');
  if (merr.length) bad('mobile errors ' + merr.join('|'));
  await browser.close();
  console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nALL SMOKE CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
