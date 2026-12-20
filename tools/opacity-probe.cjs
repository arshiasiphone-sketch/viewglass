const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('.loader')?.classList.contains('done') || !document.querySelector('.loader'), null, { timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(8000);
  const jump = async (n) => {
    await page.evaluate((i) => { if (window.memariJourney) window.memariJourney.goTo(i); }, n);
    await page.waitForTimeout(9000);
  };
  await jump(4); // services (dark hall)
  const services = await page.evaluate(() => {
    const cs = (el) => el ? { color: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor, op: getComputedStyle(el).opacity } : null;
    return {
      small: cs(document.querySelector('.service-list small')),
      kickerSpan: cs(document.querySelector('.services .section-kicker > span:first-child')),
      headP: cs(document.querySelector('.services-head > p')),
    };
  });
  await jump(7); // contact
  const contact = await page.evaluate(() => {
    const cs = (el) => el ? { color: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor } : null;
    const ph = document.querySelector('.inquiry-form input');
    return {
      placeholder: ph ? getComputedStyle(ph, '::placeholder').color : null,
      em: cs(document.querySelector('.contact-title em')),
      footSpan: cs(document.querySelector('.contact-foot span')),
      formNote: cs(document.querySelector('.form-note')),
    };
  });
  await jump(2); // works / cards
  const works = await page.evaluate(() => {
    const cs = (el) => el ? { color: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor } : null;
    return {
      note: cs(document.querySelector('.project-note')),
      idx: cs(document.querySelector('.visual-index')),
      open: cs(document.querySelector('.visual-open')),
    };
  });
  console.log(JSON.stringify({ services, contact, works }, null, 1));
  await browser.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
