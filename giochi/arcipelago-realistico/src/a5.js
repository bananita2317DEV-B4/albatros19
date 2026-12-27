
/* =====================================================================
   INTERFACCIA, CAMERA, COMANDI, CICLO
   ===================================================================== */
const app=$('#app');
const CAN={open:1,want:true};
const orbit={az:0.7,el:0.3,r:30};
let camHead=0, camInit=false;
function fmtTime(t){ const m=Math.floor(t/60), s=t-m*60; return m+':'+(s<10?'0':'')+s.toFixed(1); }
function show(id,on){ $(id).classList.toggle('hide',!on); }
function hideAll(){ ['#title','#port','#pause','#res','#map','#help'].forEach(i=>show(i,false)); }
function showHud(on){ show('#hud',on); if(!on){ promptOff(); $('#mk').style.display='none'; hideHold(); } else $('#mk').style.display=''; }
let toastT=0; function toast(msg,cls){ const a=$('#alert'); a.textContent=msg; a.className='on '+(cls||''); toastT=2.6; }
function flashVig(a){ GAME.vig=Math.max(GAME.vig||0,a); }
function showCount(t){ const c=$('#count'); c.textContent=t; c.style.opacity=1; GAME.countT=1.0; }
function showHold(t,p){ show('#hold',true); $('#hold-t').textContent=t; $('#hold-b').style.width=Math.round(clamp(p,0,1)*100)+'%'; }
function hideHold(){ show('#hold',false); }
function syncCanBtn(){ const b=$('#b-can'); if(b)b.setAttribute('aria-pressed',String(CAN.want)); }
function toggleCanopy(){ if(!CAN.want&&B.kmh>40){ toast('Cupola bloccata: sopra i 40 km/h resta chiusa','bad'); return; } CAN.want=!CAN.want; syncCanBtn(); toast(CAN.want?'Cupola aperta':'Cupola chiusa',''); }
function syncWorldToBoat(){ boat.position.set(B.x,B.y,B.z); boat.rotation.set(B.roll,-B.psi,B.pitch,'YZX'); camInit=false; }

/* ---------- camera ---------- */
const CAMS=['Inseguimento','Dall\'alto','Cockpit','Libera']; const tv=new T.Vector3(), tq=new T.Quaternion(), ty=new T.Quaternion(), EYE=new T.Vector3(7.62,2.04,0);
function updateCamera(dt){
  const v=Math.hypot(B.vx,B.vz); if(!camInit){ camHead=B.psi; camInit=true; } camHead+=angDiff(B.psi,camHead)*(1-Math.exp(-dt*(GAME.mode==='play'?2.2:5)));
  const cx=Math.cos(camHead),cz=Math.sin(camHead); let fov=58+sstep(8,57,v)*13;
  const cine=['title','port','result','docking'].includes(GAME.mode)&&!(GAME.mode==='docking'&&false); const mode=cine?3:GAME.cam;
  glassMeshes.forEach(m=>m.visible=mode!==2);
  if(cine){ const a=GAME.tw*0.1+0.6+(GAME.mode==='port'?1.7:0); orbit.az=a; const r=GAME.mode==='title'?34:28; camera.position.set(B.x+Math.cos(a)*r,Math.max(waveH(B.x,B.z,GAME.tw)+8,9),B.z+Math.sin(a)*r); camera.lookAt(B.x,B.y+2.6,B.z); fov=GAME.mode==='title'?50:54; }
  else if(mode===0){ const d=21+v*0.22, h=6.2+v*0.09; camera.position.set(B.x-cx*d,B.y+h,B.z-cz*d); const la=10+v*0.3; camera.lookAt(B.x+cx*la,B.y+2.6,B.z+cz*la); }
  else if(mode===1){ camera.position.set(B.x-cx*10,B.y+62,B.z-cz*10); camera.lookAt(B.x+cx*12,B.y,B.z+cz*12); fov=55; }
  else if(mode===2){ boat.updateMatrixWorld(true); tv.copy(EYE); boat.localToWorld(tv); camera.position.copy(tv); ty.setFromEuler(new T.Euler(0,-B.psi-PI/2,0)); tq.setFromEuler(new T.Euler(B.roll,-B.psi,B.pitch,'YZX')); tq.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-PI/2,0))); tq.slerp(ty,0.35); camera.quaternion.copy(tq); fov=70; }
  else { const el=orbit.el, r=orbit.r; camera.position.set(B.x+Math.cos(orbit.az)*Math.cos(el)*r,B.y+2.4+Math.sin(el)*r,B.z+Math.sin(orbit.az)*Math.cos(el)*r); camera.lookAt(B.x,B.y+2.4,B.z); }
  if(mode!==2){ const wh=waveH(camera.position.x,camera.position.z,GAME.tw); const gh=groundH(camera.position.x,camera.position.z); const floor=Math.max(wh+1.5,gh+3); if(camera.position.y<floor){ camera.position.y=floor; if(mode===0)camera.lookAt(B.x+cx*(10+v*0.3),B.y+2.6,B.z+cz*(10+v*0.3)); } }
  const vo=(GAME.mode==='title'&&innerWidth>900)?1:0; if(vo!==GAME.vo){ GAME.vo=vo; const W=app.clientWidth,H=app.clientHeight; if(vo)camera.setViewOffset(W,H,-W*0.2,0,W,H); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  const nr=mode===2?0.1:0.4; if(camera.near!==nr){ camera.near=nr; camera.updateProjectionMatrix(); } if(Math.abs(camera.fov-fov)>0.05){ camera.fov+=(fov-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); }
}
function resize(){ const w=app.clientWidth,h=app.clientHeight; GFX.resize(w,h,pr0); camera.aspect=w/h; camera.updateProjectionMatrix(); pMat.uniforms.uScale.value=h/(2*Math.tan(camera.fov*PI/360)); GAME.vo=-1; }
new ResizeObserver(resize).observe(app);

/* ---------- HUD ---------- */
const el={sv:$('#s-v'),sm:$('#s-m'),tb:$('#t-b'),vig:$('#vig'),fl:$('#flash'),mc:$('#mc'),tbar:$('#tb'),knob:$('#knob'),cc:$('#cc')}; const mctx=el.mc.getContext('2d'), cctx=el.cc.getContext('2d');
function barColor(p){ return p>50?'var(--ok)':(p>22?'var(--warn)':'var(--crit)'); }
function setBar(id,p,color){ const b=$('#b-'+id); b.style.transform='scaleX('+clamp(p/100,0,1)+')'; b.style.background=color||barColor(p); $('#v-'+id).textContent=Math.round(p); }
const modeName=k=>k<0.6&&B.tp<0.01?'ORMEGGIO':(k<12?'BASSA VELOCITÀ':(k<95?'CROCIERA':(k<125?'ALLA PLANATA':'SPRINT')));
let hudT=0, radarZ=0; const trendTxt=['in miglioramento','stabile','in peggioramento'];
function bearingTo(x,z){ return Math.atan2(z-B.z,x-B.x); }
function compassTargets(){ const t=[]; const mm=missionMarkers(); mm.forEach(m=>{ if(m.rival||m.dot)return; if(m.next)t.push({x:m.x,z:m.z,cls:'m',lbl:''}); }); if(!MS||MS.done){ PORTS.forEach(p=>t.push({x:p.px,z:p.pz,cls:'p',lbl:p.name.replace('Porto ','').charAt(0)})); } else PORTS.forEach(p=>t.push({x:p.px,z:p.pz,cls:'p',lbl:'P'})); if(SEA.night>0.3)LH.forEach(l=>t.push({x:l.x,z:l.z,cls:'l',lbl:''})); return t; }
function drawCompass(){ const c=cctx,W=1120,H=92; c.clearRect(0,0,W,H); const hd=((B.psi*180/PI+90)%360+360)%360, ppd=W/110; c.font='600 22px Inter,sans-serif'; c.textAlign='center'; c.textBaseline='alphabetic';
  for(let d=Math.floor(hd-56);d<=Math.ceil(hd+56);d++){ if(d%5)continue; const x=W/2+(d-hd)*ppd; const dd=((d%360)+360)%360; const big=dd%15===0; c.strokeStyle='rgba(255,255,255,'+(big?0.7:0.32)+')'; c.lineWidth=big?3:2; c.beginPath(); c.moveTo(x,H-6); c.lineTo(x,H-(big?26:16)); c.stroke();
    if(big){ const nm={0:'N',90:'E',180:'S',270:'O',45:'NE',135:'SE',225:'SO',315:'NO'}[dd]; c.fillStyle=nm?(dd%90===0?'#d9a05b':'#a3b2ba'):'rgba(255,255,255,.55)'; c.fillText(nm||String(dd),x,H-34); } }
  for(const t of compassTargets()){ const rel=angDiff(bearingTo(t.x,t.z),B.psi)*180/PI; if(Math.abs(rel)>54)continue; const x=W/2+rel*ppd; const k=t.cls==='m'?1:0.72; c.save(); c.translate(x,22); c.rotate(PI/4); c.fillStyle=t.cls==='m'?'#e8a24d':(t.cls==='l'?'#ffe9a0':'#47bfd6'); const s=(t.cls==='m'?9:7); c.fillRect(-s,-s,s*2,s*2); c.restore(); if(t.lbl&&t.cls==='p'){ c.fillStyle='#071017'; c.font='700 15px Inter,sans-serif'; c.fillText(t.lbl,x,27); c.font='600 22px Inter,sans-serif'; } }
  c.fillStyle='#fff'; c.beginPath(); c.moveTo(W/2-9,0); c.lineTo(W/2+9,0); c.lineTo(W/2,13); c.closePath(); c.fill(); c.fillStyle='#fff'; c.font='700 24px Space Grotesk,Inter,sans-serif'; c.fillText(String(Math.round(hd)%360).padStart(3,'0')+'°',W/2+62,22); }
