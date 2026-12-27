(function () {
'use strict';
var A = window.RIV_ASSETS;
var NP = 20, NL = 10;
var PW = 2.1, PH = PW * 1123 / 794;          // pagina A4, 1 unità = 10 cm
var TH = 0.009;                               // spessore di un foglio
var SX = 30, SZ = 12;                         // segmenti di un foglio
var BASE_Y = 0.045;                           // quota della rivista sull'acqua
var $ = function (s) { return document.querySelector(s); };
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var COARSE = window.matchMedia && matchMedia('(pointer: coarse)').matches;

/* ---------- stato ---------- */
var K = 0;                 // fogli girati (0 = copertina chiusa, 10 = quarta chiusa)
var lastInput = 0;

/* ---------- WebGL ---------- */
var canvas = $('#c'), renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }
if (!renderer || !renderer.getContext()) { noGL(); return; }
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.setClearColor(0x081a26);
var dpr = Math.min(window.devicePixelRatio || 1, COARSE ? 1.75 : 2);
renderer.setPixelRatio(dpr);
var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
var maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

/* ---------- preset di luce ---------- */
function C(r, g, b) { return new THREE.Color(r, g, b); }
function sunDir(elDeg, azDeg) {
  var e = elDeg * Math.PI / 180, a = azDeg * Math.PI / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
}
var PRESETS = [
  { name: 'Mattino', top: C(.16, .40, .70), mid: C(.52, .76, .90), hor: C(.97, .88, .76), sun: sunDir(24, 30), sunCol: C(1, .93, .80),
    cHi: C(1, .96, .92), cLo: C(.62, .70, .82), stars: 0, shallow: C(.10, .60, .68), deep: C(.02, .24, .36),
    hemiS: C(.80, .90, 1), hemiG: C(.34, .42, .46), hemiI: .74, dirCol: C(1, .96, .88), dirI: .72, lamp: 0 },
  { name: 'Tramonto', top: C(.07, .13, .36), mid: C(.70, .40, .50), hor: C(1, .66, .34), sun: sunDir(7, 22), sunCol: C(1, .60, .26),
    cHi: C(1, .70, .52), cLo: C(.34, .26, .46), stars: 0, shallow: C(.20, .46, .56), deep: C(.03, .11, .21),
    hemiS: C(.78, .70, .84), hemiG: C(.28, .30, .36), hemiI: .64, dirCol: C(1, .72, .46), dirI: .85, lamp: 0 },
  { name: 'Notte', top: C(.008, .016, .055), mid: C(.03, .07, .16), hor: C(.10, .17, .30), sun: sunDir(30, -28), sunCol: C(.62, .72, .95),
    cHi: C(.30, .38, .56), cLo: C(.05, .08, .16), stars: 1, shallow: C(.04, .15, .24), deep: C(.004, .03, .07),
    hemiS: C(.50, .60, .88), hemiG: C(.08, .10, .16), hemiI: .46, dirCol: C(.62, .72, 1), dirI: .30, lamp: 1 }
];
var VIEWS = [
  { name: 'Tavolo', el: .70, az: 0, zoom: 1 },
  { name: 'Dall\u2019alto', el: 1.5, az: 0, zoom: .92 },
  { name: 'Orizzonte', el: .20, az: -.38, zoom: 1.04 }
];
var presetIdx = 0, viewIdx = 0;
var cur = {};
(function () { var p = PRESETS[0]; cur = { top: p.top.clone(), mid: p.mid.clone(), hor: p.hor.clone(), sun: p.sun.clone(), sunCol: p.sunCol.clone(), cHi: p.cHi.clone(), cLo: p.cLo.clone(), stars: p.stars, shallow: p.shallow.clone(), deep: p.deep.clone(), hemiS: p.hemiS.clone(), hemiG: p.hemiG.clone(), hemiI: p.hemiI, dirCol: p.dirCol.clone(), dirI: p.dirI, lamp: p.lamp }; })();

/* ---------- GLSL ---------- */
var SKY_COMMON = [
'uniform vec3 uTop,uMid,uHor,uSun,uSunCol,uCloudHi,uCloudLo; uniform float uStars,uTime;',
'float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
'float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=hash21(i),b=hash21(i+vec2(1.,0.)),c=hash21(i+vec2(0.,1.)),d=hash21(i+vec2(1.,1.)); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }',
'float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<CLOUD_OCT;i++){ v+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return v; }',
'vec3 skyCol(vec3 d){',
'  float y=d.y; float h=clamp(y,0.,1.);',
'  vec3 col=mix(uHor,uMid,pow(h,.42)); col=mix(col,uTop,pow(h,1.1));',
'  float sd=max(dot(d,uSun),0.);',
'  col+=uSunCol*(pow(sd,6.)*.20+pow(sd,60.)*.55);',
'  col+=uSunCol*smoothstep(.99965,.9999,sd)*6.;',
'  if(uStars>.01&&y>.02){ vec2 sp=d.xz/(y+.2)*70.; float s=hash21(floor(sp)); float tw=step(.988,s)*smoothstep(0.,.3,y); col+=vec3(tw)*uStars*.9*(.65+.35*sin(uTime*3.+s*60.)); }',
'  if(y>0.){ vec2 cp=d.xz/(y+.12)*.9+vec2(uTime*.004,0.); float n=fbm(cp*1.6); float c=smoothstep(.52,.82,n)*smoothstep(0.,.22,y); vec3 cc=mix(uCloudLo,uCloudHi,clamp(pow(sd,1.5)*1.6+.3,0.,1.)); col=mix(col,cc,c*.78); }',
'  if(y<0.) col=mix(col,uHor*.8,clamp(-y*6.,0.,1.));',
'  return col;',
'}'
].join('\n');

var U = {
  uTime: { value: 0 }, uTop: { value: cur.top }, uMid: { value: cur.mid }, uHor: { value: cur.hor },
  uSun: { value: cur.sun }, uSunCol: { value: cur.sunCol }, uCloudHi: { value: cur.cHi }, uCloudLo: { value: cur.cLo },
  uStars: { value: cur.stars }, uWShallow: { value: cur.shallow }, uWDeep: { value: cur.deep },
  uRect: { value: new THREE.Vector4(-1, -1, 1, 1) },
  uPulse: { value: [new THREE.Vector2(-99, 0), new THREE.Vector2(-99, 0), new THREE.Vector2(-99, 0)] }
};

var sky = new THREE.Mesh(
  new THREE.SphereGeometry(900, 32, 16),
  new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, defines: { CLOUD_OCT: 4 },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vD;\n' + SKY_COMMON + '\nvoid main(){ gl_FragColor=vec4(skyCol(normalize(vD)),1.); }'
  })
);
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

