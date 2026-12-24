const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename), ROOT=SP+'/site';
const MT={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.css':'text/css'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/test.html'; const f=ROOT+u; fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream'}); r.end(d); }); }).listen(8135);
(async()=>{
  const browser=await chromium.launch();
  const page=await (await browser.newContext({viewport:{width:1440,height:900}})).newPage();
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8135/#prestazioni'); await page.waitForTimeout(1200);
  const set=async(id,v)=>{ await page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v); await page.waitForTimeout(150); };
  const T=async(sel)=>(await page.locator(sel).first().innerText()).replace(/\s+/g,' ');
  await page.uncheck('input[type=checkbox]').catch(()=>{});
  const ck=await page.evaluate(()=>[...document.querySelectorAll('.view:not([hidden]) input[type=checkbox]')].map(i=>i.id+'='+i.checked));
  console.log('checkboxes',ck);
  for(const v of [8,55,205]){ await set('s-in',v); console.log('NO RESERVE v='+v, await T('#s-outs')); }
  await set('s-in',55);
  await page.evaluate(()=>{ const c=document.querySelector('.view:not([hidden]) input[type=checkbox]'); if(c){c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));} });
  await page.waitForTimeout(150); console.log('RESERVE 55', await T('#s-outs'));
  await browser.close(); srv.close();
})();
