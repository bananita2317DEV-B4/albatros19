
/* ---------- ambiente (riflessi del cielo sulla barca) ---------- */
const pmrem=new T.PMREMGenerator(renderer); let envRT=null; const envScene=new T.Scene(); envScene.add(new T.Mesh(sky.geometry,skyMat));
function updateEnv(){ const o=renderer.toneMapping; renderer.toneMapping=T.NoToneMapping; const rt=pmrem.fromScene(envScene,0.03); renderer.toneMapping=o; if(envRT)envRT.dispose(); envRT=rt; scene.environment=rt.texture; }

/* ---------- particelle: spruzzi e scia ---------- */
const PN=3600; const P={x:new Float32Array(PN),y:new Float32Array(PN),z:new Float32Array(PN),vx:new Float32Array(PN),vy:new Float32Array(PN),vz:new Float32Array(PN),life:new Float32Array(PN),max:new Float32Array(PN),s0:new Float32Array(PN),gr:new Float32Array(PN),a0:new Float32Array(PN),type:new Uint8Array(PN)};
let pHead=0; const pPos=new Float32Array(PN*3), pSize=new Float32Array(PN), pAlpha=new Float32Array(PN);
const pGeo=new T.BufferGeometry(); pGeo.setAttribute('position',new T.BufferAttribute(pPos,3).setUsage(T.DynamicDrawUsage)); pGeo.setAttribute('aSize',new T.BufferAttribute(pSize,1).setUsage(T.DynamicDrawUsage)); pGeo.setAttribute('aA',new T.BufferAttribute(pAlpha,1).setUsage(T.DynamicDrawUsage));
const pMat=new T.ShaderMaterial({uniforms:{uScale:{value:600},uAmb:{value:1},uFog:{value:0.0003},uFogCol:{value:col('#b9d8ec')}},transparent:true,depthWrite:false,
  vertexShader:`attribute float aSize; attribute float aA; uniform float uScale; varying float vA; varying float vD; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aSize*uScale/max(-mv.z,0.5),0.,220.); vA=aA; vD=-mv.z; }`,
  fragmentShader:`precision highp float; uniform float uAmb,uFog; uniform vec3 uFogCol; varying float vA; varying float vD; void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.12,d)*vA; if(a<0.01)discard; vec3 c=vec3(0.92,0.96,1.)*(0.3+0.7*uAmb); float f=1.-exp(-uFog*uFog*vD*vD); c=mix(c,uFogCol,f);
   gl_FragColor=vec4(c,a);
   #include <encodings_fragment>
  }`});
const pts=new T.Points(pGeo,pMat); pts.frustumCulled=false; pts.renderOrder=3; scene.add(pts);
function spawn(type,x,y,z,vx,vy,vz,life,s0,gr,a0){ const i=pHead; pHead=(pHead+1)%PN; P.type[i]=type; P.x[i]=x;P.y[i]=y;P.z[i]=z;P.vx[i]=vx;P.vy[i]=vy;P.vz[i]=vz;P.life[i]=life;P.max[i]=life;P.s0[i]=s0;P.gr[i]=gr;P.a0[i]=a0; }
function stepParticles(dt,tw){ for(let i=0;i<PN;i++){ if(P.life[i]<=0){ pAlpha[i]=0; pSize[i]=0; continue; } P.life[i]-=dt; const u=1-P.life[i]/P.max[i];
    if(P.type[i]===0){ P.vy[i]-=9.5*dt; P.vx[i]*=1-0.6*dt; P.vz[i]*=1-0.6*dt; P.x[i]+=P.vx[i]*dt; P.y[i]+=P.vy[i]*dt; P.z[i]+=P.vz[i]*dt; if(P.vy[i]<0&&P.y[i]<waveH(P.x[i],P.z[i],tw)){ P.life[i]=0; pAlpha[i]=0; continue; } pAlpha[i]=P.a0[i]*(1-u)*(1-u)*Math.min(1,u*8+0.2); }
    else { P.x[i]+=P.vx[i]*dt; P.z[i]+=P.vz[i]*dt; P.y[i]=waveH(P.x[i],P.z[i],tw)+0.12; pAlpha[i]=P.a0[i]*Math.min(1,u*10)*(1-u)*(1-u*0.5); }
    pPos[i*3]=P.x[i]; pPos[i*3+1]=P.y[i]; pPos[i*3+2]=P.z[i]; pSize[i]=P.s0[i]*(1+P.gr[i]*u); }
  pGeo.attributes.position.needsUpdate=true; pGeo.attributes.aSize.needsUpdate=true; pGeo.attributes.aA.needsUpdate=true; }

