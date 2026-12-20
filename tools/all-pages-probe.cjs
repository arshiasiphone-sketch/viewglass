const { chromium } = require('playwright-core');
async function run(browser, w, h, label){
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => console.log('PAGEERROR', label, e.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(12000);
  const dumpFn = () => {
    const scenes=[...document.querySelectorAll('.scene')].filter(s=>getComputedStyle(s).visibility==='visible');
    const sc=scenes[0]; if(!sc) return {land:[],out:[]};
    const els=[...sc.querySelectorAll('*')];
    const out=[];
    for(const el of els){
      const txt=(el.childNodes.length && [...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim())) ? el.textContent.trim().replace(/\s+/g,' ').slice(0,50) : '';
      if(!txt) continue;
      const r=el.getBoundingClientRect(); const cs=getComputedStyle(el);
      if(r.width<2||r.height<2||cs.display==='none'||cs.visibility==='hidden') continue;
      const op=parseFloat(cs.opacity); if(op<0.05) continue;
      // effective opacity up through ancestors
      let eff=op, p=el.parentElement; while(p){ eff*=parseFloat(getComputedStyle(p).opacity||1); p=p.parentElement; }
      if(eff<0.2) continue;
      out.push({t:txt, cls:(el.className||'').toString().slice(0,40), fs:cs.fontSize, fw:cs.fontWeight, col:cs.color, eff:eff.toFixed(2), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height)});
    }
    return {scene:sc.className.split(' ').slice(0,2).join(' '), land:getComputedStyle(sc).getPropertyValue('--land').trim(), fit: sc.querySelector('.scene-inner')?getComputedStyle(sc.querySelector('.scene-inner')).getPropertyValue('--fit'):'' , out:out.slice(0,90)};
  };
  for(let n=0;n<8;n++){
    await page.evaluate((i)=>{ if(window.memariJourney) window.memariJourney.goTo(i); }, n);
    await page.waitForTimeout(9000);
    await page.screenshot({path:`shots/all-${label}-${n}.jpg`,type:'jpeg',quality:80});
    const d=await page.evaluate(dumpFn);
    console.log('\n==',label,'STATION',n,d.scene,'land',d.land);
    for(const o of d.out){ if(parseFloat(o.fs)<=16 || parseInt(o.fw)<500) console.log(JSON.stringify(o)); }
  }
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  await run(browser,1440,900,'desk');
  await run(browser,390,844,'phone');
  await browser.close(); console.log('DONE');
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
