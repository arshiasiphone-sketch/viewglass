const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(6000);
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (window.lenis) window.lenis.scrollTo((1 / 7) * max, { immediate: true });
    window.scrollTo(0, (1 / 7) * max);
  });
  await page.waitForTimeout(1200);
  const out = await page.evaluate(() => {
    const at = (x, y) => {
      const el = document.elementFromPoint(x, y);
      if (!el) return 'none';
      const chain = [];
      let n = el;
      for (let i = 0; i < 5 && n; i += 1) { chain.push(`${n.tagName}.${(n.className || '').toString().slice(0, 40)}`); n = n.parentElement; }
      return chain.join(' < ');
    };
    const mq = document.querySelector('.marquee');
    const mcs = getComputedStyle(mq);
    const mr = mq.getBoundingClientRect();
    return {
      center: at(720, 500),
      left: at(80, 500),
      top: at(720, 200),
      bottom: at(720, 800),
      marquee: { display: mcs.display, rect: [mr.x, mr.y, mr.width, mr.height], z: mcs.zIndex, position: mcs.position },
      htmlClass: document.documentElement.className,
      mainPos: getComputedStyle(document.querySelector('main')).position,
      mainDisplay: getComputedStyle(document.querySelector('main')).display
    };
  });
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
