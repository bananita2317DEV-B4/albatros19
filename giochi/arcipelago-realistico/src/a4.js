
/* =====================================================================
   PROFILO, MIGLIORIE, MISSIONI
   ===================================================================== */
const SAVE_KEY='albatros19-arcipelago-realistico-v1';
const UPG=[
 {k:'fc',name:'Celle a combustibile',desc:'Più potenza continua dalle celle: +15% per livello (base 385 kW). In crociera la barca si sostiene meglio e la batteria si ricarica più in fretta.',max:3,price:[1400,2800,4800]},
 {k:'bat',name:'Batteria maggiorata',desc:'+20% di capacità per livello (base 424 kWh): più sprint prima di dover rifornire.',max:3,price:[1200,2400,4200]},
 {k:'h2',name:'Serbatoio idrogeno',desc:'+25% di idrogeno per livello (base 832 kWh): più autonomia in crociera.',max:3,price:[1000,2200,3800]},
 {k:'hull',name:'Scafo rinforzato',desc:'Compositi e schiuma strutturale: -22% di danni da onde e urti per livello.',max:3,price:[1500,3000,5000]},
 {k:'susp',name:'Ammortizzatori attivi',desc:'Smorzano i colpi sulle onde: più comfort e meno danni da impatto. Utile per carichi delicati.',max:3,price:[900,1900,3400]},
 {k:'rad',name:'Radar a lunga portata',desc:'Portata 1,5 km, poi 2,2, 3 e 4 km: vedi scogli e navi molto prima.',max:3,price:[800,1600,2800]}];
function defaultSave(){ return {credits:1500,stars:{},up:{fc:0,bat:0,h2:0,hull:0,susp:0,rad:0},stat:{dist:0,co2:0,missions:0,rescued:0,plastic:0,vmax:0,deliv:0,time:0},bat:424,h2:832,hull:100,tod:9.2,port:0,wx:'auto'}; }
let SAVE=defaultSave(), HAS_SAVE=false;
function loadSave(){ try{ const j=JSON.parse(localStorage.getItem(SAVE_KEY)); if(j&&j.up){ const d=defaultSave(); SAVE=Object.assign(d,j,{up:Object.assign(d.up,j.up),stat:Object.assign(d.stat,j.stat)}); HAS_SAVE=true; return true; } }catch(e){} return false; }
function persist(){ try{ SAVE.bat=EN.bat; SAVE.h2=EN.h2; SAVE.hull=B.hull; SAVE.stat.dist=B.dist; SAVE.stat.co2=EN.co2; SAVE.stat.vmax=Math.max(SAVE.stat.vmax,B.vmax); SAVE.tod=WX.tod; localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE)); }catch(e){} }
function applyUpgrades(){ const u=SAVE.up; EQ.fcKw=385*(1+0.15*u.fc); EQ.batCap=424*(1+0.2*u.bat); EQ.h2Cap=832*(1+0.25*u.h2); EQ.dmgMul=1-0.22*u.hull; EQ.susp=u.susp; EQ.radar=u.rad; EN.bat=Math.min(EN.bat,EQ.batCap); EN.h2=Math.min(EN.h2,EQ.h2Cap); }
const totalStars=()=>Object.values(SAVE.stars).reduce((a,b)=>a+b,0);
const PRICE={bat:3,h2:9,hull:22};

/* ---------- elenco missioni ---------- */
const TYPE_NAME={regata:'Regata',consegna:'Consegna',soccorso:'Soccorso',pulito:'Mare pulito',record:'Miglio lanciato',fari:'Rotta dei fari'};
const MIS=[
 {id:'m1',port:0,type:'regata',title:'Regata d\u2019esordio',desc:'Cinque boe attorno a Bruma contro due rivali. Mare calmo: trova il ritmo tra manetta e timone. Chiudi nei primi tre per salire sul podio.',reward:800,need:0,tod:9.5,storm:0.05,n:5,leg:[1300,2300],seed:101,rivals:[{n:'Marlin',c:0xd04a3a,kmh:112},{n:'Sirena',c:0x2f8fd0,kmh:104}]},
 {id:'m2',port:0,type:'consegna',title:'Farmaci per Capo Vento',desc:'Porta il carico refrigerato al porto di Capo Vento. Il carico soffre i colpi: tieni il comfort alto e arriva in tempo.',reward:900,need:0,tod:10.5,storm:0.16,to:1,limit:380},
 {id:'m3',port:0,type:'pulito',title:'Baia pulita',desc:'Plastica alla deriva al largo di Bruma. Rallenta sotto i 70 km/h e passa vicino ai rifiuti per recuperarli.',reward:700,need:0,tod:8.3,storm:0.08,n:12,limit:330,seed:103},
 {id:'m4',port:1,type:'record',title:'Miglio lanciato',desc:'Un miglio nautico (1852 m) in linea retta, a favore di mare. Entra tra le boe di partenza già lanciato e tieni la rotta. Serve la velocità media più alta.',reward:1200,need:3,tod:7.2,storm:0.04,seed:104,stars:[165,185,198]},
 {id:'m5',port:1,type:'regata',title:'Regata dei venti',desc:'Sei boe con mare mosso e tre rivali che non regalano nulla. Taglia le curve con giudizio: le onde rallentano chi le prende di prua.',reward:1500,need:3,tod:14,storm:0.36,n:6,leg:[1500,2600],seed:105,rivals:[{n:'Marlin',c:0xd04a3a,kmh:122},{n:'Sirena',c:0x2f8fd0,kmh:118},{n:'Corsaro',c:0x3aa86b,kmh:114}]},
 {id:'m6',port:1,type:'soccorso',title:'Peschereccio in avaria',desc:'Un peschereccio chiede aiuto in mare agitato. Raggiungilo, ferma la barca sotto gli 8 km/h con la cupola aperta e imbarca i naufraghi. Poi portali a Capo Vento.',reward:1800,need:5,tod:17.2,storm:0.56,seed:106,to:1},
 {id:'m7',port:2,type:'consegna',title:'Consegna notturna',desc:'Un trapianto da portare a Scoglio Alto prima dell\u2019alba. È notte: guarda il radar, evita gli scogli, tieni il carico stabile.',reward:2100,need:7,tod:22.5,storm:0.22,to:3,limit:520},
 {id:'m8',port:2,type:'fari',title:'La rotta dei fari',desc:'Tre fari da toccare nel buio, in ordine, e poi di nuovo al porto. Le luci ti guidano, gli scogli no.',reward:2200,need:8,tod:21.8,storm:0.2,seed:108,par:760},
 {id:'m9',port:2,type:'pulito',title:'Marea di plastica',desc:'Dopo la perturbazione il mare ha portato molta più plastica. Sedici rifiuti sparsi: servono manovre precise e un occhio al tempo.',reward:1700,need:10,tod:16.5,storm:0.3,n:16,limit:360,seed:109},
 {id:'m10',port:3,type:'soccorso',title:'Soccorso in tempesta',desc:'Una barca a vela in difficoltà nel cuore della tempesta. Onde alte, poca visibilità e fulmini: il tuo compito più duro.',reward:3000,need:12,tod:18.4,storm:0.84,seed:110,to:3},
 {id:'m11',port:3,type:'regata',title:'Gran Premio dell\u2019Arcipelago',desc:'Sette boe in giro per tutto l\u2019arcipelago contro tre piloti veloci. Gestisci anche l\u2019energia: lo sprint continuo svuota la batteria.',reward:3500,need:15,tod:11.5,storm:0.42,n:7,leg:[2200,3400],seed:111,rivals:[{n:'Marlin',c:0xd04a3a,kmh:138},{n:'Sirena',c:0x2f8fd0,kmh:133},{n:'Corsaro',c:0x3aa86b,kmh:128}]},
 {id:'m12',port:3,type:'record',title:'Record assoluto',desc:'Di nuovo il miglio lanciato, con soglie più alte. Per i tre stelle serve il mare quasi perfetto e una linea pulita fino alla boa.',reward:4000,need:18,tod:6.4,storm:0.03,seed:112,stars:[185,200,208]}];
