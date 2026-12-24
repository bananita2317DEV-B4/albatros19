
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
  function update(kmh,tp,sea,quiet){ if(!ctx)return; const t=ctx.currentTime, v=clamp(kmh/205,0,1), q=quiet?0:1;
    N.wg.gain.setTargetAtTime((0.02+sea.wind/88*0.22+v*0.5)*(0.4+0.6*q),t,0.25); N.wf.frequency.setTargetAtTime(350+v*1500+sea.wind*6,t,0.25);
    N.sg.gain.setTargetAtTime(0.05+sea.hs/7*0.35+Math.min(1,kmh/60)*0.12,t,0.4); N.sf.frequency.setTargetAtTime(260+sea.hs*40+v*500,t,0.4);
    N.rg.gain.setTargetAtTime(sea.rain*0.09,t,0.5);
    N.o1.frequency.setTargetAtTime(38+tp*55+v*70,t,0.12); N.ef.frequency.setTargetAtTime(260+v*900,t,0.15); N.eg.gain.setTargetAtTime((0.03+0.07*tp)*q,t,0.15);
    N.o2.frequency.setTargetAtTime(160+v*820,t,0.12); N.e2.gain.setTargetAtTime((0.004+0.03*v)*q,t,0.15); }
  function burst(f,dur,gain,delay,type){ if(!ctx)return; const t=ctx.currentTime+(delay||0); const s=ctx.createBufferSource(); s.buffer=nb; const fl=ctx.createBiquadFilter(); fl.type=type||'lowpass'; fl.frequency.value=f; const g=ctx.createGain(); g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t,Math.random(),dur+0.1); }
  function tone(f,dur,gain,delay,type){ if(!ctx)return; const t=ctx.currentTime+(delay||0); const o=ctx.createOscillator(); o.type=type||'sine'; o.frequency.setValueAtTime(f,t); const g=ctx.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(gain,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05); }
  return {resume,update,
    slam(g){ burst(220,0.4,Math.min(1,0.25+g*0.18)); tone(75,0.3,0.25); },
    crash(v){ burst(500,0.6,Math.min(1,0.3+v*0.01)); burst(120,0.9,0.9); tone(55,0.5,0.4); },
    chime(){ tone(880,0.5,0.18); tone(1320,0.6,0.14,0.12); },
    done(){ tone(660,0.4,0.18); tone(880,0.4,0.16,0.18); tone(1320,0.8,0.16,0.36); },
    fail(){ tone(330,0.5,0.18,0,'triangle'); tone(247,0.8,0.18,0.3,'triangle'); },
    alarm(){ tone(740,0.12,0.12,0,'square'); tone(740,0.12,0.12,0.2,'square'); },
    ping(){ tone(1500,0.25,0.07); },
    plop(){ burst(900,0.12,0.4,0,'bandpass'); tone(520,0.12,0.1); },
    horn(){ tone(196,1.1,0.16,0,'sawtooth'); tone(247,1.1,0.12,0,'sawtooth'); },
    bell(){ tone(1046,1.1,0.14); tone(1568,1.0,0.08,0.02); },
    count(){ tone(660,0.18,0.14,0,'square'); }, go(){ tone(990,0.5,0.16,0,'square'); },
    thunder(delay){ burst(150,3.2,0.9,delay); burst(60,3.6,0.9,delay+0.1); },
    toggle(){ on=!on; if(master)master.gain.value=on?0.7:0; return on; }, get on(){ return on; }}; })();