function radarRange(){ const base=RADAR_KM[EQ.radar]*1000; return [base,base*2.4,base*6][radarZ%3]; }
function drawMini(){ const c=mctx,W=352,H=352,R=radarRange(),sc=W/2/R; c.clearRect(0,0,W,H); c.save(); c.beginPath(); c.arc(W/2,H/2,W/2-2,0,TAU); c.clip(); c.fillStyle='rgba(6,20,28,.8)'; c.fillRect(0,0,W,H);
  c.save(); c.translate(W/2,H/2); c.scale(sc,sc); c.translate(-B.x,-B.z); c.imageSmoothingEnabled=true; c.drawImage(MAPC,-WORLD_HALF,-WORLD_HALF,WORLD_HALF*2,WORLD_HALF*2); c.restore();
  c.strokeStyle='rgba(255,255,255,.14)'; c.lineWidth=1.5; [0.33,0.66].forEach(f=>{ c.beginPath(); c.arc(W/2,H/2,W/2*f,0,TAU); c.stroke(); });
  const base=RADAR_KM[EQ.radar]*1000; const P2=(x,z)=>[W/2+(x-B.x)*sc,H/2+(z-B.z)*sc];
  for(const s of SHIPS){ if(Math.hypot(s.x-B.x,s.z-B.z)>base*1.02)continue; const q=P2(s.x,s.z); c.save(); c.translate(q[0],q[1]); c.rotate(s.psi); c.fillStyle='#e9eef0'; c.beginPath(); c.moveTo(9,0); c.lineTo(-6,-5); c.lineTo(-6,5); c.closePath(); c.fill(); c.restore(); }
  for(const p of PORTS){ const q=P2(p.px,p.pz); if(Math.hypot(q[0]-W/2,q[1]-H/2)>W/2-8)continue; c.fillStyle='#47bfd6'; c.fillRect(q[0]-6,q[1]-6,12,12); }
  for(const l of LH){ const q=P2(l.x,l.z); if(Math.hypot(q[0]-W/2,q[1]-H/2)>W/2-8)continue; c.fillStyle='#ffe9a0'; c.beginPath(); c.arc(q[0],q[1],5,0,TAU); c.fill(); }
  for(const m of missionMarkers()){ let q=P2(m.x,m.z); const dx=q[0]-W/2,dy=q[1]-H/2,d=Math.hypot(dx,dy),lim=W/2-14; const out=d>lim; if(out){ q=[W/2+dx/d*lim,H/2+dy/d*lim]; } if(m.rival){ if(out)continue; c.save(); c.translate(q[0],q[1]); c.rotate(m.psi); c.fillStyle='#'+m.c.toString(16).padStart(6,'0'); c.beginPath(); c.moveTo(10,0); c.lineTo(-7,-6); c.lineTo(-7,6); c.closePath(); c.fill(); c.restore(); continue; }
    c.fillStyle=m.next?'#ffb25e':'rgba(71,191,214,.85)'; c.beginPath(); c.arc(q[0],q[1],m.next?(out?8:11):(m.dot?4:6),0,TAU); c.fill(); if(m.next&&!out&&MS&&MS.def.type==='regata'){ c.strokeStyle='#ffb25e'; c.lineWidth=2; c.beginPath(); c.arc(q[0],q[1],75*sc+4,0,TAU); c.stroke(); } }
  if(MS&&MS.def.type==='pulito'&&!MS.zoneIn){ const q=P2(MS.cx,MS.cz); c.strokeStyle='rgba(255,178,94,.8)'; c.lineWidth=2; c.setLineDash([6,5]); c.beginPath(); c.arc(q[0],q[1],600*sc,0,TAU); c.stroke(); c.setLineDash([]); }
  const wx=Math.cos(WAVE_DIR),wz=Math.sin(WAVE_DIR); c.strokeStyle='rgba(71,191,214,.8)'; c.fillStyle='rgba(71,191,214,.8)'; c.lineWidth=3; c.beginPath(); c.moveTo(50-wx*20,50-wz*20); c.lineTo(50+wx*20,50+wz*20); c.stroke(); c.beginPath(); c.arc(50+wx*20,50+wz*20,5,0,TAU); c.fill();
  c.fillStyle='rgba(255,255,255,.6)'; c.font='600 20px Inter,sans-serif'; c.textAlign='center'; c.fillText('N',W/2,26);
  c.save(); c.translate(W/2,H/2); c.rotate(B.psi); c.fillStyle='#fff'; c.beginPath(); c.moveTo(14,0); c.lineTo(-10,-9); c.lineTo(-5,0); c.lineTo(-10,9); c.closePath(); c.fill(); c.restore(); c.restore();
  $('#m-rg').textContent=(R>=1000?fmt(R/1000,1):R)+' km'; }
const mkPool=[]; (function(){ const box=$('#mk'); for(let i=0;i<14;i++){ const d=document.createElement('div'); d.style.display='none'; box.appendChild(d); mkPool.push(d); } })(); const mv=new T.Vector3();
function updateMarkers(list){ let n=0; const W=app.clientWidth,H=app.clientHeight; for(const m of list){ if(n>=mkPool.length)break; if(!m.label&&!m.next)continue; mv.set(m.x,m.y||10,m.z).project(camera); if(mv.z>1||Math.abs(mv.x)>1.04||Math.abs(mv.y)>1.04)continue; const d=Math.hypot(m.x-B.x,m.z-B.z); const e=mkPool[n++]; e.style.display=''; e.style.transform='translate('+((mv.x*0.5+0.5)*W).toFixed(1)+'px,'+((-mv.y*0.5+0.5)*H).toFixed(1)+'px) translate(-50%,-100%)'; e.className=m.cls||''; e.textContent=(m.label?m.label+' · ':'')+(d>=1000?fmt(d/1000,1)+' km':Math.round(d)+' m'); }
  for(;n<mkPool.length;n++)mkPool[n].style.display='none'; }