MIS.forEach(m=>{ if(m.type==='soccorso'&&m.to===undefined)m.to=m.port; });

/* ---------- oggetti 3D di missione ---------- */
const MKG=new T.Group(); scene.add(MKG);
const beamGeo=new T.CylinderGeometry(7,7,320,20,1,true), ringGeo=new T.RingGeometry(62,70,72), buoyGeo=new T.CylinderGeometry(1.6,2.4,9,16), topGeo=new T.SphereGeometry(2.2,14,10);
const beamMats=[new T.MeshBasicMaterial({color:0xff8a1f,transparent:true,opacity:0.42,depthWrite:false,side:T.DoubleSide,fog:false}),new T.MeshBasicMaterial({color:0x1fa8c9,transparent:true,opacity:0.22,depthWrite:false,side:T.DoubleSide,fog:false}),new T.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:0.4,depthWrite:false,side:T.DoubleSide,fog:false}),new T.MeshBasicMaterial({color:0x34d399,transparent:true,opacity:0.4,depthWrite:false,side:T.DoubleSide,fog:false})];
const ringMats=[new T.MeshBasicMaterial({color:0xff8a1f,transparent:true,opacity:0.85,depthWrite:false}),new T.MeshBasicMaterial({color:0x1fa8c9,transparent:true,opacity:0.45,depthWrite:false}),new T.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:0.7,depthWrite:false}),new T.MeshBasicMaterial({color:0x34d399,transparent:true,opacity:0.7,depthWrite:false})];
const buoyMat=new T.MeshStandardMaterial({color:0xe8571c,roughness:0.5,metalness:0.1}), bandMat=new T.MeshStandardMaterial({color:0xf4f1ea,roughness:0.5});
function mkGateObj(x,z){ const o=new T.Group(); const beam=new T.Mesh(beamGeo,beamMats[1]); beam.position.y=160; const ring=new T.Mesh(ringGeo,ringMats[1]); ring.rotation.x=-PI/2; ring.position.y=0.6;
  const buoy=new T.Group(); const b1=new T.Mesh(buoyGeo,buoyMat); b1.position.y=2; const b2=new T.Mesh(new T.CylinderGeometry(2.05,2.15,1.6,16),bandMat); b2.position.y=3; const b3=new T.Mesh(topGeo,bandMat); b3.position.y=7.2; buoy.add(b1,b2,b3);
  o.add(beam,ring,buoy); o.position.set(x,0,z); o.userData={beam,ring,buoy}; MKG.add(o); return o; }