var WATER_FS = [
'varying vec3 vW; uniform vec3 uWShallow,uWDeep; uniform vec4 uRect; uniform vec2 uPulse[3];',
SKY_COMMON,
'float sdBox(vec2 p,vec2 c,vec2 b,out vec2 g){ vec2 q=abs(p-c)-b; vec2 o=max(q,0.); float l=length(o); vec2 dir=(l>1e-4)?o/l:vec2(q.x>q.y?1.:0.,q.x>q.y?0.:1.); g=sign(p-c)*dir; return l+min(max(q.x,q.y),0.); }',
'void waves(vec2 p,float t,float dist,out vec2 grad,out float h){ grad=vec2(0.); h=0.;',
'  for(int i=0;i<10;i++){ float fi=float(i); float ang=fi*2.39996+.6; vec2 dir=vec2(cos(ang),sin(ang)); float k=1.15*pow(1.47,fi); float a=.05*pow(.63,fi); float w=sqrt(k)*1.15;',
'    float fade=(fi<4.)?1.:1./(1.+dist*.06*(fi-3.)); float ph=dot(dir,p)*k+t*w+fi*1.7; h+=a*sin(ph)*fade; grad+=dir*a*k*cos(ph)*fade; } }',
'void main(){',
'  vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);',
'  vec2 gr; float hh; waves(vW.xz,uTime,dist,gr,hh);',
'  vec2 c=vec2(uRect.x+uRect.z,uRect.y+uRect.w)*.5; vec2 b=vec2(uRect.z-uRect.x,uRect.w-uRect.y)*.5; vec2 g;',
'  float d=sdBox(vW.xz,c,b,g); float dp=max(d,0.);',
'  float ring=cos(dp*30.-uTime*2.2)*exp(-dp*2.6)*smoothstep(0.,.05,d); gr+=g*ring*.55;',
'  for(int i=0;i<3;i++){ float age=uTime-uPulse[i].x; if(age>0.&&age<5.){ float r=age*1.25; float e=(dp-r)*5.; float w=exp(-e*e)*exp(-age*.9)*uPulse[i].y; gr+=g*w*cos((dp-r)*14.)*.7; } }',
'  vec3 N=normalize(vec3(-gr.x,1.,-gr.y));',
'  float NV=max(dot(N,V),0.); float fres=.03+.97*pow(1.-NV,5.);',
'  vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 refl=skyCol(R);',
'  vec3 body=mix(uWShallow,uWDeep,smoothstep(.15,1.,V.y)); body+=uWShallow*.55*smoothstep(-.01,.10,hh); body*=.72+.5*max(dot(N,uSun),0.);',
'  vec3 col=mix(body,refl,fres);',
'  float sd=max(dot(R,uSun),0.); col+=uSunCol*(pow(sd,700.)*2.6+pow(sd,70.)*.16);',
'  float sh=exp(-dp*9.)*smoothstep(-.01,.02,d)*.5; col*=1.-sh;',
'  col+=vec3(1.)*smoothstep(.03,.012,abs(d-.022))*.11*smoothstep(0.,.02,d);',
'  float fogf=1.-exp(-dist*dist*.00005); vec3 far=skyCol(normalize(vec3(-V.x,.03,-V.z))); col=mix(col,far,fogf);',
'  gl_FragColor=vec4(col,1.);',
'}'
].join('\n');
var water = new THREE.Mesh(
  new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2),
  new THREE.ShaderMaterial({
    uniforms: U, defines: { CLOUD_OCT: 2 },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: WATER_FS
  })
);
water.frustumCulled = false; scene.add(water);

/* ---------- luci ---------- */
var hemi = new THREE.HemisphereLight(0xffffff, 0x445566, .85); scene.add(hemi);
var dirL = new THREE.DirectionalLight(0xffffff, .95); scene.add(dirL);
var lamp = new THREE.PointLight(0xffd9a0, 0, 14, 1.6); lamp.position.set(0, 3.4, 2.2); scene.add(lamp);

