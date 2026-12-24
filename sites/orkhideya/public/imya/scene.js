// Сцена «Букет из имени»: букет, где у каждой буквы свой цветок, конверт с печатью, раскрытие бутонов, воздух (светлячки, лепестки, снег).
import { THREE, makeStage, buildBouquet, frameBouquet, petalMaterial, living } from '../assets/blooms.js?v=4';
import { specOf } from './letters.js?v=3';

const PITCH = 0.86, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const part = (t, a, b) => clamp((t - a) / (b - a)), out3 = (t) => 1 - (1 - t) ** 3, in2 = (t) => t * t, io = (t) => t * t * (3 - 2 * t);

/** Небо сцены: центр, середина, край. Из него же рисуется картинка для сторис. */
export const LOOK = {
  evening: { sky: ['#7a245f', '#4a0d3a', '#2b0623'], ink: '#ffffff', paper: '#e7aecf', liner: '#a8125f', seal: '#a8125f', name: '#4a0d3a', air: '#ffe2a6' },
  morning: { sky: ['#fff4f4', '#f7d9e6', '#e7aecf'], ink: '#4a0d3a', paper: '#7b2a62', liner: '#f3cfe2', seal: '#e7aecf', name: '#ffffff', air: '#f6b9cf' },
  winter: { sky: ['#4b5b8f', '#28315f', '#151a3b'], ink: '#ffffff', paper: '#b9c6ee', liner: '#4b5b8f', seal: '#a8125f', name: '#28315f', air: '#ffffff' },
  garden: { sky: ['#3f6b54', '#1f4334', '#0d231b'], ink: '#ffffff', paper: '#e6dcc6', liner: '#3f6b54', seal: '#c79a3c', name: '#1f4334', air: '#f4f08a' },
};

