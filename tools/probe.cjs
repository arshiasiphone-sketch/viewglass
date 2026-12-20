const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('domcontentloaded at', Date.now() - t0, 'ms');
  await page.waitForSelector('.loader', { state: 'detached', timeout: 30000 }).then(
    () => console.log('loader detached at', Date.now() - t0, 'ms'),
    () => console.log('loader NEVER detached')
  );
  await page.waitForTimeout(1200);

  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (window.lenis) window.lenis.scrollTo((1 / 7) * max, { immediate: true });
    window.scrollTo(0, (1 / 7) * max);
  });
  await page.waitForTimeout(1500);

  const boxes = await page.evaluate(() => {
    const els = [...document.querySelectorAll('body > *')].map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        cls: el.className || el.tagName,
        rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        bg: cs.backgroundColor,
        z: cs.zIndex,
        pos: cs.position,
        display: cs.display,
        opacity: cs.opacity
      };
    });
    return els;
  });
  console.log(JSON.stringify(boxes, null, 2));

  const worldInfo = await page.evaluate(() => {
    const c = document.getElementById('world-canvas');
    const gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
    return {
      canvas: c ? [c.width, c.height, c.clientWidth, c.clientHeight] : null,
      glLost: gl ? gl.isContextLost() : 'no-gl',
      stats: window.memariWorld ? window.memariWorld.stats() : null,
      classList: document.documentElement.className,
      station: document.body.dataset.station
    };
  });
  console.log(JSON.stringify(worldInfo, null, 2));
  console.log('LOGS', logs);
  await browser.close();
})();
