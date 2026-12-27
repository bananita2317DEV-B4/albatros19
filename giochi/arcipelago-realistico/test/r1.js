const { chromium } = require('playwright');
const path=require('path');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1}); const page=await ctx.newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').split('\n').slice(0,3).join('|')));
  page.on('console',m=>{ if(m.type()==='error'||m.type()==='warning') errs.push(m.type()+' '+m.text().slice(0,300)); });
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+path.resolve(__dirname,'..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(12000);
  await page.screenshot({path:path.resolve(__dirname,'..','shots','r1_title.png')});
  console.log('errors', JSON.stringify(errs,null,1));
  await browser.close();
})();
