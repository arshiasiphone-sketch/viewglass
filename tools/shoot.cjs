// Visual + console harness for the Memari journey.
// Usage: node tools/shoot.mjs [--w 1440] [--h 900] [--mobile] [--reduced]
const { chromium } = require('playwright-core');

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

const width = Number(getArg('w', 1440));
const height = Number(getArg('h', 900));
const mobile = args.includes('--mobile');
const reduced = args.includes('--reduced');
const stops = (getArg('stops', '0,0.08,0.1428,0.2857,0.4286,0.5714,0.7143,0.8571,1') || '').split(',').map(Number);
const tag = getArg('tag', 'desktop');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference'
  });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`));
  page.on('requestfailed', (req) => logs.push(`[requestfailed] ${req.url()} ${req.failure() && req.failure().errorText}`));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const t0 = Date.now();
  await page.waitForSelector('.loader', { state: 'detached', timeout: 45000 }).catch(() => console.log('loader never detached'));
  console.log('LOADER GONE after', Date.now() - t0, 'ms');
  // swiftshader runs at ~2fps; gsap's default lag smoothing would stretch a
  // 2s entrance into 40s, so let the timeline advance in wall-clock time
  await page.evaluate(() => { if (window.gsap) window.gsap.ticker.lagSmoothing(0); });
  await page.waitForTimeout(2600);

  const state = await page.evaluate(() => ({
    cinema: document.documentElement.classList.contains('cinema'),
    hasWebgl: document.documentElement.classList.contains('has-webgl'),
    noWebgl: document.documentElement.classList.contains('no-webgl'),
    worldOn: document.documentElement.classList.contains('world-on'),
    station: document.body.dataset.station,
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
    world: window.memariWorld ? window.memariWorld.stats() : null,
    journey: window.memariJourney ? { progress: window.memariJourney.progress, station: window.memariJourney.station } : null,
    loader: !!document.querySelector('.loader')
  }));
  console.log('STATE', JSON.stringify(state, null, 2));

  for (const p of stops) {
    await page.evaluate((prog) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.lenis) window.lenis.scrollTo(prog * max, { immediate: true });
      window.scrollTo(0, prog * max);
    }, p);
    await page.waitForTimeout(2800);
    await page.screenshot({ path: `tools/shots/${tag}-${String(p).replace('.', '_')}.jpg`, type: 'jpeg', quality: 82, timeout: 60000 });
  }

  if (mobile) {
    await page.evaluate(() => {
      const nums = [0, 0.1428, 0.2857, 0.4286, 0.5714, 0.7143, 1];
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.lenis) window.lenis.scrollTo(nums[3] * max, { immediate: true });
      window.scrollTo(0, nums[3] * max);
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `tools/shots/${tag}-mobile-services.png`, timeout: 60000 });
  }

  const fps = await page.evaluate(() => new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    const loop = () => {
      frames += 1;
      if (performance.now() - start < 2000) requestAnimationFrame(loop);
      else resolve(Math.round((frames * 1000) / (performance.now() - start)));
    };
    requestAnimationFrame(loop);
  }));
  const perf = await page.evaluate(() => ({
    heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    resources: performance.getEntriesByType('resource').length,
    transferKB: Math.round(performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), 0) / 1024)
  }));
  console.log('FPS', fps, 'PERF', JSON.stringify(perf));
  console.log('LOGS');
  logs.forEach((l) => console.log('  ' + l));

  await browser.close();
})();
