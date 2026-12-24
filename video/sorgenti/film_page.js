// codice eseguito nella pagina del modello: regia delle scene
(function(){
const A=window.__albatros, AL=window.AL, cam=A.cam; const $=s=>document.querySelector(s);
const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), L=(a,b,t)=>a+(b-a)*t, sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
// interpolazione Catmull-Rom su chiavi [t,v]
function kf(t,k){ if(t<=k[0][0])return k[0][1]; const n=k.length; if(t>=k[n-1][0])return k[n-1][1];
  let i=0; while(t>k[i+1][0])i++; const p0=k[Math.max(i-1,0)],p1=k[i],p2=k[i+1],p3=k[Math.min(i+2,n-1)];
  const u=(t-p1[0])/(p2[0]-p1[0]); const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*(p2[0]-p1[0]), m2=(p3[1]-p1[1])/(p3[0]-p1[0])*(p2[0]-p1[0]);
  const u2=u*u,u3=u2*u; return (2*u3-3*u2+1)*p1[1]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*p2[1]+(u3-u2)*m2; }
const css=document.createElement('style'); css.textContent=`
.app{grid-template-columns:minmax(0,1fr)!important} .panel,.hud-top,.viewbar,.readout,.tip,#labels:empty{display:none!important}
html,body{overflow:hidden!important;background:#0b1217!important}
.stage{background:linear-gradient(#0b151c 0%,#21404d 20%,#4f8c9c 38%,#6fadbb 52%,#7bb8c5 100%)!important}
#ov{position:fixed;inset:0;pointer-events:none;font-family:Inter,'Helvetica Neue',Arial,sans-serif;color:#f1f4f5;z-index:50}
#ov .scrim{position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(to top,rgba(4,9,13,.72),rgba(4,9,13,0))}
#ov .top{position:absolute;left:0;right:0;top:0;height:18%;background:linear-gradient(to bottom,rgba(4,9,13,.45),rgba(4,9,13,0))}
#ov .brand{position:absolute;left:64px;top:40px;font-weight:600;font-size:15px;letter-spacing:.32em;text-transform:uppercase;color:#e9eef0;display:flex;gap:12px;align-items:center}
#ov .brand i{width:10px;height:10px;background:#d9a05b;display:block}
#ov .cap{position:absolute;left:64px;bottom:76px;max-width:760px}
#ov .cap .k{font-size:15px;letter-spacing:.28em;text-transform:uppercase;color:#d9a05b;font-weight:600;margin-bottom:12px}
#ov .cap .h{font-size:46px;line-height:1.08;font-weight:600;letter-spacing:-.02em;text-wrap:balance}
#ov .cap .s{font-size:21px;line-height:1.4;margin-top:14px;color:#c4ced3;max-width:640px;font-weight:400}
#ov .ttl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:84px;text-align:center;gap:18px}
#ov .ttl .big{font-size:112px;font-weight:600;letter-spacing:.12em;text-indent:.12em;line-height:1}
#ov .ttl .sub{font-size:24px;letter-spacing:.04em;color:#d6dde0}
#ov .ttl .rule{width:72px;height:3px;background:#d9a05b}
#ov .hud{position:absolute;right:64px;bottom:72px;text-align:right}
#ov .hud .v{font-size:132px;line-height:.9;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
#ov .hud .u{font-size:26px;color:#c4ced3;margin-left:10px;font-weight:500;letter-spacing:.02em}
#ov .hud .m{display:inline-block;margin-top:16px;padding:8px 16px;border:1.5px solid #d9a05b;color:#f4d6aa;font-size:16px;letter-spacing:.2em;font-weight:600;border-radius:4px}
#ov .hud .p{margin-top:12px;font-size:19px;color:#c4ced3;font-variant-numeric:tabular-nums}
#ov .spec{position:absolute;right:64px;bottom:76px;display:grid;grid-template-columns:repeat(3,200px);gap:14px}
#ov .spec div{background:rgba(8,15,20,.62);border:1px solid rgba(255,255,255,.14);padding:16px 18px;border-radius:6px;backdrop-filter:blur(6px)}
#ov .spec b{display:block;font-size:34px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
#ov .spec span{display:block;margin-top:4px;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:#9fb0b7}
#ov .black{position:absolute;inset:0;background:#05090c;opacity:0}
`; document.head.appendChild(css);
const ov=document.createElement('div'); ov.id='ov'; ov.innerHTML='<div class="top"></div><div class="scrim"></div><div class="brand"><i></i>Albatros 19</div><div class="cap" style="opacity:0"><div class="k"></div><div class="h"></div><div class="s"></div></div><div class="ttl" style="opacity:0"><div class="big"></div><div class="rule"></div><div class="sub"></div></div><div class="hud" style="opacity:0"><div><span class="v">0</span><span class="u">km/h</span></div><div class="m"></div><div class="p"></div></div><div class="spec" style="opacity:0"></div><div class="black"></div>';
document.body.appendChild(ov);
const e={cap:ov.querySelector('.cap'),ttl:ov.querySelector('.ttl'),hud:ov.querySelector('.hud'),spec:ov.querySelector('.spec'),black:ov.querySelector('.black'),brand:ov.querySelector('.brand'),scrim:ov.querySelector('.scrim')};
const ALL=['scafi','ponte','guscio','solare','cockpit','interni','acqua','propulsione','pod','celle','idrogeno','batterie','impianti','dotazioni'];
function reset(mode){ AL.camera.clearViewOffset(); A.select(null); A.setXray(false); A.setExplode(0); ALL.forEach(k=>A.layer(k,true)); A.setWater(true); if($('#t-lab').checked)$('#t-lab').click(); if($('#t-dims').checked)$('#t-dims').click(); A.setMode(mode||'moor'); A.settle(); }
const MODE_LABEL={moor:'ORMEGGIO',slow:'BASSA VELOCITÀ',cruise:'CROCIERA VELOCE',sprint:'SPRINT'};
const T0=(0.5), T1=0.55;
const S={};
// ---------- scene ----------
S.title={dur:5,init(){reset('cruise');},
  cam(t){ return {az:L(0.55,1.15,sm(t/5)),el:L(0.26,0.2,t/5),r:L(30,23.5,sm(t/5)),t:[9.5,-3.0,0]}; },
  caps:[], title:{big:'ALBATROS 19',sub:'Catamarano a idrogeno · zero emissioni · 205 km/h',t0:0.4,t1:5.0}, brand:false};
S.esterno={dur:11,init(){reset('cruise');},
  cam(t){ return {az:kf(t,[[0,0.45],[3,1.35],[6.5,2.9],[9,4.25],[11,5.0]]),el:kf(t,[[0,0.2],[4,0.33],[8,0.22],[11,0.3]]),r:kf(t,[[0,27],[5,23.5],[11,27]]),t:[9.5,1.6,0]}; },
  caps:[{t0:0.5,t1:5.2,k:'Esterno',h:'19 m di lunghezza, 4,85 m di larghezza',s:'Altezza 3,7 m a riposo. Massa a pieno carico 13 tonnellate, con tre persone a bordo.'},
        {t0:5.8,t1:10.6,k:'Carena',h:'Scafi stretti, ponte-ala e guscio in carbonio',s:'Una forma pensata per scivolare sull\'acqua: poca resistenza, molta stabilità.'}]};
S.scafi={dur:8,init(){reset('cruise');},
  cam(t){ return {az:kf(t,[[0,0.5],[4,-0.35],[8,-1.2]]),el:kf(t,[[0,0.2],[8,0.16]]),r:kf(t,[[0,17],[4,13],[8,16]]),t:[kf(t,[[0,12],[8,9.5]]),0.9,0]}; },
  caps:[{t0:0.5,t1:7.4,k:'Ponte-ala',h:'Un\'ala tra i due scafi',s:'In sprint porta il 39% del peso: la barca si alleggerisce e la resistenza scende.'}]};
S.solare={dur:6,init(){reset('moor'); A.setCanopy(false); A.settle(); },
  cam(t){ return {az:L(1.3,2.5,sm(t/6)),el:L(0.8,1.15,sm(t/6)),r:L(15,12.5,t/6),t:[8.6,3.2,0]}; },
  caps:[{t0:0.4,t1:5.6,k:'Energia solare',h:'30,7 m² di pannelli sul tetto',s:'Ricaricano le batterie all\'ormeggio e aiutano in crociera.'}]};
S.cockpit={dur:11,init(){reset('moor'); A.setCanopy(false); A.settle(); },
  ev:[{t:1.4,fn:()=>A.setCanopy(true)}],
  cam(t){ return {az:kf(t,[[0,0.55],[4,1.3],[7,2.6],[9,3.0],[11,3.25]]),el:kf(t,[[0,0.28],[4,0.4],[7,0.5],[11,0.46]]),r:kf(t,[[0,12],[4,8],[7,6.4],[11,5.6]]),t:[kf(t,[[0,14.5],[7,15.2],[11,15.6]]),kf(t,[[0,2.6],[11,2.9]]),0]}; },
  caps:[{t0:0.5,t1:5.2,k:'Cockpit',h:'Tre posti, vetro apribile',s:'Si alza sotto i 40 km/h. Sopra, un fermo meccanico lo tiene chiuso.'},
        {t0:5.8,t1:10.6,k:'Plancia',h:'Comandi a 180°, sotto la linea dello sguardo',s:'Cloche, due manette, selettore di modo, joystick per le manovre.'}]};
S.interni={dur:12,init(){reset('moor'); A.layer('guscio',false); A.layer('solare',false); A.setCanopy(false); A.settle(); },
  cam(t){ return {az:kf(t,[[0,0.7],[4,1.6],[8,2.3],[12,1.4]]),el:kf(t,[[0,0.95],[5,0.7],[9,0.5],[12,0.8]]),r:kf(t,[[0,17],[6,12.5],[12,15]]),t:[kf(t,[[0,10],[6,8.6],[12,9]]),2.1,0]}; },
  caps:[{t0:0.5,t1:5.8,k:'Unità abitativa',h:'Cucina, letto e bagno in 5,4 metri',s:'Tutto il necessario per una traversata lunga: lounge, cabina, bagno completo.'},
        {t0:6.4,t1:11.6,k:'Acqua',h:'Depurazione e serbatoi nel ponte-ala',s:'Dissalatore a osmosi inversa, filtri, lampada UV: acqua potabile dal mare.'}]};
S.sistemi={dur:11,init(){reset('moor'); A.setCanopy(false); A.settle(); A.setXray(true); },
  ex(t){ return kf(t,[[0,0],[1.2,0],[4.6,1],[8,1],[10.6,0.25],[11,0.2]]); },
  cam(t){ return {az:kf(t,[[0,0.7],[5,1.7],[11,2.9]]),el:kf(t,[[0,0.4],[6,0.5],[11,0.45]]),r:kf(t,[[0,23],[5,31],[11,29]]),t:[9.5,1.8,0]}; },
  caps:[{t0:0.5,t1:5.6,k:'Sotto la pelle',h:'Celle a combustibile, idrogeno e batterie',s:'Nessuna combustione, nessuna CO₂: l\'unico scarico è vapore acqueo.'},
        {t0:6.2,t1:10.6,k:'Propulsione',h:'Due motori elettrici e due pod orientabili',s:'I pod girano a 360° per le manovre lente in porto.'}]};
S.modi={dur:19,init(){reset('moor'); A.setCanopy(false); A.settle(); },
  ev:[{t:0.3,fn:()=>A.setCanopy(false)},{t:2.8,fn:()=>A.setMode('slow')},{t:6.4,fn:()=>A.setMode('cruise')},{t:10.8,fn:()=>A.setMode('sprint')}],
  cam(t){ return {az:kf(t,[[0,0.75],[3,0.9],[6.5,1.6],[11,0.8],[15,0.3],[19,-0.25]]),el:kf(t,[[0,0.22],[7,0.14],[11,0.1],[19,0.08]]),r:kf(t,[[0,27],[7,21],[11,20],[19,14]]),t:[9.5,1.5,0]}; },
  caps:[{t0:0.4,t1:2.6,k:'Ormeggio',h:'Ferma, i pannelli ricaricano',s:''},
        {t0:3.0,t1:6.2,k:'Bassa velocità · 8 km/h',h:'Pod a 360°: la barca gira su sé stessa',s:'Facile da manovrare in porto, anche di lato.'},
        {t0:6.7,t1:10.6,k:'Crociera · 55 km/h',h:'Solo celle a combustibile: 181 km',s:'Pod e albero radar si ritraggono, la barca si alza dall\'acqua.'},
        {t0:11.1,t1:18.6,k:'Sprint · 205 km/h',h:'1.853 kW, 59 km di autonomia',s:'Il ponte-ala porta il 39% del peso, gli interceptor scendono, i flap lavorano.'}],
  hud:true};
S.scheda={dur:7,init(){reset('cruise'); AL.camera.setViewOffset(1280,720,330,0,1280,720);},
  cam(t){ return {az:L(2.0,2.7,sm(t/7)),el:0.27,r:L(30,28,t/7),t:[9.5,1.5,0]}; },
  caps:[], spec:[['19,0 m','Lunghezza'],['4,85 m','Larghezza'],['3,7 m','Altezza'],['205 km/h','Velocità max'],['181 km','Autonomia'],['30,7 m²','Tetto solare'],['3','Posti'],['13 t','Massa'],['0','Emissioni CO₂']]};
S.finale={dur:4.5,init(){reset('cruise');},
  cam(t){ return {az:L(0.9,1.25,sm(t/4.5)),el:0.2,r:L(27,31,sm(t/4.5)),t:[9.5,-3.0,0]}; },
  caps:[], title:{big:'ALBATROS 19',sub:'Zero emissioni. 205 km/h.',t0:0.3,t1:4.5}, brand:false, endFade:1.2};
// ---------- regia ----------
let cur=null, fired=0, W=1/30;
function alpha(t,t0,t1,fi,fo){ return clamp(Math.min((t-t0)/fi,(t1-t)/fo),0,1); }
function begin(name){ cur=S[name]; fired=0; cur.init(); (cur.ev||[]).forEach(x=>x.done=false); for(let i=0;i<4;i++) window.__adv(1000/30); }
function frame(t){ const s=cur; if(!s)return; const c=s.cam(t); cam.az=c.az; cam.el=c.el; cam.r=c.r; cam.t.set(c.t[0],c.t[1],c.t[2]);
  (s.ev||[]).forEach(x=>{ if(!x.done&&t>=x.t){ x.done=true; x.fn(); } }); if(s.ex)A.setExplode(s.ex(t));
  // didascalie
  const cp=(s.caps||[]).find(k=>t>=k.t0&&t<=k.t1); if(cp){ const a=alpha(t,cp.t0,cp.t1,0.5,0.4); if(e.cap.dataset.id!==cp.h){ e.cap.dataset.id=cp.h; e.cap.querySelector('.k').textContent=cp.k; e.cap.querySelector('.h').textContent=cp.h; e.cap.querySelector('.s').textContent=cp.s; } e.cap.style.opacity=a; e.cap.style.transform='translateY('+((1-sm(a))*16)+'px)'; } else e.cap.style.opacity=0;
  if(s.title){ const a=alpha(t,s.title.t0,s.title.t1,0.9,0.7); e.ttl.querySelector('.big').textContent=s.title.big; e.ttl.querySelector('.sub').textContent=s.title.sub; e.ttl.style.opacity=a; e.ttl.style.transform='translateY('+((1-sm(a))*10)+'px)'; } else e.ttl.style.opacity=0;
  e.brand.style.opacity=s.brand===false?0:1; e.scrim.style.opacity=(s.title||s.spec)?(s.title?0.5:1):1;
  if(s.hud){ const km=$('#r-speed').textContent; e.hud.style.opacity=clamp((t-0.8)/0.5,0,1); e.hud.querySelector('.v').textContent=km; e.hud.querySelector('.m').textContent=MODE_LABEL[A.state.mode]; e.hud.querySelector('.p').textContent=A.state.mode==='moor'?'Pannelli solari in carica':'Potenza '+$('#r-power').textContent+' · '+$('#r-src').textContent; } else e.hud.style.opacity=0;
  if(s.spec){ if(!e.spec.children.length) s.spec.forEach(p=>{const d=document.createElement('div'); d.innerHTML='<b>'+p[0]+'</b><span>'+p[1]+'</span>'; e.spec.appendChild(d);}); const a=clamp((t-0.8)/0.7,0,1); e.spec.style.opacity=a; e.spec.style.transform='translateY('+((1-sm(a))*14)+'px)'; } else e.spec.style.opacity=0;
  const fo=s.endFade||0.5; e.black.style.opacity=Math.max(clamp(1-t/0.5,0,1),clamp((t-(s.dur-fo))/fo,0,1));
  window.__adv(1000/30); }
window.__film={begin,frame,scenes:Object.fromEntries(Object.entries(S).map(([k,v])=>[k,v.dur]))};
})();
