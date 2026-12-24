
/* ---------- suono ---------- */
const Snd=(function(){ let ctx=null,master=null,nb=null,on=true; const N={};
  function loop(){ const s=ctx.createBufferSource(); s.buffer=nb; s.loop=true; s.start(); return s; }
  function init(){ if(ctx)return; try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ ctx=null; return; }
    master=ctx.createGain(); master.gain.value=on?0.7:0; master.connect(ctx.destination);
    nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate); const d=nb.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const mk=(type,f,q)=>{ const x=ctx.createBiquadFilter(); x.type=type; x.frequency.value=f; if(q)x.Q.value=q; return x; };
    N.wf=mk('bandpass',600,0.5); N.wg=ctx.createGain(); N.wg.gain.value=0; loop().connect(N.wf); N.wf.connect(N.wg); N.wg.connect(master);
    N.sf=mk('lowpass',380); N.sg=ctx.createGain(); N.sg.gain.value=0.1; loop().connect(N.sf); N.sf.connect(N.sg); N.sg.connect(master);
    N.rf=mk('highpass',2200); N.rg=ctx.createGain(); N.rg.gain.value=0; loop().connect(N.rf); N.rf.connect(N.rg); N.rg.connect(master);
    N.o1=ctx.createOscillator(); N.o1.type='sawtooth'; N.o1.frequency.value=45; N.ef=mk('lowpass',420); N.eg=ctx.createGain(); N.eg.gain.value=0; N.o1.connect(N.ef); N.ef.connect(N.eg); N.eg.connect(master); N.o1.start();
    N.o2=ctx.createOscillator(); N.o2.type='sine'; N.o2.frequency.value=180; N.e2=ctx.createGain(); N.e2.gain.value=0; N.o2.connect(N.e2); N.e2.connect(master); N.o2.start(); }
  function resume(){ init(); if(ctx&&ctx.state==='suspended')ctx.resume(); }
  function update(kmh,tp,sea){ if(!ctx)return; const t=ctx.currentTime, v=clamp(kmh/205,0,1);
    N.wg.gain.setTargetAtTime(0.02+sea.wind/85*0.22+v*0.5,t,0.25); N.wf.frequency.setTargetAtTime(350+v*1500+sea.wind*6,t,0.25);
    N.sg.gain.setTargetAtTime(0.05+sea.hs/6.5*0.35+Math.min(1,kmh/60)*0.12,t,0.4); N.sf.frequency.setTargetAtTime(260+sea.hs*40+v*500,t,0.4);
    N.rg.gain.setTargetAtTime(sea.rain*0.09,t,0.5);
    N.o1.frequency.setTargetAtTime(38+tp*55+v*70,t,0.12); N.ef.frequency.setTargetAtTime(260+v*900,t,0.15); N.eg.gain.setTargetAtTime(0.03+0.07*tp,t,0.15);
    N.o2.frequency.setTargetAtTime(160+v*820,t,0.12); N.e2.gain.setTargetAtTime(0.004+0.03*v,t,0.15); }
  function burst(f,dur,gain,delay,type){ if(!ctx)return; const t=ctx.currentTime+(delay||0); const s=ctx.createBufferSource(); s.buffer=nb; const fl=ctx.createBiquadFilter(); fl.type=type||'lowpass'; fl.frequency.value=f; const g=ctx.createGain(); g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t,Math.random(),dur+0.1); }
  function tone(f,dur,gain,delay,type){ if(!ctx)return; const t=ctx.currentTime+(delay||0); const o=ctx.createOscillator(); o.type=type||'sine'; o.frequency.setValueAtTime(f,t); const g=ctx.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(gain,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05); }
  return {resume,update,
    slam(g){ burst(220,0.4,Math.min(1,0.25+g*0.18)); tone(75,0.3,0.25); },
    chime(){ tone(880,0.5,0.18); tone(1320,0.6,0.14,0.12); },
    done(){ tone(660,0.4,0.18); tone(880,0.4,0.16,0.18); tone(1320,0.8,0.16,0.36); },
    alarm(){ tone(740,0.12,0.12,0,'square'); tone(740,0.12,0.12,0.2,'square'); },
    thunder(delay){ burst(150,3.2,0.9,delay); burst(60,3.6,0.9,delay+0.1); },
    toggle(){ on=!on; if(master)master.gain.value=on?0.7:0; return on; }, get on(){ return on; }}; })();

