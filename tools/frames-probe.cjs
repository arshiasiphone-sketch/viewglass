const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const targets = {
    1: ['hero', 'studio'],
    2: ['works'],
    3: ['vision'],
    4: ['services'],
    5: ['founder'],
    6: ['process'],
    7: ['contact'],
  };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 120000 }).catch(() => {});
  for (const [idx, names] of Object.entries(targets)) {
    await page.evaluate((n) => window.memariJourney.goTo(Number(n)), idx);
    await page.waitForTimeout(8000);
    for (const n of names) await page.screenshot({ path: `shots/frame-${n}.jpg`, quality: 88, type: 'jpeg' });
    const info = await page.evaluate(() => {
      const out = [];
      const els = document.querySelectorAll('[data-scene]');
      for (const s of els) {
        if (getComputedStyle(s).opacity === '0' || getComputedStyle(s).visibility === 'hidden') continue;
        s.querySelectorAll('*').forEach(el => {
          const c = getComputedStyle(el);
          const txt = (el.children.length === 0 ? el.textContent : '').trim();
          if (!txt || txt.length > 80) return;
          const col = c.color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number);
          if (!col) return;
          const parse = (v) => { const x = v / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); };
          const lum = 0.2126 * parse(col[0]) + 0.7152 * parse(col[1]) + 0.0722 * parse(col[2]);
          const size = parseFloat(c.fontSize);
          if (lum > 0.25 && size <= 26 && el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().width > 0)
            out.push({ scene: s.dataset.scene, cls: el.className, txt: txt.slice(0, 40), color: c.color, size: c.fontSize, bg: c.backgroundColor });
        });
      }
      return out;
    });
    console.log('station', idx, JSON.stringify(info, null, 1));
  }
  await browser.close();
})();