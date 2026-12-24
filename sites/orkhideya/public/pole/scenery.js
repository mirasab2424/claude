// Декорации мест: хребты, лес, парк с ротондой, ночной город. Всё дальше 15 м от середины, на самом поле пусто.
// Каждая сетка рисуется дважды: сама и перевёрнутая под землёй — это отражение, его видно сквозь лёд, воду и мокрый камень.
import * as THREE from 'three';
import { kit } from './props.js?v=2';
const TAU = Math.PI * 2, rnd = (k, n = 1) => { const s = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s); }, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => rnd(a * 1.37 + b * 57.31, 3); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
const ridge = (x, y) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < 6; i++) { const r = (1 - Math.abs(vn(x, y) * 2 - 1)) ** 2 * w; s += r * a; w = Math.min(1, r * 1.35); [x, y] = [1.62 * x + 1.18 * y + 3.1, 1.62 * y - 1.18 * x + 7.7]; a *= 0.46; } return s; };
/** Отражение видно только сквозь зеркальную часть земли, остальное под ней не считаем. */
export const HID = 'bool hid(vec3 w){ if(w.y>-.4||uPlace==3) return false; vec3 c=cameraPosition; vec2 g=mix(c.xz,w.xz,c.y/(c.y-w.y)); if(uPlace==2) return abs(g.x)>3.8||abs(g.y+25.)>9.7; vec2 q=(g-vec2(uPlace==1?-3.:2.,-37.))/vec2(33.,20.); return length(q)>1.12; }';
const HAZE = 'uniform int uPlace; '+HID+' uniform vec3 uFog; uniform float uHaze; varying vec3 vW; float haze(){ return 1.-exp(-pow(length(vW-cameraPosition)/uHaze,1.35)); }';
const N3 = 'float h3(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5); } float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }';

