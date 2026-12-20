const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  page.on('pageerror', (e) => failures.push(`ERR ${e.message}`));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 30000 }).catch(() => {});

  const shots = [
    ['station-process-2-7.png', 2 / 7],
    ['portal-cross-2.5-7.png', 2.5 / 7],
    ['station-3-7.png', 3 / 7],
    ['portal-cross-3.5-7.png', 3.5 / 7],
    ['station-finale-7-7.png', 1]
  ];
  for (const [name, p] of shots) {
    await page.evaluate((prog) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.lenis) window.lenis.scrollTo(prog * max, { immediate: true });
      window.scrollTo(0, prog * max);
    }, p);
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `tools/shots/${name}` });
  }
  console.log('FAILURES', failures);
  await browser.close();
})();