/* ---------- pioggia e fulmini ---------- */
const RN=1500, rainPos=new Float32Array(RN*6), rainP=new Float32Array(RN*3); for(let i=0;i<RN;i++){ rainP[i*3]=(Math.random()-.5)*80; rainP[i*3+1]=Math.random()*45-5; rainP[i*3+2]=(Math.random()-.5)*80; }
const rainGeo=new T.BufferGeometry(); rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3).setUsage(T.DynamicDrawUsage));
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbfd0dc,transparent:true,opacity:0.35,fog:false,depthWrite:false})); rain.frustumCulled=false; rain.visible=false; scene.add(rain);
let rainAmt=0;
function stepRain(dt,bvx,bvz){ if(!rain.visible)return; const n=Math.floor(RN*rainAmt); const vx=-bvx*0.6+9, vz=-bvz*0.6+3, vy=-34; for(let i=0;i<RN;i++){ let x=rainP[i*3],y=rainP[i*3+1],z=rainP[i*3+2]; x+=vx*dt; y+=vy*dt; z+=vz*dt; if(y<-6){ y+=48; x=(Math.random()-.5)*80; z=(Math.random()-.5)*80; } if(x>40)x-=80; if(x<-40)x+=80; if(z>40)z-=80; if(z<-40)z+=80; rainP[i*3]=x; rainP[i*3+1]=y; rainP[i*3+2]=z;
    const k=i<n?1:0; rainPos[i*6]=x; rainPos[i*6+1]=y; rainPos[i*6+2]=z; rainPos[i*6+3]=x-vx*0.028*k; rainPos[i*6+4]=y-vy*0.028*k; rainPos[i*6+5]=z-vz*0.028*k; }
  rainGeo.attributes.position.needsUpdate=true; }
const boltGeo=new T.BufferGeometry(); boltGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(40*3),3)); const bolt=new T.Line(boltGeo,new T.LineBasicMaterial({color:0xeaf1ff,fog:false,transparent:true,opacity:1})); bolt.frustumCulled=false; bolt.visible=false; scene.add(bolt);
let flash=0, nextStrike=6, boltT=0, thunderQ=[];

/* ---------- la barca (modello esportato) ---------- */
const boat=new T.Group(); scene.add(boat); const hullRoot=new T.Group(); hullRoot.position.y=-0.57; boat.add(hullRoot);
const spin={}; const glassMeshes=[]; let boatReady=false; const HULL={min:[-7,0,-2.4],max:[11.2,1.7,2.4]};
function setLoad(p){ $('#load-b').style.width=Math.round(p*100)+'%'; }
async function loadBoat(){
  setLoad(0.05);
  const j=await fetch('albatros.json').then(r=>r.json()); setLoad(0.5); const raw=atob(j.bin), u8=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i); const buf=u8.buffer; j.bin=null; setLoad(0.6);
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