/** Хребты кольцом. snowy — весь снежный, иначе снег сверху и там, где полого. */
function peaks(U, { r0, high, seed, snowy }) {
  const A = 400, R = 46, pos = [], idx = [];
  for (let j = 0; j <= R; j++) { const r = r0 + (188 - r0) * (j / R); for (let i = 0; i <= A; i++) { const a = (i / A) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, e = ss(r0, r0 + 75, r), front = 0.72 + 0.28 * Math.cos(a + Math.PI / 2 - 0.35), s = 0.0135; pos.push(x, e * high * (0.06 + 0.78 * ridge(x * s + seed, z * s + seed * 1.7) + 0.5 * vn(x * 0.02 + seed, z * 0.02) ** 1.5) * front * mix(1, 0.8, ss(150, 188, r)) + e * 2 * vn(x * 0.2, z * 0.2) - 0.35, z); } }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(A * 8) < 0) { const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] *= -1; }
  return [g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, defines: { HIGH: high.toFixed(1), SNOWY: snowy ? 1 : 0 }, vertexShader: 'varying vec3 vP,vN,vW; void main(){ vP=position; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${HAZE} ${N3} uniform vec3 uSun,uDir,uRoot,uTip; uniform float uAmb,uNight; varying vec3 vP,vN;
void main(){ if(hid(vW)) discard; vec3 q=vP*.33; float a=n3(q),b=n3(q*2.7+5.),c2=n3(q*7.1+9.); vec3 n=normalize(normalize(vN)+(vec3(a,b,n3(q*2.7+17.))-.5)*.5+(vec3(c2,b,n3(q*7.1+31.))-.5)*.34);
 float strata=n3(vec3(vP.x*.12,vP.y*1.6,vP.z*.12)); vec3 rock=mix(vec3(.17,.17,.2),vec3(.42,.39,.38),strata*.6+b*.4);
 float hh=vP.y/HIGH; float snow=SNOWY==1?smoothstep(.42,.62,n.y+.25*hh+.12*a):smoothstep(-.02,.2,(hh-.32-.12*a)+(normalize(vN).y-.66)*.8+(n.y-normalize(vN).y)*.16);
 if(SNOWY==0){ vec3 wood=mix(vec3(.05,.10,.07),vec3(.15,.21,.09),b*.6+c2*.4); rock=mix(wood,rock,smoothstep(.1,.25,hh+.1*(a-.5)+.12*(.75-n.y))); }
 float d=max(dot(n,uDir),0.),wide=.55+.45*dot(normalize(vN),uDir); vec3 alb=mix(rock,vec3(.93,.96,1.),snow);
 vec3 col=alb*(mix(vec3(.6,.66,.82),vec3(.86,.94,1.12),n.y)*uAmb*.72+uSun*(d*.95+.12*wide)); col*=mix(1.,.62,uNight);
 gl_FragColor=vec4(mix(col,uFog,clamp(haze()+.34*exp(-max(vP.y,0.)/(HIGH*.1)),0.,1.)),1.); }` })];
}

/** Предметы вдалеке: iP — x, z, размер, поворот. Огни (материал 4) горят по времени суток. */
const things = (U) => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'attribute vec4 iP; attribute vec3 color; attribute float mat; varying vec3 vC,vN,vW,vP; varying float vM,vK; void main(){ float c=cos(iP.w),s=sin(iP.w); mat2 r=mat2(c,s,-s,c); vec3 p=position; p.xz=r*p.xz; vN=normal; vN.xz=r*vN.xz; vP=position; vM=mat; vC=color; vK=fract(iP.x*7.31+iP.y*3.17); vec4 w=modelMatrix*vec4(p*iP.z+vec3(iP.x,0.,iP.y),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `${HAZE} ${N3} uniform vec3 uSun,uDir; uniform float uAmb,uNight,uWarm; varying vec3 vC,vN,vP; varying float vM,vK;
void main(){ if(hid(vW)) discard; vec3 n=normalize(vN),e=normalize(cameraPosition-vW),c=vC; int m=int(vM+.5); if(m!=3&&!gl_FrontFacing) n=-n; float thin=m==3?.5:0.; if(m==3) c*=.82+.36*vK; else c*=.92+.12*n3(vP*9.);
 if(uPlace==1&&m!=4){ float s=smoothstep(.16,.5,n.y+.35*(n3(vP*7.)-.5)); c=mix(c,vec3(.92,.96,1.),s*.94); }
 float d=dot(n,uDir); vec3 col=c*(mix(vec3(.55,.6,.55),vec3(.95,1.,1.1),n.y*.5+.5)*uAmb+uSun*(max(d,0.)*.6+max(-d,0.)*thin*.5+thin*.5*pow(max(dot(-e,uDir),0.),3.)));
 col*=mix(1.,.72,uNight); if(m==4) col=mix(vC*.55*(uAmb+.2),vC*1.25,uWarm); gl_FragColor=vec4(mix(col,uFog,haze()),1.); }` });
const spread = (g, list) => { const i = new THREE.InstancedBufferGeometry(); i.index = g.index; for (const k in g.attributes) i.setAttribute(k, g.attributes[k]); i.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 4)); i.instanceCount = list.length; return i; };

/** Ель: ярусы поникших веток с рваным краем. */
export function spruce(k, { h = 6, r = 1.5, tiers = 13, n = 26, c1 = '#0f2418', c2 = '#335a34' } = {}) {
  k.rod([0, -0.1, 0], [0, h * 0.4, 0], r * 0.1, r * 0.06, '#3f3026', { n: 8 });
  for (let i = 0; i < tiers; i++) { const t = i / (tiers - 1), R = r * mix(1, 0.1, t ** 0.85), H = h * 0.17 * mix(1, 0.6, t), g = new THREE.ConeGeometry(R, H, n, 2, true); k.add(g, [c2, c1], { m: 3, p: [0, h * (0.13 + 0.79 * t) + H * 0.2, 0], r: [0, i * 1.7, 0], f: (v) => { const a = Math.atan2(v.z, v.x), q = Math.round((a / TAU) * n + n), e = Math.hypot(v.x, v.z) / R, j = (q % 2 ? 0.66 : 1.04) + 0.22 * (rnd(q % n, i + 2) - 0.5); v.x *= mix(1, j, e); v.z *= mix(1, j, e); v.y -= e * e * H * (q % 2 ? 0.05 : 0.3); } }); }
  return k;
}
function broad(k, seed, n) {
  k.pipe([[0, -0.1, 0], [0.08, 1.3, 0.03], [0, 2.8, 0]], 0.2, ['#4b3b2e', '#6d5844'], { taper: 0.6, k: 10 });
  const c = [[0, 4.1, 0, 1.7, 1.5], [1.05, 3.5, 0.3, 1.15, 1], [-1, 3.6, -0.3, 1.2, 1], [0.2, 3.5, 1.05, 1.15, 0.95], [-0.2, 3.6, -1.1, 1.15, 1], [0.3, 5.05, 0.1, 1.1, 0.95]];
  c.forEach(([x, y, z, r, q], i) => k.leaves([x, y, z], [r, q, r], Math.round(n * r), 0.3, '#1c3a1a', '#7b9c42', { core: '#1c3418', low: -0.85, seed: seed * 10 + i, thin: 0.5 })); return k;
}
/** Белая ротонда с куполом. */
function rotunda(k) {
  const W = '#ece5d8', S = '#d8cfbf'; for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(3.7 - i * 0.32, 3.75 - i * 0.32, 0.17, 56), S, { p: [0, 0.085 + i * 0.17, 0] });
  for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * TAU, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; k.rod([x, 0.66, z], [x, 3.7, z], 0.17, 0.135, W, { n: 18 }); k.add(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 18), S, { p: [x, 0.59, z] }); k.add(new THREE.CylinderGeometry(0.25, 0.17, 0.17, 18), W, { p: [x, 3.76, z] }); }
  k.add(new THREE.CylinderGeometry(3.02, 2.92, 0.36, 56), W, { p: [0, 4.0, 0] }); k.add(new THREE.CylinderGeometry(3.16, 3.1, 0.13, 56), S, { p: [0, 4.24, 0] });
  k.add(new THREE.SphereGeometry(2.62, 48, 18, 0, TAU, 0, Math.PI / 2), ['#c9d2ce', '#a9bdb6'], { p: [0, 4.28, 0], s: [1, 0.82, 1] }); k.rod([0, 6.4, 0], [0, 7.1, 0], 0.13, 0.03, '#d9b45c'); k.ball([0, 6.62, 0], 0.17, '#e2c069', { n: 14 }); k.ball([0, 3.2, 0], 0.2, '#ffd9a0', { m: 4, n: 14 }); return k;
}
const lamp = (k, h, c = '#23282c', l = '#ffdba6') => { k.rod([0, 0, 0], [0, h, 0], 0.055, 0.035, c, { n: 8 }); k.add(new THREE.CylinderGeometry(0.09, 0.13, 0.3, 12), c, { p: [0, 0.15, 0] }); k.ball([0, h + 0.16, 0], [0.17, 0.2, 0.17], l, { m: 4, n: 14 }); return k.add(new THREE.ConeGeometry(0.2, 0.12, 14), c, { p: [0, h + 0.39, 0] }); };
function cabin(k) {
  const W = '#6b4a33', D = '#4c3324'; for (let i = 0; i < 9; i++) for (const [x, z, a, L] of [[0, 1.5, 0, 4.4], [0, -1.5, 0, 4.4], [2, 0, 1, 3.4], [-2, 0, 1, 3.4]]) k.rod(a ? [x, 0.15 + i * 0.26, -L / 2] : [-L / 2, 0.15 + i * 0.26, z], a ? [x, 0.15 + i * 0.26, L / 2] : [L / 2, 0.15 + i * 0.26, z], 0.14, 0.14, i % 2 ? W : D, { n: 10 });
  for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(5.2, 0.16, 2.65), '#5a4132', { p: [0, 3.05, s * 0.98], r: [s * 0.72, 0, 0] }); { const t = new THREE.Shape([new THREE.Vector2(-1.6, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(0, 1.42)]); k.add(new THREE.ExtrudeGeometry(t, { depth: 4.1, bevelEnabled: false }), D, { p: [-2.05, 2.4, 0], r: [0, Math.PI / 2, 0] }); }
  k.slab(0.5, 1.2, 0.5, '#6f6a68', { p: [1.1, 3.9, -0.5] }); for (const x of [-1.15, 1.15]) k.slab(0.85, 0.8, 0.1, '#ffc46e', { m: 4, p: [x, 1.35, 1.66] }); k.slab(0.85, 1.7, 0.1, '#3a271c', { p: [0, 0.95, 1.66] }); k.slab(0.1, 0.8, 0.85, '#ffc46e', { m: 4, p: [2.16, 1.35, 0] }); return k;
}
const hedge = (k, L) => { k.slab(L, 0.9, 0.9, '#1d3a1c', { p: [0, 0.42, 0] }); for (let i = 0; i < Math.round(L); i++) k.leaves([-L / 2 + i + 0.5, 0.46, 0], [0.66, 0.52, 0.56], 150, 0.13, '#21451f', '#6f9440', { seed: i + 3, low: -0.7 }); return k; };

/** Город: коробки с окнами. iA — x, z, ширина, высота; iB — глубина, поворот, номер, вид. */
function towers(U) {
  const a = [], b = []; let id = 0; const put = (x, z, w, h, d, r, kind) => { a.push(x, z, w, h); b.push(d, r, ++id, kind); };
  for (let ring = 0; ring < 5; ring++) { const R = 52 + ring * 24, n = 26 + ring * 9; for (let i = 0; i < n; i++) { const q = id + 1, t = ((i + 0.7 * rnd(q, 5) + (ring % 2) * 0.5) / n) * TAU, r = R + 9 * (rnd(q, 6) - 0.5), front = 0.5 + 0.5 * Math.cos(t + Math.PI / 2), w = 5 + 6 * rnd(q, 7), d = 5 + 5 * rnd(q, 8), tall = rnd(q, 9) ** 2.4, h = (7 + ring * 3.2 + tall * (20 + ring * 8)) * mix(0.65, 1.1, front), kind = tall > 0.32 ? 1 + Math.floor(rnd(q, 10) * 2) : 0, x = Math.cos(t) * r, z = Math.sin(t) * r, rot = -t + (rnd(q, 11) - 0.5) * 0.5; put(x, z, w, h, d, rot, kind); if (tall > 0.25) { put(x, z, w * 0.72, h * 1.16, d * 0.72, rot, kind); if (rnd(q, 12) > 0.45) put(x, z, 0.35, h * 1.42, 0.35, rot, 3); } } }
  const g = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); g.index = box.index; for (const k in box.attributes) g.setAttribute(k, box.attributes[k]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = id;
  return [g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'attribute vec4 iA,iB; varying vec3 vW,vN; varying vec2 vF; varying vec4 vI; varying float vTop; void main(){ vec3 s=vec3(iA.z,iA.w,iB.x),p=position*s; vF=vec2((abs(normal.x)>.5?p.z:p.x)+(abs(normal.x)>.5?iB.x:iA.z)*.5,p.y); vI=vec4(iB.z,iB.w,iA.w,abs(normal.x)>.5?iB.x:iA.z); vTop=normal.y; float c=cos(iB.y),q=sin(iB.y); mat2 r=mat2(c,-q,q,c); p.xz=r*p.xz; vN=normal; vN.xz=r*vN.xz; vec4 w=modelMatrix*vec4(p+vec3(iA.x,0.,iA.y),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${HAZE} uniform vec3 uSun,uDir,uLow,uTop; uniform float uAmb,uNight,uWarm; varying vec3 vN; varying vec2 vF; varying vec4 vI; varying float vTop; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
void main(){ vec3 n=normalize(vN),e=normalize(cameraPosition-vW); float id=vI.x,k=vI.y,r1=h(vec2(id,1.)),r2=h(vec2(id,2.)),r3=h(vec2(id,3.)); vec3 wall=mix(mix(vec3(.62,.58,.54),vec3(.42,.45,.5),r1),vec3(.75,.7,.62),step(.75,r2)); if(k>.5) wall=mix(vec3(.2,.27,.34),vec3(.3,.36,.4),r1);
 vec2 cell=k>1.5?vec2(.5,1.05):k>.5?vec2(1.5,.62):vec2(.95,1.02); float cols=max(1.,floor(vI.w/cell.x)); vec2 g=vec2(vF.x/vI.w*cols,vF.y/cell.y),i=floor(g),f=fract(g); vec2 aa=fwidth(g)*.8+.001; vec2 m=k>.5?vec2(.06,.14):vec2(.22,.24); vec2 w2=smoothstep(m-aa,m+aa,f)*smoothstep(1.-m+aa,1.-m-aa,f); float win=mix(w2.x*w2.y,(1.-2.*m.x)*(1.-2.*m.y),smoothstep(.35,1.1,max(aa.x,aa.y)));
 float on=h(i+id*7.3),share=mix(.3,.62,r3),lit=smoothstep(1.-share,1.-share+.02,on)*(.45+.55*h(i+id+9.)); lit=mix(lit,share*.7,smoothstep(.6,1.3,max(aa.x,aa.y))); if(vTop>.5||k>2.5){ win=0.; }
 float d=max(dot(n,uDir),0.); vec3 rf=reflect(-e,n); vec3 sky=mix(uLow,uTop,clamp(rf.y*1.6+.15,0.,1.)); vec3 col=wall*(uAmb*.75*mix(vec3(1.),vec3(.9,.95,1.1),n.y)+uSun*d*.6)*mix(1.,.2,uNight); vec3 glass=sky*mix(.75,.32,uNight)*(k>.5?1.:.6)+uSun*pow(max(dot(rf,uDir),0.),40.)*.6; col=mix(col,glass,win);
 vec3 tone=mix(vec3(1.,.72,.38),vec3(.78,.88,1.),step(.62,r2)*.9); tone=mix(tone,vec3(1.,.86,.62),h(i.yx+id)*.6); col+=tone*lit*win*uWarm*1.05;
 vec3 neon=r1<.34?vec3(1.,.32,.62):r1<.67?vec3(.3,.78,1.):vec3(1.,.72,.3); float top=vI.z-vF.y; if(k>.5&&k<2.5&&vTop<.5) col+=neon*uWarm*(exp(-top*1.7)*.75*step(.3,r3)+smoothstep(.22,.0,min(vF.x,vI.w-vF.x))*.7*step(.55,r3)); if(k>2.5) col+=vec3(1.,.25,.2)*exp(-top*1.3)*uWarm;
 col+=vec3(1.,.6,.34)*exp(-vF.y/2.6)*.34*uWarm; gl_FragColor=vec4(mix(col,uFog,haze()),1.); }` })];
}
/** Мягкий свет вокруг фонарей и окон. */
function glows(U, list) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((p) => p.slice(0, 3)), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(list.map((p) => p[3]), 1)); return [g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float s; uniform float uPx; void main(){ vec4 m=viewMatrix*modelMatrix*vec4(position,1.); gl_PointSize=min(uPx*s/-m.z,420.); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float uWarm; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.74,.42)*uWarm*(max(0.,exp(-d*d*5.)-.0067)*.42+exp(-d*d*60.)*.3),1.); }' }), true]; }