/* ---------- texture delle pagine ---------- */
var loTex = [], hiTex = [], hiLoading = {}, hiOrder = [];
function mkTex(img) {
  var t = new THREE.Texture(img); t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function loadImg(src) {
  return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.decoding = 'async'; im.src = src; });
}
var loadDone = 0;
function loadLo() {
  var all = [];
  for (var i = 0; i < NP; i++) (function (i) {
    all.push(loadImg(A.lo[i]).then(function (im) { loTex[i] = mkTex(im); loadDone++; $('#loadp').style.width = (loadDone / NP * 100) + '%'; }));
  })(i);
  return Promise.all(all);
}
function wantedPages() {
  var set = {};
  for (var l = K - 3; l <= K + 2; l++) { if (l < 0 || l >= NL) continue; set[l * 2 + 1] = 1; set[l * 2 + 2] = 1; }
  return set;
}
function ensureHi() {
  var w = wantedPages();
  Object.keys(w).forEach(function (k) {
    var n = +k, i = n - 1;
    if (hiTex[i] || hiLoading[i]) { var ix = hiOrder.indexOf(i); if (ix >= 0) { hiOrder.splice(ix, 1); hiOrder.push(i); } return; }
    hiLoading[i] = true;
    loadImg(A.hi[i]).then(function (im) {
      hiTex[i] = mkTex(im); hiLoading[i] = false; hiOrder.push(i);
      while (hiOrder.length > 12) {
        var old = hiOrder.shift(), keep = wantedPages();
        if (keep[old + 1]) { hiOrder.push(old); if (hiOrder.length > 16) break; continue; }
        hiTex[old].dispose(); hiTex[old] = null;
      }
      applyTex();
    }).catch(function () { hiLoading[i] = false; });
  });
}
function applyTex() {
  leaves.forEach(function (lf) {
    var fi = lf.idx * 2, bi = lf.idx * 2 + 1;
    var f = hiTex[fi] || loTex[fi] || null, b = hiTex[bi] || loTex[bi] || null;
    if (lf.mF.map !== f) { lf.mF.map = f; lf.mF.needsUpdate = true; }
    if (lf.mB.map !== b) { lf.mB.map = b; lf.mB.needsUpdate = true; }
  });
}

/* ---------- fogli ---------- */
var mag = new THREE.Group(); scene.add(mag);
var leaves = [];
function makeLeaf(idx) {
  var nx = SX + 1, nz = SZ + 1, n = nx * nz;
  var pos = new Float32Array(n * 3), uvF = new Float32Array(n * 2), uvB = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
    var v = i * nz + j, s = i / SX, zn = j / SZ * 2 - 1;
    uvF[v * 2] = s; uvF[v * 2 + 1] = (1 - (zn + 1) / 2);          // dall'alto (z negativo) verso il basso
    uvB[v * 2] = 1 - s; uvB[v * 2 + 1] = uvF[v * 2 + 1];
    var sh = 1 - .30 * Math.exp(-(s * PW) / .14);
    col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = sh;
  }
  var idxs = [];
  for (var i2 = 0; i2 < SX; i2++) for (var j2 = 0; j2 < SZ; j2++) {
    var a = i2 * nz + j2, b = (i2 + 1) * nz + j2, c = i2 * nz + j2 + 1, d = (i2 + 1) * nz + j2 + 1;
    idxs.push(a, c, b, b, c, d);
  }
  var gF = new THREE.BufferGeometry();
  var pa = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage);
  gF.setAttribute('position', pa);
  gF.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  gF.setAttribute('uv', new THREE.BufferAttribute(uvF, 2));
  gF.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gF.setIndex(idxs);
  var gB = new THREE.BufferGeometry();
  gB.setAttribute('position', pa); gB.setAttribute('normal', gF.attributes.normal);
  gB.setAttribute('uv', new THREE.BufferAttribute(uvB, 2)); gB.setAttribute('color', gF.attributes.color); gB.setIndex(idxs);
  var mF = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, specular: 0x101010, shininess: 16, side: THREE.FrontSide });
  var mB = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, specular: 0x101010, shininess: 16, side: THREE.BackSide });
  var meshF = new THREE.Mesh(gF, mF), meshB = new THREE.Mesh(gB, mB);
  meshF.frustumCulled = meshB.frustumCulled = false;
  meshF.userData = { leaf: idx, page: idx * 2 + 1 }; meshB.userData = { leaf: idx, page: idx * 2 + 2 };
  var grp = new THREE.Group(); grp.add(meshF, meshB); mag.add(grp);
  var lf = { idx: idx, grp: grp, meshF: meshF, meshB: meshB, mF: mF, mB: mB, gF: gF, gB: gB, pos: pos, pa: pa,
    p: 0, from: 0, to: 0, t0: 0, dur: 1, delay: 0, moving: false, drag: false, curl: 0, tw: 0, lastKey: '' };
  return lf;
}
for (var li = 0; li < NL; li++) leaves.push(makeLeaf(li));

/* bordo del blocco di fogli */
function edgeTex() {
  var cv = document.createElement('canvas'); cv.width = 8; cv.height = 32;
  var g = cv.getContext('2d'); g.fillStyle = '#ebe8df'; g.fillRect(0, 0, 8, 32);
  g.fillStyle = '#b9b5a8'; g.fillRect(0, 30, 8, 2); g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 8, 2);
  var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; return t;
}
function makeStack() {
  var g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  var tx = edgeTex();
  var m = new THREE.MeshLambertMaterial({ map: tx });
  var me = new THREE.Mesh(g, m); me.frustumCulled = false; mag.add(me); return me;
}
var stackR = makeStack(), stackL = makeStack();

/* ---------- geometria di un foglio piegato ---------- */
var ds = PW / SX;
function bendLeaf(lf) {
  var th = lf.p * Math.PI, nz = SZ + 1, pos = lf.pos;
  var amp = Math.sin(Math.PI * clamp(lf.p, 0, 1));
  var kap = -(.62 * amp + lf.curl);
  for (var j = 0; j < nz; j++) {
    var zn = j / SZ * 2 - 1;
    var phi0 = th + lf.tw * zn * amp;
    var kj = kap * (1 + lf.tw * zn * .8);
    var x = 0, y = 0;
    for (var i = 0; i <= SX; i++) {
      var v = (i * nz + j) * 3;
      if (i > 0) { var pm = phi0 + kj * ((i - .5) * ds); x += Math.cos(pm) * ds; y += Math.sin(pm) * ds; }
      pos[v] = x; pos[v + 1] = y; pos[v + 2] = zn * PH / 2;
    }
  }
  lf.pa.needsUpdate = true;
  lf.gF.computeVertexNormals();
  lf.gF.attributes.normal.needsUpdate = true;
  lf.gF.computeBoundingSphere(); lf.gB.boundingSphere = lf.gF.boundingSphere;
  lf.gF.computeBoundingBox(); lf.gB.boundingBox = lf.gF.boundingBox;
}

