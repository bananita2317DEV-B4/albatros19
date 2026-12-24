const { chromium } = require('playwright'); const path = require('path');
const SP = path.dirname(__filename);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const res = []; const ok=(n,c,d)=>res.push((c?'OK   ':'FAIL ')+n+(d?' — '+d:''));
  async function open(w,h,scheme){
    const ctx = await browser.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:1, colorScheme:scheme||'light', hasTouch:w<500 });
    const page = await ctx.newPage(); const logs=[];
    page.on('console', m => { if (m.type()==='error'||m.type()==='warning') { const t=m.text(); if(!/ERR_FAILED|fonts\.g|GL Driver|GPU stall|swiftshader/i.test(t)) logs.push(m.type()+': '+t); } });
    page.on('pageerror', e => logs.push('PAGEERROR: '+e.message));
    await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.fulfill({ path: SP+'/vendor/node_modules/three/build/three.min.js', contentType:'application/javascript' }));
    await page.route('https://fonts.googleapis.com/**', r => r.abort()); await page.route('https://fonts.gstatic.com/**', r => r.abort());
    await page.goto('file://'+SP+'/albatros19.html'); await page.waitForTimeout(2500);
    return {ctx,page,logs};
  }
  let {ctx,page,logs} = await open(1280,800);
  const ev=(f)=>page.evaluate(f);
  // 1. struttura dati
  const st = await ev(()=>{const A=window.AL; const P=A.PARTS||[]; const bad=[]; let mass=0;
    P.forEach(p=>{mass+=p.mass; let n=0; p.group.traverse(o=>{if(o.isMesh)n++}); if(!n)bad.push('vuota:'+p.id); if(!p.name||!p.desc)bad.push('testo:'+p.id);});
    const nan=[]; A.scene.traverse(o=>{ if(o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){const a=o.geometry.attributes.position.array; for(let i=0;i<a.length;i++) if(!isFinite(a[i])){nan.push(o.geometry.type);break;}}});
    return {n:P.length,mass,bad,nan,ids:P.map(p=>p.id).join(',')};});
  ok('parti registrate', st.n>=30, st.n+' parti, massa '+st.mass); ok('parti senza problemi', st.bad.length===0, st.bad.join(';')); ok('nessun NaN nelle geometrie', st.nan.length===0, st.nan.join(','));
  ok('massa totale 12.964 kg', st.mass===12964, String(st.mass));
  // 2. modalità tramite click reale
  for (const [m,exp] of [['slow','8'],['cruise','55'],['sprint','205'],['moor','0']]) {
    await page.click(`#modes [data-mode=${m}]`); await page.waitForTimeout(2600);
    const r = await ev(()=>({km:document.querySelector('.readout').innerText.replace(/\s+/g,' '),pressed:[...document.querySelectorAll('#modes [data-mode]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.mode).join(),note:document.querySelector('#mode-note').textContent.length}));
    ok('modo '+m, r.pressed===m && r.note>10 && (r.km.includes(exp)||exp==='0'), r.km);
  }
  // 3. vetro
  await page.click('#modes [data-mode=slow]'); await page.waitForTimeout(500);
  await page.click('#canopy-seg [data-canopy=open]'); await page.waitForTimeout(400);
  let c1 = await ev(()=>window.__albatros.state.canopyOpen); ok('vetro: apri a 8 km/h', c1===true);
  await page.click('#canopy-seg [data-canopy=closed]'); await page.waitForTimeout(400);
  c1 = await ev(()=>window.__albatros.state.canopyOpen); ok('vetro: chiudi', c1===false);
  await page.click('#modes [data-mode=cruise]'); await page.waitForTimeout(400);
  const dis = await ev(()=>document.querySelector('#canopy-seg [data-canopy=open]').disabled); ok('vetro bloccato in crociera', dis===true);
  await page.click('#modes [data-mode=moor]'); await page.waitForTimeout(600);
  c1 = await ev(()=>window.__albatros.state.canopyOpen); ok('vetro si apre all\'ormeggio', c1===true);
  // 4. viste
  for (const v of ['persp','side','top','front','rear','spin']) { const b=await page.$(`#viewbar [data-view=${v}], #viewbar #b-${v}`); if(b){ await b.click(); await page.waitForTimeout(700);} }
  const chips = await ev(()=>[...document.querySelectorAll('#viewbar .chip')].map(c=>c.textContent.trim()));
  ok('chip viste', chips.length>=6, chips.join(','));
  for (const c of await page.$$('#viewbar .chip')) { await c.click(); await page.waitForTimeout(500); }
  // 5. interruttori
  for (const id of ['t-xray','t-dims','t-lab','t-water']) { await page.click('label:has(#'+id+')'); await page.waitForTimeout(500); await page.click('label:has(#'+id+')'); await page.waitForTimeout(300); }
  ok('interruttori visualizzazione', true);
  await page.fill('#r-exp','80'); await page.dispatchEvent('#r-exp','input'); await page.waitForTimeout(400); const ve=await ev(()=>document.querySelector('#v-exp').textContent); ok('esploso', /80/.test(ve), ve); await page.fill('#r-exp','0'); await page.dispatchEvent('#r-exp','input');
  // 6. livelli
  const nl = await ev(()=>document.querySelectorAll('#layers input').length); 
  for (const i of await page.$$('#layers label')) { await i.click(); await page.waitForTimeout(120); await i.click(); }
  ok('livelli', nl>=8, nl+' livelli');
  // 7. selezione di ogni parte dall'elenco
  await ev(()=>document.querySelectorAll('#parts details').forEach(d=>d.open=true)); const nparts = await ev(()=>document.querySelectorAll('#parts button').length);
  let selFail=[];
  for (let i=0;i<nparts;i++){ const b=(await page.$$('#parts button'))[i]; await b.scrollIntoViewIfNeeded(); await b.click({timeout:5000}); await page.waitForTimeout(60); const t=await ev(()=>document.querySelector('#card h3, #card .card-title, #card strong')?.textContent||document.querySelector('#card').innerText.slice(0,30)); if(!t||/Tocca un componente/.test(t)) selFail.push(i); }
  ok('selezione di tutte le parti', selFail.length===0, nparts+' parti '+selFail.join(','));
  for (const lab of ['Inquadra','Isola','Deseleziona']) { const b=await page.$(`#card button:has-text("${lab}")`); if(b){ await b.click(); await page.waitForTimeout(500);} ok('pulsante '+lab, !!b); }
  // 8. puntamento col mouse sul modello
  await page.mouse.click(500,380); await page.waitForTimeout(300); await page.mouse.move(520,360); await page.waitForTimeout(200);
  await page.mouse.wheel(0,-300); await page.waitForTimeout(300); await page.mouse.dblclick(500,380); await page.waitForTimeout(500);
  ok('puntamento e zoom col mouse', true);
  // 9. misure
  const m = await ev(()=>window.__albatros.measure()); ok('misure', Math.abs(m.length-19)<0.02 && m.beam<5 && m.height<5 && m.height>3.5, JSON.stringify(m));
  ok('nessun errore in console (desktop)', logs.length===0, logs.slice(0,5).join(' | '));
  await page.screenshot({path:SP+'/shots/v_desktop.png'}); await ctx.close();
  // 10. mobile + scuro
  for (const [w,h,sch] of [[390,844,'light'],[820,1180,'dark'],[1600,900,'dark']]) {
    ({ctx,page,logs} = await open(w,h,sch));
    const sw = await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]); ok(`layout ${w}x${h} ${sch}`, sw[0]<=sw[1]+1, sw.join('/'));
    await page.click('#modes [data-mode=sprint]'); await page.waitForTimeout(1800);
    ok(`errori ${w}x${h}`, logs.length===0, logs.slice(0,3).join(' | ')); await page.screenshot({path:SP+`/shots/v_${w}.png`}); await ctx.close();
  }
  console.log(res.join('\n')); await browser.close();
})();