/* ---------- stati del mare ---------- */
const SUN_AZ=WAVE_DIR+2.7;
function applySea(k){
  SEA=SEAS[k]; GAME.seaKey=k; buildWaves(SEA.hs);
  const U=oceanU; U.uDeep.value.copy(col(SEA.deep)); U.uShallow.value.copy(col(SEA.shallow)); U.uH.value.copy(col(SEA.hor)); U.uZ.value.copy(col(SEA.zen)); U.uSunCol.value.copy(col(SEA.sun));
  U.uFog.value=SEA.fog; U.uFoam.value=SEA.foam; U.uAmb.value=SEA.amb; U.uNight.value=SEA.night; U.uCloud.value=SEA.cloud; U.uRip.value=0.012+Math.min(SEA.wind,60)*0.0004; U.uLamp.value=SEA.night?1:0;
  const el=SEA.sunEl*PI/180, sd=new T.Vector3(Math.cos(el)*Math.cos(SUN_AZ),Math.sin(el),Math.cos(el)*Math.sin(SUN_AZ)); U.uSunDir.value.copy(sd);
  const S=skyMat.uniforms; S.uH.value.copy(col(SEA.hor)); S.uZ.value.copy(col(SEA.zen)); S.uSunDir.value.copy(sd); S.uSunCol.value.copy(col(SEA.sun)); S.uCloud.value=SEA.cloud; S.uDark.value=SEA.dark; S.uNight.value=SEA.night;
  scene.fog.color.copy(col(SEA.hor)); scene.fog.density=SEA.fog; pMat.uniforms.uFog.value=SEA.fog; pMat.uniforms.uFogCol.value.copy(col(SEA.hor)); pMat.uniforms.uAmb.value=SEA.amb;
  sunL.color.copy(col(SEA.sun)); sunL.intensity=SEA.night?0.8:lerp(2.8,0.9,SEA.dark); sunL.position.copy(sd).multiplyScalar(100);
  hemi.color.copy(col(SEA.zen)); hemi.groundColor.copy(col(SEA.deep)); hemi.intensity=SEA.night?0.18:0.3; renderer.toneMappingExposure=SEA.exp;
  lamp.intensity=SEA.night?1.6:0; rain.visible=SEA.rain>0; rainAmt=SEA.rain; nextStrike=SEA.flash?3+Math.random()*4:1e9; flash=0;
  updateEnv(); GAME.baseSun=sunL.intensity; }