/* ---------- stato della barca ---------- */
const TP_KMH=[[0,0],[0.10,8],[0.36,55],[0.60,110],[1,205]];
function tpToKmh(tp){ for(let i=1;i<TP_KMH.length;i++){ if(tp<=TP_KMH[i][0]){ const a=TP_KMH[i-1],b=TP_KMH[i]; return lerp(a[1],b[1],(tp-a[0])/(b[0]-a[0])); } } return 205; }
function interp(tab,x){ if(x<=tab[0][0])return tab[0][1]; for(let i=1;i<tab.length;i++){ if(x<=tab[i][0]){ const a=tab[i-1],b=tab[i]; return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0])); } } return tab[tab.length-1][1]; }
const LIFT_TAB=[[0,0],[8,0],[55,0.16],[110,0.3],[205,0.45]], PITCH_TAB=[[0,0],[8,0],[55,1.2],[110,1.9],[205,2.4]];
function powerKw(kmh){ if(kmh<8)return kmh/8*30; if(kmh<55)return 30+(382-30)*Math.pow((kmh-8)/47,1.4); const p=382*Math.pow(kmh/55,1.2); return p*(1+0.18*Math.sin(clamp((kmh-60)/50,0,1)*PI)); }
const B={x:0,z:0,psi:0,v:0,vx:0,vz:0,yaw:0,steer:0,tp:0,pl:0,y:0,vy:0,pitch:0,vp:0,roll:0,vr:0,hull:100,energy:100,comfort:100,g:0,gs:0,kmh:0,kw:0,vmax:0,vsum:0,dist:0,heading:0,hs:0};
const GAME={mode:'menu',free:false,t:0,tw:0,gate:0,course:[],time:0,started:false,best:{},seaKey:'calmo',cam:0,over:false,slamCd:0,alertT:0,score:0};
const orbit={az:0.7,el:0.3,r:30};
function resetBoat(){ Object.assign(B,{x:0,z:0,psi:0,v:0,vx:0,vz:0,yaw:0,steer:0,tp:0,pl:0,y:0,vy:0,pitch:0,vp:0,roll:0,vr:0,hull:100,energy:100,comfort:100,g:0,gs:0,kmh:0,kw:0,vmax:0,vsum:0,dist:0}); }
function bodyPoint(lx,lz){ const c=Math.cos(B.psi),s=Math.sin(B.psi); return [B.x+c*lx-s*lz,B.z+s*lx+c*lz]; }
function sampleSea(tw,ext){ const xb=8.5+ext, xs=-7-ext, zh=1.85; const p=[[xb,zh],[xb,-zh],[xs,zh],[xs,-zh]].map(q=>{ const w=bodyPoint(q[0],q[1]); return waveH(w[0],w[1],tw); });
  return {mean:(p[0]+p[1]+p[2]+p[3])/4, pitch:Math.atan(((p[0]+p[1])-(p[2]+p[3]))/2/(xb-xs)), roll:-Math.atan(((p[0]+p[2])-(p[1]+p[3]))/2/(2*zh)), max:Math.max(...p)}; }
