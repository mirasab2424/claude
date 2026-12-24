// Луг: трава, цветы, небо с горами, бабочки и светлячки. Свои лёгкие шейдеры: на поле больше тысячи цветов и десятки тысяч травинок.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, io = (t) => t * t * (3 - 2 * t), TAU = Math.PI * 2;
const rgb = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const FIELD = 13; // половина стороны карты «где цветы» — под ними трава ниже и темнее

export const LOOK = {
  dawn: { top: '#6f86c9', low: '#ffd9c2', fog: '#f0c4bd', root: '#1f3f28', tip: '#8fae5c', sun: '#ffe3c0', dir: [-0.55, 0.42, -0.7], amb: 0.76, glow: 0, hill: '#8f86b0', snow: '#ffe9e2', ink: '#ffffff', shade: '#1b2a20', fly: '#fff0c8' },
  day: { top: '#3f8fd8', low: '#d6efff', fog: '#c3e2ea', root: '#1d4a1c', tip: '#7fb23c', sun: '#fffbe8', dir: [0.4, 0.8, 0.35], amb: 0.7, glow: 0, hill: '#7fa3bd', snow: '#ffffff', ink: '#ffffff', shade: '#16351a', fly: '#ffffff' },
  night: { top: '#0b1030', low: '#38406f', fog: '#1d2547', root: '#0c2030', tip: '#2f6f68', sun: '#b9c8ff', dir: [0.5, 0.6, -0.5], amb: 0.55, glow: 0.36, hill: '#1a2145', snow: '#5a679c', ink: '#ffffff', shade: '#060b18', fly: '#ffe08a' },
};
const U = { uTime: { value: 0 }, uWind: { value: 1 }, uTouch: { value: new THREE.Vector3(99, 0, 0) }, uFog: { value: rgb('#ffffff') }, uRange: { value: new THREE.Vector2(9, 34) }, uSun: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() }, uAmb: { value: 0.6 }, uGlow: { value: 0 }, uRoot: { value: rgb('#000000') }, uTip: { value: rgb('#000000') }, uMask: { value: null } };
const COMMON = `uniform float uTime,uWind; uniform vec3 uTouch;
vec2 sway(vec2 p,float ph){ float g=sin(p.x*.35+p.y*.22-uTime*1.15)*.5+.5; vec2 w=vec2(.16+.3*g*g,.05)*uWind; w+=vec2(sin(uTime*2.1+ph+p.x),cos(uTime*1.7+ph*1.3))*.045*uWind; vec2 d=p-uTouch.xy; float l=length(d)+.001; return w+d/l*uTouch.z*smoothstep(1.7,.0,l)*.75; }`;
const FOG = 'uniform vec3 uFog; uniform vec2 uRange; varying float vDist;';

