const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });

  // ---------- cinematic mode: nav + keyboard + deep link ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console ${m.text()}`); });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.loader', { state: 'detached', timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { if (window.gsap) window.gsap.ticker.lagSmoothing(0); });
  await page.waitForTimeout(2000);

  const report = { errors };
  report.start = await page.evaluate(() => ({
    progress: window.memariJourney.progress,
    station: window.memariJourney.station,
    cinema: document.documentElement.classList.contains('cinema'),
    world: window.memariWorld ? window.memariWorld.stats() : null
  }));

  // the site header lives outside the opening window by design: move into
  // the journey first, then use the real navigation
  await page.evaluate(() => { window.memariJourney.goTo(1); });
  await page.waitForTimeout(4000);
  report.headerVisible = await page.evaluate(() => getComputedStyle(document.querySelector('.site-header')).visibility);

  // click the real nav link to services
  await page.click('.desktop-nav a[href="#services"]');
  await page.waitForTimeout(5000);
  report.afterNavClick = await page.evaluate(() => ({
    progress: +window.memariJourney.progress.toFixed(3),
    station: window.memariJourney.station,
    hash: location.hash,
    scrollY: Math.round(window.scrollY)
  }));

  // keyboard: ArrowUp should step back one station
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(4500);
  report.afterArrowUp = await page.evaluate(() => ({
    progress: +window.memariJourney.progress.toFixed(3),
    station: window.memariJourney.station
  }));

  // End / Home
  await page.keyboard.press('End');
  await page.waitForTimeout(5000);
  report.afterEnd = await page.evaluate(() => ({
    progress: +window.memariJourney.progress.toFixed(3),
    station: window.memariJourney.station,
    contactVisible: getComputedStyle(document.querySelector('#contact')).visibility,
    contactOpacity: getComputedStyle(document.querySelector('#contact')).opacity
  }));
  await page.screenshot({ path: 'tools/shots/final-contact.jpg', type: 'jpeg', quality: 86 });

  await page.keyboard.press('Home');
  await page.waitForTimeout(5000);
  report.afterHome = await page.evaluate(() => ({
    progress: +window.memariJourney.progress.toFixed(3),
    station: window.memariJourney.station
  }));

  report.a11y = await page.evaluate(() => {
    const hiddenScenes = [...document.querySelectorAll('.scene')].filter((s) => s.getAttribute('aria-hidden') === 'true').length;
    const headings = [...document.querySelectorAll('main h1, main h2')].map((h) => h.textContent.trim().slice(0, 24));
    return {
      hiddenScenes,
      totalScenes: document.querySelectorAll('.scene').length,
      headings,
      title: document.title,
      mainLinks: document.querySelectorAll('main a[href]').length,
      canvasAria: document.querySelector('.world').getAttribute('aria-hidden'),
      inert: document.querySelectorAll('.scene[inert]').length
    };
  });

  // deep link
  const page2 = await ctx.newPage();
  await page2.goto('http://127.0.0.1:4174/#works', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page2.waitForSelector('.loader', { state: 'detached', timeout: 60000 }).catch(() => {});
  await page2.waitForTimeout(3500);
  report.deepLink = await page2.evaluate(() => ({
    station: window.memariJourney.station,
    progress: +window.memariJourney.progress.toFixed(3)
  }));
  await ctx.close();

  // ---------- reduced motion ----------
  const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page3 = await rm.newPage();
  const rmErrors = [];
  page3.on('pageerror', (e) => rmErrors.push(e.message));
  await page3.goto('http://127.0.0.1:4174/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page3.waitForTimeout(4000);
  report.reduced = await page3.evaluate(() => ({
    cinema: document.documentElement.classList.contains('cinema'),
    worldDisplay: getComputedStyle(document.querySelector('.world')).display,
    scrollHeight: document.documentElement.scrollHeight,
    firstSectionVisible: getComputedStyle(document.querySelector('.hero')).visibility,
    contactInFlow: Math.round(document.querySelector('#contact').getBoundingClientRect().top + window.scrollY)
  }));
  report.reduced.errors = rmErrors;
  await page3.screenshot({ path: 'tools/shots/final-reduced-top.jpg', type: 'jpeg', quality: 82 });
  await page3.evaluate(() => window.scrollTo(0, 1400));
  await page3.waitForTimeout(900);
  await page3.screenshot({ path: 'tools/shots/final-reduced-scroll.jpg', type: 'jpeg', quality: 82 });
  await rm.close();

  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})();
