
/* =====================================================================
   G2 · PIPELINE GRAFICA
   scena in HDR (half float + profondità) → riflessione planare, ombre,
   bloom, raggi di luce, nebbia volumetrica, lens flare, color grading,
   tone mapping ACES, FXAA
   ===================================================================== */
const GFX=(function(){
  const PROF=[
    {name:'Basso', pr:1.0, refl:0,    bloom:3, rays:0,  shadow:0,    grass:0,    trees:0.55, flare:0, ao:0, fxaa:1},
    {name:'Medio', pr:1.25,refl:0.35, bloom:4, rays:20, shadow:0,    grass:0.35, trees:0.8,  flare:0, ao:0, fxaa:1},
    {name:'Alto',  pr:1.5, refl:0.5,  bloom:5, rays:36, shadow:2048, grass:0.75, trees:1,    flare:1, ao:1, fxaa:1},
    {name:'Ultra', pr:2.0, refl:0.8,  bloom:6, rays:56, shadow:4096, grass:1,    trees:1,    flare:1, ao:2, fxaa:1}];
  const LOOKS=[
    {n:'Naturale',  sat:1.04,con:1.04,lift:[0.000,0.004,0.008],gain:[1.02,1.0,0.98],sh:[0.92,1.0,1.05],hi:[1.06,1.0,0.92],vig:0.30,grain:0.025,ca:0.0012,bloom:1.0},
    {n:'Cinema',    sat:0.95,con:1.16,lift:[0.004,0.010,0.018],gain:[1.06,1.0,0.90],sh:[0.80,1.0,1.18],hi:[1.14,1.0,0.80],vig:0.46,grain:0.04, ca:0.0022,bloom:1.15},
    {n:'Vivido',    sat:1.30,con:1.10,lift:[0.000,0.000,0.004],gain:[1.03,1.02,1.0],sh:[0.96,1.0,1.06],hi:[1.04,1.0,0.94],vig:0.22,grain:0.012,ca:0.0008,bloom:1.0},
    {n:'Nostalgia', sat:0.70,con:1.10,lift:[0.030,0.020,0.004],gain:[1.10,0.99,0.84],sh:[1.12,1.0,0.86],hi:[1.18,1.0,0.72],vig:0.55,grain:0.07, ca:0.0030,bloom:0.9}];
  const OPT={q:2,look:0,refl:true,bloom:true,rays:true,flare:true,shadow:true,ao:true,fxaa:true,grass:true,fov:true};
  try{ const j=JSON.parse(localStorage.getItem('albatros19-realistico-gfx')); if(j)Object.assign(OPT,j); }catch(e){}
  if(!(OPT.q>=0&&OPT.q<=3))OPT.q=2; if(!LOOKS[OPT.look])OPT.look=0;
  function save(){ try{ localStorage.setItem('albatros19-realistico-gfx',JSON.stringify(OPT)); }catch(e){} }

  const gl=renderer.getContext(); const isGL2=renderer.capabilities.isWebGL2;
  const hdrOK=isGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));
  const G={opt:OPT,looks:LOOKS,prof:PROF,hdr:hdrOK,fallback:!hdrOK,W:2,H:2,dpr:1,rt:{},stats:{refl:0},sunUV:new T.Vector2(.5,.5),sunVis:0,noRefl:[],cullList:[],frameN:0};
  const P=()=>PROF[OPT.q];

  /* ---------- schermo intero ---------- */
  const quadGeo=new T.BufferGeometry(); quadGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)); quadGeo.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
  const quad=new T.Mesh(quadGeo,null); quad.frustumCulled=false; const qScene=new T.Scene(); qScene.add(quad); const qCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const VS='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  function pass(mat,target){ quad.material=mat; renderer.setRenderTarget(target); renderer.render(qScene,qCam); }
  const mkRT=(w,h,o)=>new T.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),Object.assign({minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false},o||{}));

  /* ---------- materiali dei passaggi ---------- */
  const smp=`vec3 s(vec2 o){ return texture2D(tSrc,vUv+o*uTexel).rgb; }`;
  const matPre=new T.ShaderMaterial({uniforms:{tSrc:{value:null},uTexel:{value:new T.Vector2()},uThr:{value:1.1},uKnee:{value:0.6},uExp:{value:1}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThr,uKnee,uExp; ${smp}
    float kw(vec3 c){ return 1./(1.+dot(c,vec3(.2126,.7152,.0722))); }
    void main(){ vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0,0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));
      vec3 g0=(a+b+d+e)*.25, g1=(b+c+e+f)*.25, g2=(d+e+g+h)*.25, g3=(e+f+h+i)*.25, g4=(j+k+l+m)*.25;
      vec3 r=g0*.125*kw(g0)+g1*.125*kw(g1)+g2*.125*kw(g2)+g3*.125*kw(g3)+g4*.5*kw(g4); r/= (.125*kw(g0)+.125*kw(g1)+.125*kw(g2)+.125*kw(g3)+.5*kw(g4));
      r*=uExp; float br=max(r.r,max(r.g,r.b)); float soft=clamp(br-uThr+uKnee,0.,2.*uKnee); soft=soft*soft/(4.*uKnee+1e-4); float w=max(soft,br-uThr)/max(br,1e-4); gl_FragColor=vec4(min(r*w,vec3(60.)),1.); }`});
  const matDown=new T.ShaderMaterial({uniforms:{tSrc:{value:null},uTexel:{value:new T.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; ${smp}
    void main(){ vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0,0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));
      gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.); }`});
  const matUp=new T.ShaderMaterial({uniforms:{tSrc:{value:null},tHigh:{value:null},uTexel:{value:new T.Vector2()},uScatter:{value:0.7}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tSrc,tHigh; uniform vec2 uTexel; uniform float uScatter; ${smp}
    void main(){ vec3 u=(s(vec2(-1,1))+2.*s(vec2(0,1))+s(vec2(1,1))+2.*s(vec2(-1,0))+4.*s(vec2(0,0))+2.*s(vec2(1,0))+s(vec2(-1,-1))+2.*s(vec2(0,-1))+s(vec2(1,-1)))*0.0625;
      gl_FragColor=vec4(texture2D(tHigh,vUv).rgb+u*uScatter,1.); }`});

  /* composizione: riflessi dei raggi, nebbia volumetrica, bloom, flare, tone mapping, grading */
  const matComp=new T.ShaderMaterial({uniforms:{tHDR:{value:null},tDepth:{value:null},tBloom:{value:null},
      uInvProj:{value:new T.Matrix4()},uCamW:{value:new T.Matrix4()},uNear:{value:.4},uFar:{value:16000},uCamPos:{value:new T.Vector3()},
      uSunDir:{value:new T.Vector3(0,1,0)},uSunUV:{value:new T.Vector2(.5,.5)},uSunVis:{value:0},uSunCol:{value:new T.Vector3(1,.9,.7)},uSunI:{value:1},
      uExp:{value:.9},uBloomI:{value:.5},uRays:{value:0},uRayI:{value:.6},uFlare:{value:0},uFogK:{value:0},uFogH:{value:70},uFogCol:{value:new T.Vector3(.7,.8,.9)},
      uSat:{value:1},uCon:{value:1},uLift:{value:new T.Vector3()},uGain:{value:new T.Vector3(1,1,1)},uSh:{value:new T.Vector3(1,1,1)},uHi:{value:new T.Vector3(1,1,1)},
      uVig:{value:.3},uGrain:{value:.02},uCA:{value:.001},uTime:{value:0},uSpeed:{value:0},uAsp:{value:1},uRes:{value:new T.Vector2(1,1)},uNightK:{value:0},uRainK:{value:0},uFlash:{value:0},uHasBloom:{value:1}},
    vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tHDR,tDepth,tBloom; uniform mat4 uInvProj,uCamW; uniform float uNear,uFar,uSunVis,uSunI,uExp,uBloomI,uRays,uRayI,uFlare,uFogK,uFogH,uSat,uCon,uVig,uGrain,uCA,uTime,uSpeed,uAsp,uNightK,uRainK,uFlash,uHasBloom; uniform vec3 uCamPos,uSunDir,uSunCol,uFogCol,uLift,uGain,uSh,uHi; uniform vec2 uSunUV,uRes;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
    float linDepth(float d){ return (uNear*uFar)/(uFar-d*(uFar-uNear)); }
    vec3 RRT(vec3 v){ vec3 a=v*(v+0.0245786)-0.000090537; vec3 b=v*(0.983729*v+0.4329510)+0.238081; return a/b; }
    vec3 aces(vec3 c){ const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777)); const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602)); c*=uExp/0.6; c=I*c; c=RRT(c); c=O*c; return clamp(c,0.,1.); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-0.055,step(0.0031308,c)); }
    float hg(float c,float g){ float g2=g*g; return (1.-g2)/(4.*3.14159*pow(1.+g2-2.*g*c,1.5)); }
    void main(){
      vec2 uv=vUv; vec2 cen=uv-.5; float r2=dot(cen*vec2(uAsp,1.),cen*vec2(uAsp,1.));
      /* aberrazione cromatica e sfocatura radiale in velocità */
      vec3 col; { vec2 o=cen*uCA*(0.6+r2*3.); col=vec3(texture2D(tHDR,uv-o).r,texture2D(tHDR,uv).g,texture2D(tHDR,uv+o).b);
        if(uSpeed>0.01){ vec3 acc=col; float k=uSpeed*0.05; for(int i=1;i<=5;i++){ acc+=texture2D(tHDR,uv-cen*k*float(i)*r2*2.).rgb; } col=mix(col,acc/6.,clamp(uSpeed*1.5,0.,1.)*smoothstep(0.02,0.25,r2)); } }
      float d=texture2D(tDepth,uv).r; bool sky=d>0.99999; float dist=sky?4000.:linDepth(d);
      vec4 p4=uInvProj*vec4(uv*2.-1.,1.,1.); vec3 rv=normalize(p4.xyz/p4.w); vec3 rd=normalize(mat3(uCamW)*rv); float rayLen=dist/max(-rv.z,0.05);
      /* nebbia volumetrica bassa sul mare, con diffusione verso il sole */
      if(uFogK>0.){ float H=uFogH, dy=rd.y, h0=max(uCamPos.y,0.); float L=sky?min(rayLen,2600.):rayLen; float e0=exp(-h0/H); float tau=uFogK*e0*(abs(dy)>1e-3?(1.-exp(-dy*L/H))/(dy/H):L); tau=max(tau,0.);
        float cs=dot(rd,uSunDir); float ph=mix(hg(cs,0.0),hg(cs,0.6),0.7)*4.; vec3 ins=(1.-exp(-tau))*(uSunCol*uSunI*ph*0.5+uFogCol*0.16); col+=ins; }
      /* raggi di luce: sfocatura radiale verso il sole, solo dove il cielo è visibile */
      if(uRays>0.5&&uSunVis>0.001){ vec2 dlt=(uSunUV-uv); float L=length(dlt*vec2(uAsp,1.)); vec2 stp=dlt*(0.9/uRays); vec2 sp=uv; float ac=0.,w=1.; for(int i=0;i<64;i++){ if(float(i)>=uRays)break; sp+=stp; float dd=texture2D(tDepth,sp).r; if(dd>0.99999){ vec3 sc=texture2D(tHDR,sp).rgb; float lm=max(luma(sc)*uExp-0.9,0.); ac+=min(lm,8.)*w; } w*=0.965; }
        float fall=exp(-L*1.6); col+=uSunCol*(ac/uRays)*uRayI*uSunVis*fall*0.6; }
      /* bloom */
      if(uHasBloom>0.5){ col+=texture2D(tBloom,uv).rgb*uBloomI/max(uExp,0.2)*0.9;
        if(uFlare>0.01&&uSunVis>0.01){ vec2 dc=(vec2(.5)-uv)*0.62; vec3 gh=vec3(0.); for(int i=0;i<4;i++){ vec2 q=fract(uv+dc*float(i+1)); float w=pow(clamp(1.-length(vec2(.5)-q)/0.7071,0.,1.),3.); gh+=texture2D(tBloom,q).rgb*w*vec3(.8+.2*float(i&1),.9,1.-.2*float(i&1)); }
          float halo=pow(clamp(1.-abs(length((uv-.5)*vec2(uAsp,1.))-0.38)*5.,0.,1.),4.); col+=gh*uFlare*uSunVis*0.55/max(uExp,0.2)+uSunCol*halo*uFlare*uSunVis*0.04; } }
      col+=vec3(.7,.8,1.)*uFlash*0.04;
      vec3 c=aces(col);
      /* color grading */
      float l=luma(c); c=pow(max(c,0.),vec3(1./1.0)); c+=uLift*(1.-c); c*=uGain; c=mix(c,c*uSh,(1.-smoothstep(0.,0.55,l))*0.65); c=mix(c,c*uHi,smoothstep(0.45,1.,l)*0.65);
      float lg=luma(c); c=mix(vec3(lg),c,uSat); c=mix(c,c*c*(3.-2.*c),clamp(uCon-1.,0.,1.)*1.2); c=(c-.5)*max(uCon,1.)+.5; c=clamp(c,0.,1.);
      c*=1.-uVig*smoothstep(0.08,0.55,r2*1.2);
      c=toSRGB(c);
      c+=((hash(uv*uRes+fract(uTime)*91.7)-.5)*uGrain+(hash(uv*uRes*1.3+7.1)-.5)/255.);
      gl_FragColor=vec4(c,1.); }`});
  const matFX=new T.ShaderMaterial({uniforms:{tSrc:{value:null},uTexel:{value:new T.Vector2()},uOn:{value:1}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uOn;
    float lm(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
    void main(){ vec3 m=texture2D(tSrc,vUv).rgb; if(uOn<.5){ gl_FragColor=vec4(m,1.); return; }
      vec3 nw=texture2D(tSrc,vUv+vec2(-1,-1)*uTexel).rgb, ne=texture2D(tSrc,vUv+vec2(1,-1)*uTexel).rgb, sw=texture2D(tSrc,vUv+vec2(-1,1)*uTexel).rgb, se=texture2D(tSrc,vUv+vec2(1,1)*uTexel).rgb;
      float lnw=lm(nw),lne=lm(ne),lsw=lm(sw),lse=lm(se),lmm=lm(m); float lmin=min(lmm,min(min(lnw,lne),min(lsw,lse))), lmax=max(lmm,max(max(lnw,lne),max(lsw,lse)));
      vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),((lnw+lsw)-(lne+lse))); float red=max((lnw+lne+lsw+lse)*0.25*(1./8.),1./128.); float rcp=1./(min(abs(dir.x),abs(dir.y))+red); dir=clamp(dir*rcp,vec2(-8.),vec2(8.))*uTexel;
      vec3 a=0.5*(texture2D(tSrc,vUv+dir*(1./3.-.5)).rgb+texture2D(tSrc,vUv+dir*(2./3.-.5)).rgb); vec3 b=a*.5+.25*(texture2D(tSrc,vUv+dir*-.5).rgb+texture2D(tSrc,vUv+dir*.5).rgb); float lb=lm(b);
      gl_FragColor=vec4((lb<lmin||lb>lmax)?a:b,1.); }`});

  /* ---------- bersagli di rendering ---------- */
  function allocate(){ const w=G.W,h=G.H; const R=G.rt; ['main','ldr','refl'].forEach(k=>{ if(R[k]){ R[k].dispose(); R[k]=null; } }); (R.down||[]).forEach(t=>t.dispose()); (R.up||[]).forEach(t=>t.dispose()); R.down=[]; R.up=[];
    if(G.fallback)return;
    const dt=new T.DepthTexture(w,h); dt.type=T.UnsignedIntType; dt.format=T.DepthFormat; dt.minFilter=dt.magFilter=T.NearestFilter;
    R.main=mkRT(w,h,{depthBuffer:true,depthTexture:dt}); R.ldr=mkRT(w,h,{type:T.UnsignedByteType});
    let bw=w>>1,bh=h>>1; for(let i=0;i<6;i++){ R.down.push(mkRT(bw,bh)); bw=Math.max(2,bw>>1); bh=Math.max(2,bh>>1); }
    for(let i=0;i<5;i++){ R.up.push(mkRT(R.down[i].width,R.down[i].height)); }
    G.reflSize=0; allocRefl(); }
  function allocRefl(){ const R=G.rt; const f=OPT.refl?P().refl:0; const w=Math.max(2,Math.round(G.W*f)), h=Math.max(2,Math.round(G.H*f)); if(R.refl){ R.refl.dispose(); R.refl=null; } if(f>0){ R.refl=mkRT(w,h,{depthBuffer:true}); } G.reflF=f; }
  G.resize=function(w,h,dpr){ G.dpr=dpr; G.W=Math.max(2,Math.round(w*dpr)); G.H=Math.max(2,Math.round(h*dpr)); renderer.setPixelRatio(dpr); renderer.setSize(w,h,false); if(!G.fallback)allocate(); };

  /* ---------- riflessione planare (specchio sul livello del mare) ---------- */
  const vcam=new T.PerspectiveCamera(); const plane=new T.Plane(), clip=new T.Vector4(), qv=new T.Vector4(), rm=new T.Matrix4(), look=new T.Vector3(), tgt=new T.Vector3(), vpos=new T.Vector3(); const N=new T.Vector3(0,1,0), O=new T.Vector3(0,0,0);
  const reflMat=new T.Matrix4(); G.reflMat=reflMat; G.reflTex={value:null}; G.reflOn={value:0};
  function renderRefl(scene,camera){ const R=G.rt.refl; if(!R||camera.position.y<0.3){ G.reflOn.value=0; return; }
    vpos.copy(camera.position); vpos.y=-vpos.y; rm.extractRotation(camera.matrixWorld); look.set(0,0,-1).applyMatrix4(rm).add(camera.position); tgt.copy(look); tgt.y=-tgt.y;
    vcam.position.copy(vpos); vcam.up.set(0,1,0).applyMatrix4(rm); vcam.up.y=-vcam.up.y; vcam.lookAt(tgt); vcam.far=camera.far; vcam.near=camera.near; vcam.aspect=camera.aspect; vcam.fov=camera.fov; vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
    plane.setFromNormalAndCoplanarPoint(N,O); plane.applyMatrix4(vcam.matrixWorldInverse); clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const pm=vcam.projectionMatrix; qv.x=(Math.sign(clip.x)+pm.elements[8])/pm.elements[0]; qv.y=(Math.sign(clip.y)+pm.elements[9])/pm.elements[5]; qv.z=-1; qv.w=(1+pm.elements[10])/pm.elements[14]; clip.multiplyScalar(2/clip.dot(qv));
    pm.elements[2]=clip.x; pm.elements[6]=clip.y; pm.elements[10]=clip.z+1-0.003; pm.elements[14]=clip.w;
    reflMat.set(0.5,0,0,0.5, 0,0.5,0,0.5, 0,0,0.5,0.5, 0,0,0,1); reflMat.multiply(vcam.projectionMatrix); reflMat.multiply(vcam.matrixWorldInverse);
    const hid=G.noRefl; const was=hid.map(o=>o.visible); hid.forEach(o=>{ o.visible=false; }); const sp=sky.position.clone(); sky.position.copy(vpos);
    const sm=renderer.shadowMap.enabled, au=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false;
    G.cullSet(vcam,true);
    skyMat.uniforms.uNoSun.value=1; renderer.setRenderTarget(R); renderer.clear(); renderer.render(scene,vcam); skyMat.uniforms.uNoSun.value=0;
    hid.forEach((o,i)=>{ o.visible=was[i]; }); sky.position.copy(sp); renderer.shadowMap.autoUpdate=au; G.reflTex.value=R.texture; G.reflOn.value=1; }

  /* ---------- selezione per isola (instancing senza bounding sphere) ---------- */
  const fr=new T.Frustum(), pv=new T.Matrix4(), sph=new T.Sphere();
  G.cullSet=function(cam,add){ pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); fr.setFromProjectionMatrix(pv); for(const c of G.cullList){ sph.center.set(c.x,c.y||0,c.z); sph.radius=c.r; const vis=fr.intersectsSphere(sph); c.vis=add?(c.vis||vis):vis; if(!add||vis)c.obj.visible=c.vis||false; } };

  /* ---------- ombre del sole che seguono la barca ---------- */
  G.shadowOn=false; const lv=new T.Vector3(), lf=new T.Vector3(), lr=new T.Vector3(), lu=new T.Vector3();
  function setupShadow(){ const S=P().shadow, on=!!(OPT.shadow&&S&&!G.fallback); if(on===G.shadowOn&&G.shadowS===S)return; G.shadowOn=on; G.shadowS=S; renderer.shadowMap.enabled=on; renderer.shadowMap.type=T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false; sunL.castShadow=on;
    if(on){ const sh=sunL.shadow; if(sh.map){ sh.map.dispose(); sh.map=null; } sh.mapSize.set(S,S); const R=160; Object.assign(sh.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:900}); sh.camera.updateProjectionMatrix(); sh.bias=-0.00035; sh.normalBias=0.35; sh.radius=1.6; } scene.traverse(o=>{ if(o.material)o.material.needsUpdate=true; }); }
  function updateShadow(focus){ if(!G.shadowOn)return; const sd=skyMat.uniforms.uSunDir.value; const night=SEA.night, S=G.shadowS, R=160, tex=2*R/S;
    if(sd.y<0.05||sunL.intensity<0.02)return;
    lf.copy(focus); sunL.position.copy(lf).addScaledVector(sd,450); sunL.target.position.copy(lf); sunL.updateMatrixWorld(); sunL.target.updateMatrixWorld(); const cam=sunL.shadow.camera; cam.position.copy(sunL.position); cam.lookAt(lf); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    lv.copy(lf).applyMatrix4(cam.matrixWorldInverse); const sx=Math.round(lv.x/tex)*tex-lv.x, sy=Math.round(lv.y/tex)*tex-lv.y; lr.setFromMatrixColumn(cam.matrixWorld,0); lu.setFromMatrixColumn(cam.matrixWorld,1); lf.addScaledVector(lr,sx).addScaledVector(lu,sy);
    sunL.position.copy(lf).addScaledVector(sd,450); sunL.target.position.copy(lf); sunL.updateMatrixWorld(); sunL.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate=true; }

  /* ---------- grading dinamico ---------- */
  const Lk={lift:new T.Vector3(),gain:new T.Vector3(),sh:new T.Vector3(),hi:new T.Vector3()}, tmpV=new T.Vector3();
  function applyLook(U,dt){ const L=LOOKS[OPT.look]; const s=SEA, el=s.el, night=s.night, st=s.storm;
    const gold=sstep(16,3,el)*sstep(-5,0.5,el);                       // ora d'oro
    let sat=L.sat*(1-0.30*st)*(1+0.05*gold)*lerp(1,0.8,night); let con=L.con*(1+0.05*st);
    Lk.lift.set(...L.lift); Lk.lift.x+=night*0.002; Lk.lift.z+=night*0.014+st*0.006; Lk.lift.y+=st*0.003;
    Lk.gain.set(...L.gain); Lk.gain.multiply(tmpV.set(1+0.06*gold,1+0.01*gold,1-0.09*gold)); Lk.gain.multiply(tmpV.set(1-0.05*st,1-0.02*st,1+0.03*st));
    Lk.sh.set(...L.sh); Lk.sh.lerp(tmpV.set(0.78,0.98,1.2),night*0.55); Lk.hi.set(...L.hi); Lk.hi.lerp(tmpV.set(1.22,0.98,0.7),gold*0.7); Lk.hi.lerp(tmpV.set(0.92,1.0,1.1),night*0.5);
    U.uSat.value=sat; U.uCon.value=con; U.uLift.value.copy(Lk.lift); U.uGain.value.copy(Lk.gain); U.uSh.value.copy(Lk.sh); U.uHi.value.copy(Lk.hi); U.uVig.value=L.vig*(1+0.2*st); U.uGrain.value=L.grain*(1+0.5*night); U.uCA.value=L.ca; }

  /* ---------- fotogramma ---------- */
  const sunWorld=new T.Vector3(), sunNdc=new T.Vector3(), camDir=new T.Vector3();
  G.speed=0;
  G.render=function(scene,camera,dt,focus){ G.frameN++; if(G.pre)G.pre(camera); const U=matComp.uniforms;
    if(G.fallback){ G.cullSet(camera,false); renderer.setRenderTarget(null); renderer.render(scene,camera); return; }
    setupShadow(); updateShadow(focus); camera.updateMatrixWorld();
    // sole sullo schermo
    const sd=skyMat.uniforms.uSunDir.value, md=skyMat.uniforms.uMoonDir.value; const useMoon=SEA.night>0.7; const ld=useMoon?md:sd; camera.getWorldDirection(camDir); const fwd=camDir.dot(ld);
    sunNdc.copy(ld).multiplyScalar(5000).add(camera.position).project(camera); G.sunUV.set(sunNdc.x*0.5+0.5,sunNdc.y*0.5+0.5);
    const vis=(fwd>0.05&&ld.y>-0.05)?1:0; G.sunVis+=(vis*sstep(-0.05,0.12,ld.y)*(useMoon?0.18:1)*(1-0.85*SEA.cloud*SEA.cloud*SEA.cloud)-G.sunVis)*Math.min(1,dt*6);
    // riflessione e passaggio principale
    G.cullSet(camera,false); if(OPT.refl&&G.rt.refl){ renderRefl(scene,camera); G.cullSet(camera,true); } else G.reflOn.value=0;
    const R=G.rt; renderer.setRenderTarget(R.main); renderer.clear(); renderer.render(scene,camera);
    const pr=P(); const n=OPT.bloom?pr.bloom:0;
    if(n>0){ matPre.uniforms.tSrc.value=R.main.texture; matPre.uniforms.uTexel.value.set(1/G.W,1/G.H); matPre.uniforms.uExp.value=SEA.exp; matPre.uniforms.uThr.value=1.35; pass(matPre,R.down[0]);
      for(let i=1;i<n;i++){ matDown.uniforms.tSrc.value=R.down[i-1].texture; matDown.uniforms.uTexel.value.set(1/R.down[i-1].width,1/R.down[i-1].height); pass(matDown,R.down[i]); }
      let low=R.down[n-1]; for(let i=n-2;i>=0;i--){ matUp.uniforms.tSrc.value=low.texture; matUp.uniforms.tHigh.value=R.down[i].texture; matUp.uniforms.uTexel.value.set(1/low.width,1/low.height); matUp.uniforms.uScatter.value=0.72; pass(matUp,R.up[i]); low=R.up[i]; }
      U.tBloom.value=low.texture; U.uHasBloom.value=1; } else U.uHasBloom.value=0;
    const L=LOOKS[OPT.look]; U.tHDR.value=R.main.texture; U.tDepth.value=R.main.depthTexture; U.uInvProj.value.copy(camera.projectionMatrixInverse); U.uCamW.value.copy(camera.matrixWorld); U.uNear.value=camera.near; U.uFar.value=camera.far; U.uCamPos.value.copy(camera.position);
    U.uSunDir.value.copy(ld); U.uSunUV.value.copy(G.sunUV); U.uSunVis.value=G.sunVis; const sc=skyMat.uniforms.uSunCol.value; U.uSunCol.value.set(sc.r,sc.g,sc.b).multiplyScalar(useMoon?0.35:1); U.uSunI.value=useMoon?0.15:Math.max(0.2,GAME.baseSun||1)*0.5;
    U.uExp.value=SEA.exp; U.uBloomI.value=(OPT.bloom?0.55:0)*L.bloom*(1+0.4*SEA.night); U.uRays.value=OPT.rays?pr.rays:0; U.uRayI.value=0.55+0.5*SEA.storm*0.4; U.uFlare.value=(OPT.flare&&pr.flare)?0.6:0;
    const haze=SEA.fog*1000; U.uFogK.value=(0.00018+SEA.fog*0.22)*(1+SEA.night*0.4); U.uFogH.value=60+SEA.storm*40; const fc=scene.fog.color; U.uFogCol.value.set(fc.r,fc.g,fc.b);
    U.uTime.value=GAME.tw; U.uSpeed.value=OPT.fov?G.speed:0; U.uAsp.value=camera.aspect; U.uRes.value.set(G.W,G.H); U.uFlash.value=flash; applyLook(U,dt);
    pass(matComp,R.ldr); matFX.uniforms.tSrc.value=R.ldr.texture; matFX.uniforms.uTexel.value.set(1/G.W,1/G.H); matFX.uniforms.uOn.value=(OPT.fxaa&&pr.fxaa)?1:0; pass(matFX,null); };

  G.setQuality=function(q,silent,nosave){ OPT.q=clamp(q|0,0,3); if(!nosave)save(); allocRefl(); G.dprMax=P().pr; G.applyCounts&&G.applyCounts(); setupShadow(); if(G.onQuality)G.onQuality(silent); };
  G.toggle=function(k){ OPT[k]=!OPT[k]; save(); if(k==='refl')allocRefl(); if(k==='shadow')setupShadow(); if(k==='grass'||k==='ao')G.applyCounts&&G.applyCounts(); if(G.onQuality)G.onQuality(true); };
  G.setLook=function(i){ OPT.look=((i%LOOKS.length)+LOOKS.length)%LOOKS.length; save(); if(G.onQuality)G.onQuality(true); };
  G.adapt=function(avg){ const maxD=Math.min(window.devicePixelRatio||1,G.dprMax); if(avg>0.034){ if(pr0>1.01){ pr0=Math.max(1,pr0-0.25); return true; } if(OPT.q>0&&G.autoQ!==false){ G.setQuality(OPT.q-1,true,true); pr0=Math.min(window.devicePixelRatio||1,G.dprMax); G.notify&&G.notify('Qualità abbassata a '+PROF[OPT.q].name+' per mantenere la fluidità'); return true; } } return false; };
  G.dprMax=P().pr; G.save=save;
  if(!G.fallback)renderer.toneMapping=T.NoToneMapping;
  return G; })();

/* risorse grafiche create una volta sola, prima del mondo */
let pr0=Math.min(window.devicePixelRatio||1,GFX.dprMax);
buildPBRTextures(GFX.opt.q===0?256:512); buildLeafTextures(); buildFoliageGeos();
oceanU.uNrm.value=PBR.water.n; oceanU.uFx.value=PBR.fx.a; oceanU.uRefl=GFX.reflTex; oceanU.uReflM.value=GFX.reflMat; oceanU.uReflOn=GFX.reflOn;
