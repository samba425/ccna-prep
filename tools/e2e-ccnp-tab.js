/* Checks that the CCNP Automation tab opens inside the CCNA site.  Run: node tools/e2e-ccnp-tab.js
   Needs playwright-core (see tools/e2e in ccnp-automation) and Chrome. */
const path = require('path');
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require(path.resolve(__dirname, '../ccnp-automation/tools/e2e/node_modules/playwright-core')); }
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROME, headless: true });
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); pg.setDefaultTimeout(8000); const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../index.html')); await pg.waitForTimeout(500);
  await pg.click('a.nav-i[data-k="ccnp"]'); await pg.waitForTimeout(2000);
  const fr = pg.frames().find((f) => f.url().includes('ccnp-automation'));
  console.log('frames', pg.frames().map((f) => f.url()));
  console.log('frame text', fr && (await fr.evaluate(() => document.body.innerText.slice(0, 120))));
  console.log('frame info', fr && (await fr.evaluate(() => ({ z: typeof window.Z2H, lessons: window.Z2H && Z2H.lessonList && Z2H.lessonList.length, bank: window.Z2H && Z2H.videoQ && Z2H.videoQ.length }))));
  await pg.screenshot({ path: path.join(__dirname, 'ccnp-tab.png') });
  if (fr) { await fr.click('a.nav-i[data-k="bank"]'); await pg.waitForTimeout(800); await pg.screenshot({ path: path.join(__dirname, 'ccnp-tab-bank.png') }); }
  await pg.click('a.nav-i[data-k="home"]'); await pg.waitForTimeout(600);
  console.log('back on CCNA ok', await pg.evaluate(() => !!document.querySelector('#view h1')), 'errors', errs);
  await b.close();
})();