function setGateStyle(o,k){ o.userData.beam.material=beamMats[k]; o.userData.ring.material=ringMats[k]; }
const smallBeamGeo=new T.CylinderGeometry(2.2,2.2,260,10,1,true), pRingGeo=new T.RingGeometry(40,45,48), poleGeo=new T.CylinderGeometry(1.2,1.6,12,10);
function mkPortObj(p){ const o=new T.Group(); const beam=new T.Mesh(smallBeamGeo,beamMats[1]); beam.position.y=130; const ring=new T.Mesh(pRingGeo,ringMats[1]); ring.rotation.x=-PI/2; ring.position.y=0.5; o.add(beam,ring); o.position.set(p.berth.x,0,p.berth.z); MKG.add(o); return o; }
function mkPoleObj(x,z,k){ const o=new T.Group(); const beam=new T.Mesh(smallBeamGeo,beamMats[k]); beam.position.y=130; const pole=new T.Mesh(poleGeo,buoyMat); pole.position.y=3; o.add(beam,pole); o.position.set(x,0,z); MKG.add(o); return o; }
function bobObjs(tw){ for(const o of MKG.children){ const u=o.userData; if(u&&u.buoy){ const h=waveH(o.position.x,o.position.z,tw); u.buoy.position.y=h*0.9; u.ring.position.y=0.6+h*0.3; } if(u&&u.bob){ o.position.y=waveH(o.position.x,o.position.z,tw)*0.9; } } }
/* rifiuti */
const itemGeo=new T.BoxGeometry(1.4,0.45,0.9), itemMat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.5}), flagGeo=new T.CylinderGeometry(0.09,0.09,6,5); flagGeo.translate(0,3,0); const flagMat=new T.MeshBasicMaterial({color:0xff7a1a});
const itemIM=new T.InstancedMesh(itemGeo,itemMat,24), flagIM=new T.InstancedMesh(flagGeo,flagMat,24); itemIM.visible=flagIM.visible=false; itemIM.frustumCulled=flagIM.frustumCulled=false; scene.add(itemIM,flagIM);
{ const c=new T.Color(); const cs=[0x3a8fd9,0xf4f1ea,0xe8a13a,0x4cb782]; for(let i=0;i<24;i++){ c.set(cs[i%4]).convertSRGBToLinear(); itemIM.setColorAt(i,c); } }
const idum=new T.Object3D();
function updateItems(tw){ if(!MS||MS.def.type!=='pulito')return; const its=MS.items; for(let i=0;i<its.length;i++){ const it=its[i]; const y=waveH(it.x,it.z,tw); idum.position.set(it.x,y+0.1,it.z); idum.rotation.set(Math.sin(tw*1.3+i)*0.2,i*1.7+tw*0.1,Math.cos(tw*1.1+i)*0.2); const s=it.on?1:0; idum.scale.set(s,s,s); idum.updateMatrix(); itemIM.setMatrixAt(i,idum.matrix); idum.position.y=y; idum.rotation.set(0,0,0); idum.updateMatrix(); flagIM.setMatrixAt(i,idum.matrix); }
  itemIM.count=flagIM.count=its.length; itemIM.instanceMatrix.needsUpdate=true; flagIM.instanceMatrix.needsUpdate=true; if(itemIM.instanceColor)itemIM.instanceColor.needsUpdate=true; }
/* rivali */
function mkRival(color){ const g=new T.Group(); const hm=stdMat(color,0.35,0.2), dk=stdMat(0x20262c,0.4,0.3);
  for(const sd of [-1,1]){ const h=new T.Mesh(hullGeo(17,1.8,1.5,1.6),hm); h.position.set(0,-0.55,sd*1.9); g.add(h); }
  const dm=new T.Mesh(new T.BoxGeometry(12,0.45,6.4),stdMat(0xe9e6df,0.6)); dm.position.set(0.5,1.15,0); g.add(dm);
  const cb=new T.Mesh(new T.BoxGeometry(6.5,1.2,2.8),dk); cb.position.set(2.2,1.95,0); g.add(cb); const rf=new T.Mesh(new T.BoxGeometry(5,0.2,3),hm); rf.position.set(-1,2.65,0); g.add(rf);
  const fin=new T.Mesh(new T.BoxGeometry(2.2,2.4,0.15),hm); fin.position.set(-5,2.4,0); g.add(fin); scene.add(g); return g; }

/* ---------- generazione dei percorsi ---------- */
function genGates(seed,port,n,lmin,lmax){ const rnd=mulberry(seed); const A=port.appr;
  for(let attempt=0;attempt<90;attempt++){ const pts=[]; let prev=A,ok=true;
    for(let i=0;i<n-1&&ok;i++){ let p=null; for(let t=0;t<140;t++){ const ang=rnd()*TAU, L=lmin+rnd()*(lmax-lmin), x=prev.x+Math.cos(ang)*L, z=prev.z+Math.sin(ang)*L; if(Math.abs(x)>7400||Math.abs(z)>7400)continue; if(!ptClear(x,z,320)||portZone(x,z,0))continue; if(!segClear(prev.x,prev.z,x,z,200))continue;
        if(i>0){ const a1=Math.atan2(prev.z-pts[i-1].z,prev.x-pts[i-1].x), a2=Math.atan2(z-prev.z,x-prev.x); if(Math.abs(angDiff(a2,a1))>2.5)continue; } p={x,z}; break; }
      if(!p){ ok=false; break; } pts.push(p); prev=p; }
    if(ok&&segClear(prev.x,prev.z,A.x,A.z,200)){ pts.push({x:A.x,z:A.z}); return pts; } }
  return [{x:A.x+Math.cos(port.th+1)*1500,z:A.z+Math.sin(port.th+1)*1500},{x:A.x+Math.cos(port.th-1)*2200,z:A.z+Math.sin(port.th-1)*2200},{x:A.x,z:A.z}]; }
function lightGates(port){ const pts=[]; const order=[...LH]; // i tre fari più vicini fra loro, dal più vicino al porto
  order.sort((a,b)=>Math.hypot(a.x-port.px,a.z-port.pz)-Math.hypot(b.x-port.px,b.z-port.pz)); const pick=order.slice(0,3);
  pick.forEach(l=>{ const I=ISL[l.isl]; const base=Math.atan2(l.z-I.z,l.x-I.x); let best=null; for(const off of [0,0.35,-0.35,0.7,-0.7,1.05,-1.05]){ for(const d of [260,330,420]){ const x=l.x+Math.cos(base+off)*d, z=l.z+Math.sin(base+off)*d; if(ptClear(x,z,150)){ best={x,z}; break; } } if(best)break; } pts.push(best||{x:l.x+Math.cos(base)*400,z:l.z+Math.sin(base)*400}); });
  pts.push({x:port.appr.x,z:port.appr.z}); return pts; }