function sm(p) { return smooth(p); }
function layout() {
  // quota di ogni foglio e dei due blocchi
  var R = 0, L = 0, i, j;
  for (i = 0; i < NL; i++) { var s = sm(leaves[i].p); R += 1 - s; L += s; }
  for (i = 0; i < NL; i++) {
    var lf = leaves[i], above = 0, below = 0;
    for (j = i + 1; j < NL; j++) above += 1 - sm(leaves[j].p);     // fogli non girati sotto di lui
    for (j = 0; j < i; j++) below += sm(leaves[j].p);               // fogli girati sotto di lui
    var yR = TH * (1 + above), yL = TH * (1 + below);
    lf.grp.position.y = lerp(yR, yL, sm(lf.p));
  }
  stackR.position.set(PW / 2, 0, 0); stackR.scale.set(PW, Math.max(.0001, TH * R - .004), PH); stackR.visible = R > .02;
  stackL.position.set(-PW / 2, 0, 0); stackL.scale.set(PW, Math.max(.0001, TH * L - .004), PH); stackL.visible = L > .02;
  stackR.material.map.repeat.set(1, Math.max(1, R)); stackL.material.map.repeat.set(1, Math.max(1, L));
}

/* ---------- animazione dei fogli ---------- */
var pulseIdx = 0;
function pulse(strength) { U.uPulse.value[pulseIdx % 3].set(U.uTime.value, strength); pulseIdx++; }
function startLeaf(lf, to, dur, delay) {
  lf.from = lf.p; lf.to = to; lf.t0 = now; lf.dur = dur; lf.delay = delay || 0; lf.moving = true;
  if (lf.from !== to) lf.armed = true;
}
function setK(k, instant) {
  k = clamp(Math.round(k), 0, NL);
  if (k === K && !instant) return;
  var old = K; K = k;
  var n = Math.abs(K - old), order = [];
  if (K > old) for (var i = old; i < K; i++) order.push(i);
  else for (var i2 = old - 1; i2 >= K; i2--) order.push(i2);
  var stagger = n > 1 ? Math.min(.11, .9 / n) : 0;
  leaves.forEach(function (lf, i) {
    var target = i < K ? 1 : 0, pos = order.indexOf(i);
    if (instant) { lf.p = lf.to = lf.from = target; lf.moving = false; return; }
    if (lf.to === target && !lf.moving) return;
    var dur = REDUCED ? .45 : (n > 3 ? 1.0 : 1.25);
    startLeaf(lf, target, dur, pos >= 0 ? pos * stagger : 0);
    lf.sound = pos >= 0;
  });
  ensureHi(); updateUI();
  if (!instant) lastInput = now;
}
function updateLeaves() {
  leaves.forEach(function (lf) {
    if (!lf.drag && lf.moving) {
      var u = (now - lf.t0 - lf.delay) / lf.dur;
      if (u >= 0 && lf.armed) { lf.armed = false; if (lf.sound !== false) { Snd.paper(lf.to > lf.from ? 1 : -1); pulse(.8); } }
      var uu = clamp(u, 0, 1);
      lf.p = lf.from + (lf.to - lf.from) * ease(uu);
      if (uu >= 1) { lf.moving = false; lf.p = lf.to; }
    }
    var key = lf.p.toFixed(4) + '|' + lf.curl.toFixed(3) + '|' + lf.tw.toFixed(3);
    if (key !== lf.lastKey) { lf.lastKey = key; bendLeaf(lf); }
    if (!lf.drag) { lf.curl *= Math.exp(-dtG * 6); if (Math.abs(lf.curl) < .001) lf.curl = 0; }
  });
  layout();
}

