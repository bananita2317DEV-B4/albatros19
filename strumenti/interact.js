const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename), ROOT=SP+'/site';
const MT={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.css':'text/css'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/test.html'; const f=ROOT+u; fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream'}); r.end(d); }); }).listen(8134);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  const T=async(sel)=>(await page.locator(sel).first().innerText()).replace(/\s+/g,' ');
  await page.goto('http://localhost:8134/#prestazioni'); await page.waitForTimeout(1200);
  console.log('PRESTAZIONI outs:', (await page.locator('#s-outs').innerText().catch(()=>'n/a')).replace(/\s+/g,' '));
  // set slider to 8 and 205
  const ids=await page.evaluate(()=>[...document.querySelectorAll('.view:not([hidden]) input[type=range]')].map(i=>i.id+':'+i.min+'-'+i.max+'='+i.value));
  console.log('ranges',ids.join(' | '));
  const sl=page.locator('#s-v'); 
  for(const v of [8,55,205]){ await sl.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v); await page.waitForTimeout(150); console.log('v='+v, (await T('#s-outs'))); }
  // components
  await page.evaluate(()=>{location.hash='#componenti'}); await page.waitForTimeout(1200);
  await page.fill('#p-q','batteria'); await page.waitForTimeout(300);
  console.log('search batteria rows:', await page.locator('#p-list > *').count());
  await page.fill('#p-q','');
  await page.click('#p-sort button[data-s="m"]').catch(e=>console.log('sort btn err',e.message.slice(0,80)));
  await page.waitForTimeout(200);
  console.log('first row after sort mass:', (await T('#p-list > *')).slice(0,60));
  await page.locator('#p-list > *').nth(3).click(); await page.waitForTimeout(300);
  console.log('detail:', (await T('#p-detail')).slice(0,100));
  await page.click('#p-detail button:has-text("modello 3D")').catch(e=>console.log('3d btn err',e.message.slice(0,80)));
  await page.waitForTimeout(6000);
  console.log('hash after:', await page.evaluate(()=>location.hash));
  // quick control
  const chips=await page.locator('.view:not([hidden]) iframe').count(); console.log('iframes visible view:',chips);
  // theme toggle
  await page.click('#theme-btn'); await page.waitForTimeout(200);
  console.log('theme attr:', await page.evaluate(()=>document.documentElement.dataset.theme));
  console.log('ERRORS',errs.length, errs.join(' | ').slice(0,400));
  await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