function findClearSpot(seed,from,dmin,dmax,margin,test){ const rnd=mulberry(seed); for(let t=0;t<800;t++){ const ang=rnd()*TAU, L=dmin+rnd()*(dmax-dmin), x=from.x+Math.cos(ang)*L, z=from.z+Math.sin(ang)*L; if(Math.abs(x)>7600||Math.abs(z)>7600)continue; if(!ptClear(x,z,margin))continue; if(test&&!test(x,z))continue; return {x,z}; } return {x:from.x+Math.cos(from.th||0)*dmin,z:from.z+Math.sin(from.th||0)*dmin}; }
function findCorridor(seed,len,margin){ const rnd=mulberry(seed), ang=WAVE_DIR, dx=Math.cos(ang), dz=Math.sin(ang);
  for(let t=0;t<1500;t++){ const x=(rnd()-0.5)*2*5600, z=(rnd()-0.5)*2*5600; const sx=x-dx*1500,sz=z-dz*1500, ex=x+dx*(len+500), ez=z+dz*(len+500); if(Math.abs(sx)>8200||Math.abs(sz)>8200||Math.abs(ex)>8200||Math.abs(ez)>8200)continue; if(segClear(sx,sz,ex,ez,margin))return {x,z,dx,dz,ang}; }
  return {x:-3200*dx,z:-3200*dz,dx,dz,ang}; }

/* ---------- gestione della missione in corso ---------- */
let MS=null; const MT={};
const FINISH_LABEL={hull:'Scafo distrutto',energy:'Energia esaurita',time:'Tempo scaduto',abort:'Missione abbandonata'};
function clearMissionObjects(){ MKG.clear(); itemIM.visible=flagIM.visible=false; if(MS){ (MS.rivals||[]).forEach(r=>scene.remove(r.g)); if(MS.bShip)scene.remove(MS.bShip); } }
function missionStars(id){ return SAVE.stars[id]||0; }
function isUnlocked(m){ return totalStars()>=m.need; }
function setWeatherFor(d){ WX.mode='fixed'; WX.fixed=d.storm; WX.tod=d.tod; updateWeather(0,true); }
function startMission(def){
  clearMissionObjects(); closePort(); const port=PORTS[def.port];
  MS={def,t:0,started:false,done:false,hit0:GAME.hitDmg||0,slam0:GAME.slams||0,en0:EN.co2,dist0:B.dist,markers:[],prog:0,rivals:[],cd:0,go:true,vmax:0};
  setWeatherFor(def); GAME.hitCd=0; GAME.lockThrottle=false;
  MT[def.type].init(MS,port);
  GAME.docked=false; GAME.mode='play'; GAME.cam=0; camInit=false; GAME.dockArmed=false; GAME.dockFrom=port; hideAll(); showHud(true); B.tp=0; B.v=0; B.vx=B.vz=0; B.yaw=0;
  syncWorldToBoat(); return MS; }
function missionObjective(){ return MS&&!MS.done?MT[MS.def.type].hud(MS):null; }
function finishMission(ok,why,info){ if(!MS||MS.done)return; MS.done=true; GAME.lockThrottle=false; const d=MS.def; const R=MT[d.type].result(MS,ok,why,info);
  const prev=SAVE.stars[d.id]||0; const stars=ok?R.stars:0; let pay=0; if(stars>0){ pay=Math.round(d.reward*(0.4+0.2*stars)*(prev?0.5:1)); SAVE.credits+=pay; SAVE.stars[d.id]=Math.max(prev,stars); SAVE.stat.missions++; if(d.type==='consegna')SAVE.stat.deliv++; }
  R.pay=pay; R.stars=stars; R.ok=ok&&stars>0; R.mission=d; R.tow=!ok&&(why==='hull'||why==='energy'||why==='stranded'); persist(); showResult(R); ok&&stars>0?Snd.done():Snd.fail(); }
function abortMission(){ if(!MS)return; clearMissionObjects(); MS=null; GAME.lockThrottle=false; WX.mode='auto'; toast('Missione abbandonata',''); hideHold(); }
function missionTick(dt){ if(!MS||MS.done||GAME.mode!=='play')return; const d=MS.def; if(!MS.started&&B.kmh>2&&MS.go)MS.started=true; MT[d.type].tick(MS,dt);
  if(!MS||MS.done)return; if(B.hull<=0)finishMission(false,'hull'); else if(EN.bat<=0.3&&EN.h2<=0.3&&B.kmh<1.5){ MS.strand=(MS.strand||0)+dt; if(MS.strand>4)finishMission(false,'energy'); } }
function missionMarkers(){ return MS&&!MS.done?MT[MS.def.type].markers(MS):[]; }
const rankLabel=n=>n+'°';
function stageHit(){ return (GAME.hitDmg||0)-(MS?MS.hit0:0); }
function stageSlams(){ return (GAME.slams||0)-(MS?MS.slam0:0); }

