const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  page.on('response', (r) => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`); });
  page.on('pageerror', (e) => failures.push(`ERR ${e.message}`));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 30000 }).catch(() => { });
  await page.waitForTimeout(2200);

  const steps = process.argv.slice(2).map(Number);
  for (const i of steps) {
    const p = i / 7;
    await page.evaluate((prog) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.lenis) window.lenis.scrollTo(prog * max, { immediate: true });
      window.scrollTo(0, prog * max);
    }, p);
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `tools/shots/survey-${i}.png` });
  }

  const info = await page.evaluate(() => {
    const scenes = [...document.querySelectorAll('.scene')].map((el) => ({
      scene: el.dataset.scene,
      opacity: Number(getComputedStyle(el).opacity).toFixed(2),
      transform: el.style.transform,
      scrollH: el.querySelector('.scene-inner')?.scrollHeight ?? null,
      clientH: el.clientHeight
    }));
    return scenes;
  });
  console.log(JSON.stringify(info, null, 1));
  console.log('FAILURES', failures);
  await browser.close();
})();