/* ---------- percorso e boe ---------- */
const gateGroup=new T.Group(); scene.add(gateGroup); let gateObjs=[];
const beamGeo=new T.CylinderGeometry(7,7,320,20,1,true), ringGeo=new T.RingGeometry(62,70,72), buoyGeo=new T.CylinderGeometry(1.6,2.4,9,16), topGeo=new T.SphereGeometry(2.2,14,10);
const beamMats=[new T.MeshBasicMaterial({color:0xff8a1f,transparent:true,opacity:0.42,depthWrite:false,side:T.DoubleSide}),new T.MeshBasicMaterial({color:0x1fa8c9,transparent:true,opacity:0.22,depthWrite:false,side:T.DoubleSide})];
const ringMats=[new T.MeshBasicMaterial({color:0xff8a1f,transparent:true,opacity:0.85,depthWrite:false}),new T.MeshBasicMaterial({color:0x1fa8c9,transparent:true,opacity:0.45,depthWrite:false})];
const buoyMat=new T.MeshStandardMaterial({color:0xe8571c,roughness:0.5,metalness:0.1}), bandMat=new T.MeshStandardMaterial({color:0xf4f1ea,roughness:0.5});
function buildCourse(){
  gateGroup.clear(); gateObjs=[]; const rnd=mulberry((Math.random()*1e9)|0); GAME.course=[]; let x=0,z=0,hd=rnd()*TAU; const n=6; let total=0;
  for(let i=0;i<n;i++){ hd+=(rnd()*2-1)*1.15; const d=900+rnd()*500; x+=Math.cos(hd)*d; z+=Math.sin(hd)*d; total+=d; GAME.course.push({x,z}); }
  GAME.total=total; GAME.par=total/(40/3.6);
  GAME.course.forEach((g,i)=>{ const o=new T.Group(); const beam=new T.Mesh(beamGeo,beamMats[1]); beam.position.y=160; const ring=new T.Mesh(ringGeo,ringMats[1]); ring.rotation.x=-PI/2; ring.position.y=0.6;
    const buoy=new T.Group(); const b1=new T.Mesh(buoyGeo,buoyMat); b1.position.y=2; const b2=new T.Mesh(new T.CylinderGeometry(2.05,2.15,1.6,16),bandMat); b2.position.y=3; const b3=new T.Mesh(topGeo,bandMat); b3.position.y=7.2; buoy.add(b1,b2,b3);
    o.add(beam,ring,buoy); o.position.set(g.x,0,g.z); o.userData={beam,ring,buoy}; gateGroup.add(o); gateObjs.push(o); });
  GAME.gate=0; markGates(); const g0=GAME.course[0]; B.psi=Math.atan2(g0.z,g0.x); }
function markGates(){ gateObjs.forEach((o,i)=>{ const next=i===GAME.gate; o.visible=i>=GAME.gate; o.userData.beam.material=beamMats[next?0:1]; o.userData.ring.material=ringMats[next?0:1]; o.userData.beam.visible=true; }); }

/* ---------- camera ---------- */
const CAMS=['Inseguimento','Dall\'alto','Cockpit','Libera']; let camHead=0, camInit=false; const tv=new T.Vector3(), tq=new T.Quaternion(), ty=new T.Quaternion(), EYE=new T.Vector3(7.62,2.04,0);
function angDiff(a,b){ let d=a-b; while(d>PI)d-=TAU; while(d<-PI)d+=TAU; return d; }
function updateCamera(dt){
  const v=Math.hypot(B.vx,B.vz); if(!camInit){ camHead=B.psi; camInit=true; } camHead+=angDiff(B.psi,camHead)*(1-Math.exp(-dt*(GAME.mode==='play'?2.2:5)));
  const cx=Math.cos(camHead),cz=Math.sin(camHead); let fov=58+sstep(8,57,v)*13;
  const mode=GAME.mode==='menu'||GAME.mode==='end'?3:GAME.cam;
  glassMeshes.forEach(m=>m.visible=mode!==2);
  if(GAME.mode==='menu'||(GAME.mode==='end')){ const a=GAME.tw*0.12+0.6; orbit.az=a; camera.position.set(B.x+Math.cos(a)*32,Math.max(waveH(B.x,B.z,GAME.tw)+9,10),B.z+Math.sin(a)*32); camera.lookAt(B.x,B.y+2.4,B.z); fov=52; }
  else if(mode===0){ const d=21+v*0.22, h=6.2+v*0.09; camera.position.set(B.x-cx*d,B.y+h,B.z-cz*d); const la=10+v*0.3; camera.lookAt(B.x+cx*la,B.y+2.6,B.z+cz*la); }
  else if(mode===1){ camera.position.set(B.x-cx*10,B.y+62,B.z-cz*10); camera.lookAt(B.x+cx*12,B.y,B.z+cz*12); fov=55; }
  else if(mode===2){ boat.updateMatrixWorld(true); tv.copy(EYE); boat.localToWorld(tv); camera.position.copy(tv); ty.setFromEuler(new T.Euler(0,-B.psi-PI/2,0)); tq.setFromEuler(new T.Euler(B.roll,-B.psi,B.pitch,'YZX')); tq.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-PI/2,0))); tq.slerp(ty,0.35); camera.quaternion.copy(tq); fov=70; }
  else { const el=orbit.el, r=orbit.r; camera.position.set(B.x+Math.cos(orbit.az)*Math.cos(el)*r,B.y+2.4+Math.sin(el)*r,B.z+Math.sin(orbit.az)*Math.cos(el)*r); camera.lookAt(B.x,B.y+2.4,B.z); }
  if(mode!==2){ const wh=waveH(camera.position.x,camera.position.z,GAME.tw); if(camera.position.y<wh+1.5){ camera.position.y=wh+1.5; if(mode===0)camera.lookAt(B.x+cx*(10+v*0.3),B.y+2.6,B.z+cz*(10+v*0.3)); } }
  const vo=(GAME.mode==='menu'&&innerWidth>900)?1:0; if(vo!==GAME.vo){ GAME.vo=vo; const W=$('#app').clientWidth,H=$('#app').clientHeight; if(vo)camera.setViewOffset(W,H,-W*0.2,0,W,H); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  const nr=mode===2?0.1:0.4; if(camera.near!==nr){ camera.near=nr; camera.updateProjectionMatrix(); } if(Math.abs(camera.fov-fov)>0.05){ camera.fov+=(fov-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); }
}
function resize(){ const w=$('#app').clientWidth,h=$('#app').clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); pMat.uniforms.uScale.value=h/(2*Math.tan(camera.fov*PI/360)); }
new ResizeObserver(resize).observe($('#app'));

