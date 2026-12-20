const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let errors = [], reqs = [];
  page.on('pageerror', e => errors.push('PAGE '+String(e)));
  page.on('console', m => { if (m.type()==='error') errors.push('CON '+m.text()); });
  page.on('response', async r => { try { reqs.push({url:r.url().replace('http://127.0.0.1:4174/',''), bytes: (await r.body()).length, status:r.status()}); } catch(e){} });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  console.log('loadMs', Date.now()-t0);
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => {
    const imgs = [...document.images].map(im => ({src: im.getAttribute('src'), w: im.naturalWidth, cw: Math.round(im.getBoundingClientRect().width), ch: Math.round(im.getBoundingClientRect().height), hasWH: im.hasAttribute('width') && im.hasAttribute('height'), complete: im.complete}));
    return {
      title: document.title, h1: document.querySelectorAll('h1').length, h2: document.querySelectorAll('h2').length,
      lang: document.documentElement.lang, dir: document.documentElement.dir,
      desc: document.querySelector('meta[name=description]')?.content?.length,
      canonical: !!document.querySelector('link[rel=canonical]'), og: document.querySelectorAll('[property^=og]').length,
      jsonld: document.querySelectorAll('script[type="application/ld+json"]').length,
      robots: document.querySelector('meta[name=robots]')?.content || 'none',
      images: imgs,
      ariaCurrentBad: [...document.querySelectorAll('.rail-stop')].map(b=>b.getAttribute('aria-current')).join(','),
      mobileMenuHidden: document.querySelector('.mobile-menu')?.getAttribute('aria-hidden'),
      loaderPresent: !!document.querySelector('.loader'),
      formNote: document.querySelector('.form-note')?.textContent,
      formAction: document.querySelector('form')?.getAttribute('action'),
      links: [...document.querySelectorAll('a')].filter(a=>!a.getAttribute('href')||a.getAttribute('href')==='#').length,
      buttonsNoLabel: [...document.querySelectorAll('button')].filter(b=>!b.textContent.trim() && !b.getAttribute('aria-label')).length,
      focusableHidden: [...document.querySelectorAll('.scene[aria-hidden="true"] a, .scene[aria-hidden="true"] button')].length,
      inertCount: document.querySelectorAll('[inert]').length,
      scrollH: document.documentElement.scrollHeight,
    };
  });
  console.log(JSON.stringify(info, null, 1));
  console.log('TOTAL bytes', reqs.reduce((a,r)=>a+r.bytes,0), 'requests', reqs.length);
  reqs.sort((a,b)=>b.bytes-a.bytes).slice(0,15).forEach(r=>console.log('REQ', r.bytes, r.status, r.url));
  console.log('ERRORS', JSON.stringify(errors));
  await browser.close();
})().catch(e=>{console.error('FATAL',e); process.exit(1);});
