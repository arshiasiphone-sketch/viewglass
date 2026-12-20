const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(2000);
  await page.addStyleTag({ content: 'main .scene{visibility:hidden!important}' });
  for (const s of [3, 5]) {
    await page.evaluate((n) => window.memariJourney.goTo(n), s);
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `shots/look-${s}.jpg`, quality: 84, type: 'jpeg' });
  }
  await browser.close();
})();