/* ---------- HUD ---------- */
const CAN={open:1,want:true};
function syncCanBtn(){ const b=$('#b-can'); if(b)b.setAttribute('aria-pressed',String(CAN.want)); }
function toggleCanopy(){ if(!CAN.want&&B.kmh>40){ toast('Cupola bloccata: sopra i 40 km/h resta chiusa','bad'); return; } CAN.want=!CAN.want; syncCanBtn(); toast(CAN.want?'Cupola aperta':'Cupola chiusa',''); }
let toastT=0; function toast(msg,cls){ const a=$('#alert'); a.textContent=msg; a.className='on '+(cls||''); toastT=2.2; }
function flashVig(a){ GAME.vig=Math.max(GAME.vig||0,a); }
const el={sv:$('#s-v'),sm:$('#s-m'),tb:$('#t-b'),en:$('#b-en'),hu:$('#b-hu'),co:$('#b-co'),ven:$('#v-en'),vhu:$('#v-hu'),vco:$('#v-co'),gd:$('#g-d'),gl:$('#g-l'),ga:$('#g-arrow'),ig:$('#i-gate'),it:$('#i-time'),vig:$('#vig'),fl:$('#flash'),mc:$('#mc'),tbar:$('#tb'),knob:$('#knob')}; const mctx=el.mc.getContext('2d');
function barColor(p){ return p>50?'var(--ok)':(p>22?'var(--warn)':'var(--crit)'); }
function setBar(b,v,p){ b.style.transform='scaleX('+clamp(p/100,0,1)+')'; b.style.background=barColor(p); v.textContent=Math.round(p); }
function fmtTime(t){ const m=Math.floor(t/60), s=t-m*60; return m+':'+(s<10?'0':'')+s.toFixed(1); }
const modeName=k=>k<0.6&&B.tp<0.01?'ORMEGGIO':(k<12?'BASSA VELOCITÀ':(k<95?'CROCIERA':(k<125?'ALLA PLANATA':'SPRINT')));
let hudT=0;
function updateHud(dt){ hudT-=dt; if(hudT>0)return; hudT=0.066; el.sv.textContent=Math.round(B.kmh); el.sm.textContent=modeName(B.kmh); el.tb.style.width=(B.tp*100)+'%';
  setBar(el.en,el.ven,B.energy); setBar(el.hu,el.vhu,B.hull); setBar(el.co,el.vco,B.comfort);
  el.it.textContent=fmtTime(GAME.time); el.tbar.style.bottom=(5+B.tp*(190-58))+'px';
  if(!GAME.free&&GAME.course.length){ const g=GAME.course[Math.min(GAME.gate,GAME.course.length-1)]; const dx=g.x-B.x,dz=g.z-B.z; const dist=Math.hypot(dx,dz); const rel=angDiff(Math.atan2(dz,dx),B.psi);
    el.gd.textContent=dist>=1000?fmt(dist/1000,2).replace(',','.')+'':Math.round(dist); el.gd.nextSibling.textContent=dist>=1000?'km':'m'; el.ga.setAttribute('transform','rotate('+(rel*180/PI).toFixed(1)+' 22 22)'); el.ig.textContent=Math.min(GAME.gate+1,GAME.course.length)+'/'+GAME.course.length; }
  drawMini(); }