/* ---------- la barca (modello esportato) ---------- */
const boat=new T.Group(); scene.add(boat); const hullRoot=new T.Group(); hullRoot.position.y=-0.57; boat.add(hullRoot);
const spin={}; const glassMeshes=[]; let boatReady=false; const HULL={min:[-7,0,-2.4],max:[11.2,1.7,2.4]};
function setLoad(p){ $('#load-b').style.width=Math.round(p*100)+'%'; }
async function loadBoat(){
  setLoad(0.05);
  const el=document.getElementById('albatros-data'); const j=el?JSON.parse(el.textContent):await fetch('albatros.json').then(r=>r.json()); setLoad(0.5); const raw=atob(j.bin), u8=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i); const buf=u8.buffer; j.bin=null; setLoad(0.6);
  const tex={}; for(const k of Object.keys(j.texs)){ if(!j.texs[k])continue; const im=new Image(); im.src=j.texs[k]; try{ await im.decode(); }catch(e){ continue; } const t=new T.Texture(im); const r=j.rep[k]||[1,1,1]; t.wrapS=t.wrapT=r[2]?T.RepeatWrapping:T.ClampToEdgeWrapping; t.repeat.set(r[0],r[1]); t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); t.encoding=T.sRGBEncoding; t.needsUpdate=true; tex[k]=t; }
  const mats=j.mats.map(m=>{ const mp=m.map?tex[m.map]:null; let mat; if(m.t==='b'){ mat=new T.MeshBasicMaterial({color:m.c}); if(mp)mat.map=mp; } else { const pr={color:m.c,roughness:m.r,metalness:m.m}; if(m.e){pr.emissive=m.e;pr.emissiveIntensity=m.ei||1;} if(mp){pr.map=mp;pr.color=0xffffff;}
      mat=m.cc>0?new T.MeshPhysicalMaterial(Object.assign(pr,{clearcoat:m.cc,clearcoatRoughness:0.12})):new T.MeshStandardMaterial(pr); }
    if(m.o<1||m.tr){ mat.transparent=true; mat.opacity=m.o; mat.depthWrite=false; } if(m.at)mat.alphaTest=m.at; mat.side=m.ds?T.DoubleSide:T.FrontSide; mat.userData.glass=(m.o<0.5&&m.c===0x8fc4d6); return mat; });
  j.meta.forEach(e=>{ const P16=new Int16Array(buf,e.p,e.n*3), N8=new Int8Array(buf,e.nn,e.n*3), pos=new Float32Array(e.n*3), nor=new Float32Array(e.n*3);
    for(let i=0;i<pos.length;i++){ pos[i]=P16[i]/32767*e.half[i%3]; nor[i]=N8[i]/127; }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('normal',new T.BufferAttribute(nor,3));
    if(e.uv!==undefined) g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,e.uv,e.n*2).slice(),2));
    g.setIndex(new T.BufferAttribute(e.big?new Uint32Array(buf,e.i,e.ni).slice():new Uint16Array(buf,e.i,e.ni).slice(),1));
    const m=new T.Mesh(g,mats[e.mat]); if(mats[e.mat].userData.glass)glassMeshes.push(m);
    if(e.spin){ let sg=spin[e.spin]; if(!sg){ sg=new T.Group(); const pv=j.pivots[e.spin]; sg.position.set(pv[0],pv[1],pv[2]); hullRoot.add(sg); spin[e.spin]=sg; } sg.add(m); } else hullRoot.add(m); });
  Object.assign(HULL,j.hull); boatReady=true; setLoad(1);
}

/* ---------- dotazioni della barca (migliorie) ---------- */
const EQ={fcKw:385,batCap:424,h2Cap:832,dmgMul:1,susp:0,radar:0};
const RADAR_KM=[1.5,2.2,3,4];
const EK=3; // consumi accelerati x3 rispetto alla realtà, per rendere l'energia una risorsa di gioco

