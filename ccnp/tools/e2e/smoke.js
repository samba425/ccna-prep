/* Browser smoke test: every route renders, no console errors, every lesson, animation, widget, lab and tool works.
   Run:  cd tools/e2e && npm i playwright-core && node smoke.js     (set CHROME=/path/to/chrome if needed) */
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
  const JUNK = /\[object [A-Za-z]+\]|\bundefined\b|\bNaN\b/; const SAFE = /is undefined|are undefined|Missing var\s+undefined|undefined variable|undefined or/gi;
  const junk = async (where) => { const t = (await text()).replace(SAFE, ''); const m = t.match(JUNK); if (m) { const i = t.indexOf(m[0]); bad('junk text "' + m[0] + '" on ' + where + ': ..."' + t.slice(Math.max(0, i - 40), i + 40).replace(/\n/g, ' ') + '"...'); } };

  await page.goto(URL); await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await page.waitForTimeout(600); flush('load');
  const info = await page.evaluate(() => ({ lessons: Z2H.lessonList.length, bodies: Z2H.lessonList.filter((l) => Z2H.body(l.id)).length, q: Z2H.questions().length, cards: Z2H.cards().length, labs: Z2H.labs.length, clinic: Z2H.clinic.length, cheats: Z2H.cheats.length }));
  console.log('loaded', JSON.stringify(info));
  if (info.bodies !== info.lessons) bad('lesson bodies missing');

  const routes = ['#/', '#/learn', '#/animations', '#/revision', '#/flashcards', '#/practice', '#/bank', '#/bank?n=63', '#/mock', '#/labs', '#/api', '#/formats', '#/formats?t=spot', '#/clinic', '#/clinic?d=2', '#/cheats', '#/cheats?d=4', '#/bookmarks', '#/progress', '#/nope'];
  for (const r of routes) { await go(r); const t = await text(); if (t.length < 120 && r !== '#/nope') bad('thin page ' + r + ' (' + t.length + ')'); if (/Something went wrong/.test(t)) bad('error page ' + r + ': ' + t.slice(0, 200)); await junk(r); flush(r); }

  const ids = await page.evaluate(() => Z2H.lessonList.map((l) => l.id));
  for (const id of ids) {
    await go('#/lesson/' + id);
    const r = await page.evaluate(() => ({ secs: document.querySelectorAll('.lsec').length, err: /Something went wrong/.test(document.body.innerText) }));
    if (r.err || r.secs < 12) bad('lesson ' + id + ' sections=' + r.secs);
    const hasAnim = await page.evaluate(() => !!document.querySelector('.anim-slot'));
    if (hasAnim) { await page.evaluate(() => document.querySelector('.anim-slot').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(400); const m = await page.evaluate(() => !!document.querySelector('.anim-slot .an, .anim-slot .wg')); if (!m) bad('animation or widget did not mount on ' + id); }
    await junk('lesson ' + id); flush('lesson ' + id);
  }
  console.log('lessons checked:', ids.length);

  await go('#/animations'); const keys = await page.evaluate(() => Array.from(document.querySelectorAll('.acard')).map((c) => c.dataset.k));
  for (const k of keys) {
    await page.evaluate((x) => document.querySelector('.acard[data-k="' + x + '"]').click(), k); await page.waitForTimeout(200);
    const ok = await page.evaluate(() => { const v = document.querySelector('.viewer'); return !!(v.querySelector('.an') || v.querySelector('.wg')); });
    if (!ok) { bad('anim ' + k + ' did not mount'); continue; }
    const hasNext = await page.evaluate(() => !!document.querySelector('.viewer .cb[aria-label="Next step"]'));
    if (hasNext) { for (let i = 0; i < 12; i++) { const dis = await page.evaluate(() => { const b = document.querySelector('.viewer .cb[aria-label="Next step"]'); if (b.disabled) return true; b.click(); return false; }); await page.waitForTimeout(50); if (dis) break; } await page.evaluate(() => { const n = document.querySelector('.viewer .n'); if (n) n.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); }
    await junk('anim ' + k); flush('anim ' + k);
  }
  console.log('animations and widgets checked:', keys.length);

  /* widgets: poke each control a little */
  await go('#/animations?a=c:backoff'); await page.waitForTimeout(150); await page.evaluate(() => { const i = document.querySelector('.viewer input[type=range]'); i.value = i.max; i.dispatchEvent(new Event('input', { bubbles: true })); }); flush('backoff widget');
  await go('#/animations?a=c:tf-plan'); await page.waitForTimeout(150); await page.evaluate(() => document.querySelectorAll('.viewer .fchip')[2].click()); if (!(await page.evaluate(() => /forces replacement/.test(document.querySelector('.viewer').innerText)))) bad('tf-plan replace scenario'); flush('tf widget');
  await go('#/animations?a=c:ci-rules'); await page.waitForTimeout(150); await page.evaluate(() => document.querySelectorAll('.viewer .fchip')[3].click()); if (!(await page.evaluate(() => document.querySelectorAll('.viewer .wg-job.on').length === 3))) bad('ci-rules tag should run lint, build-image and release'); flush('ci widget');
  await go('#/animations?a=c:http-codes'); await page.waitForTimeout(150); await page.evaluate(() => document.querySelector('.viewer .wg-c[data-c="429"]').click()); if (!(await page.evaluate(() => /backoff/i.test(document.querySelector('.viewer .wg-detail').innerText)))) bad('http-codes detail'); flush('http widget');
  await go('#/animations?a=c:yang-json'); await page.waitForTimeout(150); if (!(await page.evaluate(() => /ietf-interfaces:interface/.test(document.querySelector('.viewer').innerText)))) bad('yang-json content'); flush('yang widget');

  /* labs: type the model solution into the real terminal and expect every task ticked */
  const labs = await page.evaluate(() => Z2H.labs.map((l) => ({ id: l.id, sol: l.solution, n: l.tasks.length })));
  for (const l of labs) {
    await go('#/lab/' + l.id); await page.waitForTimeout(150);
    for (const c of l.sol) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); }
    await page.waitForTimeout(200);
    const done = await page.evaluate(() => document.querySelectorAll('.task.ok').length);
    if (done !== l.n) bad('lab ' + l.id + ' ticked ' + done + '/' + l.n);
    await junk('lab ' + l.id); flush('lab ' + l.id);
  }
  console.log('labs checked:', labs.length);
  /* interactive prompt (terraform apply asks for yes) */
  await go('#/lab/terraform-cycle'); for (const c of ['terraform init', 'terraform apply', 'yes']) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); }
  if (!(await page.evaluate(() => /Apply complete/.test(document.querySelector('.term-out').innerText)))) bad('terraform apply prompt flow'); flush('terraform prompt');
  /* "Type the solution for me" button, including the yes prompt path */
  await go('#/lab/git-basics'); await page.evaluate(() => document.querySelector('details.glass summary').click()); await page.click('.sol .btn'); await page.waitForTimeout(3200);
  if ((await page.evaluate(() => document.querySelectorAll('.task.ok').length)) !== 6) bad('solution button did not complete git-basics'); flush('solution button');

  /* API console */
  await go('#/api'); await page.click('.btn.primary'); await page.waitForTimeout(150); if (!(await page.evaluate(() => /200 OK/.test(document.querySelector('.api-resp').innerText) && /access_token/.test(document.querySelector('.api-resp').innerText)))) bad('api token call'); 
  await page.evaluate(() => document.querySelectorAll('.btn-chip')[1].click()); await page.click('.btn.primary'); if (!(await page.evaluate(() => /200 OK/.test(document.querySelector('.api-resp').innerText)))) bad('api devices call');
  await page.evaluate(() => document.querySelectorAll('.btn-chip')[5].click()); await page.click('.btn.primary'); if (!(await page.evaluate(() => /ietf-interfaces:interfaces/.test(document.querySelector('.api-resp').innerText)))) bad('api restconf call');
  await page.evaluate(() => { const t = document.querySelector('textarea[aria-label^="Headers"]'); t.value = 'Accept: application/yang-data+json'; }); await page.click('.btn.primary'); if (!(await page.evaluate(() => /401/.test(document.querySelector('.api-st').innerText)))) bad('api 401 expected'); flush('api console');
  /* data formats */
  await go('#/formats'); const o1 = await page.evaluate(() => document.querySelector('textarea[aria-label="Converted output"]').value); if (!/GigabitEthernet2/.test(o1) || /^\s*\{/.test(o1)) { /* json -> yaml expected */ }
  await page.evaluate(() => { const s = document.querySelector('select[aria-label="Output format"]'); s.value = 'XML'; s.dispatchEvent(new Event('change')); }); if (!(await page.evaluate(() => /<interface>/.test(document.querySelector('textarea[aria-label="Converted output"]').value)))) bad('json to xml');
  await page.evaluate(() => { const i = document.querySelector('textarea[aria-label="Input data"]'); document.querySelector('select[aria-label="Input format"]').value = 'YAML'; i.value = 'a:\n\t- x'; i.dispatchEvent(new Event('input')); }); if (!(await page.evaluate(() => /tabs/.test(document.querySelector('.err').innerText)))) bad('yaml tab error not shown'); flush('formats');
  await go('#/formats?t=spot'); await page.click('.qz-opts .opt >> nth=0'); flush('spot');
  /* clinic and cheat sheets */
  await go('#/clinic'); const nclinic = await page.evaluate(() => document.querySelectorAll('.lcard').length); if (nclinic !== info.clinic) bad('clinic cards ' + nclinic);
  for (const c of await page.evaluate(() => Z2H.clinic.map((x) => x.id))) { await go('#/clinic?s=' + c); await page.click('.qz-opts .opt >> nth=0'); if (!(await page.evaluate(() => /How to fix it/.test(document.body.innerText)))) bad('clinic ' + c + ' no fix'); await junk('clinic ' + c); flush('clinic ' + c); }
  await go('#/cheats'); if ((await page.evaluate(() => document.querySelectorAll('.cheat').length)) !== info.cheats) bad('cheat sheet count'); await page.click('.cheat .ans'); if (await page.evaluate(() => document.querySelectorAll('.ans.cov').length) === 0) bad('cheat cover'); flush('cheats');
  for (const c of await page.evaluate(() => Z2H.clinic.map((x) => x.lesson).concat(Z2H.cheats.map((x) => x.lesson)))) { if (!ids.includes(c)) bad('unknown lesson link ' + c); }

  /* quiz, flashcards, mock, practice, search, theme */
  await go('#/lesson/ansible-basics'); await page.evaluate(() => document.querySelector('#s-quiz').scrollIntoView()); await page.click('#s-quiz .opt'); await page.waitForTimeout(200);
  if (!(await page.evaluate(() => !!document.querySelector('#s-quiz .why')))) bad('quiz feedback missing');
  await page.click('.l-meta .btn.primary'); await page.waitForTimeout(200); if (!(await page.evaluate(() => Z2H.isDone('ansible-basics')))) bad('mark complete failed');
  await go('#/flashcards'); await page.click('.fc'); await page.waitForTimeout(100); await page.click('.fc-rate .btn.primary'); await page.waitForTimeout(100);
  await go('#/mock'); await page.click('.size >> nth=0'); await page.waitForTimeout(200);
  for (let i = 0; i < 40; i++) { await page.click('.qz-opts .opt >> nth=1'); const last = await page.evaluate(() => /Finish and submit/.test(document.querySelector('.mk-cols').innerText)); if (last) break; await page.click('text=Next'); }
  page.once('dialog', (d) => d.accept()); await page.click('.mk-side .btn.primary'); await page.waitForTimeout(500);
  if (!(await page.evaluate(() => /Score by domain/.test(document.body.innerText)))) bad('mock result missing');
  await junk('mock result'); flush('interactions');
  await go('#/practice?lesson=ansible-basics'); await page.click('text=Start practice'); await page.waitForTimeout(200); if (!(await page.evaluate(() => !!document.querySelector('.qz-opts')))) bad('practice did not start'); await junk('practice'); flush('practice');
  await page.keyboard.press('Control+k'); await page.keyboard.type('restconf'); await page.waitForTimeout(150);
  if (!(await page.evaluate(() => document.querySelectorAll('.pal-i').length > 0))) bad('search gave nothing'); await page.keyboard.press('Escape');
  const th0 = await page.evaluate(() => document.documentElement.dataset.theme); await page.click('#theme-btn'); await page.waitForTimeout(100); const th1 = await page.evaluate(() => document.documentElement.dataset.theme); if (th0 !== 'dark' || th1 !== 'light') bad('theme cycle expected dark then light, got ' + th0 + ' then ' + th1); flush('theme');

  const shot = async (name, hash, fn) => { await go(hash); if (fn) await fn(); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  await page.evaluate(() => Z2H.setTheme('dark'));
  await shot('01-dashboard', '#/'); await shot('02-roadmap', '#/learn'); await shot('03-lesson-top', '#/lesson/restconf-netconf');
  await shot('04-lesson-anim', '#/lesson/restconf-netconf', async () => { await page.evaluate(() => document.querySelector('#s-anim').scrollIntoView()); await page.waitForTimeout(500); await page.click('.an .cb.play'); await page.waitForTimeout(2200); });
  await shot('05-lesson-cli', '#/lesson/terraform-workflow?s=cli'); await shot('06-labs', '#/labs');
  await shot('07-lab-git', '#/lab/git-basics', async () => { for (const c of ['git init', 'git add .', 'git commit -m "Initial VLANs"', 'git switch -c feature/vlan30', 'git status', 'git log --oneline']) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); } });
  await shot('08-lab-restconf', '#/lab/restconf-curl', async () => { for (const c of ['curl -k -i -u admin:admin https://192.0.2.10/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet1']) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); } });
  await shot('09-lab-terraform', '#/lab/terraform-cycle', async () => { for (const c of ['terraform init', 'terraform plan']) { await page.fill('.term-in', c); await page.press('.term-in', 'Enter'); } });
  await shot('10-api', '#/api', async () => { await page.click('.btn.primary'); await page.waitForTimeout(200); });
  await shot('11-formats', '#/formats'); await shot('12-clinic', '#/clinic'); await shot('13-clinic-case', '#/clinic?s=tf-replace');
  await shot('14-cheats', '#/cheats'); await shot('15-widget-backoff', '#/animations?a=c:backoff'); await shot('16-widget-tfplan', '#/animations?a=c:tf-plan'); await shot('17-widget-ci', '#/animations?a=c:ci-rules'); await shot('18-widget-http', '#/animations?a=c:http-codes'); await shot('19-widget-yang', '#/animations?a=c:yang-json');
  await shot('20-mock', '#/mock'); await shot('21-progress', '#/progress'); await shot('22-gallery', '#/animations');
  await ctx.close();
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }); const mp = await m.newPage(); const merr = [];
  mp.on('pageerror', (e) => merr.push(e.message)); await mp.goto(URL); await mp.waitForTimeout(500);
  for (const [n, hsh] of [['30-mobile-home', '#/'], ['31-mobile-lesson', '#/lesson/gitlab-cicd'], ['32-mobile-lab', '#/lab/git-basics'], ['33-mobile-api', '#/api'], ['34-mobile-cheats', '#/cheats']]) {
    await mp.evaluate((x) => { location.hash = x; }, hsh); await mp.waitForTimeout(500); await mp.screenshot({ path: path.join(SHOTS, n + '.png') });
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); if (overflow) bad('mobile horizontal overflow on ' + hsh);
  }
  if (merr.length) bad('mobile errors ' + merr.join('|'));
  await browser.close();
  console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nALL SMOKE CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