/* ---------- camera ---------- */
var orb = { az: -.55, el: .22, dist: 12, zoom: 1.2 };
var orbT = { az: 0, el: VIEWS[0].el, zoom: 1 };
var introDone = REDUCED;
if (REDUCED) { orb.az = 0; orb.el = VIEWS[0].el; orb.zoom = 1; }
function spreadW() {
  var sL = sm(leaves[0].p), sR = sm(leaves[NL - 1].p);
  var left = PW * sL, right = PW * (1 - sR);
  return left + right;
}
function fitDist() {
  var W = innerWidth, H = innerHeight, asp = W / H;
  var th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  var needH = PH * Math.max(Math.sin(orb.el), .38) + .45, needW = asp < .8 ? spreadW() * 1.06 + .22 : spreadW() * 1.2 + .5;
  var frac = clamp((H - res.top - res.bottom) / H, .35, 1);
  var dH = needH / 2 / th / frac, dW = needW / 2 / (th * asp);
  return Math.max(dH, dW) * 1.02;
}
function updateCamera(dt) {
  var rate = introDone ? 1 - Math.exp(-dt * 7) : 1 - Math.exp(-dt * 1.15);
  orb.az += (orbT.az - orb.az) * rate; orb.el += (orbT.el - orb.el) * rate; orb.zoom += (orbT.zoom - orb.zoom) * (introDone ? rate : rate);
  if (!introDone && Math.abs(orb.el - orbT.el) < .01) introDone = true;
  var d = fitDist() * orb.zoom;
  var tx = 0, ty = .05, tz = 0;
  camera.position.set(tx + d * Math.cos(orb.el) * Math.sin(orb.az), ty + d * Math.sin(orb.el), tz + d * Math.cos(orb.el) * Math.cos(orb.az));
  camera.lookAt(tx, ty, tz);
  sky.position.copy(camera.position);
}
var res = { top: 70, bottom: 100 };
function measure() {
  var H = innerHeight, t = $('#top').getBoundingClientRect(), n = $('#nav').getBoundingClientRect(), r = $('#rail');
  var bt = (r.hidden ? n.top : r.getBoundingClientRect().top);
  res.top = Math.max(0, t.bottom) + 6; res.bottom = Math.max(0, H - bt) + 6;
}
function resize() {
  var W = innerWidth, H = innerHeight;
  renderer.setSize(W, H, false); camera.aspect = W / H;
  measure();
  var yc = res.top + (H - res.top - res.bottom) / 2;       // centro dell'area libera
  camera.setViewOffset(W, H, 0, H / 2 - yc, W, H);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- rivista: posizione, ondeggio, acqua ---------- */
var shiftSm = -PW / 2, dragLock = null;
function updateMag(dt) {
  var shiftT = -PW / 2 * (1 - sm(leaves[0].p)) + PW / 2 * sm(leaves[NL - 1].p);
  if (dragLock !== null) shiftT = dragLock;
  shiftSm += (shiftT - shiftSm) * (dragLock !== null ? 0 : 1 - Math.exp(-dt * 9));
  var t = U.uTime.value, amp = REDUCED ? .3 : 1;
  mag.position.set(shiftSm, BASE_Y + .012 * Math.sin(t * 1.25) * amp, 0);
  mag.rotation.set(.012 * Math.sin(t * .9 + 1) * amp, .006 * Math.sin(t * .5) * amp, .01 * Math.sin(t * 1.1) * amp);
  var sL = sm(leaves[0].p), sR = sm(leaves[NL - 1].p);
  var left = -PW * sL, right = PW * (1 - sR);
  U.uRect.value.set(shiftSm + left, -PH / 2, shiftSm + right, PH / 2);
}

/* ---------- raycast e comandi ---------- */
var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function setNdc(e) { var r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function pick(e) {
  setNdc(e);
  var meshes = []; leaves.forEach(function (lf) { meshes.push(lf.meshF, lf.meshB); });
  mag.updateMatrixWorld(true);
  var hits = ray.intersectObjects(meshes, false);
  return hits.length ? hits[0] : null;
}
var plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmpV = new THREE.Vector3();
function worldXOnPlane(e, y) {
  setNdc(e); plane.constant = -y; var p = ray.ray.intersectPlane(plane, tmpV);
  return p ? p.x - mag.position.x : null;
}
function hotAt(page, u, v) {
  var list = (A.hot[page] || []);
  var yy = 1 - v;
  for (var i = 0; i < list.length; i++) { var h = list[i]; if (u >= h.x && u <= h.x + h.w && yy >= h.y && yy <= h.y + h.h) return h; }
  return null;
}
var ptrs = {}, nPtr = 0, gesture = null, pinch0 = 0, zoom0 = 1;
canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
canvas.addEventListener('pointerdown', function (e) {
  canvas.focus({ preventScroll: true });
  ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; nPtr++;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  lastInput = now; dismissHint(); Snd.unlock();
  if (nPtr === 2) { var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = orbT.zoom; gesture = { type: 'pinch' }; return; }
  if (nPtr > 2) return;
  var hit = (e.button === 0 || e.pointerType !== 'mouse') ? pick(e) : null;
  var anim = leaves.some(function (l) { return l.moving; });
  if (hit && !anim) {
    var lf = leaves[hit.object.userData.leaf];
    var top = (hit.object.userData.page % 2 === 1) ? K : K - 1;
    if (lf.idx === top) {
      var xl = worldXOnPlane(e, hit.point.y);
      gesture = { type: 'page', lf: lf, x0: e.clientX, y0: e.clientY, moved: false, sg: Math.max(Math.abs(xl === null ? PW * .8 : xl), PW * .45), zg: hit.point.z / (PH / 2), hit: hit, last: e.clientX, lastT: performance.now(), vel: 0, startP: lf.p };
      return;
    }
  }
  gesture = { type: 'orbit', x: e.clientX, y: e.clientY, moved: false };
  canvas.classList.add('grabbing');
});
canvas.addEventListener('pointermove', function (e) {
  var pt = ptrs[e.pointerId];
  if (!pt) { hover(e); return; }
  var dx = e.clientX - pt.x, dy = e.clientY - pt.y; pt.x = e.clientX; pt.y = e.clientY;
  if (!gesture) return;
  if (gesture.type === 'pinch' && nPtr === 2) {
    var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]]; var d = Math.hypot(a.x - b.x, a.y - b.y);
    orbT.zoom = clamp(zoom0 * pinch0 / Math.max(d, 1), .35, 2.4); return;
  }
  if (gesture.type === 'orbit') {
    gesture.moved = true;
    orbT.az -= dx * .0055; orbT.el = clamp(orbT.el + dy * .0045, .1, 1.53);
    if (!introDone) introDone = true;
    return;
  }
  if (gesture.type === 'page') {
    var g = gesture, mv = Math.hypot(e.clientX - g.x0, e.clientY - g.y0);
    if (!g.moved && mv > 7) {
      if (Math.abs(e.clientX - g.x0) < Math.abs(e.clientY - g.y0) * .8) { // gesto verticale: gira attorno
        gesture = { type: 'orbit', x: e.clientX, y: e.clientY, moved: true }; canvas.classList.add('grabbing'); return;
      }
      g.moved = true; g.lf.drag = true; g.lf.moving = false; dragLock = shiftSm; canvas.classList.add('grabbing');
    }
    if (g.moved) {
      var xl = worldXOnPlane(e, g.lf.grp.position.y + BASE_Y + .1);
      if (xl !== null) {
        var th = Math.acos(clamp(xl / g.sg, -1, 1)), p = th / Math.PI;
        var nowT = performance.now(); g.vel = (p - g.lf.p) / Math.max((nowT - g.lastT) / 1000, .001) * .5 + g.vel * .5; g.lastT = nowT;
        g.lf.p = p; g.lf.tw = clamp(g.zg, -1, 1) * .5; g.lf.curl = 0;
      }
    }
  }
});
function endPtr(e) {
  if (!ptrs[e.pointerId]) return;
  delete ptrs[e.pointerId]; nPtr = Math.max(0, nPtr - 1);
  canvas.classList.remove('grabbing');
  var g = gesture; if (nPtr > 0) { if (g && g.type === 'pinch') gesture = null; return; }
  gesture = null;
  if (!g) return;
  if (g.type === 'page') {
    var lf = g.lf;
    if (!g.moved) {                                   // tocco: sommario o girata
      var h = g.hit, hs = hotAt(h.object.userData.page, h.uv.x, h.uv.y);
      if (hs) { goTo(hs.page); return; }
      setK(h.object.userData.page % 2 === 1 ? K + 1 : K - 1); return;
    }
    lf.drag = false; dragLock = null;
    var complete;
    if (Math.abs(g.vel) > .6) complete = g.vel > 0; else complete = lf.p > .5;
    var target = complete ? 1 : 0;
    var newK = target === 1 ? lf.idx + 1 : lf.idx;
    K = newK; updateUI(); ensureHi();
    var dist = Math.abs(target - lf.p);
    startLeaf(lf, target, REDUCED ? .3 : clamp(.25 + dist * .9, .3, 1), 0);
    lf.armed = false; lf.sound = false;
    if (target !== g.startP) { Snd.paper(target > g.startP ? 1 : -1); pulse(.7); }
    return;
  }
  if (g.type === 'orbit' && !g.moved) { /* tocco sull'acqua */ }
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', function (e) {
  e.preventDefault(); lastInput = now; dismissHint();
  orbT.zoom = clamp(orbT.zoom * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0011)), .35, 2.4);
}, { passive: false });
var hoverBusy = false;
function hover(e) {
  if (hoverBusy || gesture) return; hoverBusy = true;
  requestAnimationFrame(function () {
    hoverBusy = false;
    var h = pick(e), cls = '';
    if (h) { cls = 'page'; var hs = hotAt(h.object.userData.page, h.uv.x, h.uv.y); if (hs) cls = 'link'; }
    canvas.classList.toggle('page', cls === 'page'); canvas.classList.toggle('link', cls === 'link');
  });
}