/* ----- Regata e rotta dei fari ----- */
MT.regata={
  init(S,port){ const d=S.def; S.gates=d.type==='fari'?lightGates(port):genGates(d.seed,port,d.n,d.leg[0],d.leg[1]); S.gi=0; S.gobjs=S.gates.map(g=>mkGateObj(g.x,g.z)); S.legs=[]; let px=port.appr.x,pz=port.appr.z,tot=0; S.gates.forEach(g=>{ const L=Math.hypot(g.x-px,g.z-pz); S.legs.push(L); tot+=L; px=g.x;pz=g.z; }); S.total=tot;
    const sx0=port.appr.x+port.out[0]*190, sz0=port.appr.z+port.out[1]*190; const g0=S.gates[0], psi=Math.atan2(g0.z-sz0,g0.x-sx0); resetBoat(sx0,sz0,psi); GAME.camSnap=true;
    const px_=-Math.sin(psi), pz_=Math.cos(psi); (d.rivals||[]).forEach((rv,i)=>{ const off=(i%2?1:-1)*(55+Math.floor(i/2)*55); const g=mkRival(rv.c); const r={g,n:rv.n,c:rv.c,kmh:rv.kmh,x:sx0+px_*off-Math.cos(psi)*30,z:sz0+pz_*off-Math.sin(psi)*30,psi,v:0,gi:0,fin:false,finT:0,yaw:0,y:0,pitch:0,roll:0,ph:Math.random()*6}; S.rivals.push(r); });
    S.cd=4.2; S.go=false; S.lastCd=5; GAME.lockThrottle=true; S.par=d.par||(tot/(46/3.6)); markGates(S); },
  tick(S,dt){ const d=S.def;
    if(!S.go){ S.cd-=dt; const n=Math.ceil(S.cd); if(n!==S.lastCd){ S.lastCd=n; if(n>0&&n<=3){ showCount(String(n)); Snd.count(); } if(n<=0){ showCount('VIA!'); Snd.go(); } } if(S.cd<=0){ S.go=true; GAME.lockThrottle=false; MS.started=true; } stepRivals(S,dt,false); return; }
    S.t+=dt; stepRivals(S,dt,true);
    const g=S.gates[S.gi]; if(g&&Math.hypot(g.x-B.x,g.z-B.z)<75){ S.gi++; S.gobjs[S.gi-1].visible=false; if(S.gi>=S.gates.length){ S.finT=S.t; S.place=1+S.rivals.filter(r=>r.fin).length; finishMission(true,'ok'); return; } markGates(S); Snd.chime(); toast((d.type==='fari'?'Faro ':'Boa ')+S.gi+' di '+S.gates.length,'good'); }
    S.rank=1+S.rivals.filter(r=>progOf(S,r.gi,r.x,r.z)>progOf(S,S.gi,B.x,B.z)).length; },
  hud(S){ const d=S.def,g=S.gates[Math.min(S.gi,S.gates.length-1)],dist=Math.hypot(g.x-B.x,g.z-B.z); const lbl=d.type==='fari'?'Faro':'Boa';
    const o=!S.go?'Allineati alla partenza':lbl+' '+(S.gi+1)+' di '+S.gates.length+' · '+(dist>=1000?fmt(dist/1000,2)+' km':Math.round(dist)+' m');
    const rows=[['Tempo',fmtTime(S.t)]]; if(S.rivals.length)rows.push(['Posizione',(S.rank||1)+'/'+(S.rivals.length+1)]); else rows.push(['Obiettivo',fmtTime(S.par)]);
    return {k:TYPE_NAME[d.type],t:d.title,o,rows,prog:S.gi/S.gates.length}; },
  markers(S){ const m=[]; S.gates.forEach((g,i)=>{ if(i>=S.gi)m.push({x:g.x,z:g.z,y:30,label:i===S.gi?(S.def.type==='fari'?'Faro '+(i+1):'Boa '+(i+1)):'',cls:i===S.gi?'':'c1',next:i===S.gi,r:i===S.gi?12:6}); }); S.rivals.forEach(r=>m.push({x:r.x,z:r.z,y:6,label:r.n,cls:'c2',next:false,rival:true,c:r.c,psi:r.psi})); return m; },
  result(S,ok,why){ const d=S.def; if(!ok)return {head:FINISH_LABEL[why]||'Non completata',text:why==='hull'?'Gli urti hanno compromesso lo scafo.':(why==='energy'?'Batteria e idrogeno esauriti. Ti hanno rimorchiato in porto.':'Hai lasciato la gara.'),stars:0,lines:[['Boe',S.gi+' / '+S.gates.length],['Tempo',fmtTime(S.t||0)]]};
    const hull=B.hull; let stars=0,txt='';
    if(S.rivals.length){ const p=S.place; stars=p===1?(hull>=50?3:2):(p===2?2:(p===3?1:0)); txt=p===1?'Vittoria. Hai tagliato il traguardo davanti a tutti.':(p<=3?'Sul podio, in '+p+'ª posizione.':'Fuori dal podio: i rivali erano più veloci.'); }
    else { const t=S.finT; stars=t<=S.par*0.82&&hull>=60?3:(t<=S.par?2:1); txt=t<=S.par?'Hai toccato tutti i fari entro il tempo di riferimento.':'Percorso completato, oltre il tempo di riferimento.'; }
    const avg=S.total/S.finT*3.6; const lines=[['Tempo',fmtTime(S.finT)]]; if(S.rivals.length)lines.push(['Posizione',rankLabel(S.place)+' su '+(S.rivals.length+1)]); else lines.push(['Tempo di riferimento',fmtTime(S.par)]); lines.push(['Velocità media',fmt(avg)+' km/h'],['Scafo',Math.round(hull)+'%']);
    return {head:S.rivals.length?(S.place===1?'Vittoria':(S.place<=3?'Podio':'Fuori dal podio')):'Percorso completato',text:txt,stars,lines}; }
};
MT.fari=MT.regata;
function markGates(S){ S.gobjs.forEach((o,i)=>{ o.visible=i>=S.gi; setGateStyle(o,i===S.gi?0:1); }); }
function progOf(S,gi,x,z){ if(gi>=S.gates.length)return 1e3-0.0*gi; const g=S.gates[gi]; return gi+1-clamp(Math.hypot(g.x-x,g.z-z)/Math.max(S.legs[gi],1),0,1.2); }
function stepRivals(S,dt,racing){ for(const r of S.rivals){ if(racing&&!r.fin){ const g=S.gates[r.gi]; const want=Math.atan2(g.z-r.z,g.x-r.x), da=angDiff(want,r.psi); r.yaw=clamp(da*1.6,-0.55,0.55); r.psi+=r.yaw*dt;
      let kmh=r.kmh*seaFactorFor(r.psi)*(1-0.4*Math.min(1,Math.abs(da))); const pp=progOf(S,r.gi,r.x,r.z), pb=progOf(S,S.gi,B.x,B.z); const dist=(pp-pb)*1800; if(dist>600)kmh*=0.94; else if(dist<-900)kmh*=1.06;
      const tv=kmh/3.6; r.v+=clamp(tv-r.v,-4*dt,3*dt); r.x+=Math.cos(r.psi)*r.v*dt; r.z+=Math.sin(r.psi)*r.v*dt;
      if(Math.hypot(g.x-r.x,g.z-r.z)<75){ r.gi++; if(r.gi>=S.gates.length){ r.fin=true; r.finT=S.t; } } }
    else if(r.fin){ r.v=Math.max(0,r.v-6*dt); r.x+=Math.cos(r.psi)*r.v*dt; r.z+=Math.sin(r.psi)*r.v*dt; }
    const hy=waveH(r.x,r.z,GAME.tw); r.y+=(hy*0.9+interp(LIFT_TAB,r.v*3.6)-r.y)*Math.min(1,dt*4); r.g.position.set(r.x,r.y,r.z); r.pitch+=((interp(PITCH_TAB,r.v*3.6)*PI/180)-r.pitch)*Math.min(1,dt*3); r.roll+=((r.yaw*r.v*0.008+Math.sin(GAME.tw*0.9+r.ph)*0.02*(1+SEA.hs*0.2))-r.roll)*Math.min(1,dt*3); r.g.rotation.set(r.roll,-r.psi,r.pitch,'YZX');
    DYN.push({x:r.x,z:r.z,r:6,vx:Math.cos(r.psi)*r.v,vz:Math.sin(r.psi)*r.v,t:'rival'});
    if(r.v>6&&Math.random()<dt*30*Math.min(1,r.v/30)){ for(const sd of [-1,1]){ const c=Math.cos(r.psi),s=Math.sin(r.psi); spawn(1,r.x-c*8-s*sd*1.9,0,r.z-s*8+c*sd*1.9,-c*0.3,0,-s*0.3,4+Math.random()*3,1.6,2,0.45); } } } }

