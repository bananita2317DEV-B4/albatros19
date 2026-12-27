(function(){
'use strict';
const T=THREE, PI=Math.PI, TAU=PI*2, G=9.81;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=(n,d)=>Number(n).toLocaleString('it-IT',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const col=h=>new T.Color(h).convertSRGBToLinear();
function hash2(ix,iy,s){ let h=(Math.imul(ix,374761393)+Math.imul(iy,668265263)+Math.imul(s,1442695041))|0; h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967296; }
function vn(x,y,s){ const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy); const a=hash2(ix,iy,s),b=hash2(ix+1,iy,s),c=hash2(ix,iy+1,s),d=hash2(ix+1,iy+1,s); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm2(x,y,s){ return (vn(x,y,s)*0.5+vn(x*2.07,y*2.07,s+11)*0.25+vn(x*4.13,y*4.13,s+23)*0.125+vn(x*8.3,y*8.3,s+37)*0.0625)/0.9375; }
function angDiff(a,b){ let d=a-b; while(d>PI)d-=TAU; while(d<-PI)d+=TAU; return d; }
function interp(tab,x){ if(x<=tab[0][0])return tab[0][1]; for(let i=1;i<tab.length;i++){ if(x<=tab[i][0]){ const a=tab[i-1],b=tab[i]; return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0])); } } return tab[tab.length-1][1]; }

const WAVE_DIR=2.45; // verso cui viaggiano le onde (rad, x=est, z=sud)
const GAME={mode:'boot',tw:0,cam:0,free:true,docked:false,vo:0,vig:0,baseSun:1,paused:false};
const SEA={hs:0.4,wind:12,rain:0,flash:0,night:0,fog:0.0002,cloud:0.16,dark:0,storm:0.05,foam:0.12,amb:1,exp:0.88,el:40,name:'Calmo',sunI:2.8};

/* ---------- renderer e scena ---------- */
const canvas=$('#gl'); let renderer;
try{ renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,powerPreference:'high-performance'}); }catch(e){ $('#nogl').classList.remove('hide'); return; }
renderer.setPixelRatio(1); renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(); const camera=new T.PerspectiveCamera(58,1,0.4,16000);
const sunL=new T.DirectionalLight(0xffffff,2); scene.add(sunL,sunL.target);
const moonL=new T.DirectionalLight(0xb7c8ea,0); scene.add(moonL,moonL.target);
const hemi=new T.HemisphereLight(0xbfd8ee,0x06394f,0.5); scene.add(hemi);
const lamp=new T.PointLight(0xffe8c0,0,40,2); scene.add(lamp);
scene.fog=new T.FogExp2(0xb9d8ec,0.0002);