function portMarkers(){ if(MS&&!MS.done)return []; const l=[]; for(const p of PORTS){ const d=Math.hypot(p.px-B.x,p.pz-B.z); if(d<3200)l.push({x:p.px,z:p.pz,y:24,label:p.name,cls:'c1'}); } return l; }
function updateHud(dt){ hudT-=dt; if(hudT>0)return; hudT=0.066;
  el.sv.textContent=Math.round(B.kmh); el.sm.textContent=modeName(B.kmh); el.tb.style.width=(B.tp*100)+'%'; el.tbar.style.bottom=(5+B.tp*(190-58))+'px';
  setBar('bat',EN.bat/EQ.batCap*100); setBar('h2',EN.h2/EQ.h2Cap*100,EN.h2/EQ.h2Cap<0.22?'var(--crit)':'var(--h2)'); setBar('hu',B.hull); setBar('co',B.comfort);
  const range=B.kmh>3?(EN.bat+EN.h2)/Math.max(1,EN.demand*EK)*B.kmh:0; $('#pw').innerHTML='Celle <b>'+Math.round(EN.fc)+'</b> kW · Batteria <b>'+(EN.net>=0?'-':'+')+Math.abs(Math.round(EN.net))+'</b> kW · Sole <b>'+EN.solar.toFixed(1).replace('.',',')+'</b> kW<br>'+(EN.lim<200?'<b style="color:var(--warn)">Batteria scarica: sostenuto dalle sole celle</b>':(range>0?'Autonomia a questa velocità <b>'+Math.round(range)+'</b> km':'Fermo: consumo minimo'));
  const mh=GAME.sb?sbObjective():missionObjective(); $('#m-k').textContent=mh?mh.k:'Navigazione libera'; $('#m-t').textContent=mh?mh.t:'Arcipelago di Bruma'; $('#m-o').textContent=mh?mh.o:(nearPortText()||'Esplora, cerca un porto e accetta una missione.');
  $('#m-r').innerHTML=(mh?mh.rows:[['Stelle',totalStars()+'/'+MIS.length*3],['Crediti',fmt(SAVE.credits)]]).map(r=>'<div><span>'+r[0]+'</span><b>'+r[1]+'</b></div>').join(''); const pb=$('#m-pb'); pb.classList.toggle('hide',!(mh&&mh.prog!==undefined)); if(mh&&mh.prog!==undefined)$('#m-pbb').style.width=Math.round(clamp(mh.prog,0,1)*100)+'%';
  $('#w-clk').textContent=todStr(WX.tod); $('#w-sea').textContent=SEA.name; $('#w-hs').textContent=fmt(SEA.hs,1)+' m'; $('#w-wd').textContent=Math.round(SEA.wind*0.54)+' nodi'; $('#w-tr').textContent=trendTxt[wxTrend()+1]; $('#w-cr').textContent=GAME.sb?'\u2014':fmt(SAVE.credits);
  drawCompass(); drawMini(); }
function nearPortText(){ let b=null,bd=1e12; for(const p of PORTS){ const d=Math.hypot(p.px-B.x,p.pz-B.z); if(d<bd){ bd=d; b=p; } } return b&&bd<3500?b.name+' a '+(bd>=1000?fmt(bd/1000,1)+' km':Math.round(bd)+' m'):''; }

/* ---------- ormeggio ---------- */
function promptOff(){ const p=$('#prompt'); if(!p.classList.contains('hide'))p.classList.add('hide'); GAME.dockPort=null; }
function dockCheck(){ if(GAME.mode!=='play'){ promptOff(); return; } if(GAME.sb){ sbDockCheck(); return; }
  if(!GAME.dockArmed&&GAME.dockFrom&&Math.hypot(B.x-GAME.dockFrom.berth.x,B.z-GAME.dockFrom.berth.z)>110)GAME.dockArmed=true;
  let near=null; for(const p of PORTS){ if(!GAME.dockArmed&&p===GAME.dockFrom)continue; if(Math.hypot(B.x-p.berth.x,B.z-p.berth.z)<60){ near=p; break; } }
  const pr=$('#prompt'); if(!near){ promptOff(); return; } GAME.dockPort=near; pr.classList.remove('hide');
  const touch=app.classList.contains('touch'); const key=touch?'Tocca qui':'Premi <kbd>E</kbd>';
  if(B.kmh>=6){ pr.className='dim'; pr.innerHTML='Rallenta sotto i 6 km/h per ormeggiare a '+near.name; } else if(CAN.open<0.8){ pr.className='dim'; pr.innerHTML='Apri la cupola (<kbd>V</kbd>) per scendere a '+near.name; } else { pr.className=''; pr.innerHTML=key+' per ormeggiare a '+near.name; } }
function tryDock(){ const p=GAME.dockPort; if(GAME.mode!=='play'||!p)return; if(GAME.sb){ if(B.kmh<6){ sbFill(); Snd.bell(); toast('Rifornito e riparato a '+p.name,''); } return; } if(B.kmh>=6||CAN.open<0.8)return; dockNow(p); }
function dockNow(p){ promptOff(); GAME.mode='docking'; GAME.docked=true; GAME.dock={t:0,p,x0:B.x,z0:B.z,psi0:B.psi}; B.tp=0; Snd.bell(); }
function dockAnim(dt){ const d=GAME.dock; d.t+=dt; const u=sstep(0,1.8,d.t); B.x=lerp(d.x0,d.p.berth.x,u); B.z=lerp(d.z0,d.p.berth.z,u); B.psi=d.psi0+angDiff(d.p.berth.psi,d.psi0)*u; if(d.t>=1.9){ GAME.dock=null; arrived(d.p); } }
function arrived(p){ B.x=p.berth.x; B.z=p.berth.z; B.psi=p.berth.psi; GAME.port=p; SAVE.port=p.id; persist(); CAN.want=true; syncCanBtn();
  if(MS&&!MS.done&&MT[MS.def.type].onDock&&MT[MS.def.type].onDock(MS,p))return; openPort(p); }
function teleportDock(p){ resetBoat(p.berth.x,p.berth.z,p.berth.psi); GAME.docked=true; GAME.dock=null; camInit=false; GAME.port=p; CAN.want=true; syncCanBtn(); }
function towHome(fee,msg,target){ const p=target||nearestPort(B.x,B.z); if(MS){ clearMissionObjects(); MS=null; } GAME.lockThrottle=false; hideHold(); SAVE.credits=Math.max(0,SAVE.credits-fee); B.hull=Math.max(B.hull,35); EN.bat=Math.max(EN.bat,EQ.batCap*0.25); EN.h2=Math.max(EN.h2,EQ.h2Cap*0.15); WX.mode=SAVE.wx==='auto'||!SAVE.wx?'auto':'fixed'; teleportDock(p); hideAll(); openPort(p); if(msg)toast(msg,''); persist(); }
function leavePort(){ const p=GAME.port; if(!p)return; closePort(); GAME.docked=false; GAME.mode='play'; GAME.dockFrom=p; GAME.dockArmed=false; B.tp=0; showHud(true); camInit=false; GAME.cam=0; GAME.lockThrottle=!!(MS&&MS.def.type==='regata'&&!MS.go); if(SAVE.stat.missions===0&&!MS)toast('W accelera, A e D sterzano. V apre la cupola','');
  if(!MS||MS.done){ if(SAVE.wx&&SAVE.wx!=='auto'){ WX.mode='fixed'; WX.fixed=+SAVE.wx; } else WX.mode='auto'; } }

/* ---------- menu del porto ---------- */
const TABS=[['missions','Missioni'],['fuel','Rifornimento'],['yard','Officina'],['rest','Riposo'],['log','Registro']]; let ptab='missions';
const todLabel=h=>h>=5&&h<7.5?'Alba':(h<11?'Mattina':(h<14.5?'Mezzogiorno':(h<17?'Pomeriggio':(h<19.5?'Tramonto':'Notte'))));
const starStr=n=>[1,2,3].map(i=>'<i class="'+(i<=n?'on':'')+'">★</i>').join('');
function openPort(p){ GAME.mode='port'; GAME.port=p; show('#port',true); showHud(false); show('#res',false); renderPort(); }
function closePort(){ show('#port',false); }
function renderPort(){ const p=GAME.port; $('#p-n').textContent=p.name; $('#p-k').textContent='Ormeggiato · '+ISL[p.isl].n; $('#p-clk').textContent=todStr(WX.tod); $('#p-cr').textContent=fmt(SAVE.credits); $('#p-st').textContent=totalStars()+'/'+MIS.length*3;
  $('#p-tabs').innerHTML=TABS.map(t=>'<button class="tabb" role="tab" data-tab="'+t[0]+'" aria-selected="'+(t[0]===ptab)+'">'+t[1]+'</button>').join('');
  $('#p-note').textContent=(MS&&!MS.done)?'Missione in corso: '+MS.def.title:(SAVE.stat.missions?'':'Accetta una missione, oppure salpa per esplorare.'); $('#p-sail').textContent=(MS&&!MS.done)?'Riprendi la missione':'Salpa';
  const body=$('#p-body'); body.innerHTML=({missions:tabMissions,fuel:tabFuel,yard:tabYard,rest:tabRest,log:tabLog})[ptab](p); }
