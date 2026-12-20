const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(15000);
  const has = await page.evaluate(() => !!window.memariJourney);
  console.log('journey', has);
  if (!has) { console.log('ERRORS', errors); await browser.close(); return; }
  await page.evaluate(() => window.memariJourney.goTo(2));
  await page.waitForTimeout(9000);
  let vals = await page.evaluate(() => {
    const el = document.querySelector('.works.scene') || document.querySelectorAll('.scene')[2];
    const cs = getComputedStyle(el);
    const after = getComputedStyle(el, '::after');
    const pane = el.querySelector('.glass-pane');
    const sheen = el.querySelector('.glass-sheen');
    const inner = el.querySelector('.scene-inner');
    return {
      scene: el.className,
      land: cs.getPropertyValue('--land').trim(),
      stagger: el.classList.contains('stagger-on'),
      afterOpacity: after.opacity,
      afterClip: after.clipPath,
      paneOpacity: pane ? getComputedStyle(pane).opacity : 'none',
      paneClip: pane ? getComputedStyle(pane).clipPath : 'none',
      paneBg: pane ? getComputedStyle(pane).backgroundColor : 'none',
      paneBorder: pane ? getComputedStyle(pane).borderTopWidth + ' ' + getComputedStyle(pane).borderTopColor : 'none',
      paneDisplay: pane ? getComputedStyle(pane).display : 'none',
      sheenOpacity: sheen ? getComputedStyle(sheen).opacity : 'none',
      sheenTransform: sheen ? getComputedStyle(sheen).transform : 'none',
      innerTransform: inner ? getComputedStyle(inner).transform : 'none',
    };
  });
  console.log('AT-STATION', JSON.stringify(vals, null, 2));
  await page.screenshot({ path: 'shots/glass-station.jpg', type: 'jpeg', quality: 80 });

  // Mid-scroll: go to station 3 then back halfway? Use goTo 2 then scroll a bit via evaluate scrollY
  // Journey uses scroll progress; set scroll to between stations 2 and 3
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = max * (2.5/7);
    window.scrollTo(0, target);
  });
  await page.waitForTimeout(3500);
  vals = await page.evaluate(() => {
    const els = [...document.querySelectorAll('.scene')];
    return els.slice(1,4).map(el => {
      const cs = getComputedStyle(el);
      const pane = el.querySelector('.glass-pane');
      const after = getComputedStyle(el, '::after');
      return {
        idx: el.dataset.scene, land: cs.getPropertyValue('--land').trim(),
        afterOp: after.opacity, afterClip: after.clipPath,
        paneOp: pane ? getComputedStyle(pane).opacity : 'none',
        paneClip: pane ? getComputedStyle(pane).clipPath : 'none',
        vis: cs.visibility, op: cs.opacity
      };
    });
  });
  console.log('MID-SCROLL', JSON.stringify(vals, null, 2));
  await page.screenshot({ path: 'shots/glass-mid.jpg', type: 'jpeg', quality: 80 });

  // Back to station to check reverse / sheen rest state
  await page.evaluate(() => window.memariJourney.goTo(2));
  await page.waitForTimeout(6000);
  vals = await page.evaluate(() => {
    const el = document.querySelectorAll('.scene')[2];
    const sheen = el.querySelector('.glass-sheen');
    const first = el.querySelector('[data-anim]');
    return {
      land: getComputedStyle(el).getPropertyValue('--land').trim(),
      sheenOp: sheen ? getComputedStyle(sheen).opacity : 'none',
      sheenTransform: sheen ? getComputedStyle(sheen).transform : 'none',
      firstAnimDelay: first ? getComputedStyle(first).transitionDelay : 'none',
      firstAnimOp: first ? getComputedStyle(first).opacity : 'none',
    };
  });
  console.log('BACK-AT-STATION', JSON.stringify(vals, null, 2));

  // Dark station check
  await page.evaluate(() => window.memariJourney.goTo(4));
  await page.waitForTimeout(9000);
  vals = await page.evaluate(() => {
    const el = document.querySelectorAll('.scene')[4];
    const pane = el.querySelector('.glass-pane');
    return {
      theme: el.dataset.theme,
      land: getComputedStyle(el).getPropertyValue('--land').trim(),
      afterClip: getComputedStyle(el,'::after').clipPath,
      paneOp: pane ? getComputedStyle(pane).opacity : 'none',
      paneBg: pane ? getComputedStyle(pane).backgroundColor : 'none',
    };
  });
  console.log('DARK-STATION', JSON.stringify(vals, null, 2));
  await page.screenshot({ path: 'shots/glass-dark.jpg', type: 'jpeg', quality: 80 });

  console.log('PAGEERRORS', errors.slice(0,5));
  await browser.close();
  console.log('DONE');
})().catch(e => { console.error(e); process.exit(1); });
