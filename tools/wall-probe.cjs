const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  for (const [name, w, h, mobile] of [['wide', 1440, 900, false], ['phone', 390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('.loader', { state: 'detached', timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(3000);
    for (const station of [1, 2]) {
      await page.evaluate((s) => window.memariJourney.goTo(s), station);
      await page.waitForTimeout(5500);
      await page.screenshot({ path: `shots/end-${name}-${station}.jpg`, quality: 82, type: 'jpeg' });
    }
    console.log(name, JSON.stringify(await page.evaluate(() => window.memariWorld.stats())), errs.length ? errs.join(' | ') : 'no errors');
    await ctx.close();
  }
  // reduced motion must still fall back to a document, untouched by any of this
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(2500);
  console.log('reduced', JSON.stringify(await page.evaluate(() => ({ cinema: document.documentElement.classList.contains('cinema'), canvas: getComputedStyle(document.getElementById('world-canvas')).display, scrollH: document.documentElement.scrollHeight }))), errs.length ? errs.join(' | ') : 'no errors');
  await browser.close();
})();