function drawMini(){ const c=mctx,W=312,H=312,R=1500,sc=W/2/R; c.clearRect(0,0,W,H); c.save(); c.beginPath(); c.arc(W/2,H/2,W/2-2,0,TAU); c.clip(); c.fillStyle='rgba(6,20,28,.72)'; c.fillRect(0,0,W,H);
  c.strokeStyle='rgba(255,255,255,.12)'; c.lineWidth=1.5; [500,1000].forEach(r=>{ c.beginPath(); c.arc(W/2,H/2,r*sc,0,TAU); c.stroke(); });
  const wx=Math.cos(WAVE_DIR),wz=Math.sin(WAVE_DIR); c.strokeStyle='rgba(71,191,214,.7)'; c.fillStyle='rgba(71,191,214,.7)'; c.lineWidth=2.5; c.beginPath(); c.moveTo(46-wx*20,46-wz*20); c.lineTo(46+wx*20,46+wz*20); c.stroke(); c.beginPath(); c.arc(46+wx*20,46+wz*20,4.5,0,TAU); c.fill();
  c.fillStyle='rgba(255,255,255,.55)'; c.font='600 20px Inter,sans-serif'; c.textAlign='center'; c.fillText('N',W/2,26);
  if(!GAME.free){ GAME.course.forEach((g,i)=>{ if(i<GAME.gate)return; let x=(g.x-B.x)*sc,y=(g.z-B.z)*sc; const d=Math.hypot(x,y),lim=W/2-14; const out=d>lim; if(out){x=x/d*lim;y=y/d*lim;} const next=i===GAME.gate; c.fillStyle=next?'#ffb25e':'rgba(71,191,214,.75)'; c.beginPath(); c.arc(W/2+x,H/2+y,next?(out?8:12):6,0,TAU); c.fill(); if(next&&!out){ c.strokeStyle='#ffb25e'; c.lineWidth=2.5; c.beginPath(); c.arc(W/2+x,H/2+y,70*sc+4,0,TAU); c.stroke(); } }); }
  c.save(); c.translate(W/2,H/2); c.rotate(B.psi); c.fillStyle='#fff'; c.beginPath(); c.moveTo(14,0); c.lineTo(-10,-9); c.lineTo(-5,0); c.lineTo(-10,9); c.closePath(); c.fill(); c.restore(); c.restore(); }

/* ---------- gioco ---------- */
const BEST_KEY='albatros19-traversata'; function loadBest(){ try{ return JSON.parse(localStorage.getItem(BEST_KEY)||'{}'); }catch(e){ return {}; } } function saveBest(b){ try{ localStorage.setItem(BEST_KEY,JSON.stringify(b)); }catch(e){} }
function show(id,on){ $(id).classList.toggle('hide',!on); }
function startRun(){ Snd.resume(); CAN.want=true; CAN.open=1; syncCanBtn(); GAME.free=$('#free').checked; resetBoat(); camInit=false; GAME.time=0; GAME.started=false; GAME.over=false; GAME.vig=0; GAME.energyOut=false; GAME.gt=[]; GAME.lastGateT=0;
  if(!GAME.free)buildCourse(); else { gateGroup.clear(); gateObjs=[]; GAME.course=[]; }
  show('#menu',false); show('#end',false); show('#pause',false); show('#hud',true); $('#guide').classList.toggle('hide',GAME.free);
  $('#i-sea').textContent=SEA.name; $('#i-sub').textContent=SEA.sub+' · onde da '+compassFrom(WAVE_DIR); $('#info .row div:first-child').classList.toggle('hide',GAME.free);
  GAME.mode='play'; GAME.cam=0; toast(GAME.free?'Navigazione libera: buon vento':'Spingi la manetta con W: la prima boa è davanti a te',''); }