/* Бутон: каждую точку лепестка поднимаем к оси цветка и чуть закручиваем. uOpen 0 — закрыт, 1 — раскрыт. */
const FOLD = `uniform float uOpen;
void foldAngles(vec3 p, out float len, out float a0, out float a1, out float phi, out float k){ float r=length(p.xz); len=length(p); a0=atan(p.y,r); phi=atan(p.z,p.x); k=(1.-uOpen)*smoothstep(.03,.3,len); a1=mix(a0,1.08+.3*a0,k); }
vec3 foldP(vec3 p){ float l,a,b,f,k; foldAngles(p,l,a,b,f,k); float L=l*mix(1.,.95,k), g=f+k*1.5*l; return vec3(cos(b)*cos(g),sin(b),cos(b)*sin(g))*L; }
vec3 foldN(vec3 p, vec3 n){ float l,a,b,f,k; foldAngles(p,l,a,b,f,k); float g=f+k*1.5*l, d=b-a; vec3 e=vec3(cos(f),0.,sin(f)), s=vec3(-sin(f),0.,cos(f)); float x=dot(n,e), y=n.y, z=dot(n,s); vec3 E=vec3(cos(g),0.,sin(g)), S=vec3(-sin(g),0.,cos(g)); return E*(x*cos(d)-y*sin(d))+vec3(0.,1.,0.)*(x*sin(d)+y*cos(d))+S*z; }
`;
function blooming(base) {
  const m = base.clone(), open = { value: 1 };
  m.onBeforeCompile = (s) => { if (base === petalMaterial) living(s);
    s.uniforms.uOpen = open;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FOLD)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = foldN(position, objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = foldP(position);');
  };
  m.customProgramCacheKey = () => (base === petalMaterial ? 'bloom' : 'bloom-depth');
  return [m, open];
}
const depthBase = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.25, '#ffffffd0'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export async function createScene(canvas, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 26, shadow: 2048, key: 1.75 }), { scene, camera, renderer } = stage;
  const logo = await fetch('../data/logo.json?v=3').then((r) => r.json()).catch(() => null);
  const holder = new THREE.Group(), bq = new THREE.Group(), heads = new THREE.Group(); scene.add(holder); holder.add(bq); bq.add(heads);
  let root = null, list = [], look = LOOK.evening, frame = null, size = [1, 1];
  const box = { top: 3.4, bottom: -1.5, radius: 2.2 }, goal = { ...box }, view = { w: 1, h: 1, need: 10 };
  let yaw = 0, vel = 0, drag = null, idle = 9, dirty = true, tl = -1, plan = null, onNote = () => {}, onText = null, replay = null;

  /* ---------- букет ---------- */
  function setFlowers(flowers, palette) {
    // каждая буква должна быть видна: зелень только по краю сзади и по бокам, цветы крупнее и чуть выше неё
    const spec = specOf(flowers, palette), next = buildBouquet(spec, { apart: true, clear: true }), s = next.userData.scale, slots = new Map();
    for (const h of next.userData.heads) { if (!slots.has(h.type)) slots.set(h.type, []); slots.get(h.type).push(h); }
    const lift = flowers.length > 1 ? 0.2 : 0, big = flowers.length > 1 && flowers.length < 10 ? 1.1 : 1.04;
    if (root) { bq.remove(root); root.userData.dispose(); }
    root = next; bq.add(root);
    const old = list; list = flowers.map((f, i) => {
      const { matrix: m, geometry } = slots.get(f.type).shift(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3(); m.decompose(pos, quat, scl);
      const to = { pos: pos.addScaledVector(pos.clone().normalize(), lift).multiplyScalar(s), quat, size: scl.x * s * big * (f.type === 'lily' && flowers.length > 1 ? 0.8 : 1) }, same = old.find((x) => !x.used && !!x.gift === !!f.gift && x.type === f.type && x.color === f.color && x.mesh.geometry === geometry && (f.gift || x.i === i));
      if (same) { same.used = true; return Object.assign(same, f, { i, to, goal: 1 }); }
      const [mat, open] = blooming(petalMaterial), [dep, dopen] = blooming(depthBase), mesh = new THREE.Mesh(geometry, mat);
      mesh.customDepthMaterial = dep; mesh.castShadow = mesh.receiveShadow = true; mesh.position.copy(to.pos); mesh.quaternion.copy(quat); heads.add(mesh);
      return { ...f, i, to, mesh, open, dopen, k: calm ? 1 : 0, goal: 1, bump: 0 };
    });
    for (const x of old) if (!x.used) { heads.remove(x.mesh); x.mesh.material.dispose(); x.mesh.customDepthMaterial.dispose(); }
    for (const x of list) x.used = false;
    const u = next.userData; goal.top = u.top + 0.1; goal.bottom = u.bottom * 0.62; goal.radius = u.radius; dirty = true;
  }
  const apply = (x) => { x.open.value = x.dopen.value = io(clamp(x.k)); x.mesh.scale.setScalar(x.to.size * (mix(0.72, 1, out3(clamp(x.k))) + Math.sin(x.bump * Math.PI) * 0.16)); };

  /* ---------- кадр ---------- */
  function aim() {
    if (!frame) return;
    const [w, h] = size, f = frame; camera.aspect = f.w / f.h;
    view.need = frameBouquet(camera, { userData: box }, PITCH, 1); camera.setViewOffset(f.w, f.h, -f.x, -f.y, w, h);
    const cy = (box.top + box.bottom) / 2, H = 2 * Math.tan((camera.fov * Math.PI) / 360) * view.need; view.h = H; view.w = H * camera.aspect; view.c = cy;
    air.position.set(0, cy, 0); air.quaternion.copy(camera.quaternion); env.quaternion.copy(camera.quaternion);
    const k = H / f.h; span.x = (w * k) / 2; span.y = (h * k) / 2; span.cx = (w / 2 - f.x - f.w / 2) * k; span.cy = (f.y + f.h / 2 - h / 2) * k;
    env.scale.setScalar(Math.min((view.w * 0.84) / 4.4, (view.h * 0.62) / 3)); bq.position.y = -cy;
  }
  function setFrame(rect) { if (filming) return; const c = canvas.getBoundingClientRect(); if (!stage.resize()) return; size = [c.width, c.height]; frame = { x: rect.left - c.left, y: rect.top - c.top, w: Math.max(40, rect.width), h: Math.max(40, rect.height) }; aim(); dirty = true; }

  /* ---------- конверт ---------- */
  const env = new THREE.Group(), flap = new THREE.Group(); scene.add(env); env.visible = false;
  const paper = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.75 }), liner = paper.clone(), side = paper.clone(), flapMat = paper.clone(), wax = new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.4, envMapIntensity: 0.8 });
  const W = 4.4, H = 3, D = 0.4, face = (pts, z, mat, to, depth = 0.015) => {
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 2 }), mat); m.position.z = z; m.castShadow = m.receiveShadow = true; to.add(m); return m;
  };
  const w2 = W / 2, h2 = H / 2;
  face([[-w2, -h2], [w2, -h2], [w2, h2], [-w2, h2]], -D, paper, env); face([[-w2 + 0.08, -h2 + 0.08], [w2 - 0.08, -h2 + 0.08], [w2 - 0.08, h2 - 0.04], [-w2 + 0.08, h2 - 0.04]], -D + 0.03, liner, env, 0.005);
  face([[-w2, h2], [0.12, -0.12], [-w2, -h2]], D, side, env); face([[w2, h2], [-0.12, -0.12], [w2, -h2]], D, side, env); face([[-w2, -h2], [-0.12, 0.02], [0.12, 0.02], [w2, -h2]], D + 0.05, paper, env);
  flap.position.set(0, h2, D + 0.1); env.add(flap);
  face([[-w2, 0], [w2, 0], [0.16, -H * 0.6], [-0.16, -H * 0.6]], 0, flapMat, flap); face([[-w2 + 0.14, -0.03], [w2 - 0.14, -0.03], [0.1, -H * 0.56], [-0.1, -H * 0.56]], -0.015, liner, flap, 0.004);
  const seal = new THREE.Group(); seal.position.set(0, -H * 0.56, 0.05); flap.add(seal);
  { const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = 0.43 + Math.sin(a * 3 + 1) * 0.018 + Math.sin(a * 7) * 0.014; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5 }), wax); m.castShadow = m.receiveShadow = true; seal.add(m);
    if (logo) { // знак «О» с вывески, выдавлен на сургуче
      const path = (pts, to) => { pts.forEach(([x, y], i) => (i ? to.lineTo(x, y) : to.moveTo(x, y))); return to; };
      const shapes = logo.ring.map(([o, ...hs]) => { const q = path(o, new THREE.Shape()); q.holes = hs.map((x) => path(x, new THREE.Path())); return q; });
      const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.08, bevelSegments: 2 }); g.computeBoundingBox(); const b = g.boundingBox, k = 0.72 / (b.max.y - b.min.y);
      g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, 0); g.scale(k, k, k); const o = new THREE.Mesh(g, wax); o.position.z = 0.09; o.castShadow = true; seal.add(o);
    } }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.8, W * 0.8 / 6), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); label.position.set(0, -h2 + 0.42, D + 0.085); env.add(label);
  let envName = '';
  async function writeName(name) {
    envName = name; await document.fonts?.load('80px Yeseva', name).catch(() => {}); if (envName !== name) return;
    const c = document.createElement('canvas'); c.width = 1536; c.height = 256; const g = c.getContext('2d'); let px = 190;
    do { g.font = `${px}px Yeseva, Georgia, serif`; px -= 6; } while (g.measureText(name).width > 1480 && px > 40);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = look.name; g.fillText(name, 768, 134);
    label.material.map?.dispose(); label.material.map = new THREE.CanvasTexture(c); label.material.map.colorSpace = THREE.SRGBColorSpace; label.material.map.anisotropy = 4; label.material.needsUpdate = true; dirty = true;
  }

  /* ---------- воздух ---------- */
  const air = new THREE.Group(), span = { x: 5, y: 5, cx: 0, cy: 0 }, N = 90; scene.add(air);
  const seeds = Array.from({ length: N }, (_, i) => ({ x: (i * 0.618034) % 1, y: (i * 0.754877) % 1, z: ((i * 0.569840) % 1) * 2 - 1, p: i * 1.7, v: 0.6 + ((i * 0.37) % 1) * 0.8 }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3).fill(1), 3));
  const dots = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: dotTexture(), transparent: true, depthWrite: false, vertexColors: true })); dots.frustumCulled = false; air.add(dots);
  const petal = new THREE.PlaneGeometry(0.24, 0.32, 6, 8); { const p = petal.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.32 + 0.5, u = p.getX(i) / 0.12; p.setXYZ(i, u * 0.12 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.08)) ** 0.7, p.getY(i), (u * u) * 0.05 + (v - 0.5) ** 2 * 0.12); } petal.computeVertexNormals(); }
  const leaves = new THREE.InstancedMesh(petal, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, envMapIntensity: 0.9 }), 44); leaves.frustumCulled = false; air.add(leaves);
  const bits = Array.from({ length: 44 }, () => null), dummy = new THREE.Object3D(); let kind = 'evening';
  const burst = () => bits.forEach((_, i) => { const a = i * 2.4, r = 0.4 + ((i * 0.61) % 1); bits[i] = { x: Math.cos(a) * 0.5, y: 0.3, z: 0.5 + ((i * 0.3) % 1), vx: Math.cos(a) * r * view.w * 0.42, vy: (0.5 + ((i * 0.77) % 1)) * view.h * 0.62, t: 0 }; });
  function breathe(t, dt) {
    const p = pg.attributes.position, c = pg.attributes.color, col = new THREE.Color(look.air), snow = kind === 'winter';
    dots.visible = kind !== 'morning'; dots.material.size = (snow ? 0.013 : 0.02) * view.h;
    seeds.forEach((s, i) => {
      let x, y, k = 1;
      if (snow) { y = 1 - ((s.y + t * 0.035 * s.v) % 1) * 2; x = (((s.x + Math.sin(t * 0.3 + s.p) * 0.02) % 1) * 2 - 1); }
      else { x = (s.x * 2 - 1) + Math.sin(t * 0.23 * s.v + s.p) * 0.12; y = (s.y * 2 - 1) + Math.sin(t * 0.31 * s.v + s.p * 2) * 0.1; k = i > 40 ? 0 : 0.25 + 0.75 * Math.max(0, Math.sin(t * 0.9 * s.v + s.p)) ** 2; }
      p.setXYZ(i, x * span.x * 1.08 + span.cx, y * span.y * 1.08 + span.cy, s.z * box.radius * 1.4); c.setXYZ(i, col.r * k, col.g * k, col.b * k); if (!snow && k < 0.02) p.setY(i, 1e3);
    });
    p.needsUpdate = c.needsUpdate = true;
    bits.forEach((b, i) => {
      const s = seeds[i]; dummy.scale.setScalar(view.h * 0.11 * (0.7 + s.v * 0.3));
      if (b) { b.t += dt; const drag2 = Math.exp(-dt * 1.7); b.vx *= drag2; b.vy = b.vy * drag2 - dt * view.h * 0.16; b.x += b.vx * dt + Math.sin(t * 1.5 + s.p) * dt * 0.25; b.y += b.vy * dt; dummy.position.set(b.x, b.y, b.z); if (b.y < -span.y * 1.6 || b.t > 14) bits[i] = null; }
      else if (kind === 'morning' && i < 20) dummy.position.set(((s.x + Math.sin(t * 0.25 + s.p) * 0.05 + t * 0.008) % 1 * 2 - 1) * span.x * 1.1 + span.cx, (1 - ((s.y + t * 0.03 * s.v) % 1) * 2) * span.y * 1.15 + span.cy, -box.radius * (0.9 + s.z * 0.5));
      else dummy.scale.setScalar(0);
      dummy.rotation.set(t * 0.7 * s.v + s.p, t * 0.5 + s.p * 2, t * 0.3 * s.v); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  }
  function setScene(k) { kind = LOOK[k] ? k : 'evening'; look = LOOK[kind]; for (const [m, c, k] of [[paper, look.paper, 0.72], [side, look.paper, 0.6], [flapMat, look.paper, 0.78], [liner, look.liner, 0.6], [wax, look.seal, 0.62]]) m.color.set(c).multiplyScalar(k); leaves.material.color.set(kind === 'morning' ? '#f09db9' : '#f3b4cb'); if (envName) writeName(envName); dirty = true; }
  setScene('evening');

  /* ---------- ход времени ---------- */
  const step = () => clamp(3.6 / Math.max(1, list.length), 0.28, 0.55), ends = () => 2.1 + list.length * step(); // цветы раскрываются по одному, чтобы буквы успели прочитать
  function timeline(dt) {
    if (tl < 0) return;
    const was = tl; tl += dt; const t = tl;
    const f = io(part(t, 0.1, 1.0)); flap.rotation.x = -f * Math.PI * 0.985; flap.position.z = mix(D + 0.1, -D - 0.03, part(f, 0.5, 1));
    if (was < 0.75 && t >= 0.75) burst();
    env.position.y = view.c - in2(part(t, 1.35, 2.3)) * (view.h / 2 + span.y * 1.6); if (t > 2.3) env.visible = false;
    holder.visible = t > 0.6; const up = out3(part(t, 0.7, 1.55)), grow = io(part(t, 1.35, 2.6));
    holder.scale.setScalar(mix(mix(0.08, 0.3, up), 1, grow)); holder.position.set(0, view.c, 0).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), up * (1 - grow) * view.h * 0.3);
    list.forEach((x, i) => { const at = 2.1 + i * step(); if (was < at && t >= at) { x.goal = 1; onNote(x, i); } });
    if (t >= ends() + 0.6) { tl = -1; plan = null; settle(); onText?.(); onText = null; }
  }
  function settle() { env.visible = false; holder.visible = true; holder.scale.setScalar(1); holder.position.set(0, view.c, 0); }
  function tick(t, dt) {
    let move = !calm;
    let far = 0; for (const k in box) { const d = goal[k] - box[k]; far += Math.abs(d); box[k] += calm ? d : d * (1 - Math.exp(-dt * 5)); }
    if (far > 0.001) { aim(); if (tl < 0 && !plan) holder.position.y = view.c; }
    if (plan === 'closed') { env.position.set(0, view.c + Math.sin(t * 1.1) * 0.03 * view.h * (calm ? 0 : 1), 0); env.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 0.8) * 0.05 * (calm ? 0 : 1), Math.sin(t * 0.6) * 0.12 * (calm ? 0 : 1), 0))); }
    else if (tl >= 0) env.quaternion.slerp(camera.quaternion, 1 - Math.exp(-dt * 8));
    timeline(dt);
    if (replay) { replay.t += dt; list.forEach((x, i) => { const at = 0.7 + i * step(); if (replay && !replay.done.has(i) && replay.t >= at) { replay.done.add(i); x.goal = 1; onNote(x, i); } }); if (replay.done.size === list.length) replay = null; }
    for (const x of list) {
      x.k += clamp(x.goal - x.k, -dt * 2.6, dt * 0.85); if (calm) x.k = x.goal; x.bump = Math.max(0, x.bump - dt * 1.6);
      const k = calm ? 1 : 1 - Math.exp(-dt * 7); x.mesh.position.lerp(x.to.pos, k); x.mesh.quaternion.slerp(x.to.quat, k); apply(x);
    }
    if (!drag) { yaw += vel * dt; vel *= Math.exp(-dt * 3); idle += dt; if (!calm && idle > 3) yaw += (Math.sin(t * 0.4) * 0.35 - Math.atan2(Math.sin(yaw), Math.cos(yaw))) * (1 - Math.exp(-dt * 0.8)); }
    holder.rotation.y = yaw; if (move || dirty) breathe(calm ? 3 : t, dt);
    const need = move || dirty || drag || Math.abs(vel) > 0.01; dirty = false; return need;
  }
  let on = false, raf = 0, last = 0, clock = 0;
  /* медленный телефон: если кадры идут дольше 30 мс, понижаем чёткость, но не ниже обычной */
  let frames = 0, spent = 0; const ease = (ms) => { const q = renderer.getPixelRatio(); if (q <= 1 || ms > 400) return; spent += ms; if (++frames < 40) return; if (spent / frames > 30) { renderer.setPixelRatio(Math.max(1, q - 0.4)); stage.resize(); aim(); dirty = true; } frames = spent = 0; };
  let filming = false; const run = (now) => { raf = 0; if (filming || !on || document.hidden) return; ease(now - last); const dt = Math.min(0.06, Math.max(0, (now - last) / 1000)); last = now; clock += dt; if (tick(clock, dt)) stage.render(); raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } };
  new IntersectionObserver((list) => { on = list.at(-1).isIntersecting; if (on) kick(); }).observe(canvas); document.addEventListener('visibilitychange', kick);

  let press = null, onPick = null; const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; press = [e.clientX, e.clientY]; drag = { x: e.clientX, t: performance.now() }; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const now = performance.now(), d = (e.clientX - drag.x) * 0.009; yaw += d; vel = d / Math.max(0.008, (now - drag.t) / 1000); drag = { x: e.clientX, t: now }; idle = 0; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; idle = 0; });

  // короткое нажатие на цветок — показать его букву
  canvas.addEventListener('pointerup', (e) => { const p = press; press = null; if (!p || !onPick || !holder.visible || env.visible || Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 7) return; const c = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2), camera); const hit = ray.intersectObjects(list.map((x) => x.mesh), false)[0], x = hit && list.find((y) => y.mesh === hit.object); if (x) onPick(x.i); });
  const shots = new Map(), spot = new THREE.Vector3();
  /** Портреты цветов этого букета, того же вида и цвета: снимаем сами головки в той же сцене, новых шейдеров не нужно. */
  function portraits(px = 120) {
    const need = list.filter((x, i) => !shots.has(x.type + x.color + px) && list.findIndex((y) => y.type === x.type && y.color === x.color) === i);
    if (need.length) {
      const seen = [root, air, env, holder].map((o) => [o, o.visible]), ks = list.map((x) => x.k), h = { y: holder.rotation.y, s: holder.scale.x, p: holder.position.clone() }, ratio = renderer.getPixelRatio();
      root.visible = air.visible = env.visible = false; holder.visible = true; holder.rotation.y = 0; holder.scale.setScalar(1); renderer.setPixelRatio(1); renderer.setSize(px, px, false); camera.clearViewOffset(); camera.aspect = 1; camera.updateProjectionMatrix();
      for (const x of need) {
        for (const y of list) y.mesh.visible = y === x; x.k = 1; const b = x.bump; x.bump = 0; apply(x); x.bump = b; x.mesh.updateWorldMatrix(true, false); x.mesh.geometry.boundingSphere || x.mesh.geometry.computeBoundingSphere();
        const q = x.mesh.geometry.boundingSphere, at = q.center.clone().applyMatrix4(x.mesh.matrixWorld), face = new THREE.Vector3(0, 1, 0).applyQuaternion(x.mesh.quaternion), tall = ['tulip', 'calla', 'iris', 'sprayrose', 'alstroemeria', 'camomile'].includes(x.type);
        camera.position.copy(at).addScaledVector(face.multiplyScalar(tall ? 0.5 : 1).add(new THREE.Vector3(0, 0, tall ? 0.8 : 0.35)).normalize(), (q.radius * x.mesh.scale.x * 1.12) / Math.tan((camera.fov * Math.PI) / 360)); camera.lookAt(at); stage.render();
        const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(canvas, 0, 0); shots.set(x.type + x.color + px, c.toDataURL('image/png'));
      }
      list.forEach((x, i) => { x.mesh.visible = true; x.k = ks[i]; apply(x); }); for (const [o, v] of seen) o.visible = v; holder.rotation.y = h.y; holder.scale.setScalar(h.s); holder.position.copy(h.p); renderer.setPixelRatio(ratio); stage.resize(); aim(); dirty = true; stage.render();
    }
    return list.map((x) => shots.get(x.type + x.color + px));
  }

  return {
    setFlowers, portraits,
    set onPick(f) { onPick = f; },
    /** Где на холсте сейчас цветок i, в пикселях. */
    at(i) { const x = list[i]; if (!x) return null; x.mesh.getWorldPosition(spot).project(camera); return [((spot.x + 1) / 2) * size[0], ((1 - spot.y) / 2) * size[1]]; },
    setScene, setFrame,
    turn: (d) => { vel += d; idle = 0; },
    pulse(i) { const x = list[i]; if (!x) return; if (!calm) { x.k = 0.35; x.bump = 1; } dirty = true; onNote(x, i); },
    /** Закрытый конверт ждёт нажатия. */
    closed(name) { plan = 'closed'; tl = -1; replay = null; yaw = 0; vel = 0; onText = null; flap.rotation.x = 0; flap.position.z = D + 0.1; env.visible = true; holder.visible = false; bits.fill(null); for (const x of list) { x.k = 0; x.goal = 0; } writeName(name); dirty = true; },
    open: () => new Promise((ok) => { onText = ok; if (calm) { for (const x of list) { x.goal = 1; } plan = null; settle(); dirty = true; onText = null; ok(); return; } plan = 'open'; tl = 0; }),
    /** Обратно к составлению букета. */
    rest() { plan = null; tl = -1; onText = null; replay = null; for (const x of list) x.goal = 1; settle(); dirty = true; },
    replay() { if (calm) { list.forEach((x, i) => setTimeout(() => onNote(x, i), i * step() * 1000)); return; } for (const x of list) x.goal = 0; replay = { t: 0, done: new Set() }; },
    set onNote(f) { onNote = f; },
    /** Съёмка ролика w×h: цветы раскрываются по одному. next(секунда, шаг) рисует кадр, done() возвращает всё на место, seconds — сколько снимать. */
    film(w, h, r, note) {
      const keep = { frame, size, ratio: renderer.getPixelRatio(), yaw, onNote }; plan = null; tl = -1; onText = null; settle(); filming = true; Object.assign(box, goal); renderer.setPixelRatio(1); renderer.setSize(w, h, false); size = [w, h]; frame = r; aim(); holder.position.y = view.c;
      for (const x of list) { x.k = x.goal = x.bump = 0; } vel = 0; onNote = note; replay = { t: 0, done: new Set() };
      return { seconds: 0.7 + list.length * step() + 3.4,
        next(t, dt) { idle = 0; vel = 0; yaw = Math.sin(t * 0.6) * 0.26; const n = Math.ceil(dt / 0.04) || 1; for (let i = 0; i < n; i++) { clock += dt / n; dirty = true; tick(clock, dt / n); } stage.render(); return canvas; },
        done() { filming = false; replay = null; onNote = keep.onNote; renderer.setPixelRatio(keep.ratio); stage.resize(); ({ frame, size, yaw } = keep); for (const x of list) x.k = x.goal = 1; settle(); aim(); holder.position.y = view.c; dirty = true; stage.render(); kick(); } };
    },
    /** Кадр w×h с букетом в прямоугольнике r — для картинки в сторис. */
    snapshot(w, h, r) {
      const keep = { frame, size, ratio: renderer.getPixelRatio(), y: yaw }, ks = list.map((x) => x.k);
      list.forEach((x) => { x.k = 1; x.bump = 0; apply(x); x.mesh.position.copy(x.to.pos); x.mesh.quaternion.copy(x.to.quat); }); Object.assign(box, goal);
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); size = [w, h]; frame = r; aim(); holder.rotation.y = 0; holder.position.y = view.c; breathe(3, 0); stage.render();
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0);
      renderer.setPixelRatio(keep.ratio); stage.resize(); frame = keep.frame; size = keep.size; yaw = keep.y; list.forEach((x, i) => { x.k = ks[i]; apply(x); }); aim(); holder.position.y = view.c; dirty = true; stage.render(); return c;
    },
  };
}