/* ---------- cielo ---------- */
const SKYFN=`
float hash21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
`;
const skyMat=new T.ShaderMaterial({
  uniforms:{uH:{value:col('#b9d8ec')},uZ:{value:col('#2c6fbd')},uSunDir:{value:new T.Vector3(0,1,0)},uMoonDir:{value:new T.Vector3(0,-1,0)},uSunCol:{value:col('#fff0d4')},uTime:{value:0},uCloud:{value:.2},uDark:{value:0},uNight:{value:0},uFlash:{value:0},uNoSun:{value:0}},
  vertexShader:`varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader:`precision highp float; varying vec3 vD; uniform vec3 uH,uZ,uSunDir,uMoonDir,uSunCol; uniform float uTime,uCloud,uDark,uNight,uFlash,uNoSun;
  ${SKYFN}
  float cden(vec2 p){ float b=fbm(p*0.85); float d=fbm(p*2.3+b*1.7+vec2(3.1,7.7)); return b*0.62+d*0.38; }
  void main(){ vec3 d=normalize(vD); float y=d.y;
    vec3 c=mix(uH,uZ,pow(clamp(y,0.,1.),0.5)); c=mix(c,uH*0.7,smoothstep(0.,-0.3,y));
    float sd=max(dot(d,uSunDir),0.);
    float low=1.-smoothstep(0.,0.45,uSunDir.y);
    /* diffusione di Mie attorno al sole e velo all'orizzonte */
    c+=uSunCol*(pow(sd,10.)*0.30+pow(sd,4.)*0.12*(1.-clamp(abs(y)*2.,0.,1.)))*(1.-uNight);
    c+=uH*0.25*pow(1.-clamp(abs(y),0.,1.),6.)*(1.-uNight*0.7);
    float disc=(pow(sd,3200.)*14.+pow(sd,260.)*1.1)*(1.-uNoSun);
    /* nuvole basse con ombreggiatura verso il sole e bordo luminoso */
    vec2 uv=d.xz/(max(y,0.)+0.17)*0.5+vec2(uTime*0.0045,uTime*0.0016);
    float dn=cden(uv); float cov=smoothstep(1.-uCloud,1.-uCloud+0.30,dn)*smoothstep(-0.02,0.15,y);
    vec2 sdir=normalize(uSunDir.xz+vec2(1e-4))*0.05; float dn2=cden(uv+sdir); float lit=clamp(0.62+(dn-dn2)*4.2,0.,1.);
    float edge=1.-smoothstep(0.,0.35,dn-(1.-uCloud)); float silver=pow(sd,5.)*edge*1.6;
    vec3 litC=mix(vec3(1.0,.99,.96),uSunCol*1.25,0.55*low)*(0.95+1.5*pow(sd,3.)); vec3 shC=mix(uH*0.55+vec3(.07,.09,.12),vec3(.17,.19,.23),uDark)*1.0;
    vec3 cl=mix(shC,litC,lit)+uSunCol*silver; cl=mix(cl,vec3(.16,.18,.22)*(0.6+0.4*lit),uDark*0.65);
    cl*=mix(1.,.22,uNight); cl*=mix(vec3(1.),uSunCol*1.15,0.4*low*(1.-uNight));
    /* strato sottile e alto */
    vec2 cu=d.xz/(max(y,0.)+0.45)*vec2(1.2,3.4)+vec2(uTime*0.002,0.); float ci=smoothstep(0.55,0.85,fbm(cu*2.6))*smoothstep(0.05,0.35,y)*(1.-uCloud*0.8)*0.38;
    c+=uSunCol*disc*(1.-cov*0.92)*(1.-ci*0.5)*(1.-uNight*0.85);
    c=mix(c,cl*(uH*0.35+0.7),cov*(0.55+0.4*uDark)); c=mix(c,c+uSunCol*0.5*(1.-uNight*0.9)+uH*0.2,ci*(1.-cov));
    if(uNight>0.03){ vec2 gp=d.xz/(y+1.3)*700.; vec2 id=floor(gp); vec2 f=fract(gp)-0.5; float hh=hash21(id); float tw=0.75+0.25*sin(uTime*(2.+hh*5.)+hh*40.); float st=step(0.982,hh)*smoothstep(0.32,0.0,length(f))*smoothstep(0.04,0.3,y)*(1.-cov)*tw; c+=vec3(.85,.9,1.)*st*(0.8+1.6*hh)*uNight;
      float mw=pow(1.-abs(dot(d,normalize(vec3(.35,.78,.52)))),9.)*smoothstep(0.05,0.4,y)*fbm(d.xz*5.+d.y*3.)*(1.-cov); c+=vec3(.20,.24,.34)*mw*0.7*uNight;
      float md=max(dot(d,uMoonDir),0.); float mk=smoothstep(0.9992,0.99965,md); float cr=0.72+0.28*fbm((d-uMoonDir).xz*1100.); c+=vec3(.82,.88,1.)*(mk*cr*2.2+pow(md,60.)*0.06+pow(md,600.)*0.4)*(1.-cov*0.8)*uNight; }
    c+=vec3(.7,.8,1.)*uFlash*0.9;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`,
  side:T.BackSide,depthWrite:false,depthTest:false,fog:false});
const sky=new T.Mesh(new T.SphereGeometry(1000,32,16),skyMat); sky.frustumCulled=false; sky.renderOrder=-10; scene.add(sky);

/* ---------- oceano ---------- */
let oceanMat=null; const uW=[],uW2=[],uIs=[],uIs2=[],uIs3=[]; for(let i=0;i<8;i++){uW.push(new T.Vector4());uW2.push(new T.Vector4());} for(let i=0;i<10;i++){uIs.push(new T.Vector4(1e7,1e7,0,0));uIs2.push(new T.Vector4());uIs3.push(new T.Vector4());}
const oceanU={uW:{value:uW},uW2:{value:uW2},uIs:{value:uIs},uIs2:{value:uIs2},uIs3:{value:uIs3},uTime:{value:0},uCenter:{value:new T.Vector2()},uCam:{value:new T.Vector3()},uSunDir:{value:new T.Vector3(0,1,0)},uMoonDir:{value:new T.Vector3(0,-1,0)},uSunCol:{value:col('#fff0d4')},
  uDeep:{value:col('#06435f')},uShallow:{value:col('#2a9fb6')},uH:{value:col('#b9d8ec')},uZ:{value:col('#2c6fbd')},uFog:{value:0.0002},uFoam:{value:0.2},uHs:{value:0.4},uAmb:{value:1},uNight:{value:0},uFlash:{value:0},uCloud:{value:.2},
  uLampPos:{value:new T.Vector2()},uLampDir:{value:new T.Vector2(1,0)},uLamp:{value:0},uRip:{value:0.03},uRain:{value:0},uWindK:{value:0.2},uReflOn:{value:0},uSunI:{value:1},uRefl:{value:null},uReflM:{value:new T.Matrix4()},uNrm:{value:null},uFx:{value:null}};
function pushWaves(){ WV.forEach((w,i)=>{ uW[i].set(w.dx,w.dz,w.k,w.A); uW2[i].set(w.w,w.q,w.ph,0); }); oceanU.uHs.value=SEA.hs; }
const oceanVS=`uniform vec4 uW[8]; uniform vec4 uW2[8]; uniform float uTime; uniform vec2 uCenter;
varying vec3 vP; varying vec2 vXZ; varying float vH;
void main(){ vec2 xz=position.xz+uCenter; vec2 d=vec2(0.); float h=0.;
  for(int i=0;i<8;i++){ float ph=uW[i].z*dot(uW[i].xy,xz)-uW2[i].x*uTime+uW2[i].z; d+=uW2[i].y*uW[i].w*uW[i].xy*cos(ph); h+=uW[i].w*sin(ph); }
  vec3 p=vec3(xz.x+d.x,h,xz.y+d.y); vP=p; vXZ=xz; vH=h; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const oceanFS=`precision highp float;
uniform vec4 uW[8]; uniform vec4 uW2[8]; uniform vec4 uIs[10]; uniform vec4 uIs2[10]; uniform vec4 uIs3[10];
uniform float uTime,uFog,uFoam,uHs,uAmb,uNight,uFlash,uCloud,uLamp,uRip,uRain,uWindK,uReflOn,uSunI; uniform vec3 uCam,uSunDir,uMoonDir,uSunCol,uDeep,uShallow,uH,uZ; uniform vec2 uLampPos,uLampDir;
uniform sampler2D uRefl,uNrm,uFx; uniform mat4 uReflM;
varying vec3 vP; varying vec2 vXZ; varying float vH;
${SKYFN}
vec3 skyc(vec3 d){ vec3 c=mix(uH,uZ,pow(clamp(d.y,0.,1.),0.5)); float sd=max(dot(d,uSunDir),0.); c+=uSunCol*(pow(sd,10.)*0.3)*(1.-uCloud*0.6)*(1.-uNight*0.85);
  float md=max(dot(d,uMoonDir),0.); c+=vec3(.55,.65,.85)*(pow(md,150.)*0.12)*uNight*(1.-uCloud*0.7); return c; }
vec2 ripples(vec2 p,float t){ vec2 g=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(1.1+float(k)*0.7)+float(k)*17.3; vec2 id=floor(q), f=fract(q)-.5; float h=hash21(id+float(k)*5.); vec2 c=(vec2(hash21(id+7.1),hash21(id+13.7))-.5)*.55; float ph=fract(t*(0.8+0.4*h)+h*3.); vec2 dv=f-c; float d=length(dv); float rw=sin((d-ph*.55)*34.)*smoothstep(.55*ph+.06,.55*ph-.02,d)*smoothstep(0.,.1,ph)*(1.-ph); g+=normalize(dv+1e-4)*rw*0.5; } return g; }
void main(){
  vec2 g=vec2(0.);
  for(int i=0;i<8;i++){ float ph=uW[i].z*dot(uW[i].xy,vXZ)-uW2[i].x*uTime+uW2[i].z; g+=uW[i].w*uW[i].z*uW[i].xy*cos(ph); }
  float dist=length(uCam-vP); vec2 q=vXZ; float rp=uRip*exp(-dist/55.);
  g+=rp*vec2(cos(dot(q,vec2(1.7,0.8))*3.1-uTime*2.3)*1.7*0.8+cos(dot(q,vec2(-0.6,1.9))*4.3-uTime*2.9)*0.6,cos(dot(q,vec2(1.7,0.8))*3.1-uTime*2.3)*0.8*0.5+cos(dot(q,vec2(-0.6,1.9))*4.3-uTime*2.9)*1.9*0.6);
  g+=rp*0.8*vec2(cos(dot(q,vec2(5.1,-2.3))*1.9+uTime*3.3),cos(dot(q,vec2(2.7,4.4))*2.1-uTime*3.7));
  /* dettaglio fine da mappa normale che scorre: due scale */
  float wk=0.30+0.70*uWindK; vec3 n1=texture2D(uNrm,vXZ*0.052+vec2(uTime*0.013,uTime*0.009)).xyz*2.-1.; vec3 n2=texture2D(uNrm,vXZ*0.19-vec2(uTime*0.024,-uTime*0.017)).xyz*2.-1.; vec3 n3=texture2D(uNrm,vXZ*0.71+vec2(uTime*0.03,-uTime*0.05)).xyz*2.-1.;
  float fd=exp(-dist/220.), fd2=exp(-dist/70.); g-=(n1.xy*0.22+n2.xy*0.16*fd+n3.xy*0.10*fd2)*wk;
  if(uRain>0.01&&dist<80.) g+=ripples(vXZ,uTime)*uRain*0.5*(1.-dist/80.);
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 V=normalize(uCam-vP);
  float ndv=max(dot(N,V),0.); float fres=0.02+0.98*pow(1.-ndv,5.);
  /* riflesso: specchio planare distorto dalle onde + cielo analitico a distanza */
  vec3 R=reflect(-V,N); R.y=max(R.y,0.015); vec3 skyR=skyc(R)*mix(1.,0.45,uNight);
  vec3 refl=skyR;
  if(uReflOn>0.5){ vec4 rc=uReflM*vec4(vP.x,0.,vP.z,1.); vec2 ruv=rc.xy/rc.w; float dk=(0.025+0.05*clamp(uHs/4.,0.,1.))*clamp(40./max(dist,20.),0.25,1.4); ruv+=N.xz*dk; ruv=clamp(ruv,0.002,0.998); vec3 pr=texture2D(uRefl,ruv).rgb; refl=mix(pr,skyR,smoothstep(2500.,7000.,dist)*0.7); }
  float up=clamp(vH/(uHs*0.8+0.25)*0.5+0.5,0.,1.);
  vec3 body=mix(uDeep,uShallow,up*0.6+0.3*pow(ndv,2.))*uAmb;
  body+=uShallow*0.35*pow(max(dot(-V,uSunDir)*0.5+0.5,0.),3.)*up*uAmb;
  /* diffusione sotto la cresta quando il sole è alle spalle dell'onda */
  float sss=pow(clamp(dot(V,-uSunDir)*0.5+0.5,0.,1.),4.)*smoothstep(0.1,0.7,up)*clamp(uSunDir.y*2.,0.,1.); body+=vec3(0.05,0.34,0.28)*sss*uAmb*(1.-uCloud*0.6)*1.6;
  /* bassi fondali e risacca attorno alle isole */
  float sh=0.,fl=0.;
  for(int i=0;i<10;i++){ vec4 a=uIs[i]; vec2 rel=vXZ-a.xy; float r2=dot(rel,rel); float lim=a.z*1.8+260.; if(r2>lim*lim) continue; vec4 b=uIs2[i]; vec4 c5=uIs3[i];
    float th=atan(rel.y,rel.x); float R0=a.z*(1.+b.x*sin(2.*th+b.y)+b.z*sin(3.*th+b.w)+c5.x*sin(5.*th+c5.y)); float sd=sqrt(r2)-R0;
    sh=max(sh,smoothstep(190.,0.,sd)*step(-6.,sd)); float ph=sd*0.32-uTime*1.3+vnoise(vXZ*0.07)*7.; fl=max(fl,smoothstep(34.,2.,sd)*(0.4+0.6*smoothstep(0.2,1.,0.5+0.5*sin(ph)))*step(-4.,sd)); }
  vec3 tq=vec3(0.07,0.42,0.40)*uAmb*(0.65+0.35*up);
  float cau=texture2D(uFx,vXZ*0.07+vec2(uTime*0.02,uTime*0.013)).r*0.6+texture2D(uFx,vXZ*0.11-vec2(uTime*0.015,uTime*0.02)).r*0.5; tq+=vec3(0.55,0.95,0.85)*cau*cau*sh*sh*uAmb*clamp(uSunDir.y*2.5,0.,1.)*(1.-uCloud*0.7)*0.55;
  body=mix(body,tq,sh*0.72);
  vec3 c=mix(body,refl,fres*(1.-sh*0.45));
  /* luccichio del sole: lobo GGX sulla superficie increspata */
  { vec3 Hh=normalize(uSunDir+V); float nh=max(dot(N,Hh),0.); float rg=0.035+0.06*clamp(uHs/5.,0.,1.)+0.03*uWindK; float a2=rg*rg; float dd=nh*nh*(a2-1.)+1.; float D=a2/(3.14159*dd*dd); float F=0.02+0.98*pow(1.-max(dot(V,Hh),0.),5.); float sp=min(D*F*0.25/max(ndv,0.12),60.)*clamp(uSunDir.y*3.,0.,1.); c+=uSunCol*sp*(1.-uCloud*0.8)*(1.-uNight)*uSunI*0.6;
    vec3 Hm=normalize(uMoonDir+V); float nm=max(dot(N,Hm),0.); float dm=nm*nm*(a2-1.)+1.; float Dm=a2/(3.14159*dm*dm); c+=vec3(.55,.65,.9)*min(Dm*F*0.25/max(ndv,0.12),20.)*uNight*(1.-uCloud*0.7)*0.25; }
  float fn=texture2D(uFx,vXZ*0.045+vec2(uTime*0.01,0.)).g*0.55+texture2D(uFx,vXZ*0.17-vec2(0.,uTime*0.02)).g*0.45;
  float cr=vH/(uHs*0.7+0.12)*0.5+0.5;
  float foam=smoothstep(0.82-0.3*uFoam,1.0,cr*0.82+fn*0.5-0.08)*uFoam;
  foam=max(foam,fl*0.85);
  c=mix(c,vec3(.93,.96,1.)*(0.25+0.75*uAmb)*(0.7+0.3*max(dot(N,uSunDir),0.))*(0.7+0.5*fn),clamp(foam,0.,1.)*0.9);
  if(uLamp>0.){ vec2 rel=vXZ-uLampPos; float al=dot(rel,uLampDir), sd=dot(rel,vec2(-uLampDir.y,uLampDir.x)); float a1=max(al-10.,0.)/70.; float w1=11.+max(al,0.)*0.2; float pool=exp(-a1*a1-(sd*sd)/(w1*w1))*smoothstep(-4.,26.,al)*uLamp; c+=vec3(.9,.95,1.)*pool*0.3*(0.12+0.9*fres+0.7*foam); }
  c+=vec3(.7,.8,1.)*uFlash*0.25*fres;
  float f=1.-exp(-uFog*uFog*dist*dist); c=mix(c,uH*mix(1.,.8,uNight),clamp(f,0.,1.));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
(function(){ const NA=176,NR=130,R=9000,pos=[],idx=[];
  for(let j=0;j<=NR;j++){ const r=j===0?0.001:R*Math.pow(j/NR,3); for(let i=0;i<NA;i++){ const a=i/NA*TAU; pos.push(Math.cos(a)*r,0,Math.sin(a)*r); } }
  for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){ const a=j*NA+i,b=j*NA+(i+1)%NA,c=(j+1)*NA+i,d=(j+1)*NA+(i+1)%NA; idx.push(a,b,c,b,d,c); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  oceanMat=new T.ShaderMaterial({uniforms:oceanU,vertexShader:oceanVS,fragmentShader:oceanFS,side:T.DoubleSide});
  const m=new T.Mesh(g,oceanMat); m.frustumCulled=false; m.renderOrder=-5; scene.add(m); window.__ocean=m; })();

/* ---------- onde: otto componenti a lunghezza fissa, l'altezza segue il mare ---------- */
const WSPEC=[{L:22,w:1,an:0,g:0},{L:34,w:.8,an:.32,g:0},{L:14,w:.8,an:-.4,g:0},{L:48,w:.7,an:.62,g:0},{L:120,w:.9,an:-.2,g:1},{L:170,w:.8,an:.1,g:1},{L:80,w:.8,an:-.55,g:1},{L:9,w:.5,an:1,g:0}];
let WV=WSPEC.map((s,i)=>{ const k=TAU/s.L, rnd=mulberry(7+i*13); return {dx:Math.cos(WAVE_DIR+s.an),dz:Math.sin(WAVE_DIR+s.an),k,A:0,w:Math.sqrt(G*k),q:0.8,ph:rnd()*TAU}; });
let lastHs=-1;
function buildWaves(hs){ lastHs=hs; const t=clamp(hs/7,0,1); const we=WSPEC.map(s=>s.w*(s.g?lerp(0.1,1,Math.pow(t,0.8)):lerp(1,0.55,t)));
  let s2=0; we.forEach(w=>s2+=w*w/2); const sc=hs/4/Math.sqrt(s2); WV.forEach((w,i)=>{ w.A=Math.min(sc*we[i],0.1/w.k); }); pushWaves(); }
function waveH(x,z,t){
  let px=x,pz=z;
  for(let it=0;it<3;it++){ let dx=0,dz=0; for(let i=0;i<8;i++){ const w=WV[i]; const c=Math.cos(w.k*(w.dx*px+w.dz*pz)-w.w*t+w.ph)*w.q*w.A; dx+=c*w.dx; dz+=c*w.dz; } px=x-dx; pz=z-dz; }
  let h=0; for(let i=0;i<8;i++){ const w=WV[i]; h+=w.A*Math.sin(w.k*(w.dx*px+w.dz*pz)-w.w*t+w.ph); } return h;
}

/* ---------- ambiente (riflessi del cielo sulla barca) ---------- */
const pmrem=new T.PMREMGenerator(renderer); let envRT=null; const envScene=new T.Scene(); envScene.add(new T.Mesh(sky.geometry,skyMat));
function updateEnv(){ const o=renderer.toneMapping; renderer.toneMapping=T.NoToneMapping; const rt=pmrem.fromScene(envScene,0.03); renderer.toneMapping=o; if(envRT)envRT.dispose(); envRT=rt; scene.environment=rt.texture; }

/* ---------- meteo e ciclo del giorno ---------- */
const WX={tod:9.2,storm:0.08,target:0.08,mode:'auto',fixed:0.1,seed:3.7,rate:24,env:'',envT:-99,frozen:false,tt:0};
const PAL=[[-14,'#030814','#0e1a30','#9fb4de'],[-6,'#141f45','#3d4a78','#9fb4de'],[-1,'#2c477e','#e58a5e','#ff9a55'],[5,'#38629f','#efb585','#ffc88a'],[13,'#2c62ab','#bdd0de','#ffe3bc'],[30,'#1c5aa8','#a4c9e4','#fff0d4']];
PAL.forEach(p=>{ p[1]=col(p[1]); p[2]=col(p[2]); p[3]=col(p[3]); });
const cZen=new T.Color(), cHor=new T.Color(), cSun=new T.Color(), cTmp=new T.Color();
function palAt(el){ let i=0; while(i<PAL.length-2&&el>PAL[i+1][0])i++; const a=PAL[i],b=PAL[i+1], t=clamp((el-a[0])/(b[0]-a[0]),0,1); cZen.copy(a[1]).lerp(b[1],t); cHor.copy(a[2]).lerp(b[2],t); cSun.copy(a[3]).lerp(b[3],t); }
function greyC(c,k,dark){ const l=c.r*0.3+c.g*0.55+c.b*0.15; c.r+=(l-c.r)*k; c.g+=(l-c.g)*k; c.b+=(l-c.b)*k; c.multiplyScalar(1-dark*k); }
const DEEP0=col('#06435f'),DEEP1=col('#08222d'),SHAL0=col('#2a9fb6'),SHAL1=col('#25505b');
function stormAt(t){ const s=0.5+0.26*Math.sin(t/410+WX.seed)+0.2*Math.sin(t/173+WX.seed*2.3)+0.12*Math.sin(t/67+WX.seed*4.1); return clamp((s-0.3)*1.6,0,1); }
function hsOf(s){ return interp([[0,0.35],[0.25,1.0],[0.5,2.6],[0.75,4.8],[1,7.0]],s); }
function seaName(hs){ return hs<0.5?'Calmo':hs<1.25?'Poco mosso':hs<2.5?'Mosso':hs<4?'Molto mosso':hs<6?'Agitato':'Tempesta'; }
function sunDirAt(tod){ const el=62*Math.sin(PI*(tod-6)/12)*PI/180, ph=PI*(tod-6)/12; return new T.Vector3(Math.cos(el)*Math.cos(ph),Math.sin(el),Math.cos(el)*Math.sin(ph)); }
function updateWeather(dt,force){
  if(!GAME.paused||force){ WX.tt+=dt; WX.tod=(WX.tod+dt*WX.rate/3600)%24; }
  WX.target=WX.mode==='auto'?stormAt(WX.tt):WX.fixed;
  if(force) WX.storm=WX.target; else WX.storm+=(WX.target-WX.storm)*(1-Math.exp(-dt/22));
  const s=WX.storm, sd=sunDirAt(WX.tod), el=Math.asin(clamp(sd.y,-1,1))*180/PI;
  const nf=sstep(4,-10,el), day=sstep(-8,12,el); const sk=sstep(0.12,0.9,s);
  palAt(el); greyC(cZen,sk*0.9,0.5); greyC(cHor,sk*0.85,0.42); greyC(cSun,sk*0.7,0.2);
  const hs=hsOf(s); const rain=sstep(0.55,0.8,s), flash=sstep(0.8,0.93,s)>0.5&&nf<2?1:0;
  Object.assign(SEA,{hs,wind:Math.round(lerp(8,88,Math.pow(s,0.9))),rain,flash,night:nf,fog:lerp(0.0002,0.0016,Math.pow(s,1.3))*(1+nf*0.25),cloud:lerp(0.14,1,Math.pow(s,0.7)),dark:s,storm:s,foam:lerp(0.1,0.85,s),amb:lerp(0.26,1,day)*(1-0.32*s),exp:lerp(0.88,1.15,nf)*(1+0.06*s),el,name:seaName(hs)});
  if(Math.abs(hs-lastHs)>0.01)buildWaves(hs);
  const moon=new T.Vector3(-sd.x*0.9,clamp(-sd.y*0.85+0.08,-0.2,0.95),-sd.z*0.9).normalize();
  const U=oceanU; cTmp.copy(DEEP0).lerp(DEEP1,s); U.uDeep.value.copy(cTmp); cTmp.copy(SHAL0).lerp(SHAL1,s); U.uShallow.value.copy(cTmp);
  U.uH.value.copy(cHor); U.uZ.value.copy(cZen); U.uSunCol.value.copy(cSun); U.uFog.value=SEA.fog; U.uFoam.value=SEA.foam; U.uAmb.value=SEA.amb; U.uNight.value=nf; U.uCloud.value=SEA.cloud; U.uRip.value=0.012+Math.min(SEA.wind,60)*0.0004; U.uLamp.value=nf>0.4?1:0; U.uRain.value=rain; U.uWindK.value=clamp(SEA.wind/70,0,1); U.uSunI.value=Math.max(0.35,GAME.baseSun||1); U.uSunDir.value.copy(sd); U.uMoonDir.value.copy(moon);
  const S=skyMat.uniforms; S.uH.value.copy(cHor); S.uZ.value.copy(cZen); S.uSunDir.value.copy(sd); S.uMoonDir.value.copy(moon); S.uSunCol.value.copy(cSun); S.uCloud.value=SEA.cloud; S.uDark.value=s; S.uNight.value=nf;
  scene.fog.color.copy(cHor); if(nf>0)scene.fog.color.multiplyScalar(1-0.2*nf); scene.fog.density=SEA.fog; pMat.uniforms.uFog.value=SEA.fog; pMat.uniforms.uFogCol.value.copy(scene.fog.color); pMat.uniforms.uAmb.value=SEA.amb;
  const sunI=sstep(-3,9,el)*lerp(2.8,0.9,s); GAME.baseSun=sunI; sunL.intensity=sunI; sunL.color.copy(cSun); sunL.position.copy(sd).multiplyScalar(100);
  moonL.intensity=nf*0.55*(1-0.5*s); moonL.position.copy(moon).multiplyScalar(100);
  hemi.color.copy(cZen).lerp(cHor,0.4); hemi.groundColor.copy(U.uDeep.value); hemi.intensity=lerp(0.3,0.17,nf); renderer.toneMappingExposure=SEA.exp;
  lamp.intensity=nf>0.35?1.6:0; rain3.visible=rain>0.02; rainAmt=rain;
  if(WX.nextStrike===undefined)WX.nextStrike=3; if(!flash)WX.nextStrike=3+Math.random()*4;
  const key=Math.round(el/1.5)+'/'+Math.round(s*8); if(key!==WX.env&&(WX.tt-WX.envT>4||force)){ WX.env=key; WX.envT=WX.tt; updateEnv(); }
}
/* tendenza: confronta con il meteo tra 4 minuti */
function wxTrend(){ if(WX.mode!=='auto')return 0; const d=stormAt(WX.tt+240)-WX.storm; return d>0.14?1:(d<-0.14?-1:0); }
function todStr(h){ h=((h%24)+24)%24; const hh=Math.floor(h), mm=Math.floor((h-hh)*60); return (hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm; }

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
const rain3=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbfd0dc,transparent:true,opacity:0.35,fog:false,depthWrite:false})); rain3.frustumCulled=false; rain3.visible=false; scene.add(rain3);
let rainAmt=0;
function stepRain(dt,bvx,bvz){ if(!rain3.visible)return; const n=Math.floor(RN*rainAmt); const vx=-bvx*0.6+9, vz=-bvz*0.6+3, vy=-34; for(let i=0;i<RN;i++){ let x=rainP[i*3],y=rainP[i*3+1],z=rainP[i*3+2]; x+=vx*dt; y+=vy*dt; z+=vz*dt; if(y<-6){ y+=48; x=(Math.random()-.5)*80; z=(Math.random()-.5)*80; } if(x>40)x-=80; if(x<-40)x+=80; if(z>40)z-=80; if(z<-40)z+=80; rainP[i*3]=x; rainP[i*3+1]=y; rainP[i*3+2]=z;
    const k=i<n?1:0; rainPos[i*6]=x; rainPos[i*6+1]=y; rainPos[i*6+2]=z; rainPos[i*6+3]=x-vx*0.028*k; rainPos[i*6+4]=y-vy*0.028*k; rainPos[i*6+5]=z-vz*0.028*k; }
  rainGeo.attributes.position.needsUpdate=true; }
const boltGeo=new T.BufferGeometry(); boltGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(40*3),3)); const bolt=new T.Line(boltGeo,new T.LineBasicMaterial({color:0xeaf1ff,fog:false,transparent:true,opacity:1})); bolt.frustumCulled=false; bolt.visible=false; scene.add(bolt);
let flash=0, boltT=0;
