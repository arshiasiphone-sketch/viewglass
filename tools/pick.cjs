const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.loader', { state: 'detached', timeout: 120000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: 'main .scene{visibility:hidden!important}' });
  for (const s of [3, 5]) {
    await p.evaluate((n) => window.memariJourney.goTo(n), s);
    await p.waitForTimeout(9000);
    const r = await p.evaluate(() => ({
      st: window.memariJourney.station,
      right: window.memariWorld.pick(0.62, 0.1),
      far: window.memariWorld.pick(0.0, 0.0),
      left: window.memariWorld.pick(-0.6, 0.1)
    }));
    console.log(s, JSON.stringify(r));
  }
  await b.close();
})();
