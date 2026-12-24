(function(){
'use strict';
const T=THREE, PI=Math.PI, TAU=PI*2, G=9.81;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=(n,d)=>Number(n).toLocaleString('it-IT',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const col=h=>new T.Color(h).convertSRGBToLinear();

/* ---------- condizioni del mare ---------- */
const WAVE_DIR=2.45; // direzione verso cui viaggiano le onde (rad, x=est, z=sud)
const SEAS={
 calmo:{k:'calmo',name:'Calmo',sub:'Forza 2 · onde 0,4 m',lv:1,hs:0.4,wind:12,sunEl:42,zen:'#1c5aa8',hor:'#a4c9e4',sun:'#fff0d4',cloud:0.16,dark:0,deep:'#06435f',shallow:'#2a9fb6',fog:0.00030,rain:0,flash:0,night:0,foam:0.12,amb:0.95,exp:0.88,mist:0},
 mosso:{k:'mosso',name:'Mosso',sub:'Forza 4 · onde 1,3 m',lv:2,hs:1.3,wind:28,sunEl:30,zen:'#2d66a4',hor:'#a3bdd1',sun:'#ffe9c8',cloud:0.46,dark:0.1,deep:'#073e58',shallow:'#2788a2',fog:0.00042,rain:0,flash:0,night:0,foam:0.45,amb:0.92,exp:0.9,mist:0},
 agitato:{k:'agitato',name:'Agitato',sub:'Forza 6 · onde 3,2 m',lv:3,hs:3.2,wind:48,sunEl:15,zen:'#52687d',hor:'#a1afb9',sun:'#f3e2c6',cloud:0.82,dark:0.5,deep:'#0a3142',shallow:'#2a6a7c',fog:0.00075,rain:0.25,flash:0,night:0,foam:0.8,amb:0.78,exp:0.98,mist:0.2},
 tempesta:{k:'tempesta',name:'Tempesta',sub:'Forza 9 · onde 6,5 m',lv:5,hs:6.5,wind:85,sunEl:13,zen:'#27323d',hor:'#5e6b75',sun:'#b9c4cc',cloud:1,dark:0.9,deep:'#08222d',shallow:'#25505b',fog:0.0014,rain:1,flash:1,night:0,foam:0.85,amb:0.55,exp:0.95,mist:0.5},
 notte:{k:'notte',name:'Notte',sub:'Forza 3 · onde 1,0 m',lv:2,hs:1.0,wind:20,sunEl:36,zen:'#040916',hor:'#16253d',sun:'#b7c8ea',cloud:0.3,dark:0.4,deep:'#020f18',shallow:'#0a3042',fog:0.00042,rain:0,flash:0,night:1,foam:0.35,amb:0.26,exp:1.15,mist:0}
};
let SEA=SEAS.calmo;

/* ---------- onde (somma di Gerstner) ---------- */
let WV=[]; let waveSeed=7;
function buildWaves(hs){
  const Tp=Math.max(2.6,3.9*Math.sqrt(hs+0.12)), Lp=G*Tp*Tp/TAU;
  const mult=[1,1.38,0.72,0.5,1.9,0.33,0.24,0.17], wg=[1,.78,.8,.7,.5,.55,.38,.22], an=[0,.32,-.4,.62,-.78,.95,-1.15,1.3];
  let s2=0; wg.forEach(w=>s2+=w*w/2); const sc=hs/4/Math.sqrt(s2), rnd=mulberry(waveSeed);
  WV=mult.map((m,i)=>{ const L=Lp*m, k=TAU/L; const A=Math.min(sc*wg[i],0.085/k), a=WAVE_DIR+an[i]; return {dx:Math.cos(a),dz:Math.sin(a),k,A,w:Math.sqrt(G*k),q:0.8,ph:rnd()*TAU}; });
  if(oceanMat) pushWaves();
}
function waveH(x,z,t){
  let px=x,pz=z;
  for(let it=0;it<3;it++){ let dx=0,dz=0; for(let i=0;i<8;i++){ const w=WV[i]; const c=Math.cos(w.k*(w.dx*px+w.dz*pz)-w.w*t+w.ph)*w.q*w.A; dx+=c*w.dx; dz+=c*w.dz; } px=x-dx; pz=z-dz; }
  let h=0; for(let i=0;i<8;i++){ const w=WV[i]; h+=w.A*Math.sin(w.k*(w.dx*px+w.dz*pz)-w.w*t+w.ph); } return h;
}

/* ---------- renderer e scena ---------- */
const canvas=$('#gl'); let renderer;
try{ renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); }catch(e){ $('#nogl').classList.remove('hide'); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75)); renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(); const camera=new T.PerspectiveCamera(58,1,0.4,14000);
const sunL=new T.DirectionalLight(0xffffff,2); scene.add(sunL,sunL.target);
const hemi=new T.HemisphereLight(0xbfd8ee,0x06394f,0.5); scene.add(hemi);
const lamp=new T.PointLight(0xffe8c0,0,40,2); scene.add(lamp);
scene.fog=new T.FogExp2(0xb9d8ec,0.0003);

/* ---------- cielo ---------- */
const SKYFN=`
float hash21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
`;
const skyMat=new T.ShaderMaterial({
  uniforms:{uH:{value:col('#b9d8ec')},uZ:{value:col('#2c6fbd')},uSunDir:{value:new T.Vector3(0,1,0)},uSunCol:{value:col('#fff0d4')},uTime:{value:0},uCloud:{value:.2},uDark:{value:0},uNight:{value:0},uFlash:{value:0}},
  vertexShader:`varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader:`precision highp float; varying vec3 vD; uniform vec3 uH,uZ,uSunDir,uSunCol; uniform float uTime,uCloud,uDark,uNight,uFlash;
  ${SKYFN}
  void main(){ vec3 d=normalize(vD); float y=d.y;
    vec3 c=mix(uH,uZ,pow(clamp(y,0.,1.),0.5)); c=mix(c,uH*0.7,smoothstep(0.,-0.3,y));
    float sd=max(dot(d,uSunDir),0.);
    float disc=pow(sd,3000.)*10.+pow(sd,260.)*0.8+pow(sd,10.)*0.28;
    vec2 uv=d.xz/(max(y,0.)+0.2)*0.55+vec2(uTime*0.004,uTime*0.0015);
    float n=fbm(uv*1.5); float cov=smoothstep(1.-uCloud,1.-uCloud+0.28,n)*smoothstep(-0.02,0.16,y);
    vec3 cl=mix(vec3(1.0,.99,.96),vec3(.2,.22,.26),uDark)*(0.62+0.5*pow(sd,2.))*mix(1.,.34,uNight);
    c+=uSunCol*disc*(1.-cov*0.9);
    c=mix(c,cl*(uH*0.5+0.55),cov*(0.55+0.4*uDark));
    if(uNight>0.5){ vec2 gp=d.xz/(y+1.3)*700.; vec2 id=floor(gp); vec2 f=fract(gp)-0.5; float hh=hash21(id); float st=step(0.982,hh)*smoothstep(0.32,0.0,length(f))*smoothstep(0.04,0.3,y)*(1.-cov); c+=vec3(.85,.9,1.)*st*(0.5+hh); float md=max(dot(d,uSunDir),0.); c+=vec3(.75,.82,.95)*smoothstep(0.9993,0.9997,md)*1.4*(1.-cov*0.8); }
    c+=vec3(.7,.8,1.)*uFlash*0.9;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`,
  side:T.BackSide,depthWrite:false,depthTest:false,fog:false});
const sky=new T.Mesh(new T.SphereGeometry(1000,32,16),skyMat); sky.frustumCulled=false; sky.renderOrder=-10; scene.add(sky);

/* ---------- oceano ---------- */
let oceanMat=null; const uW=[],uW2=[]; for(let i=0;i<8;i++){uW.push(new T.Vector4());uW2.push(new T.Vector4());}
const oceanU={uW:{value:uW},uW2:{value:uW2},uTime:{value:0},uCenter:{value:new T.Vector2()},uCam:{value:new T.Vector3()},uSunDir:{value:new T.Vector3(0,1,0)},uSunCol:{value:col('#fff0d4')},
  uDeep:{value:col('#06435f')},uShallow:{value:col('#2a9fb6')},uH:{value:col('#b9d8ec')},uZ:{value:col('#2c6fbd')},uFog:{value:0.0003},uFoam:{value:0.2},uHs:{value:0.4},uAmb:{value:1},uNight:{value:0},uFlash:{value:0},uCloud:{value:.2},
  uLampPos:{value:new T.Vector2()},uLampDir:{value:new T.Vector2(1,0)},uLamp:{value:0},uRip:{value:0.03}};
function pushWaves(){ WV.forEach((w,i)=>{ uW[i].set(w.dx,w.dz,w.k,w.A); uW2[i].set(w.w,w.q,w.ph,0); }); oceanU.uHs.value=SEA.hs; }
const oceanVS=`uniform vec4 uW[8]; uniform vec4 uW2[8]; uniform float uTime; uniform vec2 uCenter;
varying vec3 vP; varying vec2 vXZ; varying float vH;
void main(){ vec2 xz=position.xz+uCenter; vec2 d=vec2(0.); float h=0.;
  for(int i=0;i<8;i++){ float ph=uW[i].z*dot(uW[i].xy,xz)-uW2[i].x*uTime+uW2[i].z; d+=uW2[i].y*uW[i].w*uW[i].xy*cos(ph); h+=uW[i].w*sin(ph); }
  vec3 p=vec3(xz.x+d.x,h,xz.y+d.y); vP=p; vXZ=xz; vH=h; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const oceanFS=`precision highp float;
uniform vec4 uW[8]; uniform vec4 uW2[8]; uniform float uTime,uFog,uFoam,uHs,uAmb,uNight,uFlash,uCloud,uLamp,uRip; uniform vec3 uCam,uSunDir,uSunCol,uDeep,uShallow,uH,uZ; uniform vec2 uLampPos,uLampDir;
varying vec3 vP; varying vec2 vXZ; varying float vH;
${SKYFN}
vec3 skyc(vec3 d){ vec3 c=mix(uH,uZ,pow(clamp(d.y,0.,1.),0.5)); float sd=max(dot(d,uSunDir),0.); c+=uSunCol*(pow(sd,3000.)*10.+pow(sd,260.)*0.8+pow(sd,10.)*0.28)*(1.-uCloud*0.6); return c; }
void main(){
  vec2 g=vec2(0.);
  for(int i=0;i<8;i++){ float ph=uW[i].z*dot(uW[i].xy,vXZ)-uW2[i].x*uTime+uW2[i].z; g+=uW[i].w*uW[i].z*uW[i].xy*cos(ph); }
  vec2 q=vXZ; float rp=uRip*exp(-length(uCam-vP)/55.);
  g+=rp*vec2(cos(dot(q,vec2(1.7,0.8))*3.1-uTime*2.3)*1.7*0.8+cos(dot(q,vec2(-0.6,1.9))*4.3-uTime*2.9)*0.6,cos(dot(q,vec2(1.7,0.8))*3.1-uTime*2.3)*0.8*0.5+cos(dot(q,vec2(-0.6,1.9))*4.3-uTime*2.9)*1.9*0.6);
  g+=rp*0.8*vec2(cos(dot(q,vec2(5.1,-2.3))*1.9+uTime*3.3),cos(dot(q,vec2(2.7,4.4))*2.1-uTime*3.7));
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 V=normalize(uCam-vP); float dist=length(uCam-vP);
  float ndv=max(dot(N,V),0.); float fres=0.03+0.97*pow(1.-ndv,5.);
  vec3 R=reflect(-V,N); R.y=max(R.y,0.015); vec3 refl=skyc(R)*mix(1.,0.45,uNight);
  float up=clamp(vH/(uHs*0.8+0.25)*0.5+0.5,0.,1.);
  vec3 body=mix(uDeep,uShallow,up*0.6+0.3*pow(ndv,2.))*uAmb;
  body+=uShallow*0.35*pow(max(dot(-V,uSunDir)*0.5+0.5,0.),3.)*up*uAmb;
  vec3 c=mix(body,refl,fres);
  float n=vnoise(vXZ*0.5+vec2(uTime*0.12,0.))*0.55+vnoise(vXZ*1.9-vec2(0.,uTime*0.1))*0.45;
  float cr=vH/(uHs*0.7+0.12)*0.5+0.5;
  float foam=smoothstep(0.82-0.3*uFoam,1.0,cr*0.82+n*0.5-0.08)*uFoam;
  c=mix(c,vec3(.93,.96,1.)*(0.25+0.75*uAmb)*(0.7+0.3*max(dot(N,uSunDir),0.)),clamp(foam,0.,1.)*0.9);
  if(uLamp>0.){ vec2 rel=vXZ-uLampPos; float al=dot(rel,uLampDir), sd=dot(rel,vec2(-uLampDir.y,uLampDir.x)); float a1=max(al-10.,0.)/70.; float w1=11.+max(al,0.)*0.2; float pool=exp(-a1*a1-(sd*sd)/(w1*w1))*step(0.,al)*uLamp; c+=vec3(.85,.93,1.)*pool*(0.22+0.5*fres+0.5*foam); }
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
buildWaves(SEA.hs);