function seaFactor(){ const wx=Math.cos(WAVE_DIR),wz=Math.sin(WAVE_DIR); const head=-(Math.cos(B.psi)*wx+Math.sin(B.psi)*wz); return head>0?1-0.42*clamp(SEA.hs/6.5,0,1)*head:1+0.04*(-head); }
function yawMax(v){ return 0.95/(1+Math.pow(v/13,1.15)); }
const ctl={up:0,steerKey:0};
function stepBoat(dt){
  const tw=GAME.tw; B.t=(B.t||0)+dt;
  // manetta
  const tgtKmh=tpToKmh(B.tp)*seaFactor(), tgtV=tgtKmh/3.6, kmh=B.v*3.6;
  let acc=kmh<55?2.0:(kmh<108?1.0:1.8); const dec=2.6+0.0009*B.v*B.v;
  if(GAME.energyOut) { B.v=Math.max(0,B.v-3*dt); }
  else if(tgtV>B.v) B.v=Math.min(tgtV,B.v+acc*dt); else B.v=Math.max(tgtV,B.v-dec*dt);
  B.kmh=B.v*3.6;
  // timone
  const stIn=clamp(ctl.steerKey+touchSteer,-1,1); B.steer+=(stIn-B.steer)*(1-Math.exp(-dt*(Math.abs(stIn)>0.01?5:7)));
  const podTurn=B.kmh<12?0.55:0; const ym=Math.max(yawMax(B.v),podTurn*(1-sstep(5,12,B.kmh)));
  B.yaw+=(B.steer*ym-B.yaw)*(1-Math.exp(-dt*4)); B.psi+=B.yaw*dt;
  const fx=Math.cos(B.psi),fz=Math.sin(B.psi), sl=lerp(6,1.7,sstep(4,40,B.v)); const k=1-Math.exp(-dt*sl);
  B.vx+=(fx*B.v-B.vx)*k; B.vz+=(fz*B.v-B.vz)*k; B.x+=B.vx*dt; B.z+=B.vz*dt; const sp=Math.hypot(B.vx,B.vz); B.dist+=sp*dt;
  // assetto e onde
  B.pl=sstep(95,125,B.kmh); const ext=12*B.pl, s=sampleSea(tw,ext), fil=1-0.3*B.pl;
  const yT=s.mean*fil+interp(LIFT_TAB,B.kmh), pT=s.pitch*fil+interp(PITCH_TAB,B.kmh)*PI/180, rT=s.roll*fil+B.yaw*B.v*0.008*(1);
  const wy=4.0,zy=0.5; const ay=wy*wy*(yT-B.y)-2*zy*wy*B.vy; B.vy+=ay*dt; B.y+=B.vy*dt;
  const wp=3.2,zp=0.55; const ap=wp*wp*(pT-B.pitch)-2*zp*wp*B.vp; B.vp+=ap*dt; B.pitch+=B.vp*dt;
  const wr=3.6,zr=0.5; const ar=wr*wr*(rT-B.roll)-2*zr*wr*B.vr; B.vr+=ar*dt; B.roll+=B.vr*dt;
  const gAbs=Math.abs(ay)/G; B.g=gAbs; B.gs+=(gAbs-B.gs)*(1-Math.exp(-dt*1.5));
  B.comfort=clamp(100-62*B.gs,0,100);
  // danni
  if(!GAME.free&&GAME.started){ const ex=Math.max(0,gAbs-0.55); if(ex>0){ B.hull=Math.max(0,B.hull-6.5*Math.pow(ex,1.3)*dt); }
    if(gAbs>1.3&&GAME.slamCd<=0){ GAME.slamCd=0.7; onSlam(gAbs); } }
  GAME.slamCd-=dt; if(gAbs>2.2&&GAME.free&&GAME.slamCd<=0){ GAME.slamCd=0.7; onSlam(gAbs); }
  // energia
  B.kw=powerKw(B.kmh); const solar=SEA.night?0:(SEA.rain?1.5:6);
  if(!GAME.free&&GAME.started){ B.energy=Math.max(0,B.energy-(Math.max(0,B.kw-solar)/382)*(100/540)*dt); }
  GAME.energyOut=(!GAME.free&&B.energy<=0);
  B.vmax=Math.max(B.vmax,B.kmh); B.hs=s.mean;
}
let touchSteer=0;
function onSlam(g){ const w=bodyPoint(8.5,0); const n=Math.min(70,20+g*14|0); const fx=Math.cos(B.psi),fz=Math.sin(B.psi);
  for(let i=0;i<n;i++){ const a=Math.random()*TAU, r=Math.random()*4; spawn(0,w[0]+Math.cos(a)*r,B.hs+0.6,w[1]+Math.sin(a)*r,B.vx*0.5+Math.cos(a)*5,4+Math.random()*7,B.vz*0.5+Math.sin(a)*5,1.0+Math.random()*0.9,0.8+Math.random(),1.2,0.7); }
  Snd.slam(g); if(!GAME.free){ const dmg=g>1.9; if(dmg){ flashVig(Math.min(1,0.4+g*0.12)); toast('Impatto sulle onde: rallenta','bad'); } } }
