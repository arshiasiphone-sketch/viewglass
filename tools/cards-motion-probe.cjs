const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(15000);
  const data = await page.evaluate(async () => {
    window.memariJourney.goTo(2);
    await new Promise(r => setTimeout(r, 1200));
    const cards = [...document.querySelectorAll('.project')];
    const early = cards.map(c => ({ op: getComputedStyle(c).opacity, ty: getComputedStyle(c).transform, delay: getComputedStyle(c).transitionDelay, revealed: c.classList.contains('is-revealed') }));
    await new Promise(r => setTimeout(r, 2500));
    const late = cards.map(c => ({ op: getComputedStyle(c).opacity, revealed: c.classList.contains('is-revealed') }));
    return { early, late };
  });
  console.log(JSON.stringify(data, null, 1));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/cards-motion.jpg' });
  await browser.close();
  console.log('DONE');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
