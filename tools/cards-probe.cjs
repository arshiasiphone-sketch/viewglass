const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  for (const [name, w, h, mobile] of [['wide', 1440, 900, false], ['phone', 390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('.loader', { state: 'detached', timeout: 120000 }).catch(() => {});
    await page.evaluate(() => window.memariJourney.goTo(2));
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `shots/cards-${name}.jpg`, quality: 88, type: 'jpeg' });
    const info = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.project').forEach((p, i) => {
        const q = (el) => { const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return { r: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], color: c.color, size: c.fontSize }; };
        out.push({ i, note: q(p.querySelector('.project-note')), spans: [...p.querySelectorAll('.project-info span')].map(q), h3: q(p.querySelector('.project-info h3')), visual: q(p.querySelector('.project-visual')) });
      });
      const bg = (el) => getComputedStyle(el).backgroundColor;
      return { cards: out, body: bg(document.body), scene: bg(document.querySelector('#works')), list: bg(document.querySelector('.project-list')) };
    });
    console.log(name, JSON.stringify(info, null, 1));
    await ctx.close();
  }
  await browser.close();
})();