/* ---------- stato della barca ---------- */
const TP_KMH=[[0,0],[0.10,8],[0.36,55],[0.60,110],[1,205]];
function tpToKmh(tp){ return interp(TP_KMH,tp); }
const LIFT_TAB=[[0,0],[8,0],[55,0.16],[110,0.3],[205,0.45]], PITCH_TAB=[[0,0],[8,0],[55,1.2],[110,1.9],[205,2.4]];
function powerKw(kmh){ if(kmh<8)return kmh/8*30; if(kmh<55)return 30+(382-30)*Math.pow((kmh-8)/47,1.4); const p=382*Math.pow(kmh/55,1.2); return p*(1+0.18*Math.sin(clamp((kmh-60)/50,0,1)*PI)); }
function kmhForPower(p){ if(p<=0)return 0; let k=0; while(k<205&&powerKw(k+1)<=p)k++; return k; }
const B={x:0,z:0,psi:0,v:0,vx:0,vz:0,yaw:0,steer:0,tp:0,pl:0,y:0,vy:0,pitch:0,vp:0,roll:0,vr:0,hull:100,comfort:100,g:0,gs:0,kmh:0,kw:0,vmax:0,dist:0,hs:0,t:0};
const EN={bat:424,h2:832,fc:0,solar:0,demand:0,net:0,lim:Infinity,co2:0,used:0};
function resetBoat(x,z,psi){ Object.assign(B,{x:x||0,z:z||0,psi:psi||0,v:0,vx:0,vz:0,yaw:0,steer:0,tp:0,pl:0,y:0,vy:0,pitch:0,vp:0,roll:0,vr:0,g:0,gs:0,kmh:0,kw:0}); }
function bodyPoint(lx,lz){ const c=Math.cos(B.psi),s=Math.sin(B.psi); return [B.x+c*lx-s*lz,B.z+s*lx+c*lz]; }
function sampleSea(tw,ext){ const xb=8.5+ext, xs=-7-ext, zh=1.85; const p=[[xb,zh],[xb,-zh],[xs,zh],[xs,-zh]].map(q=>{ const w=bodyPoint(q[0],q[1]); return waveH(w[0],w[1],tw); });
  return {mean:(p[0]+p[1]+p[2]+p[3])/4, pitch:Math.atan(((p[0]+p[1])-(p[2]+p[3]))/2/(xb-xs)), roll:-Math.atan(((p[0]+p[2])-(p[1]+p[3]))/2/(2*zh)), max:Math.max(...p)}; }