function wxLabel(m){ return todLabel(m.tod)+' · '+seaName(hsOf(m.storm)).toLowerCase(); }
function tabMissions(p){ const card=(m,here)=>{ const lock=!isUnlocked(m); const st=missionStars(m.id); return '<div class="mc'+(lock?' lock':'')+'"><div class="top"><span class="ty">'+TYPE_NAME[m.type]+(here?'':' · '+PORTS[m.port].name)+'</span><span class="st">'+starStr(st)+'</span></div><h3>'+m.title+'</h3>'+(here?'<p>'+m.desc+'</p>':'')+'<div class="meta"><span>Premio <b>'+fmt(m.reward)+'</b></span><span>'+wxLabel(m)+'</span>'+(lock?'<span style="color:var(--warn)">Servono '+m.need+' stelle</span>':'')+'</div>'+(here?'<button class="primary go" data-act="start" data-id="'+m.id+'"'+(lock?' disabled':'')+'>'+(lock?'Bloccata':'Accetta e salpa')+'</button>':'')+'</div>'; };
  const here=MIS.filter(m=>m.port===p.id), oth=MIS.filter(m=>m.port!==p.id);
  return '<div class="sec">Missioni di '+p.name+'</div><div class="mlist">'+here.map(m=>card(m,true)).join('')+'</div><div class="sec">Negli altri porti · stelle ottenute '+totalStars()+'</div><div class="mlist">'+oth.map(m=>card(m,false)).join('')+'</div>'; }
function pct(a,b){ return Math.round(a/b*100); }
function tabFuel(){ const bp=pct(EN.bat,EQ.batCap), hp=pct(EN.h2,EQ.h2Cap), up=Math.round(B.hull); const cB=Math.ceil((100-bp)*PRICE.bat), cH=Math.ceil((100-hp)*PRICE.h2), cU=Math.ceil((100-up)*PRICE.hull);
  const row=(n,v,c,col)=>'<div class="fb"><span>'+n+'</span><i><b style="width:'+v+'%;background:'+col+'"></b></i><em>'+v+'%</em></div>';
  const btn=(k,c,label)=>'<button class="ghost btn" data-act="buy" data-k="'+k+'"'+((c<=0||SAVE.credits<=0)?' disabled':'')+'>'+label+(c>0?' · '+fmt(c)+' cr':'')+'</button>';
  return '<div class="sec">Stato della barca</div><div class="fuelbars">'+row('Batteria',bp,cB,'var(--ok)')+row('Idrogeno',hp,cH,'var(--h2)')+row('Scafo',up,cU,'var(--warn)')+'</div><div class="opts">'+btn('bat',cB,'Ricarica la batteria')+btn('h2',cH,'Rifornisci idrogeno')+btn('hull',cU,'Ripara lo scafo')+btn('all',cB+cH+cU,'Fai tutto')+'</div>'
   +'<p style="color:var(--dim);font-size:12.5px;margin:14px 0 0">Se i crediti non bastano, la barca viene riempita fin dove si arriva. Batteria '+fmt(EQ.batCap)+' kWh · idrogeno '+fmt(EQ.h2Cap)+' kWh · celle '+fmt(EQ.fcKw)+' kW. La stazione produce idrogeno con energia solare ed eolica.</p>'; }
function tabYard(){ return '<div class="sec">Migliorie · crediti '+fmt(SAVE.credits)+'</div><div class="rows">'+UPG.map(u=>{ const lv=SAVE.up[u.k]; const max=lv>=u.max; const pr=u.price[lv]; return '<div class="rw"><div><h3>'+u.name+'</h3><p>'+u.desc+'</p><div class="pips">'+Array.from({length:u.max},(_,i)=>'<i class="'+(i<lv?'on':'')+'"></i>').join('')+'</div></div><button class="'+(max?'ghost':'primary')+' btn" data-act="up" data-k="'+u.k+'"'+((max||SAVE.credits<pr)?' disabled':'')+'>'+(max?'Al massimo':'Acquista · '+fmt(pr))+'</button></div>'; }).join('')+'</div>'; }
function tabRest(){ const t=[['Alba',6.2],['Mattina',9],['Mezzogiorno',12.5],['Tramonto',17.8],['Notte',22]]; const busy=MS&&!MS.done; const cur=SAVE.wx||'auto';
  return '<div class="sec">Ora del giorno · adesso '+todStr(WX.tod)+'</div><div class="opts">'+t.map(a=>'<button class="opt" data-act="tod" data-h="'+a[1]+'">'+a[0]+'</button>').join('')+'</div><div class="sec">Meteo per la navigazione libera</div>'
   +(busy?'<p style="color:var(--dim)">Durante una missione il meteo è quello della missione.</p>':'<div class="opts">'+[['auto','Variabile'],['0.06','Sereno'],['0.4','Mosso'],['0.9','Tempesta']].map(a=>'<button class="opt" data-act="wx" data-v="'+a[0]+'" aria-pressed="'+(cur===a[0])+'">'+a[1]+'</button>').join('')+'</div>')
   +'<p style="color:var(--dim);font-size:12.5px;margin:14px 0 0">Il tempo scorre 24 volte più veloce del reale: un giorno intero dura un\u2019ora. Con meteo variabile arrivano perturbazioni a ondate; la tendenza è nel riquadro in alto a destra.</p>'; }
function tabLog(){ const s=SAVE.stat; const g=(a,b)=>'<div><b>'+a+'</b><span>'+b+'</span></div>'; const km=s.dist/1000; return '<div class="sec">Registro di bordo</div><div class="lg">'+g(totalStars()+' / '+MIS.length*3,'Stelle')+g(s.missions,'Missioni riuscite')+g(fmt(km,1)+' km','Distanza navigata')+g(fmt(s.vmax)+' km/h','Velocità massima')+g(fmt(s.co2)+' kg','CO₂ evitata')+g(s.rescued,'Naufraghi salvati')+g(s.plastic,'Rifiuti recuperati')+g(s.deliv,'Consegne')+'</div>'
  +'<p style="color:var(--dim);font-size:12.5px;margin:14px 0 0">La CO₂ evitata è il confronto con un motoscafo diesel della stessa potenza: circa 0,7 kg per kWh di energia meccanica. Questa barca non emette niente: l\u2019unico scarico è vapore acqueo.</p>'; }
$('#p-tabs').addEventListener('click',e=>{ const b=e.target.closest('[data-tab]'); if(!b)return; ptab=b.dataset.tab; renderPort(); });
$('#p-body').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(!b||b.disabled)return; const a=b.dataset.act;
  if(a==='start'){ const m=MIS.find(x=>x.id===b.dataset.id); if(m&&isUnlocked(m)){ Snd.resume(); startMission(m); } }
  else if(a==='buy'){ const k=b.dataset.k; const f=(kk)=>{ const miss=kk==='bat'?100-pct(EN.bat,EQ.batCap):(kk==='h2'?100-pct(EN.h2,EQ.h2Cap):100-B.hull); if(miss<=0)return; const pr=PRICE[kk]; let amt=Math.min(miss,SAVE.credits/pr); amt=Math.max(0,amt); SAVE.credits-=Math.ceil(amt*pr); if(kk==='bat')EN.bat=Math.min(EQ.batCap,EN.bat+EQ.batCap*amt/100); else if(kk==='h2')EN.h2=Math.min(EQ.h2Cap,EN.h2+EQ.h2Cap*amt/100); else B.hull=Math.min(100,B.hull+amt); }; if(k==='all'){ ['bat','h2','hull'].forEach(f); } else f(k); Snd.chime(); persist(); renderPort(); }
  else if(a==='up'){ const u=UPG.find(x=>x.k===b.dataset.k); const lv=SAVE.up[u.k]; if(lv<u.max&&SAVE.credits>=u.price[lv]){ SAVE.credits-=u.price[lv]; SAVE.up[u.k]++; applyUpgrades(); Snd.done(); persist(); renderPort(); } }
  else if(a==='tod'){ WX.tod=+b.dataset.h; updateWeather(0,true); SAVE.tod=WX.tod; Snd.ping(); persist(); renderPort(); }
  else if(a==='wx'){ const v=b.dataset.v; SAVE.wx=v; if(v==='auto'){ WX.mode='auto'; } else { WX.mode='fixed'; WX.fixed=+v; } persist(); renderPort(); } });
$('#p-sail').addEventListener('click',()=>{ Snd.resume(); leavePort(); });

/* ---------- risultati ---------- */
let LASTR=null;
function showResult(R){ LASTR=R; GAME.mode='result'; showHud(false); hideHold(); const d=R.mission; $('#r-k').textContent=TYPE_NAME[d.type]+' · '+d.title; $('#r-h').textContent=R.head; $('#r-s').innerHTML=R.ok?starStr(R.stars):''; $('#r-s').classList.toggle('hide',!R.ok);
  const co2=Math.max(0,Math.round(EN.co2-MS.en0)); $('#r-p').textContent=R.text+(R.ok?' Ricompensa: '+fmt(R.pay)+' crediti.':(R.tow?' Una nave ti rimorchia in porto: 250 crediti di spese.':'')); const lines=R.lines.slice(); lines.push(['CO₂ evitata',fmt(co2)+' kg']);
  $('#r-stats').innerHTML=lines.map(s=>'<div><b>'+s[1]+'</b><span>'+s[0]+'</span></div>').join(''); $('#r-go').textContent=R.tow?'Rimorchio in porto':(GAME.docked?'Vai al porto':'Continua a navigare'); $('#r-again').textContent='Al porto di partenza'; show('#res',true); }
