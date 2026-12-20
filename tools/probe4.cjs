const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (window.lenis) window.lenis.scrollTo((1 / 7) * max, { immediate: true });
    window.scrollTo(0, (1 / 7) * max);
  });
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => {
    const out = [...document.querySelectorAll('.scene')].map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { s: el.dataset.scene, op: cs.opacity, vis: cs.visibility, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], tr: el.style.transform, z: el.style.zIndex, bg: cs.backgroundColor };
    });
    const main = document.querySelector('main').getBoundingClientRect();
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    const dark = document.documentElement.classList.contains('is-dark-station');
    const strip = document.querySelector('.strip');
    return { out, main: [main.x, main.y, main.width, main.height], bodyBg, dark, html: document.documentElement.className };
  });
  console.log(JSON.stringify(info, null, 2));
  await page.evaluate(() => { document.querySelector('.world').style.display = 'none'; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tools/shots/no-world.png' });
  await browser.close();
})();
