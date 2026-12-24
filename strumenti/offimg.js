const { chromium } = require('playwright'); const path=require('path');
(async()=>{
  const browser=await chromium.launch(); const page=await (await browser.newContext({viewport:{width:1440,height:900}})).newPage();
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+__dirname+'/Albatros19-sito.html#home'); await page.waitForTimeout(1500);
  const bad=[]; 
  for(const v of ['home','progetto','componenti','prestazioni','sostenibilita','video','info']){
    await page.evaluate(v=>{location.hash='#'+v},v); await page.waitForTimeout(700);
    await page.evaluate(async()=>{ for(let y=0;y<document.body.scrollHeight;y+=700){ scrollTo(0,y); await new Promise(r=>setTimeout(r,60)); } scrollTo(0,0); });
    await page.waitForTimeout(500);
    const b=await page.evaluate(()=>[...document.querySelectorAll('.view:not([hidden]) img')].filter(i=>!i.naturalWidth).map(i=>(i.dataset.vfs||i.src).slice(0,40)));
    bad.push(v+': '+(b.length?b.join(','):'ok'));
  }
  console.log(bad.join('\n')); await browser.close();
})();