$('#r-go').addEventListener('click',()=>{ Snd.resume(); show('#res',false); const R=LASTR; if(R&&R.tow){ towHome(250,'Rimorchiato in porto',PORTS[R.mission.port]); return; } clearMissionObjects(); MS=null; if(SAVE.wx&&SAVE.wx!=='auto'){ WX.mode='fixed'; WX.fixed=+SAVE.wx; } else WX.mode='auto';
  if(GAME.docked){ openPort(GAME.port); } else { GAME.mode='play'; showHud(true); GAME.dockArmed=true; } });
$('#r-again').addEventListener('click',()=>{ Snd.resume(); show('#res',false); const R=LASTR; clearMissionObjects(); MS=null; if(R&&R.tow){ SAVE.credits=Math.max(0,SAVE.credits-250); B.hull=Math.max(B.hull,35); EN.bat=Math.max(EN.bat,EQ.batCap*0.25); EN.h2=Math.max(EN.h2,EQ.h2Cap*0.15); } WX.mode=SAVE.wx&&SAVE.wx!=='auto'?'fixed':'auto'; if(WX.mode==='fixed')WX.fixed=+SAVE.wx; teleportDock(PORTS[R.mission.port]); openPort(PORTS[R.mission.port]); persist(); });

/* ---------- mappa, pausa, aiuto ---------- */
let mapPrev='play';
function openMap(){ if(!['play'].includes(GAME.mode))return; mapPrev=GAME.mode; GAME.mode='map'; showHud(false); show('#map',true); drawBigMap(); }
function closeMap(){ if(GAME.mode!=='map')return; show('#map',false); GAME.mode='play'; showHud(true); }
function drawBigMap(){ const cv=$('#mapc'), c=cv.getContext('2d'), W=cv.width; c.clearRect(0,0,W,W); c.drawImage(MAPC,0,0,W,W); const k=W/(WORLD_HALF*2); const P2=(x,z)=>[(x+WORLD_HALF)*k,(z+WORLD_HALF)*k];
  c.font='600 22px Inter,sans-serif'; c.textAlign='center'; c.fillStyle='rgba(255,255,255,.4)'; for(let g=-8;g<=8;g+=4){ const q=P2(g*1000,-8700); c.fillText(g+' km',q[0],q[1]+10); }
  for(const I of ISL){ const q=P2(I.x,I.z); c.fillStyle='rgba(255,255,255,.82)'; c.font='600 24px Inter,sans-serif'; c.fillText(I.n,q[0],q[1]+(I.R*k)+34); }
  for(const p of PORTS){ const q=P2(p.px,p.pz); c.fillStyle='#47bfd6'; c.fillRect(q[0]-11,q[1]-11,22,22); c.fillStyle='#071017'; c.font='700 18px Inter'; c.fillText('P',q[0],q[1]+6); c.fillStyle='#bfeaf3'; c.font='700 24px Space Grotesk,Inter'; c.fillText(p.name,q[0],q[1]-20); }
  for(const l of LH){ const q=P2(l.x,l.z); c.fillStyle='#ffe9a0'; c.beginPath(); c.arc(q[0],q[1],9,0,TAU); c.fill(); c.strokeStyle='#071017'; c.lineWidth=3; c.stroke(); }
  for(const s of SHIPS){ if(Math.hypot(s.x-B.x,s.z-B.z)>RADAR_KM[EQ.radar]*1000*1.05)continue; const q=P2(s.x,s.z); c.save(); c.translate(q[0],q[1]); c.rotate(s.psi); c.fillStyle='#fff'; c.beginPath(); c.moveTo(13,0); c.lineTo(-9,-7); c.lineTo(-9,7); c.closePath(); c.fill(); c.restore(); }
  for(const m of missionMarkers()){ const q=P2(m.x,m.z); if(m.rival){ c.save(); c.translate(q[0],q[1]); c.rotate(m.psi); c.fillStyle='#'+m.c.toString(16).padStart(6,'0'); c.beginPath(); c.moveTo(14,0); c.lineTo(-10,-8); c.lineTo(-10,8); c.closePath(); c.fill(); c.restore(); continue; } c.fillStyle=m.next?'#ffb25e':'rgba(71,191,214,.9)'; c.beginPath(); c.arc(q[0],q[1],m.next?14:(m.dot?5:8),0,TAU); c.fill(); if(m.label&&m.next){ c.fillStyle='#ffe0b8'; c.font='700 24px Space Grotesk,Inter'; c.fillText(m.label,q[0],q[1]-22); } }
  const q=P2(B.x,B.z); c.save(); c.translate(q[0],q[1]); c.rotate(B.psi); c.fillStyle='#fff'; c.strokeStyle='#071017'; c.lineWidth=3; c.beginPath(); c.moveTo(20,0); c.lineTo(-14,-12); c.lineTo(-7,0); c.lineTo(-14,12); c.closePath(); c.fill(); c.stroke(); c.restore();
  $('#mleg').innerHTML='<span>▣ Porto con stazione a idrogeno</span><span>● Faro</span><span>▲ Navi</span><span>Vuoi aumentare la portata del radar? Officina → Radar</span>'; }
function setPause(on){ if(GAME.mode==='play'&&on){ GAME.mode='pause'; const act=MS&&!MS.done; $('#abort').classList.toggle('hide',!act); $('#tow').classList.toggle('hide',!!GAME.sb); $('#sb-exit').classList.toggle('hide',!GAME.sb); $('#pa-h').textContent=GAME.sb?'Sandbox in pausa':(act?MS.def.title:'Navigazione sospesa'); $('#pa-p').textContent=GAME.sb?'Tutto è fermo. Puoi tornare al menu senza toccare la partita salvata.':(act?'Missione in pausa.':'Tutto è fermo, anche il tempo del mare.'); show('#pause',true); } else if(GAME.mode==='pause'&&!on){ GAME.mode='play'; show('#pause',false); show('#help',false); } }

/* ---------- comandi ---------- */
const keys=new Set();
addEventListener('keydown',e=>{ if(e.repeat&&['c','m','p','r','v','e','n','b','g'].includes(e.key.toLowerCase()))return; const k=e.key.toLowerCase(); keys.add(k);
  if(GAME.mode==='play'||GAME.mode==='pause'){ if(k==='p'||k==='escape'){ if(!$('#help').classList.contains('hide'))show('#help',false); else setPause(GAME.mode==='play'); e.preventDefault(); } }
  if(GAME.mode==='map'&&(k==='m'||k==='escape')){ closeMap(); e.preventDefault(); }
  if(GAME.mode==='play'){ if(!GAME.lockThrottle){ if(k==='1')B.tp=0.1; else if(k==='2')B.tp=0.36; else if(k==='3')B.tp=1; else if(k===' '){ B.tp=0; e.preventDefault(); } } if(k==='c')cycleCam(); else if(k==='v')toggleCanopy(); else if(k==='e')tryDock(); else if(k==='m')openMap(); else if(k==='r')cycleRadar(); else if(k==='b'&&GAME.sb)sbToggle(); }
  if(k==='g'&&GAME.mode!=='map'){ gfxToggle(); e.preventDefault(); }
  if(k==='n')toggleSnd(); if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)&&GAME.mode==='play')e.preventDefault(); });
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{ keys.clear(); if(GAME.mode==='play')setPause(true); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&GAME.mode==='play')setPause(true); });
function handleInput(dt){ const up=(keys.has('w')||keys.has('arrowup')), dn=(keys.has('s')||keys.has('arrowdown')); if(!GAME.lockThrottle){ if(up)B.tp=Math.min(1,B.tp+0.42*dt); if(dn)B.tp=Math.max(0,B.tp-0.55*dt); } else B.tp=0; GAME.rev=!!(dn&&B.tp<0.02&&B.v<2.5);
  ctl.steerKey=((keys.has('d')||keys.has('arrowright'))?1:0)-((keys.has('a')||keys.has('arrowleft'))?1:0); if(GAME.auto)GAME.auto(dt); }
