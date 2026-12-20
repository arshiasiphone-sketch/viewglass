const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://127.0.0.1:4173/#works', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (const ms of [3000, 5000, 5000, 5000]) {
    await page.waitForTimeout(ms);
    console.log(ms, JSON.stringify(await page.evaluate(() => ({
      station: window.memariJourney.station,
      progress: +window.memariJourney.progress.toFixed(3),
      hash: location.hash,
      loader: !!document.querySelector('.loader')
    }))));
  }
  console.log('errors', errs.length ? errs : 'none');
  await browser.close();
})();
