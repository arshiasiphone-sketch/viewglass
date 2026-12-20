const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  for (const [name, w, h, mobile] of [['wide', 1440, 900, false], ['phone', 390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('.loader', { state: 'detached', timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `shots/glow-${name}-hero.jpg`, quality: 82, type: 'jpeg' });
    for (const s of [1, 4]) {
      await page.evaluate((n) => window.memariJourney.goTo(n), s);
      await page.waitForTimeout(5000);
      await page.screenshot({ path: `shots/glow-${name}-${s}.jpg`, quality: 82, type: 'jpeg' });
    }
    await ctx.close();
  }
  await browser.close();
})();
