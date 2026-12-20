const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] });
  // desktop: go to contact, submit empty + bad phone
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(15000);
  console.log('journey', await page.evaluate(()=>!!window.memariJourney), 'gsap', await page.evaluate(()=>!!window.gsap));
  await page.evaluate(()=>window.memariJourney.goTo(7)); await page.waitForTimeout(9000);
  let form = await page.evaluate(()=>{
    const f=document.querySelector('.inquiry-form'); f.scrollIntoView();
    const r={ inertActive: document.querySelectorAll('.scene[inert]').length, focusStation: document.querySelectorAll('.scene:not([inert])').length };
    return r;
  });
  console.log('contact station', JSON.stringify(form));
  await page.evaluate(()=>{ const f=document.querySelector('.inquiry-form'); f.querySelector('[name=name]').value=''; f.querySelector('[name=phone]').value='123'; f.requestSubmit(); });
  await page.waitForTimeout(600);
  console.log('empty submit error:', await page.evaluate(()=>document.querySelector('.form-error')?.textContent+' hidden='+document.querySelector('.form-error')?.hidden));
  await page.evaluate(()=>{ const f=document.querySelector('.inquiry-form'); f.querySelector('[name=name]').value='تست تست'; f.querySelector('[name=phone]').value='09123456789'; f.requestSubmit(); });
  await page.waitForTimeout(600);
  console.log('valid submit note:', await page.evaluate(()=>document.querySelector('.form-note')?.textContent));
  // tab through hidden station check: count focusable in inert scenes that are still tabbable via inert (should be 0 effective)
  let tabcheck = await page.evaluate(()=>{
    const inertScenes=[...document.querySelectorAll('.scene[inert]')];
    const focusable=inertScenes.flatMap(s=>[...s.querySelectorAll('a,button,input,select,textarea')]);
    // inert removes from tab order; verify inert attribute present
    return { inertScenes: inertScenes.length, focusableInsideInert: focusable.length };
  });
  console.log('inert check', JSON.stringify(tabcheck));
  await page.screenshot({path:'shots/prod-contact.jpg', type:'jpeg', quality:80});
  // phone
  const mp = await browser.newPage({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
  mp.on('pageerror',e=>errors.push('phone '+String(e)));
  await mp.goto('http://127.0.0.1:4174/', { waitUntil:'load', timeout:90000 }); await mp.waitForTimeout(15000);
  let hero = await mp.evaluate(()=>{ const c=document.querySelector('.hero-cta').getBoundingClientRect(); const s=document.querySelector('.hero-spec').getBoundingClientRect(); return {cta:[Math.round(c.x),Math.round(c.y),Math.round(c.width),Math.round(c.height)], gap: Math.round(s.top-c.bottom), heroSrc: document.querySelector('.hero-photo').currentSrc}; });
  console.log('phone hero', JSON.stringify(hero));
  await mp.screenshot({path:'shots/prod-phone-hero.jpg', type:'jpeg', quality:80});
  console.log('ERRORS', JSON.stringify(errors));
  console.log('DONE');
  await browser.close();
})().catch(e=>{console.error('FATAL',e); process.exit(1);});
