const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  let errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(15000);
  const has = await page.evaluate(() => !!window.memariJourney);
  console.log('phone journey', has, 'cinema', await page.evaluate(() => document.documentElement.classList.contains('cinema')));
  if (!has) { console.log('ERRORS', errors); await browser.close(); return; }
  // CTA at hero
  let hero = await page.evaluate(() => {
    const cta = document.querySelector('.hero-cta');
    const copy = cta.closest('.hero-foot-copy');
    const foot = document.querySelector('.hero-foot');
    const spec = document.querySelector('.hero-spec');
    const r = cta.getBoundingClientRect(), fr = foot.getBoundingClientRect();
    return { ctaRect:[r.x,r.y,r.width,r.height].map(v=>Math.round(v)), footRect:[fr.x,fr.y,fr.width,fr.height].map(v=>Math.round(v)),
      copyDir: getComputedStyle(copy).direction, footDir: getComputedStyle(foot).direction,
      footDisplay: getComputedStyle(foot).display, footFlexDir: getComputedStyle(foot).flexDirection,
      ctaFs: getComputedStyle(cta).fontSize, ctaPad: getComputedStyle(cta).padding,
      gapCopySpec: Math.round(spec.getBoundingClientRect().top - r.bottom),
      stageW: innerWidth, stageH: innerHeight };
  });
  console.log('HERO CTA phone', JSON.stringify(hero));
  await page.screenshot({ path: 'shots/phone-hero-before.jpg', type: 'jpeg', quality: 80 });
  // Works station: glass values
  await page.evaluate(() => window.memariJourney.goTo(2));
  await page.waitForTimeout(9000);
  let vals = await page.evaluate(() => {
    const el = document.querySelector('.works.scene');
    const cs = getComputedStyle(el);
    const after = getComputedStyle(el, '::after');
    const pane = el.querySelector('.glass-pane'), sheen = el.querySelector('.glass-sheen'), inner = el.querySelector('.scene-inner');
    return { land: cs.getPropertyValue('--land').trim(), stagger: el.classList.contains('stagger-on'),
      afterOpacity: after.opacity, afterClip: after.clipPath,
      paneOpacity: pane ? getComputedStyle(pane).opacity : 'none',
      paneClip: pane ? getComputedStyle(pane).clipPath : 'none',
      paneBg: pane ? getComputedStyle(pane).backgroundColor : 'none',
      paneBorder: pane ? getComputedStyle(pane).borderTopWidth + ' ' + getComputedStyle(pane).borderTopColor : 'none',
      paneBlur: pane ? (getComputedStyle(pane).backdropFilter || getComputedStyle(pane).webkitBackdropFilter) : 'none',
      paneDisplay: pane ? getComputedStyle(pane).display : 'none',
      sheenTransform: sheen ? getComputedStyle(sheen).transform : 'none',
      innerTransform: inner ? getComputedStyle(inner).transform : 'none' };
  });
  console.log('AT-STATION phone', JSON.stringify(vals));
  await page.screenshot({ path: 'shots/phone-glass-station.jpg', type: 'jpeg', quality: 80 });
  // mid-scroll
  await page.evaluate(() => { const m = document.documentElement.scrollHeight - innerHeight; scrollTo(0, m * 2.5 / 7); });
  await page.waitForTimeout(3500);
  let mid = await page.evaluate(() => [2,3].map(i => {
    const el = document.querySelectorAll('.scene')[i]; const cs = getComputedStyle(el);
    const pane = el.querySelector('.glass-pane');
    return { i, land: cs.getPropertyValue('--land').trim(), paneOp: pane ? getComputedStyle(pane).opacity : 'none',
      paneClip: pane ? getComputedStyle(pane).clipPath : 'none' };
  }));
  console.log('MID phone', JSON.stringify(mid));
  await page.screenshot({ path: 'shots/phone-glass-mid.jpg', type: 'jpeg', quality: 80 });
  console.log('PAGEERRORS', JSON.stringify(errors));
  console.log('DONE');
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