/* ----- Consegna ----- */
MT.consegna={
  init(S,port){ const d=S.def,to=PORTS[d.to]; S.to=to; S.cargo=100; S.pobj=mkPortObj(to); resetBoat(port.berth.x,port.berth.z,port.th); S.slamsSeen=0; S.dist=Math.hypot(to.berth.x-port.berth.x,to.berth.z-port.berth.z); },
  tick(S,dt){ if(S.started)S.t+=dt; const loss=Math.max(0,70-B.comfort)*0.018*dt; S.cargo-=loss; const sl=stageSlams(); if(sl>S.slamsSeen){ S.cargo-=3.5*(sl-S.slamsSeen); S.slamsSeen=sl; } const h=stageHit(); if(h>(S.hitSeen||0)){ S.cargo-=(h-(S.hitSeen||0))*0.9; S.hitSeen=h; }
    S.cargo=Math.max(0,S.cargo); if(S.cargo<=0)finishMission(false,'cargo'); else if(S.t>S.def.limit)finishMission(false,'time'); if(S.t>S.def.limit*0.8&&!S.warn){ S.warn=true; toast('Tempo quasi scaduto','bad'); Snd.alarm(); } },
  hud(S){ const left=Math.max(0,S.def.limit-S.t); const dist=Math.hypot(S.to.berth.x-B.x,S.to.berth.z-B.z); return {k:'Consegna',t:S.def.title,o:'Porta il carico a '+S.to.name+' · '+(dist>=1000?fmt(dist/1000,2)+' km':Math.round(dist)+' m')+'. Ormeggia con la cupola aperta.',rows:[['Tempo',fmtTime(left)],['Carico',Math.round(S.cargo)+'%']],prog:1-clamp(dist/S.dist,0,1)}; },
  markers(S){ return [{x:S.to.berth.x,z:S.to.berth.z,y:30,label:S.to.name,cls:'',next:true,r:12}]; },
  onDock(S,p){ if(p.id===S.to.id){ finishMission(true,'ok'); return true; } return false; },
  result(S,ok,why){ if(!ok)return {head:why==='cargo'?'Carico rovinato':(FINISH_LABEL[why]||'Non completata'),text:why==='cargo'?'Gli urti hanno compromesso il carico.':(why==='time'?'Il tempo a disposizione è finito.':(why==='hull'?'Lo scafo non ha retto.':'Energia esaurita: rimorchio in porto.')),stars:0,lines:[['Carico',Math.round(S.cargo)+'%'],['Tempo',fmtTime(S.t)]]};
    const stars=S.cargo>=90&&S.t<=S.def.limit*0.75?3:(S.cargo>=80?2:1); return {head:'Consegna riuscita',text:stars===3?'Veloce e senza scossoni: il carico è arrivato intatto.':(stars===2?'Consegnato in buone condizioni.':'Consegnato, ma il carico ha sofferto.'),stars,lines:[['Tempo',fmtTime(S.t)+' / '+fmtTime(S.def.limit)],['Carico integro',Math.round(S.cargo)+'%'],['Scafo',Math.round(B.hull)+'%']]}; }
};

