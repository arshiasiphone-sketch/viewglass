const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(20000);
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (window.lenis) window.lenis.scrollTo((1 / 7) * max, { immediate: true });
    window.scrollTo(0, (1 / 7) * max);
  });
  await page.waitForTimeout(1800);

  // what is at the bottom of the viewport?
  const probe = await page.evaluate(() => {
    const hits = [];
    for (let y = 840; y < 900; y += 10) {
      const el = document.elementFromPoint(720, y);
      hits.push(`${y}: ${el ? el.tagName + '.' + (el.className || '') : 'none'}`);
    }
    const footer = document.querySelector('.site-footer');
    const cs = getComputedStyle(footer);
    const r = footer.getBoundingClientRect();
    return { hits, footer: { rect: [r.x, r.y, r.width, r.height], opacity: cs.opacity, transform: cs.transform, display: cs.display, z: cs.zIndex, position: cs.position, bottom: cs.bottom } };
  });
  console.log(JSON.stringify(probe, null, 2));

  // force a sensible exposure and look again, without the DOM layer
  await page.evaluate(() => { document.querySelector('main').style.display = 'none'; document.querySelector('.world-vignette').style.display='none'; document.querySelector('.world-glow').style.display='none'; });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'tools/shots/world-raw.png' });
  await browser.close();
})();
