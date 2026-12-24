/* ---------- app: router, tema, righello, incorporati ---------- */
const root=document.documentElement;
function effTheme(){ const t=root.getAttribute('data-theme'); if(t==='light'||t==='dark')return t; return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'; }
function syncFrame(f){ try{ f.contentWindow&&f.contentWindow.postMessage({albatrosTheme:effTheme()},'*'); }catch(_){} }
function syncFrames(){ $$('iframe').forEach(syncFrame); }
try{ const saved=localStorage.getItem('al-theme'); if(saved==='light'||saved==='dark')root.setAttribute('data-theme',saved); }catch(_){}
new MutationObserver(syncFrames).observe(root,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',syncFrames);
$('#theme-btn').addEventListener('click',()=>{
  const next=effTheme()==='dark'?'light':'dark'; root.setAttribute('data-theme',next);
  try{ localStorage.setItem('al-theme',next); }catch(_){}
  syncFrames();
});

/* menu */
const topEl=$('#top'), menuBtn=$('#menu-btn');
function menu(open){ topEl.classList.toggle('open',open); menuBtn.setAttribute('aria-expanded',String(open)); menuBtn.setAttribute('aria-label',open?'Chiudi il menu':'Apri il menu'); }
menuBtn.addEventListener('click',()=>menu(!topEl.classList.contains('open')));
addEventListener('keydown',e=>{ if(e.key==='Escape'&&topEl.classList.contains('open')){ menu(false); menuBtn.focus(); } });

/* righello da 19 m */
const rulerEl=$('#ruler'), rulerLab=$('#ruler-lab');
let rq=0;
function ruler(){
  rq=0; const max=document.documentElement.scrollHeight-innerHeight, p=max>0?clamp(scrollY/max,0,1):0;
  rulerEl.style.setProperty('--p',p.toFixed(4)); rulerLab.textContent=fmt(p*K.L,1)+' / 19 m';
}
addEventListener('scroll',()=>{ if(!rq)rq=requestAnimationFrame(ruler); },{passive:true});
addEventListener('resize',ruler);

/* incorporati */
function loadFrames(view){
  $$('iframe[data-src]',view).forEach(f=>{
    const emb=f.closest('.embed'), ph=$('.ph-load',emb); if(ph)ph.hidden=false;
    f.onload=()=>{ if(ph)ph.hidden=true; syncFrame(f); };
    f.src=f.dataset.src;
  });
}
function unloadFrames(view){
  $$('iframe[data-src]',view).forEach(f=>{ f.onload=null; f.src='about:blank'; });
  MODEL_READY=false;
}
addEventListener('message',e=>{
  const d=e.data; if(!d||typeof d!=='object')return;
  if(d.albatrosReady){ MODEL_READY=true; syncFrames(); flushModel(); }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-full]'); if(b){
    const el=document.getElementById(b.dataset.full); if(!el)return;
    const fail=()=>toast('Lo schermo intero non è disponibile qui.');
    if(document.fullscreenElement===el){ document.exitFullscreen&&document.exitFullscreen(); return; }
    const rqf=el.requestFullscreen||el.webkitRequestFullscreen; if(!rqf){ fail(); return; }
    try{ const p=rqf.call(el); if(p&&p.catch)p.catch(fail); }catch(_){ fail(); }
    return;
  }
  const a=e.target.closest('a[href^="#"]'); if(a){
    const name=a.getAttribute('href').slice(1);
    if(name===current){ scrollTo({top:0,behavior:RM?'auto':'smooth'}); }
    menu(false);
  }
});

/* router */
let current=null;
function show(name){
  if(current&&current!==name){ const old=$('.view[data-view="'+current+'"]'); if(old){ old.hidden=true; unloadFrames(old); if(HIDE[current])HIDE[current](); } }
  const v=$('.view[data-view="'+name+'"]'); if(!v)return;
  const first=current!==name; current=name;
  v.hidden=false; v.style.animation='none'; void v.offsetWidth; v.style.animation='';
  $$('[data-nav]').forEach(a=>a.setAttribute('aria-current',a.dataset.nav===name?'page':'false'));
  if(INIT[name]){ const f=INIT[name]; INIT[name]=null; Promise.resolve().then(f).catch(err=>console.error('INIT '+name,err)).then(()=>{ if(SHOW[name])SHOW[name](); }); }
  else if(SHOW[name]) SHOW[name]();
  loadFrames(v);
  if(first){ scrollTo({top:0,behavior:'instant'}); ruler(); }
  try{ $('#main').focus({preventScroll:true}); }catch(_){}
}
function route(){
  let name=(location.hash||'#home').slice(1).toLowerCase(); if(!ROUTES.includes(name))name='home';
  show(name);
}
addEventListener('hashchange',route);
(async function boot(){
  try{ MAN=await (await fetch('data/img_manifest.json')).json(); }catch(e){ console.warn('manifest',e); }
  route(); ruler();
})();