/* ---------- navigazione ---------- */
function pageToK(n) { n = clamp(n, 1, NP); if (n === 1) return 0; if (n === NP) return NL; return n % 2 === 0 ? n / 2 : (n - 1) / 2; }
function goTo(n) { setK(pageToK(n)); }
function next() { setK(K + 1); } function prev() { setK(K - 1); }
function cycleLight() { presetIdx = (presetIdx + 1) % PRESETS.length; $('#vLuce').textContent = PRESETS[presetIdx].name; Snd.setNight(presetIdx === 2); }
function cycleView() {
  viewIdx = (viewIdx + 1) % VIEWS.length; var v = VIEWS[viewIdx];
  orbT.el = v.el; orbT.az = v.az; orbT.zoom = v.zoom; $('#vVista').textContent = v.name; introDone = true;
}

/* ---------- interfaccia ---------- */
var TITLES = A.titles;
function labels() {
  if (K === 0) return ['Copertina', 'Tocca per aprire'];
  if (K === NL) return ['Quarta di copertina', 'Fine della rivista'];
  var a = K * 2, b = K * 2 + 1;
  return ['Pagine ' + a + '\u2013' + b + ' di ' + NP, TITLES[a - 1] + ' \u00b7 ' + TITLES[b - 1]];
}
function updateUI() {
  var l = labels(); $('#labA').textContent = l[0]; $('#labB').textContent = l[1];
  $('#bPrev').disabled = K === 0; $('#bNext').disabled = K === NL;
  var cur = K === 0 ? [1] : K === NL ? [20] : [K * 2, K * 2 + 1];
  document.querySelectorAll('.th').forEach(function (b) { b.setAttribute('aria-current', cur.indexOf(+b.dataset.p) >= 0 ? 'true' : 'false'); });
  var c = document.querySelector('.th[aria-current="true"]');
  if (c && !$('#rail').hidden) { var r = $('#rail'); r.scrollTo({ left: c.offsetLeft - r.clientWidth / 2 + 23, behavior: 'smooth' }); }
  if ($('#lb').classList.contains('on')) renderLB();
}
var rail = $('#rail');
for (var p = 1; p <= NP; p++) (function (p) {
  var b = document.createElement('button'); b.className = 'th'; b.dataset.p = p; b.setAttribute('aria-label', 'Pagina ' + p + ', ' + TITLES[p - 1]); b.title = p + ' \u00b7 ' + TITLES[p - 1];
  b.style.backgroundImage = 'url("' + A.lo[p - 1] + '")'; b.innerHTML = '<span>' + p + '</span>';
  b.addEventListener('click', function () { goTo(p); }); rail.appendChild(b);
})(p);
function toggleRail(on) {
  var show = on === undefined ? rail.hidden : on; rail.hidden = !show; $('#bIndice').setAttribute('aria-pressed', show ? 'true' : 'false'); if (show) updateUI();
  resize();
}
var hintEl = $('#hint'), hintGone = false;
function showHint(html) { hintEl.innerHTML = html; hintEl.classList.remove('off'); }
function dismissHint() { if (hintGone) return; hintGone = true; hintEl.classList.add('off'); }
$('#bPrev').onclick = prev; $('#bNext').onclick = next;
$('#bLuce').onclick = cycleLight; $('#bVista').onclick = cycleView;
$('#bIndice').onclick = function () { toggleRail(); };
$('#bLeggi').onclick = openLB;
$('#bSuono').onclick = function () { Snd.toggle(); this.setAttribute('aria-pressed', Snd.on ? 'true' : 'false'); };
$('#bFull').onclick = function () {
  try { if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement); } catch (e) {}
};
$('#bAiuto').onclick = function () { $('#help').classList.add('on'); $('#hX').focus(); };
$('#hX').onclick = function () { $('#help').classList.remove('on'); canvas.focus(); };
$('#help').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('on'); });

