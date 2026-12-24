const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch(); const page=await (await browser.newContext({viewport:{width:1440,height:900}})).newPage();
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+__dirname+'/Albatros19-sito.html#progetto'); await page.waitForTimeout(1500);
  const info=await page.evaluate(()=>{ const i=document.querySelector('img[data-vfs="img/cockpit.webp"]'); const r=i.getBoundingClientRect(); return {srcLen:(i.getAttribute('src')||'').length, complete:i.complete, nw:i.naturalWidth, top:Math.round(r.top+scrollY), w:Math.round(r.width), vis:getComputedStyle(i).visibility+'/'+getComputedStyle(i).display, par:i.parentElement.className, sec:i.closest('section,figure')?.id||i.closest('figure')?.className}; });
  console.log(info);
  await page.evaluate(y=>scrollTo(0,y-300),info.top); await page.waitForTimeout(1200);
  console.log(await page.evaluate(()=>{ const i=document.querySelector('img[data-vfs="img/cockpit.webp"]'); return {complete:i.complete,nw:i.naturalWidth}; }));
  await browser.close();
})();
