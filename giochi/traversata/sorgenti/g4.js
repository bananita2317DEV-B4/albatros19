
/* ---------- comandi ---------- */
const keys=new Set();
addEventListener('keydown',e=>{ if(e.repeat&&['c','m','p','r'].includes(e.key.toLowerCase()))return; const k=e.key.toLowerCase(); keys.add(k);
  if(GAME.mode==='play'||GAME.mode==='pause'){ if(k==='p'||k==='escape'){ setPause(GAME.mode==='play'); e.preventDefault(); } }
  if(GAME.mode==='play'){ if(k==='1')B.tp=0.1; else if(k==='2')B.tp=0.36; else if(k==='3')B.tp=1; else if(k===' '){ B.tp=0; e.preventDefault(); } else if(k==='c')cycleCam(); else if(k==='v')toggleCanopy(); }
  if(k==='m')toggleSnd(); if(['arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&GAME.mode==='play')e.preventDefault(); });
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{ keys.clear(); if(GAME.mode==='play')setPause(true); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&GAME.mode==='play')setPause(true); });
function handleInput(dt){ const up=(keys.has('w')||keys.has('arrowup')), dn=(keys.has('s')||keys.has('arrowdown')); if(up)B.tp=Math.min(1,B.tp+0.42*dt); if(dn)B.tp=Math.max(0,B.tp-0.55*dt);
  ctl.steerKey=((keys.has('d')||keys.has('arrowright'))?1:0)-((keys.has('a')||keys.has('arrowleft'))?1:0); }
function cycleCam(){ GAME.cam=(GAME.cam+1)%CAMS.length; toast('Camera: '+CAMS[GAME.cam],''); }
function toggleSnd(){ Snd.resume(); const on=Snd.toggle(); $('#snd-w').style.display=on?'':'none'; }
$('#b-cam').addEventListener('click',()=>{ if(GAME.mode==='play')cycleCam(); }); $('#b-can').addEventListener('click',()=>{ if(GAME.mode==='play')toggleCanopy(); }); $('#b-snd').addEventListener('click',toggleSnd); $('#b-pau').addEventListener('click',()=>setPause(true));
$('#resume').addEventListener('click',()=>setPause(false)); $('#quit').addEventListener('click',toMenu); $('#again').addEventListener('click',startRun); $('#tomenu').addEventListener('click',toMenu); $('#go').addEventListener('click',startRun);
// tocco: timone a sinistra, manetta a destra
const app=$('#app'); function updateCompact(){ app.classList.toggle('compact',app.classList.contains('touch')||app.clientWidth<700); } function enableTouch(){ app.classList.add('touch'); updateCompact(); }
if(matchMedia('(pointer: coarse)').matches)enableTouch(); addEventListener('touchstart',enableTouch,{passive:true,once:true}); new ResizeObserver(updateCompact).observe(app); updateCompact();
(function(){ const st=$('#steer'); let id=null,x0=0; st.addEventListener('pointerdown',e=>{ id=e.pointerId; x0=e.clientX; st.setPointerCapture(id); });
  st.addEventListener('pointermove',e=>{ if(e.pointerId!==id)return; touchSteer=clamp((e.clientX-x0)/70,-1,1); el.knob.style.transform='translateX('+(touchSteer*46)+'px)'; });
  const end=e=>{ if(e.pointerId!==id)return; id=null; touchSteer=0; el.knob.style.transform=''; }; st.addEventListener('pointerup',end); st.addEventListener('pointercancel',end);
  const tb=$('#tbar'); let tid=null; const setT=e=>{ const r=tb.getBoundingClientRect(); B.tp=clamp(1-(e.clientY-r.top-24)/(r.height-48),0,1); };
  tb.addEventListener('pointerdown',e=>{ tid=e.pointerId; tb.setPointerCapture(tid); setT(e); }); tb.addEventListener('pointermove',e=>{ if(e.pointerId===tid)setT(e); }); const tend=e=>{ if(e.pointerId===tid)tid=null; }; tb.addEventListener('pointerup',tend); tb.addEventListener('pointercancel',tend);
  $$('#presets .pill').forEach(b=>b.addEventListener('click',()=>{ B.tp=+b.dataset.tp; })); })();
// orbita con il mouse (camera libera e menu)
(function(){ let d=null; app.addEventListener('pointerdown',e=>{ if(e.target.closest('button,#steer,#tbar,#presets,.card,label,input'))return; d={x:e.clientX,y:e.clientY}; if(GAME.mode==='play'&&GAME.cam!==3){ GAME.cam=3; } });
  addEventListener('pointermove',e=>{ if(!d)return; orbit.az-=(e.clientX-d.x)*0.006; orbit.el=clamp(orbit.el+(e.clientY-d.y)*0.005,0.04,1.4); d={x:e.clientX,y:e.clientY}; }); addEventListener('pointerup',()=>d=null);
  app.addEventListener('wheel',e=>{ orbit.r=clamp(orbit.r*Math.exp(e.deltaY*0.001),12,90); },{passive:true}); })();

/* ---------- menu ---------- */
(function(){ const box=$('#seas'); Object.values(SEAS).forEach(s=>{ const b=document.createElement('button'); b.className='sea'; b.type='button'; b.setAttribute('role','radio'); b.dataset.k=s.k; b.setAttribute('aria-checked',s.k===GAME.seaKey?'true':'false');
    b.innerHTML='<b>'+s.name+'</b><span>'+s.sub+'</span><div class="lv" aria-label="Difficoltà '+s.lv+' su 5">'+[1,2,3,4,5].map(i=>'<i class="'+(i<=s.lv?'on':'')+'"></i>').join('')+'</div>';
    b.addEventListener('click',()=>{ $$('#seas .sea').forEach(x=>x.setAttribute('aria-checked',String(x===b))); applySea(s.k); }); box.appendChild(b); }); })();

/* ---------- ciclo ---------- */
let last=performance.now(); const prop=[[0,0],[8,0],[55,14],[205,38]]; let hbT=0, emitAcc=0, bowAcc=0, tailAcc=0;
function tick(dt,nr){
  const paused=GAME.mode==='pause'; if(!paused)GAME.tw+=dt;
  if(GAME.mode==='play'){ handleInput(dt); } else if(GAME.mode!=='pause'){ B.tp=0; ctl.steerKey=0; }
  if(!paused){ stepBoat(dt); if(GAME.mode==='play')gatesTick(dt); }
  // trasformazione
  boat.position.set(B.x,B.y,B.z); boat.rotation.set(B.roll,-B.psi,B.pitch,'YZX');
  if(!paused){ if(CAN.want&&B.kmh>40){ CAN.want=false; syncCanBtn(); toast('Cupola chiusa: oltre i 40 km/h c\u2019è il fermo meccanico',''); } const cg=CAN.want?1:0; CAN.open+=(cg-CAN.open)*(1-Math.exp(-dt*2.6)); if(Math.abs(cg-CAN.open)<0.002)CAN.open=cg; } if(spin.canopy)spin.canopy.rotation.z=0.30*(1-CAN.open);
  const pr=interp(prop,B.kmh); if(!paused){ if(spin.prop0)spin.prop0.rotation.x+=pr*dt; if(spin.prop1)spin.prop1.rotation.x+=pr*dt; if(spin.radar)spin.radar.rotation.y+=dt*3; }
  updateCamera(dt);
  // luci e acqua
  sky.position.copy(camera.position); skyMat.uniforms.uTime.value=GAME.tw; oceanU.uTime.value=GAME.tw; oceanU.uCenter.value.set(camera.position.x,camera.position.z); oceanU.uCam.value.copy(camera.position);
  const fx=Math.cos(B.psi),fz=Math.sin(B.psi); oceanU.uLampPos.value.set(B.x+fx*8,B.z+fz*8); oceanU.uLampDir.value.set(fx,fz); if(SEA.night){ lamp.position.set(B.x+fx*9,B.y+4,B.z+fz*9); }
  // spruzzi e scia
  if(!paused){ const v=Math.hypot(B.vx,B.vz), rough=0.5+SEA.hs*0.18;
    if(v>4){ emitAcc+=dt*clamp(v*2.2,0,70); while(emitAcc>1){ emitAcc-=1; for(const sd of [-1,1]){ const p=bodyPoint(-7.2,sd*1.85); spawn(1,p[0]+(Math.random()-.5)*1.2,0,p[1]+(Math.random()-.5)*1.2,-B.vx*0.02+(Math.random()-.5)*0.6+sd*-fz*0.4,0,-B.vz*0.02+(Math.random()-.5)*0.6+sd*fx*0.4,5+Math.random()*4,1.8+Math.random(),2.2,0.5); } } }
    if(v>7){ bowAcc+=dt*clamp(v*1.4*rough,0,110); while(bowAcc>1){ bowAcc-=1; const sd=Math.random()<0.5?-1:1; const p=bodyPoint(9.2,sd*1.85); const side=1.5+Math.random()*3.5; spawn(0,p[0],B.hs+0.1,p[1],B.vx*0.55-fz*sd*-side*1,2.5+Math.random()*4.5+v*0.05,B.vz*0.55+fx*sd*side*1,0.7+Math.random()*0.8,0.5+Math.random()*0.7,1.6,0.55); } }
    if(v>28){ tailAcc+=dt*clamp((v-28)*3,0,80); while(tailAcc>1){ tailAcc-=1; const sd=Math.random()<0.5?-1:1; const p=bodyPoint(-7.6,sd*1.85); spawn(0,p[0],B.hs+0.2,p[1],-B.vx*0.25+(Math.random()-.5)*2,5+Math.random()*7,-B.vz*0.25+(Math.random()-.5)*2,1.2+Math.random()*0.8,1.2+Math.random(),2.2,0.6); } }
    stepParticles(dt,GAME.tw); }
  rain.position.copy(camera.position); stepRain(paused?0:dt,B.vx,B.vz);
  // temporale
  if(SEA.flash&&!paused){ nextStrike-=dt; if(nextStrike<=0){ nextStrike=5+Math.random()*9; strike(); } }
  if(flash>0){ flash=Math.max(0,flash-dt*(flash>0.5?4:2.5)); } if(boltT>0){ boltT-=dt; bolt.visible=boltT>0; }
  const fl=flash*(0.6+0.4*Math.sin(GAME.tw*70)); skyMat.uniforms.uFlash.value=fl*0.6; oceanU.uFlash.value=fl; sunL.intensity=(GAME.baseSun||1)+fl*2.5;
  el.fl.style.opacity=(fl*0.22).toFixed(3);
  GAME.vig=Math.max(0,(GAME.vig||0)-dt*1.4); el.vig.style.opacity=GAME.vig.toFixed(2);
  if(toastT>0){ toastT-=dt; if(toastT<=0)$('#alert').className=''; }
  Snd.update(B.kmh,B.tp,SEA);
  if(GAME.mode==='play'||GAME.mode==='pause')updateHud(dt);
  if(!nr)renderer.render(scene,camera);
}
function strike(){ flash=1; const az=camera.rotation.y; const a=Math.atan2(-Math.cos(0),1); const ang=Math.random()*TAU, d=900+Math.random()*1500; const bx=camera.position.x+Math.cos(ang)*d, bz=camera.position.z+Math.sin(ang)*d; let x=bx,y=900,z=bz; const arr=boltGeo.attributes.position.array;
  for(let i=0;i<40;i++){ arr[i*3]=x; arr[i*3+1]=y; arr[i*3+2]=z; x+=(Math.random()-.5)*90; z+=(Math.random()-.5)*90; y-=900/39; if(y<0)y=0; } boltGeo.attributes.position.needsUpdate=true; bolt.visible=true; boltT=0.22; Snd.thunder(d/340); }
let pf=0,pn=0,pr=renderer.getPixelRatio();
function frame(now){ requestAnimationFrame(frame); const raw=Math.max(0,(now-last)/1000), dt=Math.min(0.05,raw); last=now; tick(dt); if(GAME.mode==='play'){ pf+=raw; pn++; if(pn>=90){ if(pf/pn>0.034&&pr>1){ pr=Math.max(1,pr-0.25); renderer.setPixelRatio(pr); resize(); } pf=0; pn=0; } } }

/* ---------- avvio ---------- */
applySea('calmo'); resize(); resetBoat();
// il modello esportato si carica mentre il mare è già visibile
loadBoat().then(()=>{ const b=$('#go'); b.disabled=false; b.textContent='Parti'; $('#load').classList.add('hide'); }).catch(err=>{ console.error(err); $('#go').textContent='Modello non disponibile'; });
requestAnimationFrame(t=>{ last=t; frame(t); });
window.__game={CAN,toggleCanopy,B,GAME,SEAS,applySea,startRun,tick,waveH,orbit,scene,camera,boat,spin,P,cycleCam,finish,get SEA(){return SEA;},setPause,toMenu,ctl};
})();