function compassFrom(a){ const b=((a*180/PI+90)+180)%360; const n=['N','NE','E','SE','S','SO','O','NO']; return n[Math.round(b/45)%8]; }
function gatesTick(dt){ if(GAME.free||GAME.over)return; if(!GAME.started&&B.kmh>2)GAME.started=true; if(GAME.started)GAME.time+=dt;
  const g=GAME.course[GAME.gate]; if(g){ const dx=g.x-B.x,dz=g.z-B.z; if(Math.hypot(dx,dz)<70){ GAME.gate++; GAME.gt.push(GAME.time); Snd.chime(); if(GAME.gate>=GAME.course.length){ finish('ok'); } else { markGates(); toast('Boa '+GAME.gate+' di '+GAME.course.length,'good'); } } }
  if(B.hull<=0)finish('hull'); else if(B.energy<=0&&B.v<0.8)finish('energy'); else if(B.energy<=0&&!GAME.warnedE){ GAME.warnedE=true; toast('Energia esaurita: la barca rallenta','bad'); }
  if(B.energy<20&&!GAME.lowE){ GAME.lowE=true; toast('Energia sotto il 20%: passa alla crociera','bad'); Snd.alarm(); } if(B.energy>=20)GAME.lowE=false;
  if(B.hull<30&&!GAME.lowH){ GAME.lowH=true; toast('Scafo danneggiato: rallenta','bad'); Snd.alarm(); } if(B.hull>=30)GAME.lowH=false; }
function finish(why){ if(GAME.over)return; GAME.over=true; GAME.mode='end'; B.tp=0; show('#hud',false); show('#end',true);
  const ok=why==='ok', gates=GAME.gate; const dist=B.dist; const avgKmh=GAME.time>1?dist/GAME.time*3.6:0;
  const score=Math.round(gates*150+(ok?Math.max(0,GAME.par-GAME.time)*3+B.hull*4+B.energy*2:0));
  const key=GAME.seaKey, best=loadBest(); const prev=best[key]||0; const rec=ok&&score>prev; if(rec){ best[key]=score; saveBest(best); }
  $('#e-k').textContent=SEA.name; $('#e-h').textContent=ok?'Traversata completata':(why==='hull'?'Scafo compromesso':'Energia esaurita');
  $('#e-p').textContent=ok?(rec?'Nuovo record per questo mare.':(prev?'Il tuo record in questo mare: '+fmt(prev)+' punti.':'')):(why==='hull'?'Gli impatti sulle onde hanno danneggiato lo scafo. Con mare grosso, rallenta in crociera.':'Le batterie e le celle sono scariche. Alterna crociera e sprint per risparmiare.');
  const st=[['Punteggio',fmt(score)],['Tempo',fmtTime(GAME.time)],['Boe',gates+' / '+GAME.course.length],['Velocità media',fmt(avgKmh)+' km/h'],['Velocità massima',fmt(B.vmax)+' km/h'],['Scafo / Energia',Math.round(B.hull)+'% · '+Math.round(B.energy)+'%']];
  $('#e-stats').innerHTML=st.map(s=>'<div><b>'+s[1]+'</b><span>'+s[0]+'</span></div>').join(''); if(ok)Snd.done(); else Snd.alarm(); }
function toMenu(){ CAN.want=true; syncCanBtn(); GAME.mode='menu'; GAME.over=false; resetBoat(); camInit=false; gateGroup.clear(); gateObjs=[]; show('#hud',false); show('#end',false); show('#pause',false); show('#menu',true); }
function setPause(on){ if(GAME.mode==='play'&&on){ GAME.mode='pause'; show('#pause',true); } else if(GAME.mode==='pause'&&!on){ GAME.mode='play'; show('#pause',false); } }
