const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(12000);
  const snap = async (label) => {
    const data = await page.evaluate(() => {
      const visible = [...document.querySelectorAll('.scene')].filter(s => getComputedStyle(s).visibility === 'visible');
      return visible.map(s => {
        const after = getComputedStyle(s, '::after');
        return {
          cls: s.className.split(' ').slice(0, 2).join(' '),
          land: getComputedStyle(s).getPropertyValue('--land').trim(),
          afterContent: after.content,
          afterBg: after.backgroundColor,
          afterOpacity: after.opacity,
          sceneOpacity: getComputedStyle(s).opacity,
        };
      });
    });
    console.log(label, JSON.stringify(data));
  };
  await snap('AT-HERO');
  await page.evaluate(() => { if (window.memariJourney) window.memariJourney.goTo(2); });
  await page.waitForTimeout(9000);
  await snap('AT-WORKS');
  await page.screenshot({ path: 'shots/landing-works.jpg', type: 'jpeg', quality: 80 });
  // scroll part-way toward the next station: land must lower, not stay 1
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const base = window.memariJourney.stationProgress(2) * max;
    window.scrollTo(0, base + max * 0.07);
  });
  await page.waitForTimeout(4000);
  await snap('MID-SCROLL');
  await page.screenshot({ path: 'shots/landing-mid.jpg', type: 'jpeg', quality: 80 });
  await page.evaluate(() => { if (window.memariJourney) window.memariJourney.goTo(4); });
  await page.waitForTimeout(9000);
  await snap('AT-SERVICES-DARK');
  await page.screenshot({ path: 'shots/landing-services.jpg', type: 'jpeg', quality: 80 });
  await browser.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
