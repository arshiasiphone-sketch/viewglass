const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 120000 }).catch(() => {});
  for (const [idx, name] of [[4, 'services'], [7, 'contact'], [6, 'process']]) {
    await page.evaluate((n) => window.memariJourney.goTo(n), idx);
    await page.waitForTimeout(8000);
    await page.screenshot({ path: `shots/frame2-${name}.jpg`, quality: 88, type: 'jpeg' });
    const info = await page.evaluate((s) => {
      const scene = document.querySelector(`[data-scene="${s}"]`);
      const pick = (sel) => { const el = scene.querySelector(sel); if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return { sel, color: c.color, bg: c.backgroundColor, size: c.fontSize, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; };
      return [pick('.section-kicker'), pick('.services-head>p'), pick('.service-list span'), pick('.service-list small'), pick('.contact-main>p:not(.eyebrow)'), pick('.eyebrow'), pick('.form-note'), pick('.contact-foot span'), pick('.contact-foot strong'), pick('.process-step span')].filter(Boolean);
    }, idx);
    console.log(name, JSON.stringify(info));
  }
  await browser.close();
})();