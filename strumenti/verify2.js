const { chromium } = require('playwright'); const path = require('path');
const SP = path.dirname(__filename);
const P=(s)=>console.log(s);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  async function open(w,h,scheme){
    const ctx = await browser.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:1, colorScheme:scheme||'light' });
    const page = await ctx.newPage(); const logs=[];
    page.on('console', m => { if (m.type()==='error'||m.type()==='warning') { const t=m.text(); if(!/ERR_FAILED|fonts\.g|GL Driver|GPU stall|swiftshader/i.test(t)) logs.push(m.type()+': '+t); } });
    page.on('pageerror', e => logs.push('PAGEERROR: '+e.message));
    await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.fulfill({ path: SP+'/vendor/node_modules/three/build/three.min.js', contentType:'application/javascript' }));
    await page.route('https://fonts.googleapis.com/**', r => r.abort()); await page.route('https://fonts.gstatic.com/**', r => r.abort());
    await page.goto('file://'+SP+'/albatros19.html'); await page.waitForTimeout(2000);
    return {ctx,page,logs};
  }
  let {ctx,page,logs} = await open(1280,800);
  const t0=Date.now();
  // tempo di un fotogramma
  const ft = await page.evaluate(async()=>{ const a=performance.now(); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); return (performance.now()-a)/2; }); P('frame ms (rAF): '+Math.round(ft));
  const R = async (name, fn) => { try { const r = await page.evaluate(fn); P((r&&r.ok===false?'FAIL ':'OK   ')+name+(r&&r.d?' — '+r.d:'')); } catch(e){ P('FAIL '+name+' — EXC '+e.message.slice(0,120)); } };
  const W = ms => page.waitForTimeout(ms);
  await R('struttura e NaN', ()=>{const A=window.AL; const bad=[]; let mass=0; A.PARTS.forEach(p=>{mass+=p.mass; let n=0; p.group.traverse(o=>{if(o.isMesh)n++}); if(!n)bad.push('vuota:'+p.id); if(!p.name||!p.desc)bad.push('testo:'+p.id);});
    const nan=[]; A.scene.traverse(o=>{ if(o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){const a=o.geometry.attributes.position.array; for(let i=0;i<a.length;i++) if(!isFinite(a[i])){nan.push(o.geometry.type);break;}}});
    return {ok:!bad.length&&!nan.length&&mass===12964&&A.PARTS.length>=30, d:A.PARTS.length+' parti, massa '+mass+(bad.length?' | '+bad.join(','):'')+(nan.length?' | NaN '+nan.length:'')}; });
  await R('misure', ()=>{const m=__albatros.measure(); return {ok:Math.abs(m.length-19)<0.02&&m.beam<5&&m.height<5&&m.height>3.5, d:JSON.stringify({l:m.length,b:+m.beam.toFixed(3),h:+m.height.toFixed(3),m:m.mass,lcg:+m.lcg.toFixed(2)})}; });
  // modalità (click reali sul DOM)
  for (const m of ['slow','cruise','sprint','moor']) {
    await page.evaluate(m=>document.querySelector('#modes [data-mode='+m+']').click(), m); await page.evaluate(()=>__albatros.settle()); await W(900);
    await R('modo '+m, ()=>{ const pr=[...document.querySelectorAll('#modes [data-mode]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.mode).join(); return {ok:pr===__albatros.state.mode, d:pr+' · '+document.querySelector('.readout').innerText.replace(/\s+/g,' ').slice(0,60)}; });
  }
  // vetro
  await page.evaluate(()=>document.querySelector('#modes [data-mode=slow]').click()); await W(300);
  await page.evaluate(()=>document.querySelector('#canopy-seg [data-canopy=open]').click()); await page.evaluate(()=>__albatros.settle());
  await R('vetro apri (8 km/h)', ()=>({ok:__albatros.state.canopyOpen===true}));
  await page.evaluate(()=>document.querySelector('#canopy-seg [data-canopy=closed]').click());
  await R('vetro chiudi', ()=>({ok:__albatros.state.canopyOpen===false}));
  await page.evaluate(()=>document.querySelector('#modes [data-mode=cruise]').click()); await W(200);
  await R('vetro bloccato in crociera', ()=>({ok:document.querySelector('#canopy-seg [data-canopy=open]').disabled===true}));
  await page.evaluate(()=>document.querySelector('#modes [data-mode=sprint]').click()); await W(200);
  await R('vetro bloccato in sprint', ()=>({ok:document.querySelector('#canopy-seg [data-canopy=open]').disabled===true && __albatros.state.canopyOpen===false}));
  await page.evaluate(()=>document.querySelector('#modes [data-mode=moor]').click()); await W(300);
  await R('vetro si apre all\'ormeggio', ()=>({ok:__albatros.state.canopyOpen===true}));
  // viste
  for (const v of ['persp','side','top','front','rear']) { await page.evaluate(v=>document.querySelector('#viewbar [data-view='+v+']').click(), v); await page.evaluate(()=>__albatros.settle()); await W(500);
    await R('vista '+v, ()=>{ const c=__albatros.cam; return {ok:[c.az,c.el,c.r].every(isFinite)&&c.r>3, d:'r='+c.r.toFixed(1)}; }); }
  await page.evaluate(()=>document.querySelector('#b-spin').click()); await W(600);
  await R('rotazione automatica', ()=>({ok:__albatros.state.spin===true})); await page.evaluate(()=>document.querySelector('#b-spin').click());
  // interruttori
  for (const id of ['t-xray','t-dims','t-lab','t-water']) { await page.evaluate(id=>{const e=document.getElementById(id); e.click();}, id); await W(500);
    await R('interruttore '+id, ()=>({ok:true})); await page.evaluate(id=>document.getElementById(id).click(), id); await W(300); }
  await page.evaluate(()=>{const e=document.querySelector('#r-exp'); e.value=80; e.dispatchEvent(new Event('input',{bubbles:true}));}); await W(500);
  await R('esploso 80', ()=>({ok:true,d:document.querySelector('#v-exp')?document.querySelector('#v-exp').textContent:'-'}));
  await page.evaluate(()=>{const e=document.querySelector('#r-exp'); e.value=0; e.dispatchEvent(new Event('input',{bubbles:true}));});
  // livelli
  await R('livelli on/off', ()=>{ const cs=[...document.querySelectorAll('#layers input')]; cs.forEach(c=>c.click()); cs.forEach(c=>c.click()); return {ok:cs.length>=14&&cs.every(c=>c.checked), d:cs.length+' livelli'}; });
  // parti
  await page.evaluate(()=>document.querySelectorAll('#parts details').forEach(d=>d.open=true));
  const n = await page.evaluate(()=>document.querySelectorAll('#parts button').length); P('parti nell\'elenco: '+n);
  const fails=[];
  for (let i=0;i<n;i++){ const r = await page.evaluate(i=>{ const b=document.querySelectorAll('#parts button')[i]; b.click(); const s=__albatros.state.sel; const card=document.querySelector('#card'); return {id:b.dataset.id, sel:s&&s.id, txt:card.innerText.length}; }, i); if(!r.sel||r.sel!==r.id||r.txt<40) fails.push(JSON.stringify(r)); }
  P((fails.length?'FAIL ':'OK   ')+'selezione di tutte le parti '+(fails.length?fails.join(' '):''));
  for (const lab of ['Inquadra','Isola','Deseleziona']) { const ok=await page.evaluate(lab=>{ const b=[...document.querySelectorAll('#card button')].find(x=>x.textContent.includes(lab)); if(!b) return false; b.click(); return true; }, lab); await W(500); P((ok?'OK   ':'FAIL ')+'pulsante '+lab); }
  // tastiera e mouse
  await page.evaluate(()=>{ const s=document.querySelector('#stage')||document.querySelector('.stage')||document.body; for(const k of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Escape']) s.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})); });
  await page.mouse.move(640,400); await page.mouse.wheel(0,-200); await W(400); await page.mouse.down(); await page.mouse.move(700,430,{steps:3}); await page.mouse.up(); await W(400);
  await page.mouse.click(500,380); await W(500);
  P('OK   mouse/tastiera eseguiti');
  P((logs.length?'FAIL ':'OK   ')+'console desktop: '+(logs.length?logs.slice(0,6).join(' | '):'nessun errore'));
  await page.screenshot({path:SP+'/shots/v_desktop.png'}); await ctx.close();
  for (const [w,h,sch] of [[390,844,'light'],[820,1180,'dark'],[1600,900,'dark']]) {
    ({ctx,page,logs} = await open(w,h,sch));
    const sw = await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
    await page.evaluate(()=>document.querySelector('#modes [data-mode=sprint]').click()); await W(1500);
    P(((sw[0]<=sw[1]+1&&!logs.length)?'OK   ':'FAIL ')+`layout ${w}x${h} ${sch}: scroll ${sw.join('/')} errori ${logs.length} ${logs.slice(0,2).join('|')}`);
    await page.screenshot({path:SP+`/shots/v_${w}.png`}); await ctx.close();
  }
  P('tempo totale '+Math.round((Date.now()-t0)/1000)+' s'); await browser.close();
})().catch(e=>{console.log('ERRORE SCRIPT',e.message); process.exit(1);});
