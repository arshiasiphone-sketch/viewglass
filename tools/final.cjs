const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  for (const [name, w, h, mobile] of [['wide', 1440, 900, false], ['phone', 390, 844, true]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push('pageerror ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await p.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.loader', { state: 'detached', timeout: 120000 }).catch(() => {});
    await p.waitForTimeout(4000);
    console.log(name, JSON.stringify(await p.evaluate(() => window.memariWorld.stats())), errs.length ? errs.join(' | ') : 'no errors');
    await p.screenshot({ path: `shots/final-${name}.jpg`, quality: 84, type: 'jpeg' });
    await ctx.close();
  }
  await b.close();
})();
