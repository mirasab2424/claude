// Стеклянный шар или колба на подставке: стекло, иней, снег/лепестки/золото внутри, гравировка с именем.
import { THREE, makeStage, rng } from '../assets/blooms.js?v=4';
import { build } from './inside.js?v=4';
const TAU = Math.PI * 2, { sin, cos, sqrt, hypot, PI, min, max, abs, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const LOOK = {
  evening: { sky: ['#7a245f', '#4a0d3a', '#2b0623'], ink: '#ffffff', bokeh: ['#ffb36b', '#ff7fb0', '#ffd9a0'], table: '#1d0418' },
  morning: { sky: ['#fff4f4', '#f7d9e6', '#e7aecf'], ink: '#4a0d3a', bokeh: ['#ffffff', '#ffd3e2', '#fff0d8'], table: '#a4567f' },
  winter: { sky: ['#4b5b8f', '#28315f', '#151a3b'], ink: '#ffffff', bokeh: ['#ffd9a0', '#9fc0ff', '#ffffff'], table: '#0b0f28' },
  garden: { sky: ['#3f6b54', '#1f4334', '#0d231b'], ink: '#ffffff', bokeh: ['#ffe39a', '#bfe6a8', '#ffc98a'], table: '#07150f' },
};
const FLOOR = -1.3, R = 2.3, FR = sqrt(R * R - FLOOR * FLOOR), DR = 1.78, DTOP = 2.75; // шар: радиус; колба: радиус и высота купола
const NOISE = 'float h3(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5); } float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }';
const dot = (soft) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(soft, '#ffffffd8'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

/* ---------- фактура подставки ---------- */
function surface(kind) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), Q = rng(9); c.width = 1024; c.height = 256;
  if (kind === 'walnut') { const d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, '#6b4027'); d.addColorStop(0.5, '#59321d'); d.addColorStop(1, '#6a3f26'); g.fillStyle = d; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 260; i++) { const y = Q() * 256, a = Q() * 6, k = 2 + Q() * 7; g.strokeStyle = Q() < 0.6 ? `rgba(34,15,6,${0.08 + Q() * 0.26})` : `rgba(190,130,86,${0.05 + Q() * 0.12})`; g.lineWidth = 0.5 + Q() * 1.8; g.beginPath(); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + sin((x / 1024) * TAU + a) * k + sin((x / 1024) * TAU * 3 + a * 2) * k * 0.35); g.stroke(); } }
  else if (kind === 'marble') { g.fillStyle = '#e2ddd8'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 46; i++) { let x = Q() * 1024, y = Q() * 256, a = 0.5 + Q() * 0.5; g.strokeStyle = `rgba(${i % 5 ? '88,86,96' : '176,132,66'},${0.12 + Q() * 0.4})`; g.lineWidth = 0.4 + Q() ** 3 * 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 26; k++) { a += (Q() - 0.5) * 0.7; x += cos(a) * 12; y += sin(a) * 9; g.lineTo(x, y); } g.stroke(); } }
  else { g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export async function createScene(canvas, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 24, shadow: 2048, key: 1.7 }), { scene, camera, renderer } = stage, small = min(innerWidth, innerHeight) < 600;
  const root = new THREE.Group(), body = new THREE.Group(), stand = new THREE.Group(), glass = new THREE.Group(), ground = new THREE.Group(); scene.add(root); root.add(body); body.add(stand, glass, ground);
  let st = {}, look = LOOK.evening, thing = null, frame = null, size = [1, 1], yaw = 0, vel = 0, pitch = 0.16, tilt = 0, tiltV = 0, drag = null, idle = 9, energy = 0, frost = 0, frostGoal = 0, grow = 1, growGoal = 1, dirty = true, onShake = null, spin = 0;
  const U = { uFrost: { value: 0 }, uTint: { value: new THREE.Color('#ffffff') }, uDay: { value: 0 } };

  /* ---------- стекло: отражение двух окон и света комнаты, сильнее к краю; сверху иней ---------- */
  const glassMat = (side) => new THREE.ShaderMaterial({ uniforms: U, side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, defines: { BACK: side === THREE.BackSide ? 1 : 0 },
    vertexShader: 'varying vec3 vN,vP,vO; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vO=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uFrost,uDay; uniform vec3 uTint; varying vec3 vN,vP,vO; ${NOISE}
/* морозный узор: шестилучевые кристаллы с перистыми ветками, у каждого свой размер и поворот */
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
float crystals(vec2 p, float per){ vec2 i=floor(p),f=fract(p); float best=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=i+g; q.x=mod(q.x,per); vec2 h=h2(q),d=g+.15+.7*h-f; float r=length(d),a=atan(d.y,d.x)+h.x*6.28,sz=.75+.45*h.y; a=abs(mod(a,1.0472)-.5236); vec2 k=r*vec2(cos(a),sin(a)); float fade=smoothstep(sz,sz*.35,r),w=.012+r*.012,aa=fwidth(k.x)+.002; float stem=smoothstep(w+aa,w,k.y); float s=abs(fract((k.x-k.y*.6)*11.)-.5)*2.,twig=smoothstep(.55,.9,s)*smoothstep((sz-r)*.42,0.,k.y)*step(.05,r); best=max(best,max(stem,twig*.75)*fade); } return best; }
float win(vec3 d, vec3 c, vec3 x, vec3 y, vec2 s, float bar){ float k=dot(d,c); if(k<=0.) return 0.; vec2 p=vec2(dot(d,x),dot(d,y))/k; vec2 q=abs(p)/s; float a=smoothstep(1.,.93,q.x)*smoothstep(1.,.93,q.y); return a*mix(1.,smoothstep(.02,.05,abs(p.x))*smoothstep(.02,.05,abs(p.y)),bar); }
void main(){ vec3 e=normalize(cameraPosition-vP),n=normalize(vN); if(!gl_FrontFacing) n=-n; float f=pow(1.-max(dot(e,n),0.),3.2); vec3 r=reflect(-e,n);
 vec3 c1=normalize(vec3(-.72,.62,.55)),x1=normalize(cross(vec3(0.,1.,0.),c1)),y1=cross(c1,x1),c2=normalize(vec3(.9,.15,.25)),x2=normalize(cross(vec3(0.,1.,0.),c2)),y2=cross(c2,x2);
 float w=win(r,c1,x1,y1,vec2(.34,.46),1.)*.8+win(r,c2,x2,y2,vec2(.12,.75),0.)*.34; vec3 room=mix(vec3(.16),vec3(.75),smoothstep(-.3,1.,r.y))*mix(uTint,vec3(1.),.45);
#if BACK
 float a=.05+f*.4; gl_FragColor=vec4(room*f*.5+vec3(w*.16),a*.3);
#else
 float edge=pow(1.-max(dot(e,n),0.),5.); vec3 col=room*(f*.95+edge*.55+.02)+vec3(1.,.98,.95)*w*(.3+f*.5); float a=f*.36+edge*.25;
 if(uFrost>.001){ float q=n3(vO*2.3)*.55+n3(vO*7.)*.28+n3(vO*24.)*.17, fern=0.; { vec2 uv=vec2(atan(vO.x,vO.z)/6.28318*14.,vO.y*1.05+3.); fern=max(crystals(uv,14.),.7*crystals(vec2(uv.x*2.,uv.y*2.+7.),28.)); } float m=smoothstep(1.02-uFrost*1.12,1.22-uFrost*1.12+.05,q*.8+f*.42+.08), t=m*mix(.955,1.,fern); vec3 ice=mix(vec3(.6,.71,.87),vec3(.8,.87,.96),q*.8+.25*n.y); ice=mix(ice,vec3(1.),fern*.85); ice+=.05*(h3(floor(vO*70.))-.5); col=col*(1.-t*.6)+ice*t*mix(.92,1.,uDay); a=a+t*(1.-a); }
 gl_FragColor=vec4(col,clamp(a,0.,1.));
#endif
 }` });
  const front = glassMat(THREE.FrontSide), rear = glassMat(THREE.BackSide);
  const goldM = new THREE.MeshStandardMaterial({ color: '#d9a648', metalness: 1, roughness: 0.26, envMapIntensity: 1.15 });

  /* ---------- подставка ---------- */
  const lathe = (pts, mat, to = stand, n = 128) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), mat); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const plate = document.createElement('canvas'); plate.width = 2048; plate.height = 256; const plateT = new THREE.CanvasTexture(plate), plateB = document.createElement('canvas'); plateB.width = 2048; plateB.height = 256; const plateBT = new THREE.CanvasTexture(plateB); plateT.colorSpace = THREE.SRGBColorSpace; plateT.anisotropy = plateBT.anisotropy = 8;
  { const g = plate.getContext('2d'); g.fillStyle = '#e3b965'; g.fillRect(0, 0, 2048, 256); }
  let low = -2.9, top = R;
  function buildStand(kind, form) {
    for (const g of [stand, glass]) { for (const m of [...g.children]) { g.remove(m); m.geometry.dispose(); if (m.userData.own) { m.material.map?.dispose(); m.material.dispose(); } } }
    const map = kind === 'walnut' || kind === 'marble' ? surface(kind) : null, M = new THREE.MeshPhysicalMaterial({ map, color: kind === 'gold' ? '#d6a451' : kind === 'black' ? '#17131a' : '#ffffff', metalness: kind === 'gold' ? 1 : 0, roughness: { walnut: 0.42, marble: 0.3, gold: 0.34, black: 0.22 }[kind], clearcoat: kind === 'gold' ? 0 : 0.6, clearcoatRoughness: 0.18, envMapIntensity: kind === 'gold' ? 1 : 0.75 });
    const F = form === 'globe', r = F ? 1.95 : 2.02, y = F ? -1.34 : FLOOR - 0.06, h = F ? 1.18 : 1.12, rc = r + 0.12, b = y - h; low = b - 0.02; top = F ? R : DTOP + 0.42;
    // профиль: губа, выкружка, цилиндр под гравировку, полка
    lathe([[0.01, y], [r - 0.14, y], [r - 0.04, y + 0.03], [r, y - 0.02], [r, y - 0.1], [rc - 0.06, y - 0.17], [rc, y - 0.23], [rc, b + 0.3], [rc + 0.05, b + 0.25], [rc + 0.2, b + 0.19], [rc + 0.24, b + 0.13], [rc + 0.24, b + 0.04], [rc + 0.2, b], [0.01, b]].flatMap((p, i, a) => (i && i < a.length - 1 && i !== 6 ? [[mix(p[0], a[i - 1][0], 0.12), mix(p[1], a[i - 1][1], 0.12)], p] : [p])).reverse(), M).userData.own = true;
    const ring = (rad, yy, t) => { const m = new THREE.Mesh(new THREE.TorusGeometry(rad, t, 12, 128).rotateX(PI / 2), kind === 'gold' ? goldM : goldM); m.position.y = yy; m.castShadow = true; stand.add(m); };
    ring(F ? FR + 0.03 : DR + 0.03, FLOOR + 0.0, 0.045); ring(rc + 0.02, b + 0.31, 0.022);
    // латунная табличка по дуге подставки
    const ph = h - 0.62, a = 1.5, pg = new THREE.CylinderGeometry(rc + 0.018, rc + 0.018, ph, 60, 1, true, -a / 2, a), pm = new THREE.MeshStandardMaterial({ map: plateT, bumpMap: plateBT, bumpScale: 1.6, metalness: 0.9, roughness: 0.33, envMapIntensity: 1.15 }), p = new THREE.Mesh(pg, pm); p.position.y = (y - 0.23 + b + 0.3) / 2; p.receiveShadow = true; stand.add(p); p.userData.ratio = (a * rc) / ph; plateRatio = p.userData.ratio;
    // стекло
    let g; if (F) g = new THREE.SphereGeometry(R, small ? 72 : 112, small ? 48 : 80, 0, TAU, 0, PI - Math.acos(-FLOOR / R)); else { const pts = [[DR, FLOOR]]; for (let i = 0; i <= 8; i++) pts.push([DR, mix(FLOOR, DTOP - DR, (i + 1) / 9)]); for (let i = 1; i <= 26; i++) { const t = (i / 26) * PI / 2; pts.push([max(0.001, DR * cos(t)), DTOP - DR + DR * sin(t)]); } g = new THREE.LatheGeometry(pts.map(([x, yy]) => new THREE.Vector2(x, yy)), 112); }
    const m1 = new THREE.Mesh(g, rear), m2 = new THREE.Mesh(g, front); m1.renderOrder = 1; m2.renderOrder = 6; glass.add(m1, m2);
    if (!F) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), goldM); k.position.y = DTOP + 0.2; const q = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.1, 24), goldM); q.position.y = DTOP + 0.04; k.castShadow = q.castShadow = true; glass.add(k, q); }
  }
  let plateRatio = 5, plateName = null;
  async function engrave(name) {
    const key = name + plateRatio.toFixed(2); if (plateName === key) return; plateName = key; await document.fonts?.load('80px Yeseva', name || 'А').catch(() => {}); if (plateName !== key) return;
    const W = 2048, H = 256, draw = (c, bg, fg, line) => { const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, W, H); if (line) { g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(22, 20, W - 44, H - 40); } const k = (W / H) / plateRatio; let px = 178; do { g.font = `${px}px Yeseva, Georgia, serif`; px -= 6; } while (g.measureText(name).width * k > W - 190 && px > 30); g.save(); g.translate(W / 2, H / 2 + 6); g.scale(k, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(name, 0, 0); g.restore(); };
    draw(plate, '#e3b965', '#3a1c08', '#7d5218'); draw(plateB, '#ffffff', '#000000', '#444'); plateT.needsUpdate = plateBT.needsUpdate = true; dirty = true;
  }

  /* ---------- земля под стеклом ---------- */
  function buildGround(winter, rad) {
    for (const m of [...ground.children]) { ground.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose?.(); }
    const Q = rng(4), pts = [], n = 40, N = 96, pos = [], col = [], idx = [], c0 = new THREE.Color(winter ? '#dfe8f4' : '#23401f'), c1 = new THREE.Color(winter ? '#ffffff' : '#6f8f3e'), c = new THREE.Color();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= N; j++) { const t = i / n, a = (j / N) * TAU, r = rad * 0.985 * t, x = cos(a) * r, z = sin(a) * r, y = heightAt(x, z, rad) + (winter ? 0 : (Q() - 0.5) * 0.03 * (j % N ? 1 : 0)); pos.push(x, y, z); c.copy(c0).lerp(c1, clamp(0.5 + sin(x * 5 + 1) * sin(z * 6) * 0.35 + (Q() - 0.5) * 0.4)); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: winter ? 0.75 : 1, envMapIntensity: 0.6, side: THREE.DoubleSide })); m.receiveShadow = true; ground.add(m);
    if (!winter) { // мох: короткие густые кисточки
      const tg = new THREE.ConeGeometry(0.016, 0.1, 3, 1, true).translate(0, 0.035, 0), K = small ? 2600 : 4600, im = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.6 }), K), o = new THREE.Object3D(), m0 = new THREE.Color('#2c4d22'), m1 = new THREE.Color('#7f9c48'); for (let i = 0; i < K; i++) { const r = rad * 0.97 * sqrt((i + 0.5) / K), a = i * 2.39996; const x = cos(a) * r, z = sin(a) * r; o.position.set(x, heightAt(x, z, rad), z); o.rotation.set((Q() - 0.5) * 1.3, Q() * 6, (Q() - 0.5) * 1.3); o.scale.setScalar(0.6 + Q() * 0.8); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(m0).lerp(m1, Q() * 0.8 + 0.2 * sin(x * 4) * sin(z * 4))); } im.receiveShadow = true; ground.add(im); }
    return pts;
  }
  const heightAt = (x, z, rad = FR) => { const q = hypot(x, z) / rad; return FLOOR + 0.02 + 0.2 * (1 - q * q) + 0.025 * sin(x * 2.3 + 1) * cos(z * 2.7) * (1 - q ** 4); };

  /* ---------- стол, тень и блики фона ---------- */
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(0.52, '#ffffffe8'); r.addColorStop(0.66, '#ffffff70'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })() })); shade.scale.set(8.4, 1, 8.4); shade.renderOrder = -2; root.add(shade);
  const BK = 26, bokehG = new THREE.BufferGeometry(); { const Q = rng(21); bokehG.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: BK }, () => [(Q() * 2 - 1), (Q() * 2 - 1), Q()]).flat(), 3)); bokehG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(BK * 3), 3)); }
  const bokeh = new THREE.Points(bokehG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { uT: { value: 0 }, uS: { value: 60 }, uA: { value: 0.3 } }, vertexShader: 'uniform float uT,uS; varying vec3 vC; varying float vK; void main(){ vC=color; vK=.55+.45*sin(uT*.35+position.z*40.); vec2 p=position.xy; p.x+=.02*sin(uT*.13+position.z*30.); p.y+=.02*cos(uT*.11+position.z*20.); gl_Position=vec4(p,.999,1.); gl_PointSize=uS*(.5+1.1*position.z); }', fragmentShader: 'uniform float uA; varying vec3 vC; varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.9,d)*(.62+.38*smoothstep(.55,.95,d)); gl_FragColor=vec4(vC,a*vK*uA); }' })); bokeh.frustumCulled = false; bokeh.renderOrder = -5; scene.add(bokeh);

  /* ---------- что летает под стеклом ---------- */
  const MAX = small ? 360 : 560, P = Array.from({ length: MAX }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, land: 0, a: 1, wait: 0, s: 1, p: 0 })), flakeG = new THREE.BufferGeometry(), fp = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3), fc = new THREE.BufferAttribute(new Float32Array(MAX * 4), 4), fs = new THREE.BufferAttribute(new Float32Array(MAX), 1); flakeG.setAttribute('position', fp); flakeG.setAttribute('color', fc); flakeG.setAttribute('aS', fs);
  const flakes = new THREE.Points(flakeG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: dot(0.35) }, uS: { value: 1 } }, vertexShader: 'attribute vec4 color; attribute float aS; uniform float uS; varying vec4 vC; void main(){ vC=color; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=uS*aS/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ float a=texture2D(map,gl_PointCoord).a*vC.a; if(a<.01) discard; gl_FragColor=vec4(vC.rgb,a); }' })); flakes.frustumCulled = false; flakes.renderOrder = 3; body.add(flakes);
  const pet = new THREE.PlaneGeometry(0.17, 0.22, 6, 8); { const p = pet.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.22 + 0.5, u = p.getX(i) / 0.085; p.setXYZ(i, u * 0.085 * sin(PI * min(1, v * 0.86 + 0.08)) ** 0.7, p.getY(i), u * u * 0.04 + (v - 0.5) ** 2 * 0.09); } pet.computeVertexNormals(); }
  const PN = small ? 70 : 110, petals = new THREE.InstancedMesh(pet, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, envMapIntensity: 0.9 }), PN); petals.frustumCulled = false; petals.castShadow = petals.receiveShadow = true; body.add(petals);
  const glowG = new THREE.BufferGeometry(), glow = new THREE.Points(glowG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uS: { value: 1 }, uT: { value: 0 }, uK: { value: 1 } }, vertexShader: 'attribute float aS; uniform float uS,uT; varying float vK; void main(){ float id=position.x*31.+position.y*17.+position.z*23.; vK=.7+.3*sin(uT*1.7+id); vec4 m=modelViewMatrix*vec4(position,1.); m.z+=.05; gl_PointSize=uS*aS/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float uK; varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((vec3(1.,.66,.3)*max(0.,exp(-d*d*4.5)-.011)*.6+vec3(1.,.9,.7)*exp(-d*d*70.))*vK*uK,1.); }' })); glow.frustumCulled = false; glow.renderOrder = 2; body.add(glow);
  const S = rng(77), rad = (y) => (st.glass === 'dome' ? (y < DTOP - DR ? DR - 0.08 : sqrt(max(0, (DR - 0.08) ** 2 - (y - DTOP + DR) ** 2))) : sqrt(max(0, (R - 0.09) ** 2 - y * y))), roof = () => (st.glass === 'dome' ? DTOP - 0.12 : R - 0.14), floorR = () => (st.glass === 'dome' ? DR : FR);
  let count = MAX;
  function place(q, fresh) { const y = fresh ? mix(FLOOR + 0.3, roof(), S()) : roof() - S() ** 2 * 1.1, r = rad(y) * sqrt(S()) * 0.96, a = S() * TAU; Object.assign(q, { x: cos(a) * r, y, z: sin(a) * r, vx: 0, vy: 0, vz: 0, land: 0, a: fresh ? 1 : 0, wait: 0 }); }
  function seed() {
    count = st.air === 'petals' ? PN : st.air === 'gold' ? Math.round(MAX * 0.8) : MAX; const c = new THREE.Color(), tones = { red: ['#c21a33', '#e2566a'], blush: ['#f4a9bf', '#fbd9e2'], white: ['#ffffff', '#f3e6dc'], lilac: ['#b795d8', '#e0cdea'], sunny: ['#f7c437', '#ffe79a'] }[st.tone];
    P.forEach((q, i) => { q.s = 0.6 + S() ** 2 * 0.9; q.p = S() * 6.28; place(q, true); if (i % 3) { const r = floorR() * 0.95 * sqrt(S()), a = S() * TAU; q.x = cos(a) * r; q.z = sin(a) * r; q.y = heightAt(q.x, q.z, floorR()) + 0.015; q.land = 1; q.wait = S() * 26; }
      if (st.air !== 'petals') { c.set(st.air === 'gold' ? ['#ffd675', '#fff0c0', '#e8a63a'][i % 3] : '#ffffff'); fc.setXYZW(i, c.r, c.g, c.b, i < count ? 1 : 0); fs.setX(i, (st.air === 'gold' ? 0.036 : 0.062) * q.s); } else if (i < PN) petals.setColorAt(i, c.set(tones[i % 2])); });
    flakes.visible = st.air !== 'petals'; petals.visible = !flakes.visible; petals.count = PN; if (petals.instanceColor) petals.instanceColor.needsUpdate = true; fs.needsUpdate = true;
  }
  const o3 = new THREE.Object3D();
  function fly(t, dt) {
    const E = energy, fall = st.air === 'petals' ? 0.42 : st.air === 'gold' ? 0.24 : 0.34, fr = floorR(), wob = st.air === 'petals' ? 0.35 : 0.13;
    for (let i = 0; i < count; i++) { const q = P[i];
      if (q.land) { q.wait -= dt; if (E > 0.12 && S() < E * dt * 9) { q.land = 0; q.vy = 1.2 + S() * 2.4 * E; q.vx = (S() - 0.5) * 2 * E; q.vz = (S() - 0.5) * 2 * E; } else if (q.wait < 0) { q.a -= dt * 1.2; if (q.a <= 0) place(q, false); } }
      else { q.a = min(1, q.a + dt * 0.8); const sw = E * 2.1 + 0.07, n1 = sin(q.y * 1.7 + t * 1.3 + q.p) + sin(q.z * 2.1 - t * 0.9), n2 = sin(q.x * 1.9 + t * 1.1 - q.p) + sin(q.z * 1.6 + t * 0.7), n3 = sin(q.x * 2.2 - t + q.p) + cos(q.y * 1.8 + t * 0.8);
        const fx = -q.z * sw + n1 * (E * 0.9 + wob), fz = q.x * sw + n3 * (E * 0.9 + wob), fy = -fall * q.s * (1 - E * 0.8) + n2 * E * 1.5 + E * 0.5, k = min(1, dt * 3.2); q.vx += (fx - q.vx) * k; q.vy += (fy - q.vy) * k; q.vz += (fz - q.vz) * k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        const yy = min(q.y, roof()); if (yy < q.y) { q.y = yy; q.vy = -abs(q.vy) * 0.3; } const r = hypot(q.x, q.z), m = max(0.05, rad(q.y)); if (r > m) { q.x *= m / r; q.z *= m / r; if (q.y > 0.3) q.vy -= 0.4 * dt; }
        const g = heightAt(q.x, q.z, fr); if (q.y < g + 0.015) { q.y = g + 0.015; if (E < 0.25) { q.land = 1; q.wait = 4 + S() * 22; } else q.vy = 1 + E * 2 * S(); } }
      if (flakes.visible) { fp.setXYZ(i, q.x, q.y, q.z); fc.setW(i, st.air === 'gold' ? q.a * (0.35 + 0.65 * abs(sin(t * 2.2 + q.p * 9 + q.y * 5))) : q.a); }
      else { o3.position.set(q.x, q.y, q.z); if (q.land) o3.rotation.set(-PI / 2 + 0.12 * sin(q.p * 9), 0, q.p); else o3.rotation.set(t * 0.9 + q.p, t * 0.6 + q.p * 2, sin(t + q.p)); o3.scale.setScalar(q.s * 0.85 * max(0.001, q.a)); o3.updateMatrix(); petals.setMatrixAt(i, o3.matrix); } }
    if (flakes.visible) fp.needsUpdate = fc.needsUpdate = true; else petals.instanceMatrix.needsUpdate = true;
  }

  /* ---------- свечи на торте: гаснут по одной, от фитиля идёт дымок ---------- */
  const PUFF = 9, smokeG = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(PUFF * 7 * 3), 3), sa = new THREE.BufferAttribute(new Float32Array(PUFF * 7 * 2), 2); smokeG.setAttribute('position', sp); smokeG.setAttribute('aK', sa);
  const smoke = new THREE.Points(smokeG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 1 }, uDay: U.uDay }, vertexShader: 'attribute vec2 aK; uniform float uS; varying float vA; void main(){ vA=aK.x; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=uS*aK.y/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float uDay; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d)*vA; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.93),vec3(.55),uDay),a); }' })); smoke.frustumCulled = false; smoke.renderOrder = 3; smoke.visible = false; body.add(smoke);
  let blown = -1, blew = null; const flames = () => thing?.userData.flames || [], WAIT = 0.17;
  function candles(dt) {
    const F = flames(); if (blown < 0 || !F.length) { smoke.visible = false; return; } blown += dt; const L = thing.userData.lights, s = glowG.attributes.aS;
    F.forEach((f, i) => { const t = blown - i * WAIT, u = clamp(t / 0.22, 0, 1), y0 = f.position.y + FLOOR + 0.17; f.visible = u < 1; f.scale.set(1 - u * 0.5, 1 - u, 1 - u * 0.5); f.rotation.z = -0.9 * sin(min(1, u * 1.4) * PI * 0.5); s.setX(i, L[i][3] * (1 - u));
      for (let j = 0; j < PUFF; j++) { const k = i * PUFF + j, a = t - 0.18 - j * 0.12, q = clamp(a / 1.9, 0, 1); sp.setXYZ(k, f.position.x + sin(a * 3.1 + i + j * 0.5) * 0.05 * q, y0 - 0.04 + a * 0.42, f.position.z + cos(a * 2.3 + i) * 0.04 * q); sa.setXY(k, a > 0 && q < 1 ? 0.3 * (1 - q) * min(1, a * 8) : 0, 0.05 + q * 0.2); } });
    s.needsUpdate = sp.needsUpdate = sa.needsUpdate = true; smoke.visible = blown < F.length * WAIT + 3.4; if (blew && blown > F.length * WAIT + 0.25) { shake(0.75); blew(); blew = null; } dirty = true;
  }
  function light() { blown = -1; blew = null; smoke.visible = false; const L = thing?.userData.lights, s = glowG.attributes.aS; flames().forEach((f, i) => { f.visible = true; f.scale.setScalar(1); f.rotation.z = 0; s.setX(i, L[i][3]); s.needsUpdate = true; }); dirty = true; }

  /* ---------- сборка ---------- */
  function set(next) {
    const was = st; st = { ...next }; const winter = st.air === 'snow', ch = (...k) => k.some((x) => was[x] !== st[x]);
    if (ch('base', 'glass')) buildStand(st.base, st.glass);
    if (ch('air', 'glass')) buildGround(winter, floorR());
    if (ch('inside', 'tone') || (was.air === 'snow') !== winter) { if (thing) { body.remove(thing); thing.userData.dispose(); } blown = -1; blew = null; thing = build(st.inside, st.tone, winter); thing.position.y = FLOOR + 0.17; body.add(thing); const L = thing.userData.lights; glowG.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap((p) => [p[0], p[1] + FLOOR + 0.17, p[2]]), 3)); glowG.setAttribute('aS', new THREE.Float32BufferAttribute(L.map((p) => p[3]), 1)); glow.visible = L.length > 0; if (was.inside && was.inside !== st.inside && !calm) { grow = 0; } }
    if (ch('air', 'glass', 'tone')) seed();
    if (ch('scene')) { look = LOOK[st.scene]; const c = new THREE.Color(), a = bokehG.attributes.color; for (let i = 0; i < BK; i++) { c.set(look.bokeh[i % 3]); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; bokeh.material.uniforms.uA.value = st.scene === 'morning' ? 0.5 : 0.2; shade.material.color.set(look.table); shade.material.opacity = st.scene === 'morning' ? 0.5 : 0.85; U.uTint.value.set(look.sky[0]); U.uDay.value = st.scene === 'morning' ? 1 : 0; glow.material.uniforms.uK.value = st.scene === 'morning' ? 0.7 : 1; }
    shade.position.y = low - 0.01; engrave(st.name); if (ch('glass')) aim(); dirty = true;
  }
  function pose() { const u = thing?.userData; if (!u) return; const k = grow * grow * (3 - 2 * grow); thing.scale.setScalar(mix(0.5, 1, k)); thing.visible = glow.visible = grow > 0; if (!thing.userData.lights.length) glow.visible = false; }

  /* ---------- кадр ---------- */
  function aim() {
    if (!frame) return; const [w, h] = size, f = frame, cy = (top + low) / 2, half = Math.tan((camera.fov * PI) / 360); camera.aspect = f.w / f.h;
    const H2 = (top - low) / 2, need = max((H2 * 1.16 + 0.62 * sin(abs(pitch))) / half, 2.75 / (half * camera.aspect)) + 1.6; camera.position.set(0, cy + sin(pitch) * need, cos(pitch) * need); camera.lookAt(0, cy, 0); camera.setViewOffset(f.w, f.h, -f.x, -f.y, w, h);
    const px = (f.h * renderer.getPixelRatio()) / (2 * half); flakes.material.uniforms.uS.value = px; glow.material.uniforms.uS.value = smoke.material.uniforms.uS.value = px; bokeh.material.uniforms.uS.value = min(w, h) * renderer.getPixelRatio() * 0.085;
  }
  function setFrame(rect) { if (filming) return; const c = canvas.getBoundingClientRect(); if (!stage.resize()) return; size = [c.width, c.height]; frame = { x: rect.left - c.left, y: rect.top - c.top, w: max(40, rect.width), h: max(40, rect.height) }; aim(); dirty = true; }
  function tick(t, dt) {
    energy *= exp(-dt * 0.42); if (energy < 0.004) energy = 0; frost += clamp(frostGoal - frost, -dt * 0.42, dt * 2); U.uFrost.value = frost; grow += clamp(growGoal - grow, -dt * 2, dt * 0.95); pose();
    if (!drag) { yaw += vel * dt; vel *= exp(-dt * 2.6); idle += dt; if (!calm && idle > 3) yaw += spin ? spin * dt : (sin(t * 0.35) * 0.3 - Math.atan2(sin(yaw), cos(yaw))) * (1 - exp(-dt * 0.8)); }
    tiltV += (-tilt * 60 - tiltV * 5) * dt; tilt += tiltV * dt; root.rotation.z = tilt * 0.5; body.rotation.y = yaw; body.position.x = 0; body.position.y = abs(tilt) * 0.35;
    candles(dt); if (!calm || dirty) { fly(t, dt); bokeh.material.uniforms.uT.value = glow.material.uniforms.uT.value = t; const f = thing?.userData.fly; if (f) { f.position.y = 2.35 + sin(t * 1.3) * 0.1; for (const w of f.children) if (w.userData.flap) w.rotation.y = w.userData.flap * (0.35 + 0.7 * abs(sin(t * 5))) * -1; } }
    const need = !calm || dirty || drag || abs(vel) > 0.01 || energy > 0.02 || abs(tiltV) > 0.01 || frost !== frostGoal || grow !== growGoal; dirty = false; return need;
  }
  let on = false, raf = 0, last = 0, clock = 0;
  /* медленный телефон: если кадры идут дольше 30 мс, понижаем чёткость, но не ниже обычной */
  let frames = 0, spent = 0; const ease = (ms) => { const q = renderer.getPixelRatio(); if (q <= 1 || ms > 400) return; spent += ms; if (++frames < 40) return; if (spent / frames > 30) { renderer.setPixelRatio(Math.max(1, q - 0.4)); stage.resize(); aim(); dirty = true; } frames = spent = 0; };
  let filming = null; const run = (now) => { raf = 0; if (filming) return; if (!on || document.hidden) return; ease(now - last); const dt = min(0.05, max(0, (now - last) / 1000)); last = now; clock += dt; if (tick(clock, dt)) stage.render(); raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } };
  new IntersectionObserver((l) => { on = l.at(-1).isIntersecting; if (on) kick(); }).observe(canvas); document.addEventListener('visibilitychange', kick);

  function shake(k = 1) { energy = min(1.25, max(energy, 0.25) + k * 0.85); if (!calm) tiltV += (sin(clock * 50) > 0 ? 1 : -1) * 2.1 * k; else for (const q of P) if (S() < 0.8) place(q, true); dirty = true; }
  // крутить пальцем или мышью; резкие движения туда-сюда встряхивают шар
  let turns = 0, lastDir = 0, lastTurn = 0;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, t: performance.now() }; vel = 0; turns = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = dx * 0.009, v = dx / max(8, now - drag.t); yaw += d; vel = d / max(0.008, (now - drag.t) / 1000); if (e.pointerType === 'mouse') { pitch = clamp(pitch + dy * 0.004, -0.02, 0.75); aim(); } if (abs(v) > 0.7) { const s = Math.sign(v); if (s !== lastDir) { turns = now - lastTurn < 450 ? turns + 1 : 1; lastTurn = now; lastDir = s; if (turns >= 3) { turns = 0; shake(0.8); onShake?.(); } } } drag = { x: e.clientX, y: e.clientY, t: now }; idle = 0; dirty = true; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; idle = 0; });
  // телефон можно встряхнуть по-настоящему, если браузер отдаёт датчик без вопросов
  let jolt = 0; if (window.DeviceMotionEvent && !DeviceMotionEvent.requestPermission) addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!a || a.x === null) return; const m = hypot(a.x, a.y, a.z), now = performance.now(); if (m > 13 && now - jolt > 700) { jolt = now; shake(0.9); onShake?.(); } });

  return {
    set, setFrame, shake, light, /** Задуть свечи; ответ — когда погасла последняя. */ blow: () => new Promise((ok) => { if (!flames().length) { ok(); return; } blown = calm ? 9 : 0; blew = ok; dirty = true; kick(); }), get candles() { return flames().length > 0; }, turn: (d) => { vel += d; idle = 0; }, set onShake(f) { onShake = f; }, set spin(v) { spin = v; },
    /** Письмо закрыто: стекло в инее, внутри ничего не видно. */
    closed() { frost = frostGoal = 1; grow = growGoal = 0; energy = 0; yaw = vel = 0; dirty = true; },
    open() { shake(1); frostGoal = 0; growGoal = 1; if (calm) { frost = 0; grow = 1; } dirty = true; return new Promise((ok) => setTimeout(ok, calm ? 0 : 2300)); },
    rest() { frost = frostGoal = 0; growGoal = grow = 1; dirty = true; },
    /** Съёмка: сцена рисуется в размере видео, кадры отдаёт next(секунда, шаг). done() возвращает всё на место. */
    film(w, h, r) {
      const keep = { frame, size, ratio: renderer.getPixelRatio(), pitch, yaw }; filming = keep; renderer.setPixelRatio(1); renderer.setSize(w, h, false); size = [w, h]; frame = r; pitch = 0.16; aim(); frost = frostGoal = 1; grow = growGoal = 0; energy = 0; let opened = false;
      return { next(t, dt) { if (!opened && t > 0.9) { opened = true; shake(1); frostGoal = 0; growGoal = 1; if (calm) { frost = 0; grow = 1; } } idle = 0; vel = 0; yaw = Math.sin(t * 0.75 - 0.6) * 0.42; const n = Math.ceil(dt / 0.04) || 1; for (let i = 0; i < n; i++) { clock += dt / n; dirty = true; tick(clock, dt / n); } stage.render(); return canvas; },
        done() { filming = null; renderer.setPixelRatio(keep.ratio); stage.resize(); ({ frame, size, pitch, yaw } = keep); frost = frostGoal = 0; grow = growGoal = 1; aim(); dirty = true; kick(); } };
    },
    /** Кадр w×h, шар в прямоугольнике r — для картинки. */
    snapshot(w, h, r, storm = 0) {
      const keep = { frame, size, ratio: renderer.getPixelRatio(), yaw, frost, grow, pitch, bk: bokeh.visible }; renderer.setPixelRatio(1); renderer.setSize(w, h, false); size = [w, h]; frame = r; pitch = 0.16; aim(); body.rotation.y = 0; root.rotation.z = 0; U.uFrost.value = 0; grow = 1; pose(); if (storm) { energy = storm; for (let i = 0; i < 70; i++) { energy = storm; fly(clock + i * 0.04, 0.04); } }
      stage.render(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0); renderer.setPixelRatio(keep.ratio); stage.resize(); ({ frame, size, frost, grow, pitch } = keep); aim(); dirty = true; tick(clock, 0); stage.render(); return c;
    },
  };
}