/* ----- Soccorso ----- */
MT.soccorso={
  init(S,port){ const d=S.def,to=PORTS[d.to]; S.to=to; const spot=findClearSpot(d.seed,port.appr,3200,5200,320,(x,z)=>segClear(port.appr.x,port.appr.z,x,z,200)); S.bx=spot.x; S.bz=spot.z; S.phase=0; S.hold=0; S.surv=100; S.par=(Math.hypot(S.bx-port.appr.x,S.bz-port.appr.z)+Math.hypot(S.bx-to.appr.x,S.bz-to.appr.z))/(40/3.6);
    const g=mkShip(d.id==='m10'?'sail':'fish',mulberry(5)); g.userData.bob=true; scene.add(g); S.bShip=g; S.bobj=new T.Group(); const beam=new T.Mesh(smallBeamGeo,beamMats[2]); beam.position.y=130; S.bobj.add(beam); S.bobj.position.set(S.bx,0,S.bz); MKG.add(S.bobj); S.bobj.userData={bob:false};
    resetBoat(port.berth.x,port.berth.z,port.th); S.slamsSeen=0; S.hitSeen=0; S.dist0=Math.hypot(S.bx-port.berth.x,S.bz-port.berth.z); },
  tick(S,dt){ if(S.started)S.t+=dt; const h=stageHit(), sl=stageSlams();
    if(S.phase===1){ S.surv-=(0.05+Math.max(0,70-B.comfort)*0.012)*dt; if(sl>S.slamsSeen){ S.surv-=2*(sl-S.slamsSeen); } if(h>S.hitSeen){ S.surv-=(h-S.hitSeen)*0.7; } }
    S.slamsSeen=sl; S.hitSeen=h; S.surv=Math.max(0,S.surv); if(S.surv<=0){ finishMission(false,'surv'); return; }
    const hy=waveH(S.bx,S.bz,GAME.tw); S.bShip.position.set(S.bx,hy*0.85+0.3,S.bz); S.bShip.rotation.set(Math.sin(GAME.tw*0.8)*0.08,Math.PI*0.3,Math.cos(GAME.tw*0.6)*0.1+0.12,'YXZ'); DYN.push({x:S.bx,z:S.bz,r:5,t:'ship',vx:0,vz:0});
    if(S.phase===0){ const dist=Math.hypot(S.bx-B.x,S.bz-B.z); const ok=dist<46&&B.kmh<8&&CAN.open>0.8; if(dist<100){ if(ok){ S.hold+=dt; showHold('Recupero naufraghi',S.hold/7); } else { S.hold=Math.max(0,S.hold-dt*0.6); showHold(CAN.open<=0.8?'Apri la cupola (V)':(B.kmh>=8?'Rallenta sotto 8 km/h':'Avvicinati alla barca'),S.hold/7); } } else hideHold();
      if(S.hold>=7){ S.phase=1; hideHold(); S.bobj.visible=false; S.bShip.visible=false; Snd.done(); S.pobj=mkPortObj(S.to); toast('Naufraghi a bordo: portali in porto','good'); SAVE.stat.rescued+=2; } }
    if(S.t>S.par*3.2){ finishMission(false,'time'); } },
  hud(S){ if(S.phase===0){ const dist=Math.hypot(S.bx-B.x,S.bz-B.z); return {k:'Soccorso',t:S.def.title,o:'Raggiungi il segnale di emergenza · '+(dist>=1000?fmt(dist/1000,2)+' km':Math.round(dist)+' m')+'. Fermati a meno di 8 km/h con la cupola aperta.',rows:[['Tempo',fmtTime(S.t)]],prog:clamp(1-dist/S.dist0,0,1)*0.5}; }
    const dist=Math.hypot(S.to.berth.x-B.x,S.to.berth.z-B.z); return {k:'Soccorso',t:S.def.title,o:'Porta i naufraghi a '+S.to.name+' · '+(dist>=1000?fmt(dist/1000,2)+' km':Math.round(dist)+' m')+'. Mare dolce: sono provati.',rows:[['Tempo',fmtTime(S.t)],['Naufraghi',Math.round(S.surv)+'%']],prog:0.5+0.5*clamp(1-dist/Math.max(S.dist0,1),0,1)}; },
  markers(S){ return S.phase===0?[{x:S.bx,z:S.bz,y:20,label:'SOS',cls:'c2',next:true,r:12}]:[{x:S.to.berth.x,z:S.to.berth.z,y:30,label:S.to.name,cls:'',next:true,r:12}]; },
  onDock(S,p){ if(S.phase===1&&p.id===S.to.id){ finishMission(true,'ok'); return true; } return false; },
  result(S,ok,why){ if(!ok)return {head:why==='surv'?'Naufraghi persi':(FINISH_LABEL[why]||'Non completata'),text:why==='surv'?'I naufraghi non hanno resistito al viaggio.':(why==='hull'?'Lo scafo non ha retto.':'Missione fallita.'),stars:0,lines:[['Tempo',fmtTime(S.t)]]};
    const stars=S.surv>=85&&S.t<=S.par?3:(S.surv>=70?2:1); return {head:'Naufraghi in salvo',text:stars===3?'Intervento rapido e viaggio dolce: stanno bene.':'Tutti in salvo, anche se provati dal viaggio.',stars,lines:[['Tempo',fmtTime(S.t)+' · rif. '+fmtTime(S.par)],['Stato dei naufraghi',Math.round(S.surv)+'%'],['Scafo',Math.round(B.hull)+'%']]}; }
};

/* ----- Mare pulito ----- */
MT.pulito={
  init(S,port){ const d=S.def; const c=findClearSpot(d.seed,port.appr,1500,2600,520,(x,z)=>segClear(port.appr.x,port.appr.z,x,z,150)); S.cx=c.x; S.cz=c.z; const rnd=mulberry(d.seed+7); S.items=[]; for(let t=0;t<2000&&S.items.length<d.n;t++){ const a=rnd()*TAU, r=60+Math.sqrt(rnd())*520, x=c.x+Math.cos(a)*r, z=c.z+Math.sin(a)*r; if(!ptClear(x,z,70))continue; if(S.items.some(q=>Math.hypot(q.x-x,q.z-z)<70))continue; S.items.push({x,z,on:true}); }
    S.got=0; itemIM.visible=flagIM.visible=true; resetBoat(port.berth.x,port.berth.z,port.th); S.dist0=Math.hypot(c.x-port.berth.x,c.z-port.berth.z); },
  tick(S,dt){ if(!S.zoneIn&&Math.hypot(S.cx-B.x,S.cz-B.z)<640){ S.zoneIn=true; toast('Zona raggiunta: il tempo è partito','good'); } if(S.zoneIn)S.t+=dt; for(const it of S.items){ if(!it.on)continue; const d=Math.hypot(it.x-B.x,it.z-B.z); if(d<24){ if(B.kmh<70){ it.on=false; S.got++; Snd.plop(); SAVE.stat.plastic++; toast('Rifiuto recuperato '+S.got+'/'+S.items.length,'good'); } else if(!S.slowT||S.t-S.slowT>3){ S.slowT=S.t; toast('Troppo veloce: rallenta sotto i 70 km/h',''); } } }
    if(S.got>=S.items.length)finishMission(true,'ok'); else if(S.t>S.def.limit)finishMission(true,'time'); },
  hud(S){ const left=Math.max(0,S.def.limit-S.t); const near=nearestItem(S); const d=near?Math.hypot(near.x-B.x,near.z-B.z):0; return {k:'Mare pulito',t:S.def.title,o:S.zoneIn?'Rifiuti vicini: '+(near?(d>=1000?fmt(d/1000,2)+' km':Math.round(d)+' m'):'-')+'. Passa a meno di 70 km/h.':'Raggiungi la zona segnata, circa '+fmt(Math.hypot(S.cx-B.x,S.cz-B.z)/1000,1)+' km.',rows:[['Tempo',fmtTime(left)],['Recuperati',S.got+'/'+S.items.length]],prog:S.got/S.items.length}; },
  markers(S){ const m=[]; const near=nearestItem(S); if(!S.zoneIn)m.push({x:S.cx,z:S.cz,y:30,label:'Zona rifiuti',cls:'',next:true,r:12}); else if(near)m.push({x:near.x,z:near.z,y:8,label:'',cls:'',next:true,r:9}); S.items.forEach(it=>{ if(it.on&&it!==near)m.push({x:it.x,z:it.z,y:6,label:'',cls:'c1',next:false,r:5,dot:true}); }); return m; },
  result(S,ok,why){ if(!ok)return {head:FINISH_LABEL[why]||'Non completata',text:'Lo scafo non ha retto.',stars:0,lines:[['Rifiuti',S.got+'/'+S.items.length]]}; const f=S.got/S.items.length; const stars=f>=1?3:(f>=0.8?2:(f>=0.6?1:0)); return {head:stars?'Baia più pulita':'Troppo poco',text:stars?'Hai recuperato '+S.got+' rifiuti su '+S.items.length+'.':'Servono almeno il 60% dei rifiuti per completare la missione.',stars,lines:[['Rifiuti',S.got+' / '+S.items.length],['Tempo',fmtTime(S.t)],['Scafo',Math.round(B.hull)+'%']]}; }
};
function nearestItem(S){ let b=null,bd=1e12; for(const it of S.items){ if(!it.on)continue; const d=Math.hypot(it.x-B.x,it.z-B.z); if(d<bd){ bd=d; b=it; } } return b; }