function cycleCam(){ GAME.cam=(GAME.cam+1)%CAMS.length; toast('Camera: '+CAMS[GAME.cam],''); }
function cycleRadar(){ radarZ=(radarZ+1)%3; }
function toggleSnd(){ Snd.resume(); const on=Snd.toggle(); $('#snd-w').style.display=on?'':'none'; }
$('#b-cam').addEventListener('click',()=>{ if(GAME.mode==='play')cycleCam(); }); $('#b-can').addEventListener('click',()=>{ if(GAME.mode==='play')toggleCanopy(); }); $('#b-snd').addEventListener('click',toggleSnd); $('#b-pau').addEventListener('click',()=>setPause(true)); $('#b-map').addEventListener('click',openMap); $('#miniw').addEventListener('click',cycleRadar); $('#prompt').addEventListener('click',tryDock);
$('#resume').addEventListener('click',()=>setPause(false)); $('#helpb').addEventListener('click',()=>show('#help',true)); $('#help-x').addEventListener('click',()=>show('#help',false)); $('#map-x').addEventListener('click',closeMap);
$('#abort').addEventListener('click',()=>{ show('#pause',false); GAME.mode='play'; abortMission(); }); $('#tow').addEventListener('click',()=>{ show('#pause',false); GAME.mode='play'; towHome(250,'Rimorchiato in porto'); });
// tocco: timone a sinistra, manetta a destra
function updateCompact(){ app.classList.toggle('compact',app.classList.contains('touch')||app.clientWidth<700); } function enableTouch(){ app.classList.add('touch'); updateCompact(); }
if(matchMedia('(pointer: coarse)').matches)enableTouch(); addEventListener('touchstart',enableTouch,{passive:true,once:true}); new ResizeObserver(updateCompact).observe(app); updateCompact();
(function(){ const st=$('#steer'); let id=null,x0=0; st.addEventListener('pointerdown',e=>{ id=e.pointerId; x0=e.clientX; st.setPointerCapture(id); });
  st.addEventListener('pointermove',e=>{ if(e.pointerId!==id)return; touchSteer=clamp((e.clientX-x0)/70,-1,1); el.knob.style.transform='translateX('+(touchSteer*46)+'px)'; });
  const end=e=>{ if(e.pointerId!==id)return; id=null; touchSteer=0; el.knob.style.transform=''; }; st.addEventListener('pointerup',end); st.addEventListener('pointercancel',end);
  const tb=$('#tbar'); let tid=null; const setT=e=>{ if(GAME.lockThrottle)return; const r=tb.getBoundingClientRect(); B.tp=clamp(1-(e.clientY-r.top-24)/(r.height-48),0,1); };
  tb.addEventListener('pointerdown',e=>{ tid=e.pointerId; tb.setPointerCapture(tid); setT(e); }); tb.addEventListener('pointermove',e=>{ if(e.pointerId===tid)setT(e); }); const tend=e=>{ if(e.pointerId===tid)tid=null; }; tb.addEventListener('pointerup',tend); tb.addEventListener('pointercancel',tend);
  $$('#presets .pill').forEach(b=>b.addEventListener('click',()=>{ if(!GAME.lockThrottle)B.tp=+b.dataset.tp; })); })();
// orbita con il mouse (camera libera)
(function(){ let d=null; app.addEventListener('pointerdown',e=>{ if(GAME.mode!=='play')return; if(e.target.closest('button,#steer,#tbar,#presets,.card,label,input,select,#sb,#miniw,#prompt'))return; d={x:e.clientX,y:e.clientY}; if(GAME.cam!==3){ GAME.cam=3; } });
  addEventListener('pointermove',e=>{ if(!d)return; orbit.az-=(e.clientX-d.x)*0.006; orbit.el=clamp(orbit.el+(e.clientY-d.y)*0.005,0.04,1.4); d={x:e.clientX,y:e.clientY}; }); addEventListener('pointerup',()=>d=null);
  app.addEventListener('wheel',e=>{ orbit.r=clamp(orbit.r*Math.exp(e.deltaY*0.001),12,90); },{passive:true}); })();

/* ---------- titolo ---------- */
function startFromTitle(newGame){ Snd.resume(); if(newGame){ SAVE=defaultSave(); HAS_SAVE=false; B.dist=0; EN.co2=0; B.vmax=0; try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }
  applyUpgrades(); EN.bat=Math.min(SAVE.bat,EQ.batCap); EN.h2=Math.min(SAVE.h2,EQ.h2Cap); B.hull=SAVE.hull; WX.tod=SAVE.tod; WX.mode=(SAVE.wx&&SAVE.wx!=='auto')?'fixed':'auto'; if(WX.mode==='fixed')WX.fixed=+SAVE.wx; updateWeather(0,true);
  hideAll(); teleportDock(PORTS[SAVE.port||0]); openPort(PORTS[SAVE.port||0]); }
$('#go').addEventListener('click',()=>startFromTitle(false)); $('#newg').addEventListener('click',()=>{ if($('#newg').dataset.arm==='1'){ startFromTitle(true); } else { $('#newg').dataset.arm='1'; $('#newg').textContent='Conferma: cancella i progressi'; setTimeout(()=>{ $('#newg').dataset.arm=''; $('#newg').textContent='Nuova partita'; },3500); } });

/* ---------- ciclo ---------- */
let last=performance.now(); const prop=[[0,0],[8,0],[55,14],[205,38]]; let emitAcc=0, bowAcc=0, tailAcc=0, saveT=0;
function tick(dt,nr){
  const mode=GAME.mode; const frozen=(mode==='pause'||mode==='map'); GAME.paused=frozen; if(!frozen)GAME.tw+=dt;
  updateWeather(dt);
  if(mode==='play'){ handleInput(dt); } else if(!frozen){ B.tp=0; ctl.steerKey=0; }
  if(!frozen){ if(GAME.sb&&!SB.ships)DYN.length=0; else stepShips(dt); if(mode==='play')missionTick(dt); if(mode==='docking')dockAnim(dt); stepBoat(dt); if(GAME.sb)sbTick(dt); if(mode==='play'){ if(!GAME.sb||SB.col)collideBoat(dt); dockCheck(); saveT+=dt; if(saveT>20){ saveT=0; if(!GAME.sb)persist(); } } worldNight(SEA.night,dt); dolphinTick(dt); updateItems(GAME.tw); bobObjs(GAME.tw); }
  if(mode==='play'&&GAME.hitCd>0){} 
  if(GAME.countT>0){ GAME.countT-=dt; if(GAME.countT<=0)$('#count').style.opacity=0; }
  // trasformazione
  boat.position.set(B.x,B.y,B.z); boat.rotation.set(B.roll,-B.psi,B.pitch,'YZX');
  if(!frozen){ if(CAN.want&&B.kmh>40){ CAN.want=false; syncCanBtn(); toast('Cupola chiusa: oltre i 40 km/h c\u2019è il fermo meccanico',''); } const cg=CAN.want?1:0; CAN.open+=(cg-CAN.open)*(1-Math.exp(-dt*2.6)); if(Math.abs(cg-CAN.open)<0.002)CAN.open=cg; } if(spin.canopy)spin.canopy.rotation.z=0.30*(1-CAN.open);
  const pr=interp(prop,B.kmh); if(!frozen){ if(spin.prop0)spin.prop0.rotation.x+=pr*dt; if(spin.prop1)spin.prop1.rotation.x+=pr*dt; if(spin.radar)spin.radar.rotation.y+=dt*3; }
  updateCamera(dt);
  // luci e acqua
  sky.position.copy(camera.position); skyMat.uniforms.uTime.value=GAME.tw; oceanU.uTime.value=GAME.tw; oceanU.uCenter.value.set(camera.position.x,camera.position.z); oceanU.uCam.value.copy(camera.position);
  const fx=Math.cos(B.psi),fz=Math.sin(B.psi); oceanU.uLampPos.value.set(B.x+fx*8,B.z+fz*8); oceanU.uLampDir.value.set(fx,fz); if(SEA.night>0.35){ lamp.position.set(B.x+fx*9,B.y+4,B.z+fz*9); }
  // spruzzi e scia
  if(!frozen){ const v=Math.hypot(B.vx,B.vz), rough=0.5+SEA.hs*0.18;
    if(v>4){ emitAcc+=dt*clamp(v*2.2,0,70); while(emitAcc>1){ emitAcc-=1; for(const sd of [-1,1]){ const p=bodyPoint(-7.2,sd*1.85); spawn(1,p[0]+(Math.random()-.5)*1.2,0,p[1]+(Math.random()-.5)*1.2,-B.vx*0.02+(Math.random()-.5)*0.6+sd*-fz*0.4,0,-B.vz*0.02+(Math.random()-.5)*0.6+sd*fx*0.4,5+Math.random()*4,1.8+Math.random(),2.2,0.5); } } }
    if(v>7){ bowAcc+=dt*clamp(v*1.4*rough,0,110); while(bowAcc>1){ bowAcc-=1; const sd=Math.random()<0.5?-1:1; const p=bodyPoint(9.2,sd*1.85); const side=1.5+Math.random()*3.5; spawn(0,p[0],B.hs+0.1,p[1],B.vx*0.55-fz*sd*-side*1,2.5+Math.random()*4.5+v*0.05,B.vz*0.55+fx*sd*side*1,0.7+Math.random()*0.8,0.5+Math.random()*0.7,1.6,0.55); } }
    if(v>28){ tailAcc+=dt*clamp((v-28)*3,0,80); while(tailAcc>1){ tailAcc-=1; const sd=Math.random()<0.5?-1:1; const p=bodyPoint(-7.6,sd*1.85); spawn(0,p[0],B.hs+0.2,p[1],-B.vx*0.25+(Math.random()-.5)*2,5+Math.random()*7,-B.vz*0.25+(Math.random()-.5)*2,1.2+Math.random()*0.8,1.2+Math.random(),2.2,0.6); } }
    stepParticles(dt,GAME.tw); }
  rain3.position.copy(camera.position); stepRain(frozen?0:dt,B.vx,B.vz);
  // temporale
  if(SEA.flash&&!frozen){ WX.nextStrike-=dt; if(WX.nextStrike<=0){ WX.nextStrike=5+Math.random()*9; strike(); } }
  if(flash>0){ flash=Math.max(0,flash-dt*(flash>0.5?4:2.5)); } if(boltT>0){ boltT-=dt; bolt.visible=boltT>0; }
  const fl=flash*(0.6+0.4*Math.sin(GAME.tw*70)); skyMat.uniforms.uFlash.value=fl*0.6; oceanU.uFlash.value=fl; sunL.intensity=(GAME.baseSun||1)+fl*2.5; el.fl.style.opacity=(fl*0.22).toFixed(3);
  GAME.vig=Math.max(0,(GAME.vig||0)-dt*1.4); el.vig.style.opacity=GAME.vig.toFixed(2);
  if(toastT>0){ toastT-=dt; if(toastT<=0)$('#alert').className=''; }
  Snd.update(B.kmh,B.tp,SEA,mode!=='play'&&mode!=='pause');
  if(mode==='play'||mode==='pause'||mode==='docking'){ updateHud(dt); updateMarkers(mode==='play'?missionMarkers().concat(portMarkers()):[]); }
  GFX.speed=clamp((B.kmh-110)/100,0,1)*0.9; if(!nr)GFX.render(scene,camera,dt,boat.position);
}
function strike(){ flash=1; const ang=Math.random()*TAU, d=900+Math.random()*1500; const bx=camera.position.x+Math.cos(ang)*d, bz=camera.position.z+Math.sin(ang)*d; let x=bx,y=900,z=bz; const arr=boltGeo.attributes.position.array;
  for(let i=0;i<40;i++){ arr[i*3]=x; arr[i*3+1]=y; arr[i*3+2]=z; x+=(Math.random()-.5)*90; z+=(Math.random()-.5)*90; y-=900/39; if(y<0)y=0; } boltGeo.attributes.position.needsUpdate=true; bolt.visible=true; boltT=0.22; Snd.thunder(d/340); }
