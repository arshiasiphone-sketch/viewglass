const { chromium } = require('playwright-core');
const W = Number(process.env.W || 390), H = Number(process.env.H || 844);
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const report = await page.evaluate(() => ({
    vw: window.innerWidth,
    docH: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    mainPos: getComputedStyle(document.querySelector('main')).position,
    headerVisible: getComputedStyle(document.querySelector('.site-header')).visibility,
    scenes: [...document.querySelectorAll('.scene')].map(el => {
      const r = el.getBoundingClientRect();
      return { n: el.dataset.scene, h: Math.round(el.scrollHeight), overflow: el.scrollWidth - el.clientWidth };
    })
  }));
  console.log(JSON.stringify(report, null, 1));
  for (let i = 0; i < 8; i++) {
    await page.evaluate((i) => window.memariJourney.goTo(i), i);
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `tools/shots/mb-${i}.jpg`, quality: 72, type: 'jpeg' });
  }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await browser.close();
})();