/* ----- Miglio lanciato ----- */
MT.record={
  init(S,port){ const d=S.def; const c=findCorridor(d.seed,1852,200); S.c=c; S.ax=c.x; S.az=c.z; S.bx=c.x+c.dx*1852; S.bz=c.z+c.dz*1852; S.state=0; S.sPrev=null; S.runT=0; S.best=0; S.tries=0; S.limit=540;
    S.oA=[mkPoleObj(S.ax-c.dz*55,S.az+c.dx*55,2),mkPoleObj(S.ax+c.dz*55,S.az-c.dx*55,2)]; S.oB=[mkPoleObj(S.bx-c.dz*55,S.bz+c.dx*55,3),mkPoleObj(S.bx+c.dz*55,S.bz-c.dx*55,3)]; resetBoat(port.berth.x,port.berth.z,port.th); S.dist0=Math.hypot(S.ax-port.berth.x,S.az-port.berth.z); },
  tick(S,dt){ if(S.started)S.t+=dt; const c=S.c; const sx=B.x-S.ax,sz=B.z-S.az; const s=sx*c.dx+sz*c.dz, lat=-sx*c.dz+sz*c.dx; const aligned=Math.cos(angDiff(B.psi,c.ang));
    if(S.state===0){ if(S.sPrev!==null&&S.sPrev<0&&s>=0){ if(Math.abs(lat)<55&&aligned>0.9&&B.kmh>90){ S.state=1; S.runT=0; toast('Via! Tieni la linea','good'); Snd.chime(); } else toast('Partenza non valida: entra tra le boe, allineato','bad'); } }
    else { S.runT+=dt; if(Math.abs(lat)>150||aligned<0.6){ S.state=0; toast('Fuori dal corridoio: ritenta','bad'); S.tries++; }
      else if(s>=1852){ if(Math.abs(lat)<60){ S.avg=1852/S.runT*3.6; S.best=Math.max(S.best,S.avg); finishMission(true,'ok'); return; } else { S.state=0; toast('Arrivo fuori dalle boe: ritenta','bad'); } } }
    S.sPrev=s; if(S.t>S.limit)finishMission(false,'time'); },
  hud(S){ const c=S.c,dist=Math.hypot(S.ax-B.x,S.az-B.z); const left=Math.max(0,S.limit-S.t); const sx=B.x-S.ax,sz=B.z-S.az; const s=sx*c.dx+sz*c.dz; const cur=S.state===1&&S.runT>1?1852*Math.min(1,Math.max(s,0)/1852)/S.runT*3.6:0;
    return {k:'Miglio lanciato',t:S.def.title,o:S.state===1?'In corsa: tieni la rotta fino alle boe verdi. Media provvisoria '+Math.round(s>50?s/S.runT*3.6:0)+' km/h.':'Allineati e lancia la barca verso le boe di partenza ('+(dist>=1000?fmt(dist/1000,2)+' km':Math.round(dist)+' m')+'). Serve oltre 90 km/h.',rows:[['Tempo',fmtTime(left)],['Soglie',S.def.stars.join(' · ')]],prog:S.state===1?clamp(s/1852,0,1):0}; },
  markers(S){ return S.state===0?[{x:S.ax,z:S.az,y:30,label:'Partenza',cls:'c2',next:true,r:12}]:[{x:S.bx,z:S.bz,y:30,label:'Arrivo',cls:'c3',next:true,r:12}]; },
  result(S,ok,why){ if(!ok)return {head:FINISH_LABEL[why]||'Non completata',text:why==='time'?'Nessuna corsa valida entro il tempo.':'Lo scafo non ha retto.',stars:0,lines:[['Tempo',fmtTime(S.t)]]}; const t=S.def.stars, v=S.avg; const stars=v>=t[2]?3:(v>=t[1]?2:(v>=t[0]?1:0)); return {head:stars?'Corsa valida':'Troppo lenta',text:stars?'Hai coperto il miglio in '+fmt(1852/(v/3.6),1)+' secondi.':'Per completare la missione servono almeno '+t[0]+' km/h di media.',stars,lines:[['Velocità media',fmt(v,1)+' km/h'],['Tempo sul miglio',fmt(1852/(v/3.6),1)+' s'],['Soglie',t.join(' · ')+' km/h']]}; }
};