let pf=0,pn=0;
function frame(now){ requestAnimationFrame(frame); const raw=Math.max(0,(now-last)/1000), dt=Math.min(0.05,raw); last=now; GFX.dtAvg=GFX.dtAvg?GFX.dtAvg*0.93+raw*0.07:raw; tick(dt); if(GAME.mode==='play'){ pf+=raw; pn++; if(pn>=90){ if(GFX.adapt(pf/pn))resize(); pf=0; pn=0; } } }

/* ---------- sandbox ---------- */
const SB_KEY='albatros19-arcipelago-realistico-sandbox';
const SB=Object.assign({inf:true,inv:true,ships:true,col:true,up:true,tod:9.5,wx:'auto',rate:24},(()=>{ try{ return JSON.parse(localStorage.getItem(SB_KEY))||{}; }catch(e){ return {}; } })());
if(typeof SB.wx!=='number')SB.wx='auto'; if(![0,24,400].includes(SB.rate))SB.rate=24; if(typeof SB.tod!=='number'||!(SB.tod>=0&&SB.tod<=24))SB.tod=9.5;
let SB0=null, sbTpBuilt=false, sbT=0; const sbEl=$('#sb');
function sbSave(){ try{ localStorage.setItem(SB_KEY,JSON.stringify(SB)); }catch(e){} }
function sbFill(){ EN.bat=EQ.batCap; EN.h2=EQ.h2Cap; B.hull=100; }
function sbUpgrades(){ const real=SAVE.up; SAVE.up=SB.up?{fc:3,bat:3,h2:3,hull:3,susp:3,rad:3}:{fc:0,bat:0,h2:0,hull:0,susp:0,rad:0}; try{ applyUpgrades(); } finally{ SAVE.up=real; } }
function sbWxApply(force){ WX.rate=SB.rate; WX.tod=SB.tod; if(SB.wx==='auto'){ WX.mode='auto'; } else { WX.mode='fixed'; WX.fixed=SB.wx; WX.storm=SB.wx; } if(force)updateWeather(0,true); }
function sbObjective(){ return {k:'Sandbox',t:'Arcipelago di Bruma',o:nearPortText()||'Navigazione libera. Premi B per ora, meteo e teletrasporto.',rows:[['Max',Math.round(B.vmax)+' km/h'],['Percorsi',fmt(B.dist/1000,1)+' km']]}; }
function sbDockCheck(){ const pr=$('#prompt'); let near=null; for(const p of PORTS){ if(Math.hypot(B.x-p.berth.x,B.z-p.berth.z)<60){ near=p; break; } } if(!near){ promptOff(); return; } GAME.dockPort=near; pr.classList.remove('hide');
  const key=app.classList.contains('touch')?'Tocca qui':'Premi <kbd>E</kbd>'; if(B.kmh>=6){ pr.className='dim'; pr.innerHTML='Rallenta sotto i 6 km/h per rifornire a '+near.name; } else { pr.className=''; pr.innerHTML=key+' per rifornire e riparare a '+near.name; } }
function sbTick(dt){ SB.tod=WX.tod; if(SB.inf){ EN.bat=EQ.batCap; EN.h2=EQ.h2Cap; } if(SB.inv)B.hull=100; sbT-=dt; if(sbT<=0){ sbT=0.25; if(!sbEl.classList.contains('hide'))sbSync(); } }
function sbOpen(on){ show('#sb',on); $('#b-sb').setAttribute('aria-pressed',on?'true':'false'); if(on)sbSync(); }
/* ---------- pannello grafica ---------- */
const gfxEl=$('#gfx');
function gfxSync(){ const o=GFX.opt; $$('#gfx-q .opt').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.q===o.q))); $$('#gfx-l .opt').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.l===o.look))); $$('#gfx-tg .opt').forEach(b=>b.setAttribute('aria-pressed',String(!!o[b.dataset.k]))); }
function gfxOpen(on){ show('#gfx',on); $('#b-gfx').setAttribute('aria-pressed',on?'true':'false'); if(on)gfxSync(); }
function gfxToggle(){ gfxOpen(gfxEl.classList.contains('hide')); }
GFX.onQuality=function(){ pr0=Math.min(window.devicePixelRatio||1,GFX.dprMax); resize(); gfxSync(); };
GFX.notify=function(t){ toast(t,''); };
setInterval(()=>{ if(!gfxEl.classList.contains('hide')){ const f=GFX.dtAvg>0?1/GFX.dtAvg:0; $('#gfx-fps').textContent=Math.round(f)+' FPS · '+Math.round(GFX.W)+'×'+Math.round(GFX.H); } },500);
function sbToggle(){ sbOpen(sbEl.classList.contains('hide')); }
function sbSync(){ const t=$('#sb-tod'), s=$('#sb-st'); $('#sb-clk').textContent=todStr(WX.tod); if(document.activeElement!==t)t.value=WX.tod; if(document.activeElement!==s)s.value=WX.storm; $('#sb-sea').textContent=SEA.name+' · '+fmt(SEA.hs,1)+' m';
  $$('#sb-rate .opt').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.r===SB.rate)));
  $$('#sb-wx .opt').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.w==='auto'?SB.wx==='auto':(SB.wx!=='auto'&&Math.abs(+b.dataset.w-SB.wx)<0.001))));
  $$('#sb-tg .opt').forEach(b=>b.setAttribute('aria-pressed',String(!!SB[b.dataset.k]))); }