/* ---------- лёгкие цветы ---------- */
function build(parts) { // parts: функции, складывающие вершины [x,y,z, r,g,b, tint, head]
  const pos = [], col = [], part = [], idx = [];
  const grid = (nu, nv, f) => { const s = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, c, tint, head] = f((i / nu) * 2 - 1, j / nv); pos.push(...p); col.push(...c); part.push(tint, head); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  parts.forEach((p) => p(grid)); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const petals = (n, { L, W, e = 0.1, cup = 0.1, bend = 0, y = 0, r0 = 0.06, off = 0, deep = 0.72, tip = 1, only, notch = 0, nu = 2, nv = 3 }) => (grid) => {
  for (let k = 0; k < n; k++) { const a = only ? only[k] : ((k + off) / n) * TAU, l = L * (0.94 + ((k * 7) % 5) * 0.03);
    grid(nu, nv, (u, v) => { const w = W * Math.pow(Math.sin(Math.PI * clamp(v * 0.86 + 0.08)), 0.7) * u, d = r0 + v * l * Math.cos(e) * (1 - notch * (1 - Math.abs(u)) * v), h = y + v * l * Math.sin(e) + u * u * cup * v + bend * v * v, s = mix(deep, tip, Math.sqrt(v)) * (1 - 0.06 * (1 - Math.abs(u))); return [[Math.cos(a) * d - Math.sin(a) * w, h, Math.sin(a) * d + Math.cos(a) * w], [s, s, s], 1, 1]; }); }
};
const heart = (r, y, c, c2 = c) => (grid) => grid(8, 2, (u, v) => { const a = u * Math.PI, q = Math.sin(v * 1.55) * r, k = v < 0.4 ? c2 : c; return [[Math.cos(a) * q, y + Math.cos(v * 1.55) * r * 0.7, -Math.sin(a) * q], k, 0, 1]; });
const stem = (grid) => { for (const a of [0, Math.PI / 2]) grid(1, 3, (u, v) => [[Math.cos(a) * u * 0.018, v, Math.sin(a) * u * 0.018], [0.24, 0.42 + v * 0.1, 0.2], 0, 0]); for (const s of [-1, 1]) grid(1, 3, (u, v) => [[s * (0.02 + v * 0.17), 0.2 + v * 0.42 - v * v * 0.12, u * 0.04 * Math.sin(Math.PI * (v * 0.9 + 0.08))], [0.2, 0.4 + v * 0.14, 0.18], 0, 0]); };
const YOLK = [1, 0.78, 0.12], YOLK2 = [1, 0.62, 0.05], DARK = [0.16, 0.08, 0.14];
const KINDS = {
  daisy: [stem, petals(13, { L: 0.86, W: 0.135, e: 0.06, r0: 0.16, bend: -0.05, deep: 0.86 }), heart(0.25, 0.02, YOLK, YOLK2)],
  poppy: [stem, petals(4, { L: 0.86, W: 0.62, e: 0.5, cup: 0.12, bend: -0.06, deep: 0.5, nu: 4 }), petals(3, { L: 0.66, W: 0.5, e: 0.8, cup: 0.12, off: 0.5, y: 0.03, deep: 0.45, nu: 4 }), heart(0.17, 0.1, DARK, [0.32, 0.4, 0.2])],
  corn: [stem, petals(9, { L: 0.92, W: 0.2, e: 0.3, notch: 0.3, bend: -0.05, deep: 0.7 }), petals(6, { L: 0.5, W: 0.12, e: 0.8, off: 0.4, y: 0.05, deep: 0.5, tip: 0.72 }), heart(0.12, 0.12, [0.36, 0.16, 0.5])],
  tulip: [stem, petals(3, { L: 1.05, W: 0.42, e: 1.12, cup: -0.02, bend: 0.05, deep: 0.74, nu: 4 }), petals(3, { L: 1.0, W: 0.42, e: 1.02, off: 0.5, r0: 0.09, bend: 0.03, deep: 0.8, nu: 4 }), heart(0.12, 0.1, [0.5, 0.45, 0.15])],
  rose: [stem, petals(5, { L: 0.82, W: 0.46, e: 0.28, cup: 0.12, bend: -0.05, deep: 0.62, nu: 4 }), petals(5, { L: 0.62, W: 0.38, e: 0.72, cup: 0.1, off: 0.5, y: 0.06, deep: 0.58, tip: 0.96, nu: 4 }), petals(4, { L: 0.46, W: 0.28, e: 1.1, cup: 0.08, off: 0.2, y: 0.1, deep: 0.5, tip: 0.9 }), petals(3, { L: 0.36, W: 0.18, e: 1.35, y: 0.14, r0: 0.02, deep: 0.5, tip: 0.8 })],
  orchid: [stem, petals(3, { L: 0.9, W: 0.27, e: 0.04, only: [-1.57, 0.7, 2.44], deep: 0.78 }), petals(2, { L: 0.95, W: 0.56, e: 0.12, only: [-0.2, 3.34], y: 0.05, deep: 0.8, nu: 4 }), petals(1, { L: 0.5, W: 0.24, e: 0.5, only: [1.57], y: 0.07, deep: 0.35, tip: 0.55 }), heart(0.1, 0.08, YOLK)],
};
const CAP = 1300, BIG = 1e6;
const flowerMat = () => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `${COMMON}
attribute vec3 color; attribute vec2 part; attribute vec4 iA,iB; attribute vec3 iC; varying vec3 vCol,vN; varying float vDist,vHead;
void main(){ float t=uTime-iB.x, g=t<0.?0.:1.-pow(1.-min(t/1.2,1.),3.); float o=smoothstep(.35,1.7,t); vec3 p=position,n=normal; vec2 at=iA.xy; float tall=iB.w*g; vec2 s=sway(at,iB.z);
 if(part.y>.5){ float r=length(p.xz),l=length(p),a0=atan(p.y,r),f=atan(p.z,p.x),k=(1.-o)*smoothstep(.02,.25,l),a1=mix(a0,1.1+.25*a0,k); f+=k*1.3*l; p=vec3(cos(a1)*cos(f),sin(a1),cos(a1)*sin(f))*l;
  p*=iA.z*g*mix(.6,1.,o)*(1.+.12*sin(min(max(t-1.2,0.)*5.,3.14159))); }
 else { p.xz*=.55; p.y*=tall; }
 float c=cos(iA.w),q=sin(iA.w); p.xz=mat2(c,q,-q,c)*p.xz; n.xz=mat2(c,q,-q,c)*n.xz;
 if(part.y>.5){ float a=.12+iB.y*.36+s.y*.6, b=-s.x*.9; float ca=cos(a),sa=sin(a); p.yz=mat2(ca,sa,-sa,ca)*p.yz; n.yz=mat2(ca,sa,-sa,ca)*n.yz; ca=cos(b); sa=sin(b); p.xy=mat2(ca,sa,-sa,ca)*p.xy; n.xy=mat2(ca,sa,-sa,ca)*n.xy; p.y+=tall; p.xz+=s*tall; }
 else { float v=position.y; p.xz+=s*tall*v*v; }
 vec4 m=modelViewMatrix*vec4(p.x+at.x,p.y,p.z+at.y,1.); vDist=-m.z; vCol=mix(color,color*iC,part.x); vN=n; vHead=part.y; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `${FOG} uniform vec3 uSun,uDir; uniform float uAmb,uGlow; varying vec3 vCol,vN; varying float vHead;
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float d=abs(dot(n,uDir))*.55+max(n.y,0.)*.45; vec3 c=vCol*(uAmb+uSun*d*.52)+vCol*uGlow*vHead; c=mix(c,uFog,smoothstep(uRange.x,uRange.y,vDist)*.9); gl_FragColor=vec4(c,1.); }` });

export function createScene(canvas, { calm = false, light = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1.6 : 2)); renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.05, 300); let look = LOOK.dawn, time = 'dawn', size = [1, 1], frame = null;

  /* ---------- небо и горы ---------- */
  const skyU = { top: { value: rgb('#000000') }, low: { value: rgb('#000000') }, hill: { value: rgb('#000000') }, snow: { value: rgb('#000000') }, sun: U.uSun, dir: U.uDir, fog: U.uFog, night: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,low,hill,snow,sun,dir,fog; uniform float night; varying vec3 v; float h(float x){return fract(sin(x*127.1)*43758.5);} float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){ vec3 d=normalize(v); float e=d.y; vec3 c=mix(low,top,pow(clamp(e*1.7,0.,1.),.62)); vec3 s=normalize(vec3(dir.x,min(dir.y,.34),-abs(dir.z)-.35)); float k=max(dot(d,s),0.); c+=sun*(pow(k,3200.)*1.1+pow(k,20.)*.26*(1.-night*.6)); 
 if(night>.5){ vec2 g=vec2(atan(d.x,d.z)*70.,e*90.); vec2 q=floor(g); float r=h2(q); c+=smoothstep(.32,.0,length(fract(g)-.5))*step(.965,r)*(.3+.7*h2(q+7.))*smoothstep(.05,.3,e); }
 float a=atan(d.x,-d.z); float m=.035+.1*n(a*5.+3.)+.045*n(a*13.)+.016*n(a*37.); float w=smoothstep(m+.002,m-.002,e); vec3 mt=mix(hill,snow,smoothstep(.085,.13,e+.02*n(a*60.+e*90.))); c=mix(c,mix(fog,mt,smoothstep(-.01,.12,e)),w);
 float f=.018+.022*n(a*9.+20.); c=mix(c,mix(fog,hill*.8,.45),smoothstep(f+.002,f-.002,e)); gl_FragColor=vec4(mix(c,fog,smoothstep(.012,-.01,e)),1.); }` })));

  /* ---------- земля и трава ---------- */
  const mc = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), mg = mc.getContext('2d'), mask = new THREE.CanvasTexture(mc); mask.flipY = false; U.uMask.value = mask;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(190, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w; varying float vDist; void main(){ w=position; vec4 m=modelViewMatrix*vec4(position,1.); vDist=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `${FOG} uniform vec3 uRoot,uTip; varying vec3 w; void main(){ float n=sin(w.x*.7+sin(w.z*.5))*sin(w.z*.6)*.5+.5; vec3 c=mix(uRoot,uTip,mix(.12,.5+.12*n,smoothstep(6.,26.,length(w.xz)))); gl_FragColor=vec4(mix(c,uFog,smoothstep(uRange.x,uRange.y*1.5,vDist)),1.); }` })); scene.add(ground);
  const N = light ? 17000 : 34000, blade = new THREE.InstancedBufferGeometry(); blade.instanceCount = N; blade.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.8, 0.45, 0, 0.8, 0.45, 0, -0.45, 0.78, 0, 0.45, 0.78, 0, 0, 1, 0], 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  { const a = new Float32Array(N * 4), b = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const f = (i * 0.618034) % 1, r = 24 * Math.pow((i * 0.7548777 + 0.01) % 1, 0.62), t = f * TAU, j = Math.sin(i * 12.9898) * 43758.5453, k = j - Math.floor(j); a.set([Math.cos(t) * r + k * 0.2, Math.sin(t) * r + ((k * 17) % 1) * 0.2, (0.26 + 0.26 * ((k * 7.3) % 1)) * (1 + r * 0.012), k * TAU], i * 4); b.set([(k * 31.7) % 1, 0.011 + 0.0075 * ((k * 53) % 1) + r * 0.0009], i * 2); } blade.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); blade.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 2)); }
  const grass = new THREE.Mesh(blade, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `${COMMON} uniform sampler2D uMask; attribute vec4 iA; attribute vec2 iB; varying float vY,vV,vM,vDist,vG;
void main(){ vec2 at=iA.xy; float m=max(abs(at.x),abs(at.y))<${FIELD}.?texture2D(uMask,at/${(FIELD * 2).toFixed(1)}+.5).r:0.; float h=iA.z*(1.-.72*m),y=position.y; vec2 s=sway(at,iB.x*6.28); vec2 d=vec2(cos(iA.w),sin(iA.w)); vec3 p=vec3(position.x*iB.y*d.x*1.5,y*h,position.x*iB.y*d.y*1.5); vec2 lean=vec2(-d.y,d.x)*(.18+.3*iB.x)+s*1.15; p.xz+=lean*h*y*y; p.y-=dot(lean,lean)*h*y*y*.22; vec4 q=modelViewMatrix*vec4(p.x+at.x,p.y,p.z+at.y,1.); vY=y; vV=iB.x; vM=m; vDist=-q.z; vG=sin(at.x*.35+at.y*.22-uTime*1.15)*.5+.5; gl_Position=projectionMatrix*q; }`,
    fragmentShader: `${FOG} uniform vec3 uRoot,uTip,uSun; varying float vY,vV,vM,vG; void main(){ vec3 c=mix(uRoot,uTip*(.72+.5*vV),vY*vY*.55+vY*.45); c+=uTip*uSun*vG*vG*vY*vY*.22; c*=1.-.45*vM; gl_FragColor=vec4(mix(c,uFog,smoothstep(uRange.x,uRange.y,vDist)*.92),1.); }` })); grass.frustumCulled = false; scene.add(grass);

  /* ---------- цветы ---------- */
  const beds = {}; for (const [k, parts] of Object.entries(KINDS)) { const g = build(parts), mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('iA', mk(4)); g.setAttribute('iB', mk(4)); g.setAttribute('iC', mk(3)); g.instanceCount = 0; const m = new THREE.Mesh(g, flowerMat()); m.frustumCulled = false; scene.add(m); beds[k] = g; }
  let list = []; const tint = new Map(), colorOf = (h) => { if (!tint.has(h)) tint.set(h, rgb(h)); return tint.get(h); };
  /** Весь луг разом: у каждого цветка born — когда он прорастёт. */
  function setFlowers(next) {
    list = next.slice(0, CAP); const n = Object.fromEntries(Object.keys(beds).map((k) => [k, 0])); mg.fillStyle = '#000'; mg.fillRect(0, 0, 256, 256);
    for (const f of list) { const g = beds[f.type], i = n[f.type]++, c = colorOf(f.color); g.attributes.iA.array.set([f.x, f.z, f.size * 0.56, f.type === 'orchid' ? (f.rot - 3.14) * 0.16 : f.rot], i * 4); g.attributes.iB.array.set([f.born ?? BIG, f.tilt, f.phase, f.tall + f.size * 0.3], i * 4); g.attributes.iC.array.set([c.x, c.y, c.z], i * 3);
      if ((f.born ?? BIG) < BIG) { const x = (f.x / (FIELD * 2) + 0.5) * 256, y = (f.z / (FIELD * 2) + 0.5) * 256, r = 4.4 + f.size * 6, q = mg.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#ffffffb0'); q.addColorStop(1, '#fff0'); mg.fillStyle = q; mg.fillRect(x - r, y - r, r * 2, r * 2); } }
    for (const k in beds) { beds[k].instanceCount = n[k]; for (const a of ['iA', 'iB', 'iC']) beds[k].attributes[a].needsUpdate = true; } mask.needsUpdate = true; dirty = true;
  }

  /* ---------- светлячки, пыльца, бабочки ---------- */
  const F = 70, fp = new THREE.BufferGeometry(); fp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(F * 3).map((_, i) => [((i * 0.377) % 1 - 0.5) * 22, 0.3 + ((i * 0.731) % 1) * 1.6, ((i * 0.571) % 1 - 0.5) * 22][i % 3]), 3));
  const flyU = { uTime: U.uTime, c: { value: rgb('#ffffff') }, k: { value: 1 }, h: { value: 800 } }, flies = new THREE.Points(fp, new THREE.ShaderMaterial({ uniforms: flyU, transparent: true, depthWrite: false, vertexShader: 'uniform float uTime,k,h; varying float a; void main(){ vec3 p=position; float s=p.x*3.+p.z*5.; p+=vec3(sin(uTime*.4+s),sin(uTime*.6+s*1.3)*.35,cos(uTime*.33+s))*.7; a=(.25+.75*pow(max(sin(uTime*1.1+s*2.),0.),2.))*k; vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(h*.085/-m.z,2.,34.); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c,a*(exp(-d*d*5.)-.0067)); }' })); flies.frustumCulled = false; scene.add(flies);
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.bezierCurveTo(0.05, 0.2, 0.34, 0.3, 0.32, 0.12); wing.bezierCurveTo(0.31, 0.02, 0.18, 0, 0.12, -0.01); wing.bezierCurveTo(0.26, -0.04, 0.24, -0.22, 0.12, -0.2); wing.bezierCurveTo(0.05, -0.18, 0.01, -0.08, 0, 0);
  const wg = new THREE.ShapeGeometry(wing, 6).rotateX(-Math.PI / 2), butter = ['#ffffff', '#ffd75e', '#ff9fc4', '#9fc9ff', '#ffb27a'].map((c, i) => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.rotation.x = 0.55; const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(...rgb(c).toArray(), THREE.SRGBColorSpace); const l = new THREE.Mesh(wg, m), r = new THREE.Mesh(wg, m); r.scale.x = -1; g.add(l, r); g.userData = { l, r, i }; scene.add(g); return g; });
  function flutter(t) { for (const b of butter) { const { l, r, i } = b.userData, q = t * (0.22 + i * 0.03) + i * 2.1, x = Math.sin(q) * (5 + i * 0.7) + Math.sin(q * 2.7) * 0.8, z = Math.cos(q + i * 0.2) * (3.4 + i * 0.5) + Math.cos(q * 2.3) * 0.7, dx = x - b.position.x, dz = z - b.position.z; b.position.set(x, 1.0 + Math.sin(q * 3.1) * 0.28 + Math.sin(t * 9 + i) * 0.05, z); if (Math.abs(dx) + Math.abs(dz) > 1e-4) b.rotation.y = Math.atan2(-dx, -dz); const f = Math.sin(t * 13 + i) * 0.75 + 0.35; l.rotation.z = f; r.rotation.z = -f; } }
  function setTime(k) { time = LOOK[k] ? k : 'dawn'; look = LOOK[time]; U.uFog.value.copy(rgb(look.fog)); U.uRoot.value.copy(rgb(look.root)); U.uTip.value.copy(rgb(look.tip)); U.uSun.value.copy(rgb(look.sun)); U.uDir.value.set(...look.dir).normalize(); U.uAmb.value = look.amb; U.uGlow.value = look.glow; for (const n of ['top', 'low', 'hill', 'snow']) skyU[n].value.copy(rgb(look[n])); skyU.night.value = k === 'night' ? 1 : 0; flyU.c.value.copy(rgb(look.fly)); flyU.k.value = k === 'night' ? 1 : 0.45; for (const b of butter) b.visible = k !== 'night'; dirty = true; }

  /* ---------- камера: сверху, чтобы читать, и из травы ---------- */
  const PITCH = 1.2, dir = new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH)), box = { x0: -5, x1: 5, z0: -3, z1: 3 }; let fly = 1, flyGoal = 1, speed = 0.24, spin = 0, spinGoal = 0, dirty = true, ended = null;
  const from = new THREE.Vector3(), to = new THREE.Vector3(), la = new THREE.Vector3(), lb = new THREE.Vector3();
  function aim() {
    if (!frame) return; camera.aspect = frame.w / frame.h; camera.fov = 36; camera.setViewOffset(frame.w, frame.h, -frame.x, -frame.y, size[0], size[1]);
    const half = Math.tan((camera.fov * Math.PI) / 360), cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2; let need = 4;
    for (const x of [box.x0 - cx, box.x1 - cx]) for (const z of [box.z0 - cz, box.z1 - cz]) for (const y of [0, 0.7]) { const near = y * dir.y + z * dir.z, v = y * dir.z - z * dir.y; need = Math.max(need, Math.abs(x) / (half * camera.aspect) + near, Math.abs(v) / half + near); }
    lb.set(cx, 0.2, cz); to.copy(lb).addScaledVector(dir, need);
    from.set(cx * 0.4, 0.62, box.z1 + 1.9); la.set(cx * 0.4, 0.95, box.z1 - 6);
    const f = io(fly), arc = Math.sin(f * Math.PI) * 0.8; camera.position.lerpVectors(from, to, f); camera.position.z += arc * 1.4; const at = la.clone().lerp(lb, io(clamp(fly * 1.12))); camera.position.x += Math.sin(spin) * mix(0.8, 1.5, f); camera.lookAt(at);
    const far = camera.position.distanceTo(at); U.uRange.value.set(mix(7, far * 1.25, f), mix(30, far * 3.2, f));
  }
  function setFrame(r) { const c = canvas.getBoundingClientRect(); if (!c.width || !c.height) return; size = [c.width, c.height]; renderer.setSize(c.width, c.height, false); flyU.h.value = c.height * renderer.getPixelRatio(); frame = { x: r.left - c.left, y: r.top - c.top, w: Math.max(60, r.width), h: Math.max(60, r.height) }; dirty = true; }

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), pt = new THREE.Vector2(); let touch = 0;
  function pick(x, y) { aim(); camera.updateMatrixWorld(); pt.set((x / size[0]) * 2 - 1, 1 - (y / size[1]) * 2); ray.setFromCamera(pt, camera); return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null; }
  function wind(x, y) { const p = pick(x, y); if (!p) return; U.uTouch.value.x = p[0]; U.uTouch.value.y = p[1]; touch = 1; if (fly < 0.5) spinGoal = (x / size[0] - 0.5) * 0.8; }

  let on = false, raf = 0, last = 0, clock = 0, frames = 0, spent = 0, eased = 0;
  // слабый телефон: если кадры идут медленно, убираем часть травы и лишнюю чёткость
  function ease(ms) { if (eased > 1 || calm || ms > 400) return; spent += ms; if (++frames < 45) return; if (spent / frames > 30) { eased++; blade.instanceCount = Math.round(N * (eased > 1 ? 0.3 : 0.55)); renderer.setPixelRatio(eased > 1 ? 1 : Math.min(renderer.getPixelRatio(), 1.25)); renderer.setSize(size[0], size[1], false); flyU.h.value = size[1] * renderer.getPixelRatio(); } frames = spent = 0; }
  const draw = () => { aim(); renderer.render(scene, camera); };
  function tick(dt) {
    clock += dt; U.uTime.value = clock; const still = !calm || dirty;
    if (fly !== flyGoal) { fly = calm ? flyGoal : fly + clamp(flyGoal - fly, -dt * speed, dt * speed); dirty = true; if (fly === flyGoal) { ended?.(); ended = null; } }
    spin += (spinGoal - spin) * (1 - Math.exp(-dt * 2)); touch = Math.max(0, touch - dt * 0.7); U.uTouch.value.z += ((calm ? 0 : touch) - U.uTouch.value.z) * (1 - Math.exp(-dt * 6)); if (!calm) flutter(clock);
    if (still || dirty || calm) { dirty = false; draw(); }
  }
  const run = (now) => { raf = 0; if (!on || document.hidden) return; const dt = Math.min(0.06, Math.max(0, (now - last) / 1000)); ease(now - last); last = now; tick(dt); raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) kick(); }).observe(canvas); document.addEventListener('visibilitychange', kick);
  U.uWind.value = calm ? 0.35 : 1; setTime('dawn'); flutter(1);

  return {
    setFlowers, setTime, setFrame, pick, wind, get now() { return clock; },
    setBox(b) { Object.assign(box, b); dirty = true; },
    /** Сразу в траву (0) или над полем (1). */
    jump(v) { fly = flyGoal = v; ended = null; spinGoal = 0; dirty = true; },
    travel: (v, seconds = 4.2) => new Promise((ok) => { ended = ok; spinGoal = 0; speed = 1 / seconds; flyGoal = v; if (fly === v) { ended = null; ok(); } }),
    snapshot(w, h, r) { const k = { frame, size, fly, spin, t: U.uTime.value, z: U.uTouch.value.z, pr: renderer.getPixelRatio(), h: flyU.h.value }; renderer.setPixelRatio(1); renderer.setSize(w, h, false); size = [w, h]; frame = r; fly = r.low ? 0 : 1; spin = 0; U.uTime.value = clock + 60; U.uTouch.value.z = 0; flyU.h.value = h; draw(); const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(canvas, 0, 0); renderer.setPixelRatio(k.pr); ({ frame, size, fly, spin } = k); renderer.setSize(size[0], size[1], false); U.uTime.value = k.t; U.uTouch.value.z = k.z; flyU.h.value = k.h; draw(); return c; },
  };
}