/** Собирает место. U — общие шейдерные настройки сцены, light — телефон. */
export function scenery(name, U, light) {
  const parts = [], mat = things(U), add = (g, list, flat) => parts.push([spread(g, list), mat, false, flat]), q = light ? 0.55 : 1;
  const forest = (n, near, far, free, s0, s1) => { const out = [[], []]; for (let i = 0; out[0].length + out[1].length < n && i < n * 6; i++) { const a = rnd(i, 21) * TAU, r = near + (far - near) * rnd(i, 22) ** 0.8, x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z)) continue; out[i % 2].push([x, z, mix(s0, s1, rnd(i, 23)), rnd(i, 24) * TAU]); } return out; };
  if (name === 'north' || name === 'mountain') {
    const cold = name === 'north', lake = (x, z) => ((x - (cold ? -3 : 2)) / 35) ** 2 + ((z + 37) / 22) ** 2 < 1.06;
    parts.push(peaks(U, cold ? { r0: 58, high: 34, seed: 11.3, snowy: true } : { r0: 56, high: 62, seed: 4.6 }));
    const c = cold ? { c1: '#14262a', c2: '#3d5a58' } : { c1: '#0d1d15', c2: '#38543a' }, [A, B] = forest(Math.round((cold ? 170 : 330) * q), 19, 72, (x, z) => lake(x, z) || (z < 0 && Math.abs(x) < 9 && z > -24), 0.7, 1.5);
    add(spruce(kit(), { ...c }).done(), A); add(spruce(kit(), { ...c, h: 7.2, r: 1.35, tiers: 15 }).done(), B);
    if (cold) { add(cabin(kit()).done(), [[-15.5, -20, 1, 0.55]]); parts.push(glows(U, [[-14.6, 1.4, -18.2, 7]])); }
    else { const s = kit(); s.add(new THREE.IcosahedronGeometry(1, 3), ['#4a4a48', '#9a958c'], { p: [0, 0.1, 0], s: [1, 0.6, 0.8], noise: 0.3, f: (v) => { const w = 0.72 + 0.5 * vn(v.x * 1.7 + 5, v.y * 1.7 + v.z * 1.3) + 0.16 * vn(v.x * 5 + v.z * 4, v.y * 5 + 9); v.multiplyScalar(w); } }); add(s.done(), Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU, x = 2 + Math.cos(a) * 34.5, z = -37 + Math.sin(a) * 21.5; return [x + rnd(i, 3) * 2, z + rnd(i, 4), 0.4 + 1.3 * rnd(i, 5) ** 2, rnd(i, 6) * 6]; })); }
  }
  if (name === 'park') {
    const n = light ? 170 : 330, [A, B] = forest(light ? 60 : 110, 34, 74, (x, z) => Math.abs(x) < 13 && z < 0 && z > -52, 1.1, 1.7), alley = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => [s * 11.5, -15.5 - i * 5, 0.92 + 0.12 * rnd(i, s + 4), i * 1.9 + s]));
    add(broad(kit(), 1, n).done(), [...alley, ...[-1, 1].flatMap((s) => [[s * 19, -9, 1.15, s], [s * 20, 0, 1.2, 2 * s], [s * 19.5, 9, 1.1, 3 * s]])]); add(broad(kit(), 2, n / 2.4).done(), A, true); add(broad(kit(), 3, n / 2.4).done(), B, true);
    add(rotunda(kit()).done(), [[0, -39, 1.15, 0]]); add(hedge(kit(), 6).done(), [-1, 1].flatMap((s) => [-18, -24.4, -30.8].map((z) => [s * 6.4, z, 1, Math.PI / 2])));
    const ball = kit(); ball.leaves([0, 1.35, 0], [0.62, 0.62, 0.62], 420, 0.13, '#21451f', '#78a044', { core: '#1d3a1c', low: -1 }); ball.add(new THREE.CylinderGeometry(0.42, 0.34, 0.62, 24), '#e4dccd', { p: [0, 0.31, 0] }); ball.rod([0, 0.5, 0], [0, 1, 0], 0.05, 0.05, '#5d4634'); add(ball.done(), [-1, 1].flatMap((s) => [-14.4, -21.2, -27.6, -34].map((z) => [s * 6.4, z, 1, z])));
    const L = [-1, 1].flatMap((s) => [-16.5, -24.5, -32.5].map((z) => [s * 8.7, z, 1, 0])); add(lamp(kit(), 3).done(), L); parts.push(glows(U, [...L.map(([x, z]) => [x, 3.16, z, 4.2]), [0, 3.7, -39, 9]]));
  }
  if (name === 'city') {
    parts.push(towers(U)); const L = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => [s * 15.5, 10 - i * 8, 1, 0])); add(lamp(kit(), 4.2, '#1b1e26', '#ffd9a6').done(), L);
    const t = broad(kit(), 5, light ? 150 : 260).done(); add(t, [-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => [s * 18.5, 6 - i * 8, 0.95, i + s]))); parts.push(glows(U, L.map(([x, z]) => [x, 4.36, z, 4.6])));
  }
  const group = new THREE.Group(); for (const [g, m, soft, flat] of parts) for (const y of flat ? [1] : [1, -1]) { const o = soft ? new THREE.Points(g, m) : new THREE.Mesh(g, m); o.scale.y = y; o.frustumCulled = false; if (soft) o.renderOrder = y < 0 ? 0 : 5; group.add(o); } return group;
}