function sbBuildTp(){ if(sbTpBuilt)return; sbTpBuilt=true; const s=$('#sb-tp'); const grp=(l,items)=>{ const g=document.createElement('optgroup'); g.label=l; items.forEach(it=>{ const o=document.createElement('option'); o.value=it[0]; o.textContent=it[1]; g.appendChild(o); }); s.appendChild(g); };
  grp('Porti',PORTS.map((p,i)=>['p:'+i,p.name])); grp('Fari',LH.map((l,i)=>['l:'+i,l.name])); grp('Isole',ISL.map((I,i)=>['i:'+i,I.n])); grp('Mare aperto',[['s:0','Mare aperto, a caso']]); }
function sbTeleport(v){ const [k,n]=String(v).split(':'), i=+n; let x=0,z=0,psi=0,name='';
  if(k==='p'){ const p=PORTS[i]; if(!p)return; name=p.name; x=p.px+p.out[0]*300; z=p.pz+p.out[1]*300; psi=p.th; if(!ptClear(x,z,40)){ const s=findClearSpot(7+i,p.appr,0,150,40); x=s.x; z=s.z; } }
  else if(k==='l'){ const L=LH[i]; if(!L)return; name=L.name; const s=findClearSpot(100+i,L,170,260,70); x=s.x; z=s.z; psi=Math.atan2(L.z-z,L.x-x); }
  else if(k==='i'){ const I=ISL[i]; if(!I)return; name=I.n; const s=findClearSpot(200+i,I,I.R*1.5+120,I.R*1.5+280,70); x=s.x; z=s.z; psi=Math.atan2(I.z-z,I.x-x); }
  else { name='mare aperto'; const s=findClearSpot((Math.random()*1e6)|0,{x:0,z:0},1500,6500,150); x=s.x; z=s.z; psi=Math.random()*TAU; }
  resetBoat(x,z,psi); GAME.docked=false; GAME.dock=null; GAME.port=null; GAME.dockFrom=null; GAME.dockArmed=true; camInit=false; promptOff(); toast('Teletrasporto: '+name,''); }
function startSandbox(){ Snd.resume(); sbBuildTp(); SB0={dist:B.dist,co2:EN.co2,vmax:B.vmax}; GAME.sb=true; if(MS){ clearMissionObjects(); MS=null; } GAME.lockThrottle=false; hideHold();
  B.dist=0; B.vmax=0; EN.co2=0; sbUpgrades(); sbFill(); sbWxApply(true); shipGroup.visible=!!SB.ships;
  const p=PORTS[0]; resetBoat(p.px+p.out[0]*300,p.pz+p.out[1]*300,p.th); GAME.docked=false; GAME.dock=null; GAME.port=null; GAME.dockFrom=null; GAME.dockArmed=true; CAN.want=true; syncCanBtn(); camInit=false; GAME.cam=0;
  hideAll(); GAME.mode='play'; showHud(true); show('#b-sb',true); sbOpen(app.clientWidth>900); toast('Sandbox: B apre il pannello',''); }
function exitSandbox(){ if(!GAME.sb)return; SB.tod=WX.tod; sbSave(); GAME.sb=false; GAME.mode='title'; hideAll(); sbOpen(false); show('#b-sb',false); showHud(false); shipGroup.visible=true;
  if(SB0){ B.dist=SB0.dist; EN.co2=SB0.co2; B.vmax=SB0.vmax; SB0=null; } applyUpgrades(); WX.mode='auto'; WX.rate=24; WX.tod=HAS_SAVE?SAVE.tod:9.2; B.tp=0; B.hull=SAVE.hull; teleportDock(PORTS[0]); updateWeather(0,true); show('#title',true); }
(function(){ const blur=()=>{ if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur(); };
  $('#sbox').addEventListener('click',startSandbox); $('#sb-quit').addEventListener('click',exitSandbox); $('#sb-exit').addEventListener('click',()=>{ show('#pause',false); exitSandbox(); });
  $('#b-sb').addEventListener('click',sbToggle); $('#b-gfx').addEventListener('click',()=>{ gfxToggle(); blur(); }); $('#gfx-x').addEventListener('click',()=>{ gfxOpen(false); blur(); }); $('#gfxt').addEventListener('click',()=>gfxOpen(true)); $('#gfxp').addEventListener('click',()=>gfxOpen(true));
    $('#gfx-q').addEventListener('click',e=>{ const b=e.target.closest('.opt'); if(b){ GFX.setQuality(+b.dataset.q); blur(); } }); $('#gfx-l').addEventListener('click',e=>{ const b=e.target.closest('.opt'); if(b){ GFX.setLook(+b.dataset.l); blur(); } }); $('#gfx-tg').addEventListener('click',e=>{ const b=e.target.closest('.opt'); if(b){ GFX.toggle(b.dataset.k); blur(); } }); $('#sb-x').addEventListener('click',()=>{ sbOpen(false); blur(); });
  const tod=$('#sb-tod'); tod.addEventListener('input',()=>{ WX.tod=+tod.value; SB.tod=WX.tod; $('#sb-clk').textContent=todStr(WX.tod); }); tod.addEventListener('change',()=>{ updateWeather(0,true); sbSave(); blur(); });
  $$('#sb-tq .opt').forEach(b=>b.addEventListener('click',()=>{ WX.tod=SB.tod=+b.dataset.h; updateWeather(0,true); sbSync(); sbSave(); blur(); }));
  $$('#sb-rate .opt').forEach(b=>b.addEventListener('click',()=>{ SB.rate=+b.dataset.r; WX.rate=SB.rate; sbSync(); sbSave(); blur(); }));
  $$('#sb-wx .opt').forEach(b=>b.addEventListener('click',()=>{ SB.wx=b.dataset.w==='auto'?'auto':+b.dataset.w; sbWxApply(false); updateWeather(0,true); sbSync(); sbSave(); blur(); }));
  const st=$('#sb-st'); st.addEventListener('input',()=>{ SB.wx=+st.value; WX.mode='fixed'; WX.fixed=SB.wx; WX.storm=SB.wx; }); st.addEventListener('change',()=>{ updateWeather(0,true); sbSync(); sbSave(); blur(); });
  $('#sb-go').addEventListener('click',()=>{ sbTeleport($('#sb-tp').value); blur(); }); $('#sb-tp').addEventListener('change',blur);
  $('#sb-fill').addEventListener('click',()=>{ sbFill(); Snd.bell(); toast('Energia al massimo, scafo riparato',''); blur(); });
  $$('#sb-tg .opt').forEach(b=>b.addEventListener('click',()=>{ const k=b.dataset.k; SB[k]=!SB[k]; if(k==='ships'){ shipGroup.visible=SB.ships; if(!SB.ships)DYN.length=0; } if(k==='up'){ sbUpgrades(); sbFill(); } sbSync(); sbSave(); blur(); })); })();

/* ---------- avvio ---------- */
loadSave(); applyUpgrades(); if(HAS_SAVE){ $('#go').dataset.has='1'; $('#newg').classList.remove('hide'); }
const nRocks=buildWorld(); resize(); resetBoat(0,0,0); GAME.mode='title'; WX.tod=HAS_SAVE?SAVE.tod:9.2; updateWeather(0,true);
// la barca resta ormeggiata davanti a Porto Bruma mentre si carica il modello
{ const p=PORTS[0]; teleportDock(p); }
loadBoat().then(()=>{ $('#sbox').disabled=false; const b=$('#go'); b.disabled=false; b.textContent=HAS_SAVE?'Continua':'Inizia'; $('#load').classList.add('hide'); }).catch(err=>{ console.error(err); $('#go').textContent='Modello non disponibile'; });
requestAnimationFrame(t=>{ last=t; frame(t); });
window.__game={SB,startSandbox,exitSandbox,sbTeleport,sbFill,sbOpen,sbSync,CAN,toggleCanopy,B,EN,EQ,GAME,SEA,WX,SAVE:()=>SAVE,PORTS,ISL,LH,MIS,SHIPS,OBST,DYN,tick,orbit,scene,camera,boat,spin,ctl,CTL:ctl,startMission,finishMission,towHome,openPort,startFromTitle,missionMarkers,landSd,ptClear,segClear,genGates,get MS(){return MS;},setPause,updateWeather,waveH,applyUpgrades,teleportDock,dockNow,leavePort,showResult,nRocks,MT,persist,groundH,openMap,closeMap,cycleCam,MAPC};
})();
