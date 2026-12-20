const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(15000);
  for (const n of [2, 3, 6]) {
    const data = await page.evaluate(async (station) => {
      window.memariJourney.goTo(station);
      await new Promise(r => setTimeout(r, 900));
      const scene = document.querySelectorAll('.scene')[station];
      const onEarly = scene.classList.contains('stagger-on');
      const items = [...scene.querySelectorAll('[data-anim]')].slice(0, 12).map(el => ({ sel: el.className.split(' ')[0], step: getComputedStyle(el).getPropertyValue('--anim-step').trim(), op: getComputedStyle(el).opacity, anim: el.dataset.anim }));
      await new Promise(r => setTimeout(r, 2500));
      const lateOp = [...scene.querySelectorAll('[data-anim]')].slice(0, 4).map(el => getComputedStyle(el).opacity);
      window.memariJourney.goTo(0);
      await new Promise(r => setTimeout(r, 1200));
      const reset = scene.classList.contains('stagger-on');
      return { onEarly, items, lateOp, resetStillOn: reset };
    }, n);
    console.log('STATION', n, JSON.stringify(data));
    await page.waitForTimeout(1500);
  }
  await page.evaluate(() => window.memariJourney.goTo(3));
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'shots/stagger-vision.jpg' });
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  phone.on('pageerror', e => console.log('PAGEERROR', e.message));
  await phone.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  await phone.waitForTimeout(15000);
  await phone.evaluate(() => window.memariJourney.goTo(2));
  await phone.waitForTimeout(3500);
  await phone.screenshot({ path: 'shots/stagger-phone-works.jpg' });
  await browser.close();
  console.log('DONE');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