/* ---------- lettura ingrandita ---------- */
var lbEl = $('#lb'), lbb = $('#lbb');
function renderLB() {
  var pages = K === 0 ? [1] : K === NL ? [20] : [K * 2, K * 2 + 1];
  lbb.innerHTML = ''; lbb.style.setProperty('--n', pages.length === 1 ? 1.2 : 2);
  pages.forEach(function (n) {
    var wr = document.createElement('div'); wr.className = 'pg';
    var im = document.createElement('img'); im.src = A.hi[n - 1]; im.alt = 'Pagina ' + n + ': ' + TITLES[n - 1];
    im.addEventListener('click', function () { lbEl.classList.toggle('z'); $('#lbZ').setAttribute('aria-pressed', lbEl.classList.contains('z') ? 'true' : 'false'); });
    wr.appendChild(im);
    (A.hot[n] || []).forEach(function (h) {
      var a = document.createElement('button'); a.className = 'hs'; a.title = 'Vai a: ' + h.label; a.setAttribute('aria-label', 'Vai a pagina ' + h.page + ', ' + h.label);
      a.style.cssText = 'left:' + h.x * 100 + '%;top:' + h.y * 100 + '%;width:' + h.w * 100 + '%;height:' + h.h * 100 + '%';
      a.addEventListener('click', function (ev) { ev.stopPropagation(); goTo(h.page); });
      wr.appendChild(a);
    });
    lbb.appendChild(wr);
  });
  $('#lbt').innerHTML = '<b>' + labels()[0] + '</b> \u00b7 ' + labels()[1];
  $('#lbP').disabled = K === 0; $('#lbN').disabled = K === NL;
}
function openLB() { lbEl.classList.add('on'); renderLB(); dismissHint(); $('#lbX').focus(); }
function closeLB() { lbEl.classList.remove('on', 'z'); $('#lbZ').setAttribute('aria-pressed', 'false'); canvas.focus(); }
$('#lbX').onclick = closeLB; $('#lbP').onclick = prev; $('#lbN').onclick = next;
$('#lbZ').onclick = function () { lbEl.classList.toggle('z'); this.setAttribute('aria-pressed', lbEl.classList.contains('z') ? 'true' : 'false'); };

/* ---------- tastiera ---------- */
addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  var k = e.key, inHelp = $('#help').classList.contains('on'), inLB = lbEl.classList.contains('on');
  if (k === 'Escape') { if (inHelp) $('#help').classList.remove('on'); else if (inLB) closeLB(); return; }
  if (inHelp) return;
  lastInput = now; dismissHint();
  if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !inLB && document.activeElement === canvas)) { next(); e.preventDefault(); }
  else if (k === 'ArrowLeft' || k === 'PageUp') { prev(); e.preventDefault(); }
  else if (k === 'Home') { setK(0); e.preventDefault(); }
  else if (k === 'End') { setK(NL); e.preventDefault(); }
  else if (k === 'Enter' && document.activeElement && document.activeElement.tagName !== 'BUTTON') { if (inLB) closeLB(); else openLB(); e.preventDefault(); }
  else if (k === 'l' || k === 'L') cycleLight();
  else if (k === 'v' || k === 'V') cycleView();
  else if (k === 'i' || k === 'I') toggleRail();
  else if (k === 's' || k === 'S') { $('#bSuono').click(); }
  else if (k === 'f' || k === 'F') $('#bFull').click();
  else if (k === '?' || k === 'h' || k === 'H') $('#bAiuto').click();
  else if (!inLB && (k === '+' || k === '=')) orbT.zoom = clamp(orbT.zoom * .85, .35, 2.4);
  else if (!inLB && (k === '-' || k === '_')) orbT.zoom = clamp(orbT.zoom / .85, .35, 2.4);
});

/* ---------- suono sintetizzato ---------- */
var Snd = {
  ctx: null, on: false, master: null, night: false, timer: 0,
  unlock: function () { if (this.ctx && this.ctx.state === 'suspended' && this.on) this.ctx.resume(); },
  noise: function (sec, brown) {
    var c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  },
  init: function () {
    if (this.ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
    var src = c.createBufferSource(); src.buffer = this.noise(4, true); src.loop = true;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    var g = c.createGain(); g.gain.value = .5; var lfo = c.createOscillator(); lfo.frequency.value = .14; var lg = c.createGain(); lg.gain.value = .22;
    lfo.connect(lg); lg.connect(g.gain); src.connect(lp); lp.connect(g); g.connect(this.master); src.start(); lfo.start();
    var s2 = c.createBufferSource(); s2.buffer = this.noise(3, false); s2.loop = true;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = .7;
    var g2 = c.createGain(); g2.gain.value = .035; var l2 = c.createOscillator(); l2.frequency.value = .31; var lg2 = c.createGain(); lg2.gain.value = .025;
    l2.connect(lg2); lg2.connect(g2.gain); s2.connect(bp); bp.connect(g2); g2.connect(this.master); s2.start(); l2.start();
  },
  toggle: function () {
    this.on = !this.on; this.init(); if (!this.ctx) { this.on = false; return; }
    if (this.on) { this.ctx.resume(); this.master.gain.setTargetAtTime(.55, this.ctx.currentTime, .4); this.dropLoop(); }
    else { this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .2); clearTimeout(this.timer); }
  },
  setNight: function (n) { this.night = n; },
  paper: function (dir) {
    if (!this.on || !this.ctx) return; var c = this.ctx, t = c.currentTime;
    var s = c.createBufferSource(); s.buffer = this.noise(.6, false);
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9;
    var f0 = dir > 0 ? 1500 : 4200, f1 = dir > 0 ? 4600 : 1700; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + .38);
    var g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34 * (.85 + Math.random() * .3), t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .46);
    s.connect(bp); bp.connect(g); g.connect(this.master); s.start(t); s.stop(t + .6);
  },
  dropLoop: function () {
    var self = this; clearTimeout(this.timer);
    this.timer = setTimeout(function () {
      if (!self.on) return; var c = self.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      var f = 500 + Math.random() * 700; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .35, t + .14);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + .2);
      o.connect(g); g.connect(self.master); o.start(t); o.stop(t + .25); self.dropLoop();
    }, 1800 + Math.random() * 4200);
  }
};

