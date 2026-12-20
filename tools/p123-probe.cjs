const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(12000);
  const dump = async (label) => {
    const data = await page.evaluate(() => {
      const out = [];
      const els = document.querySelectorAll('.scene .hero-bar,.scene .hero-index,.scene .hero-foot-copy p,.scene .hero-scroll,.scene .hero-spec,.scene .hero-caption-end,.scene .hero-title,.scene .section-kicker,.scene .eyebrow,.scene .body-copy,.scene .micro-note,.scene .intro-meta,.scene .statement-no,.scene .intro-statement p,.scene .intro-statement em,.scene .works-heading>p,.scene .project-info h3,.scene .project-info span,.scene .project-note,.scene .text-link,.display-heading,.journey-rail * ,.site-header,.desktop-nav a,.header-contact');
      els.forEach(el => {
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05) {
          out.push({ t:(el.textContent||'').trim().slice(0,42), cls:el.className.toString().slice(0,36), fs:cs.fontSize, fw:cs.fontWeight, col:cs.color, op:cs.opacity, y:Math.round(r.y), h:Math.round(r.height) });
        }
      });
      const land = [...document.querySelectorAll('.scene')].filter(s=>getComputedStyle(s).visibility==='visible').map(s=>({cls:s.className.split(' ').slice(0,2).join(' '), land:getComputedStyle(s).getPropertyValue('--land').trim(), op:getComputedStyle(s).opacity}));
      return {land, out:out.slice(0,80)};
    });
    console.log('\n==',label); console.log(JSON.stringify(data,null,1));
  };
  for (const n of [0,1,2]) {
    await page.evaluate((i) => { if (window.memariJourney) window.memariJourney.goTo(i); }, n);
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `shots/p123-${n}.jpg`, type: 'jpeg', quality: 82 });
    await dump('STATION '+n);
  }
  await browser.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