function seaFactorFor(psi){ const wx=Math.cos(WAVE_DIR),wz=Math.sin(WAVE_DIR); const head=-(Math.cos(psi)*wx+Math.sin(psi)*wz); return head>0?1-0.42*clamp(SEA.hs/7,0,1)*head:1+0.04*(-head); }
function yawMax(v){ return 0.95/(1+Math.pow(v/13,1.15)); }
const ctl={steerKey:0}; let touchSteer=0;
function solarKw(){ const irr=Math.max(0,Math.sin(SEA.el*PI/180)); return 6.6*irr*(1-0.8*SEA.cloud*SEA.cloud); }
function stepEnergy(dt){
  const docked=GAME.docked; const solar=solarKw();
  const demand=docked?8:powerKw(B.kmh)+12; let fc=0;
  if(EN.h2>0&&!docked){ const soc=EN.bat/EQ.batCap; if(soc<0.3)fc=EQ.fcKw; else if(soc<0.88)fc=Math.min(EQ.fcKw,demand*0.85+(0.88-soc)*500); else fc=Math.min(EQ.fcKw,demand*0.7); }
  const dtE=dt*(docked?0.2:EK)/3600; const net=demand-fc-solar;
  EN.bat-=net*dtE; EN.h2-=fc*dtE;
  if(EN.bat>EQ.batCap){ const ex=EN.bat-EQ.batCap; EN.bat=EQ.batCap; EN.h2=Math.min(EQ.h2Cap,EN.h2+Math.min(ex,fc*dtE)); }
  if(EN.h2<0)EN.h2=0;
  if(EN.bat<0){ EN.bat=0; }
  EN.fc=fc; EN.solar=solar; EN.demand=demand; EN.net=net; EN.lim=(EN.bat<=0.3&&!docked)?kmhForPower(fc+solar-12):Infinity;
  if(!docked)EN.co2+=demand*dtE*0.7;
}
function stepBoat(dt){
  const tw=GAME.tw; B.t+=dt;
  if(GAME.docked){ B.tp=0; B.v=0; B.vx=B.vz=0; B.yaw=0; }
  // manetta
  let lim=EN.lim; if(Math.hypot(B.x,B.z)>9800)lim=Math.min(lim,25);
  const tgtKmh=Math.min(tpToKmh(B.tp)*seaFactorFor(B.psi),lim), tgtV=tgtKmh/3.6, kmh=B.v*3.6;
  if(!GAME.docked){ let acc=kmh<55?2.0:(kmh<108?1.0:1.8); const dec=2.6+0.0009*B.v*B.v;
    if(tgtV>B.v) B.v=Math.min(tgtV,B.v+acc*dt); else B.v=Math.max(tgtV,B.v-dec*dt); }
  B.kmh=B.v*3.6;
  // timone
  const stIn=GAME.docked?0:clamp(ctl.steerKey+touchSteer,-1,1); B.steer+=(stIn-B.steer)*(1-Math.exp(-dt*(Math.abs(stIn)>0.01?5:7)));
  const podTurn=B.kmh<12?0.55:0; const ym=Math.max(yawMax(B.v),podTurn*(1-sstep(5,12,B.kmh)));
  if(!GAME.docked){ B.yaw+=(B.steer*ym-B.yaw)*(1-Math.exp(-dt*4)); B.psi+=B.yaw*dt; }
  const fx=Math.cos(B.psi),fz=Math.sin(B.psi), sl=lerp(6,1.7,sstep(4,40,B.v)); const k=1-Math.exp(-dt*sl);
  if(!GAME.docked){ B.vx+=(fx*B.v-B.vx)*k; B.vz+=(fz*B.v-B.vz)*k; B.x+=B.vx*dt; B.z+=B.vz*dt; const sp=Math.hypot(B.vx,B.vz); B.dist+=sp*dt; if(GAME.rev&&B.v<2.5){ B.x-=fx*1.7*dt; B.z-=fz*1.7*dt; } }
  // assetto e onde
  B.pl=sstep(95,125,B.kmh); const ext=12*B.pl, s=sampleSea(tw,ext), fil=1-0.3*B.pl;
  const yT=s.mean*fil+interp(LIFT_TAB,B.kmh), pT=s.pitch*fil+interp(PITCH_TAB,B.kmh)*PI/180, rT=s.roll*fil+B.yaw*B.v*0.008;
  const wy=4.0,zy=0.5; const ay=wy*wy*(yT-B.y)-2*zy*wy*B.vy; B.vy+=ay*dt; B.y+=B.vy*dt;
  const wp=3.2,zp=0.55; const ap=wp*wp*(pT-B.pitch)-2*zp*wp*B.vp; B.vp+=ap*dt; B.pitch+=B.vp*dt;
  const wr=3.6,zr=0.5; const ar=wr*wr*(rT-B.roll)-2*zr*wr*B.vr; B.vr+=ar*dt; B.roll+=B.vr*dt;
  const gAbs=Math.abs(ay)/G*(1-0.2*EQ.susp); B.g=gAbs; B.gs+=(gAbs-B.gs)*(1-Math.exp(-dt*1.5));
  B.comfort=clamp(100-62*B.gs,0,100);
  // danni da onda
  if(GAME.mode==='play'&&!GAME.docked){ const ex=Math.max(0,gAbs-0.55); if(ex>0){ B.hull=Math.max(0,B.hull-4.5*Math.pow(ex,1.3)*dt*EQ.dmgMul); }
    if(gAbs>1.3&&GAME.slamCd<=0){ GAME.slamCd=0.7; onSlam(gAbs); } }
  GAME.slamCd-=dt;
  B.kw=powerKw(B.kmh); stepEnergy(dt);
  B.vmax=Math.max(B.vmax,B.kmh); B.hs=s.mean;
}
GAME.slamCd=0;
function onSlam(g){ const w=bodyPoint(8.5,0); const n=Math.min(70,20+g*14|0);
  for(let i=0;i<n;i++){ const a=Math.random()*TAU, r=Math.random()*4; spawn(0,w[0]+Math.cos(a)*r,B.hs+0.6,w[1]+Math.sin(a)*r,B.vx*0.5+Math.cos(a)*5,4+Math.random()*7,B.vz*0.5+Math.sin(a)*5,1.0+Math.random()*0.9,0.8+Math.random(),1.2,0.7); }
  Snd.slam(g); if(g>1.9)GAME.slams=(GAME.slams||0)+1; if(g>1.9){ flashVig(Math.min(1,0.4+g*0.12)); if(g>2.4)toast('Impatto sulle onde: rallenta','bad'); } }