/* ---------- ciclo ---------- */
var now = 0, dtG = .016, lastT = performance.now(), frames = 0, slow = 0, tAcc = 0;
function lerpPreset(dt) {
  var p = PRESETS[presetIdx], k = 1 - Math.exp(-dt * 2.2);
  ['top', 'mid', 'hor', 'sunCol', 'cHi', 'cLo', 'shallow', 'deep', 'hemiS', 'hemiG', 'dirCol'].forEach(function (n) { cur[n].lerp(p[n], k); });
  cur.sun.lerp(p.sun, k).normalize();
  cur.stars += (p.stars - cur.stars) * k; cur.hemiI += (p.hemiI - cur.hemiI) * k; cur.dirI += (p.dirI - cur.dirI) * k; cur.lamp += (p.lamp - cur.lamp) * k;
  U.uStars.value = cur.stars;
  hemi.color.copy(cur.hemiS); hemi.groundColor.copy(cur.hemiG); hemi.intensity = cur.hemiI;
  dirL.color.copy(cur.dirCol); dirL.intensity = cur.dirI; dirL.position.copy(cur.sun).multiplyScalar(20);
  lamp.intensity = cur.lamp * 1.15;
  renderer.setClearColor(cur.hor);
}
function frame(tms) {
  var dt = Math.min((tms - lastT) / 1000, .08); lastT = tms; dtG = dt; now += dt;
  U.uTime.value += dt * (REDUCED ? .35 : 1);
  lerpPreset(dt);
  updateLeaves();
  updateMag(dt);
  leaves.forEach(function (lf) { if (!lf.drag) lf.tw *= Math.exp(-dt * 5); });
  updateCamera(dt);
  renderer.render(scene, camera);
  // qualità adattiva
  frames++; tAcc += dt;
  if (tAcc > 2) { var fps = frames / tAcc; frames = 0; tAcc = 0; if (fps < 26 && dpr > 1) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); resize(); } }
  requestAnimationFrame(frame);
}

/* ---------- avvio ---------- */
function noGL() {
  $('#nogl').style.display = 'block';
  $('#nogl').textContent = 'Il browser non riesce ad avviare la grafica 3D. Puoi leggere la rivista in modalità semplice.';
  $('#load').classList.add('off');
  var K0 = 0; window.__rivFallback = true;
  var el = document.getElementById('lb'); el.classList.add('on'); document.getElementById('lbX').style.display = 'none';
  var Kf = 0, NLf = 10, TT = A.titles;
  function pg() { return Kf === 0 ? [1] : Kf === NLf ? [20] : [Kf * 2, Kf * 2 + 1]; }
  function draw() {
    var b = document.getElementById('lbb'); b.innerHTML = ''; var ps = pg(); b.style.setProperty('--n', ps.length === 1 ? 1.2 : 2);
    ps.forEach(function (n) { var w = document.createElement('div'); w.className = 'pg'; var im = new Image(); im.src = A.hi[n - 1]; im.alt = 'Pagina ' + n + ': ' + TT[n - 1]; w.appendChild(im);
      (A.hot[n] || []).forEach(function (h) { var a = document.createElement('button'); a.className = 'hs'; a.title = h.label; a.style.cssText = 'left:' + h.x * 100 + '%;top:' + h.y * 100 + '%;width:' + h.w * 100 + '%;height:' + h.h * 100 + '%'; a.onclick = function () { Kf = h.page === 1 ? 0 : h.page === 20 ? 10 : (h.page % 2 === 0 ? h.page / 2 : (h.page - 1) / 2); draw(); }; w.appendChild(a); });
      b.appendChild(w); });
    document.getElementById('lbt').textContent = ps.length === 1 ? 'Pagina ' + ps[0] : 'Pagine ' + ps[0] + '\u2013' + ps[1];
    document.getElementById('lbP').disabled = Kf === 0; document.getElementById('lbN').disabled = Kf === NLf;
  }
  document.getElementById('lbP').onclick = function () { Kf = Math.max(0, Kf - 1); draw(); };
  document.getElementById('lbN').onclick = function () { Kf = Math.min(NLf, Kf + 1); draw(); };
  draw();
}
resize();
$('#vLuce').textContent = PRESETS[0].name; $('#vVista').textContent = VIEWS[0].name;
leaves.forEach(function (lf) { bendLeaf(lf); });
layout();
loadLo().then(function () {
  applyTex(); ensureHi(); updateUI();
  setTimeout(function () { $('#load').classList.add('off'); }, 150);
  showHint(COARSE ? '<b>Tocca</b> la copertina per aprire. <b>Trascina</b> un foglio per girarlo, l\u2019acqua per girare attorno.' : '<b>Clic</b> sulla copertina per aprire. <b>Trascina</b> un foglio per girarlo, l\u2019acqua per girare attorno, <b>rotella</b> per avvicinarti.');
  setTimeout(dismissHint, 9000);
  requestAnimationFrame(frame);
}).catch(function () { noGL(); });

window.__riv = { setK: setK, goTo: goTo, get K() { return K; }, leaves: leaves, orbT: orbT, orb: orb, cycleLight: cycleLight, cycleView: cycleView, camera: camera, openLB: openLB, press: function (n) { return n; }, finishIntro: function () { introDone = true; orb.az = orbT.az; orb.el = orbT.el; orb.zoom = orbT.zoom; } };
})();
