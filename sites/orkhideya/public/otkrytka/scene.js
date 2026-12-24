// Объёмная открытка в 3D: складывается по сгибу, слои держатся параллельно задней странице. Пока движется — один кадр с резкими тенями, замерла — копим кадры, и тени становятся мягкими.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { shop, tint, parts, glyph } from '../panno/craft.js?v=5';
import { letters, clean } from '../panno/layout.js?v=3';
import { layersOf, cover, WIDE, DEEP } from './views.js?v=1';

/** Бумага: sheets — от дальнего слоя к ближнему, bg — стол, dim — стол вечером. light — тёмные надписи поверх фона. */
export const LOOK = {
  powder: { bg: '#efd3cb', dim: '#5b2a3a', light: true, cover: '#8c2348', accent: '#b8405f', sheets: ['#fdf1ea', '#f6dad1', '#eabcb3', '#d8948f', '#b5586f', '#8c2348'] },
  emerald: { bg: '#14463a', dim: '#092720', cover: '#0f3a30', accent: '#c4703e', sheets: ['#eef0de', '#c3d8c0', '#86b29a', '#4a8570', '#23604d', '#0f3a30'] },
  night: { bg: '#2c3950', dim: '#131a29', cover: '#1d2738', accent: '#b0413e', sheets: ['#e4e9f0', '#bccadb', '#8b9fba', '#5d7596', '#3a4e6d', '#1d2738'] },
  wine: { bg: '#541627', dim: '#280811', cover: '#47101f', accent: '#c2473c', sheets: ['#fdebdc', '#f5c8b2', '#e29a88', '#c2625f', '#8c2a3d', '#4d1020'] },
  sage: { bg: '#cfdbc6', dim: '#25382a', light: true, cover: '#35573f', accent: '#b56b4a', sheets: ['#fcfbf1', '#e6eeda', '#c6d7b8', '#9dba96', '#6a9070', '#35573f'] },
  mist: { bg: '#4d6b87', dim: '#1c2b3b', cover: '#2b4763', accent: '#d08a5a', sheets: ['#f7fafb', '#d9e5ee', '#b0c7da', '#82a3c0', '#517797', '#2b4763'] },
};
const PASSES = 40, FULL = 1.6, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (x) => x * x * (3 - 2 * x);

export async function createScene(canvas, fonts, { calm = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }), coarse = matchMedia('(pointer:coarse)').matches;
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false;
  const soft = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'), type = soft ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 1, 120), hemi = new THREE.HemisphereLight('#f4f3ff', '#d9b9a4', 1), aimAt = new THREE.Object3D(); aimAt.position.set(0, 2.2, 2.2); scene.add(hemi, aimAt);
  const lamp = (color) => { const l = new THREE.DirectionalLight(color, 1); l.castShadow = true; l.shadow.mapSize.setScalar(coarse ? 1536 : 2048); Object.assign(l.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.1, far: 40 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.016; l.target = aimAt; scene.add(l); return l; }, sun = lamp('#fff2e2'), sky = lamp('#ecf1ff');
  const table = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.55, color: '#1a0a10' })); table.position.y = -0.01; table.receiveShadow = true; scene.add(table);
  const inner = [new THREE.PointLight('#ffb765', 0, 9, 1.4), new THREE.PointLight('#ffb765', 0, 7, 1.4)]; scene.add(...inner);

  /* накопление кадров */
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; uniform float a; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,a); }', transparent: true, depthTest: false, depthWrite: false });
  const out = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, vig: { value: 0.3 }, c: { value: new THREE.Vector2(0.5, 0.5) }, asp: { value: 1 } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform float vig,asp; uniform vec2 c; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 x=texture2D(t,v).rgb; vec2 d=(v-c)*vec2(asp,1.)/max(asp,1.); x*=1.-vig*smoothstep(.2,.95,length(d)*1.35);
 x=mix(x,.72+.28*(1.-exp(-(x-.72)/.28)),step(.72,x)); x=mix(x*12.92,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x)); gl_FragColor=vec4(x+(h(gl_FragCoord.xy)-.5)/255.,1.); }` });
  const paint = (m, target, clear) => { quad.material = m; r.setRenderTarget(target); if (clear) r.clear(); r.render(quad, flat); };
  const buffers = (w, h) => ({ w, h, one: new THREE.WebGLRenderTarget(w, h, { type, samples: 4 }), sum: new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false }) }), drop = (b) => { b?.one.dispose(); b?.sum.dispose(); };

  /* ---------- бумага ---------- */
  const fibre = (() => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); let s = 11; const R = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }; g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 3400; i++) { g.strokeStyle = R(0, 1) > 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)'; const x = R(0, S), y = R(0, S), a = R(0, 6.28), l = R(2, 10); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.55, 0.55); t.anisotropy = 4; return t; })();
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#8f8f8f'); q.addColorStop(1, '#0a0a0a'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.repeat.set(0.1, 0.1); t.offset.set(0.5, 0.22); return t; })(); // свет изнутри открытки: ярче в середине
  let mats = null, papers = new Map(), st = null, glow = 0;
  const paper = (id, color, o = {}) => { if (!papers.has(id)) papers.set(id, new THREE.MeshStandardMaterial({ color, roughness: 0.86, bumpMap: fibre, bumpScale: 0.9, side: THREE.DoubleSide, ...o })); return papers.get(id); };
  const foil = () => paper('foil', '#e6b45c', { metalness: 0.62, roughness: 0.36, envMap: env, envMapIntensity: 1.5, bumpMap: null, emissive: '#7a4a10', emissiveIntensity: glow ? 0.35 : 0.16 });
  /** Тон вырезки → материал; depth 0…1 — насколько близко слой к зрителю: дальние вечером светятся сильнее. */
  function sheet(tone, depth, edge) {
    const L = LOOK[st.paper]; if (tone === 'gold') return foil(); if (tone === 'glow') return paper('glow', glow ? '#ffd88f' : '#ffe6ae', { emissive: '#ffc163', emissiveIntensity: glow ? 0.62 : 0.3 });
    const c = new THREE.Color(tone === 'white' ? '#fcf8f1' : tone === 'pale' ? L.sheets[0] : tone === 'accent' ? L.accent : L.sheets[tone]); if (edge) c.lerp(new THREE.Color('#ffffff'), 0.3);
    return paper([tone, depth.toFixed(2), !!edge].join(), c, edge ? { bumpMap: null } : glow ? { emissive: new THREE.Color('#ff9d3f').lerp(c, 0.35), emissiveMap: halo, emissiveIntensity: glow * 0.5 * (1 - depth) ** 1.4 } : {});
  }
  /** Много вырезок одного тона — одна сетка лица и одна — торцов. */
  function merge(list, side) {
    let n = 0; const take = list.map(({ g, z }) => { const q = g.groups.filter((x) => x.materialIndex === side); n += q.reduce((a, x) => a + x.count, 0); return [g, z, q]; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2); let v = 0;
    for (const [g, z, q] of take) { const { position: p, normal: m, uv } = g.attributes; for (const x of q) for (let i = x.start; i < x.start + x.count; i++, v++) { P.set([p.getX(i), p.getY(i), p.getZ(i) + z], v * 3); const flat = m.getX(i) || m.getY(i) || m.getZ(i); N.set(flat ? [m.getX(i), m.getY(i), m.getZ(i)] : [0, 0, 1], v * 3); T.set([uv.getX(i), uv.getY(i)], v * 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); return g;
  }
  const mesh = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const cutTo = (to, cuts, depth) => { const by = new Map(); for (const c of cuts) { const k = String(c.tone); if (!by.has(k)) by.set(k, []); const g = new THREE.ExtrudeGeometry(c.shapes, { depth: c.thin ? 0.018 : 0.05, bevelEnabled: false, curveSegments: 10 }); by.get(k).push({ g, z: c.z }); } for (const [k, list] of by) { const tone = /^\d$/.test(k) ? +k : k; mesh(merge(list, 0), sheet(tone, depth), to); mesh(merge(list, 1), sheet(tone, depth, true), to); list.forEach((x) => x.g.dispose()); } };

  /* ---------- открытка ---------- */
  const card = new THREE.Group(); scene.add(card); let own = [], swing = [], back = null, straps = [], names = [], o = 1, oGoal = 1, speed = 0, key = '', nameKey = '';
  function wipe(g) { g.traverse((x) => { if (x.isInstancedMesh) x.dispose(); else if (x.geometry && x.userData.keep !== true) x.geometry.dispose(); }); g.clear(); }
  function build() {
    wipe(card); mats?.sweep(true); mats = shop('paper', env); for (const m of papers.values()) m.dispose(); papers = new Map(); glow = st.light === 'evening' ? 1 : 0; const L = LOOK[st.paper], T = new THREE.Object3D(); swing = []; names = [];
    { const warm = new THREE.Color(L.sheets[1]); sky.color.set('#ffffff').lerp(warm, 0.55); hemi.color.set('#ffffff').lerp(warm, 0.35); hemi.groundColor.copy(warm); } // бумага подсвечивает сама себя
    scene.background = new THREE.Color(glow ? L.dim : L.bg); table.material.opacity = glow ? 0.6 : L.light ? 0.42 : 0.55; out.uniforms.vig.value = L.light && !glow ? 0.2 : 0.42;
    const page = (color, m) => mesh(new THREE.BoxGeometry(WIDE, 0.06, DEEP).translate(0, 0, DEEP / 2), m, card), base = page('', sheet(1, 0.45)); base.position.y = 0.03; base.geometry.attributes.uv.needsUpdate = true;
    mesh(new THREE.BoxGeometry(WIDE - 0.5, 0.012, 0.04), foil(), card).position.set(0, 0.066, DEEP - 0.24);
    // задняя страница и обложка на её обороте
    back = new THREE.Group(); card.add(back); const inside = new THREE.PlaneGeometry(WIDE, DEEP).translate(0, DEEP / 2, 0.031), uv = inside.attributes.uv, ps = inside.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getY(i)); mesh(inside, sheet('pale', 0), back); mesh(new THREE.BoxGeometry(WIDE, DEEP, 0.06).translate(0, DEEP / 2, 0), paper('cover', L.cover, { roughness: 0.7 }), back);
    const art = new THREE.Group(); art.rotation.x = Math.PI; art.position.set(0, DEEP / 2, -0.03); back.add(art); cutTo(art, [{ shapes: cover(), tone: 'gold', z: 0, thin: true }], 1); names.push([art, { w: 5.7, h: 1.45, x: 0, y: 0 }, 0.012, 0.22]);
    const list = layersOf(st.view), far = Math.max(...list.map((l) => l.d));
    for (const l of list) {
      const g = new THREE.Group(), relief = new THREE.Group(), depth = clamp(l.d / far); g.position.z = l.d; card.add(g); g.add(relief); cutTo(g, l.cuts, depth); const by = new Map();
      for (const f of l.flowers) { const c = f.c || tint(st.paper, f.kind, f.n || 0), k = `${f.kind},${c}`; if (!by.has(k)) by.set(k, [f.kind, c, []]); T.position.set(f.x, f.y, f.z + 0.03); T.rotation.set(f.rx || 0, 0, f.r); T.scale.setScalar(f.s); T.updateMatrix(); by.get(k)[2].push(T.matrix.clone()); }
      for (const [kind, c, ms] of by.values()) for (const p of parts(kind, 0.5)) { const im = new THREE.InstancedMesh(p.geo, mats.slot(p.slot, kind, c, st.paper), ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; relief.add(im); }
      swing.push({ g, relief, d: l.d }); if (l.d === far) names.push([relief, { w: 4.5, h: 0.92, x: 0, y: 0.64 }, 0.13, 1]);
    }
    straps = [-1, 1].map((s) => { const m = mesh(new THREE.BoxGeometry(0.34, 0.03, far).translate(0, 0, far / 2), sheet(1, 0.4), card); m.position.x = s * (WIDE / 2 - 0.62); return m; });
    nameKey = ''; write(); fold();
  }
  /** Имя фольгой: на обложке и на переднем слое. */
  function write() {
    const k = `${st.font}|${st.name}`; if (k === nameKey) return; nameKey = k; const font = fonts[st.font], text = clean(font, st.name) || clean(font, 'Орхидея');
    for (const slot of names) { const [to, area, z, thick] = slot; if (slot.g) { slot.g.children.forEach((x) => x.geometry.dispose()); to.remove(slot.g); } const g = slot.g = new THREE.Group(), box = letters(font, text, [WIDE, DEEP], area); for (const l of box.items) { const m = mesh(glyph(font.glyphs[l.c][1], box.k, 'paper'), foil(), g); m.position.set(l.x + box.x, l.y + box.y, z); m.scale.z = thick * 0.6; } to.add(g); }
  }
  /** Сгиб: o = 0 закрыта, 1 раскрыта. */
  function fold() { if (!back) return;
    const th = o * FULL, phi = Math.PI / 2 - th, shut = 1 - o, lift = 0.06 + 0.42 * clamp(1 - o * 2.2), puff = mix(0.04, 1, ease(clamp((o - 0.12) / 0.75)));
    back.rotation.x = phi; back.position.y = lift + 0.05 * clamp(1 - o * 2.2); for (const s of swing) { s.g.rotation.x = phi; s.g.position.y = lift - 0.02; s.relief.scale.z = puff; s.g.visible = o > 0.004; }
    for (const s of straps) { s.position.y = lift + Math.sin(th) * 0.45; s.position.z = Math.cos(th) * 0.45; s.visible = o > 0.05; }
    const p = [[0.0, 3.0, 1.35], [0.0, 1.9, 3.1]]; inner.forEach((l, i) => { l.position.set(p[i][0], p[i][1] * Math.sin(th) + 0.3, p[i][2] + p[i][1] * Math.cos(th)); l.intensity = glow * [5, 3.4][i] * o; }); void shut;
  }

  /* ---------- свет и камера ---------- */
  let rect = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, buf = null, dpr = Math.min(devicePixelRatio || 1, 2), n = 0, alive = true, wake = null, raf = 0, last = 0, slow = 0, count = 0, lastPass = 0;
  const yaw = { v: 0, to: 0 }, tilt = { v: 0, to: 0 }, H2 = (i, b) => { let f = 1, x = 0; while (i) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; }; sky.shadow.autoUpdate = false;
  function lights(i) {
    const k = glow ? 0.3 : 1, dir = V(-0.62, 1.0, 0.85).normalize(), from = (l, v) => l.position.copy(v).multiplyScalar(18).add(aimAt.position);
    if (i < 0) { from(sun, dir); from(sky, V(0.3, 1.1, 0.7).normalize()); sun.intensity = 2.5 * k; sky.intensity = 0.62 * k; hemi.intensity = 1 * k; }
    else { const a = H2(i + 1, 2) * 6.283, q = Math.sqrt(H2(i + 1, 3)), b = H2(i + 1, 5) * 6.283, s = Math.sqrt(H2(i + 1, 7)) * 0.26; from(sun, dir.add(V(Math.cos(b) * s, Math.sin(b) * s, 0))); from(sky, V(Math.cos(a) * q, Math.sqrt(1 - q * q) + 0.4, Math.abs(Math.sin(a)) * q * 0.9 + 0.35).normalize()); sun.intensity = 2.5 * k; sky.intensity = 1.25 * k; hemi.intensity = 0.72 * k; }
    sky.shadow.needsUpdate = i >= 0 || lastPass !== -1 || o !== oGoal || drawn; lastPass = i; r.shadowMap.needsUpdate = true;
  }
  let drawn = false; const SEE = { shut: { pitch: 1.02, at: V(0, 0.2, DEEP / 2) }, open: { pitch: 0.36, at: V(0, 2.75, 2.7) } }, tmp = V(0, 0, 0);
  const CORNERS = { shut: [-1, 1].flatMap((s) => [V(s * WIDE / 2, 0.5, 0), V(s * WIDE / 2, 0, DEEP)]), open: [-1, 1].flatMap((s) => [V(s * WIDE / 2, DEEP, 0), V(s * WIDE / 2, 0, DEEP), V(s * WIDE / 2, 0, 0)]) };
  /** Расстояние, с которого открытка целиком помещается в рамку. */
  function reach(which, w, h, area) { const { pitch, at } = SEE[which], tan = Math.tan(cam.fov * Math.PI / 360), f = V(0, Math.sin(pitch), Math.cos(pitch)), up = V(0, Math.cos(pitch), -Math.sin(pitch)); let D = 1; for (const c of CORNERS[which]) { tmp.copy(c).sub(at); const z = tmp.dot(f), x = Math.abs(tmp.x) + 0.25, y = Math.abs(tmp.dot(up)) + 0.2; D = Math.max(D, z + x * h / (tan * area.w), z + y * h / (tan * area.h)); } return D; }
  function aim(w, h, area, jx = 0, jy = 0) {
    const k = ease(clamp(o * 1.5)), D = mix(reach('shut', w, h, area), reach('open', w, h, area), k), pitch = clamp(mix(SEE.shut.pitch, SEE.open.pitch, k) + tilt.v, 0.03, 1.35), at = tmp.copy(SEE.shut.at).lerp(SEE.open.at, k).clone(); cam.aspect = w / h; cam.near = Math.max(1, D - 14); cam.far = D + 60;
    cam.position.set(Math.sin(yaw.v) * Math.cos(pitch) * D, Math.sin(pitch) * D, Math.cos(yaw.v) * Math.cos(pitch) * D).add(at); cam.lookAt(at); cam.setViewOffset(w, h, w / 2 - (area.x + area.w / 2) + jx, h / 2 - (area.y + area.h / 2) + jy, w, h);
    out.uniforms.c.value.set((area.x + area.w / 2) / w, 1 - (area.y + area.h / 2) / h); out.uniforms.asp.value = w / h;
  }
  function pass(b, w, h, area, i) { lights(i); const j = i < 0 ? [0, 0] : [H2(i + 1, 2) - 0.5, H2(i + 1, 3) - 0.5]; aim(w, h, area, j[0] * w / b.w, j[1] * h / b.h); r.setRenderTarget(b.one); r.clear(); r.render(scene, cam); add.uniforms.t.value = b.one.texture; }
  const show = (b, target = null) => { out.uniforms.t.value = b.sum.texture; paint(out, target, true); }, go = () => { if (!raf && alive && st) raf = requestAnimationFrame(frame); }, redo = () => { n = 0; drawn = true; go(); };
  function frame(now) {
    raf = 0; if (!st || document.hidden || W < 2) return; const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016); last = now; let moving = false; const e = 1 - Math.exp(-dt * 7);
    for (const a of [yaw, tilt]) { const d = a.to - a.v; if (Math.abs(d) > 0.0012) { a.v += d * e; moving = true; } }
    if (o !== oGoal) { // бумага: упругое раскрытие с лёгким доводом
      moving = true; const f = (oGoal - o) * 15 - speed * 6.4; speed += f * dt; o += speed * dt; if (Math.abs(oGoal - o) < 0.0015 && Math.abs(speed) < 0.01) { o = oGoal; speed = 0; } if (o < 0) { o = 0; speed = 0; if (!oGoal) o = oGoal; } fold(); if (o === oGoal) { wake?.(); wake = null; } }
    if (!buf || buf.w !== Math.round(W * dpr) || buf.h !== Math.round(H * dpr)) { drop(buf); buf = buffers(Math.round(W * dpr), Math.round(H * dpr)); r.setPixelRatio(1); r.setSize(buf.w, buf.h, false); n = 0; }
    if (moving || n === 0) { pass(buf, W, H, rect, -1); drawn = false; add.uniforms.a.value = 1; paint(add, buf.sum, true); n = 1; if (moving && gap < 400) { slow += gap; if (++count === 12) { if (slow / 12 > 42 && dpr > 1) dpr = Math.max(1, dpr - 0.35); slow = count = 0; } } }
    else if (soft && n <= PASSES) { pass(buf, W, H, rect, n - 1); add.uniforms.a.value = 1 / Math.max(1, n < 7 ? n * 0.5 + 3 : n); paint(add, buf.sum, false); n++; }
    show(buf); if (moving || (soft && n <= PASSES)) go();
  }
  document.addEventListener('visibilitychange', go);
  const hold = () => { const was = [o, oGoal, yaw.v, tilt.v]; alive = false; return () => { r.setRenderTarget(null); alive = true; [o, oGoal, yaw.v, tilt.v] = was; if (buf) r.setSize(buf.w, buf.h, false); fold(); redo(); }; };

  return {
    set(next) { const k = [next.view, next.paper, next.light].join(); st = { ...next }; if (k !== key) { key = k; build(); } else write(); redo(); },
    setFrame(b) { const c = canvas.getBoundingClientRect(); if (!b.width || !b.height || !c.width) return; W = c.width; H = c.height; rect = { x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }; redo(); },
    turn(dx, dy) { yaw.to = clamp(yaw.to + dx, -0.75, 0.75); tilt.to = clamp(tilt.to + dy, -0.2, 0.75); go(); },
    straight() { yaw.to = tilt.to = 0; go(); },
    get opened() { return oGoal > 0.5; }, get fold() { return o; },
    /** Раскрыть или закрыть; обещание исполняется, когда бумага остановилась. */
    open(on = true) { oGoal = on ? 1 : 0; yaw.to = tilt.to = 0; if (calm) { o = oGoal; speed = 0; fold(); redo(); return Promise.resolve(); } if (o === oGoal) return Promise.resolve(); go(); return new Promise((ok) => { wake = ok; }); },
    jump(x) { o = oGoal = clamp(x); speed = 0; fold(); redo(); },
    /** Тянут за край: угол следует за пальцем. */
    pull(x) { o = clamp(x); oGoal = o; speed = 0; fold(); redo(); },
    /** Съёмка ролика w×h: закрытая открытка, раскрытие, мягкие тени. */
    film(w, h, area) {
      const free = hold(), b = buffers(w, h); r.setPixelRatio(1); r.setSize(w, h, false); let k = 0;
      return { next(t) { const x = clamp((t - 1.3) / 2.6), q = 1 - (1 - x) ** 3 * (1 - 0.0 * x), over = Math.sin(clamp((x - 0.5) / 0.5) * Math.PI) * 0.035; o = x <= 0 ? 0 : x >= 1 ? 1 : q + over; oGoal = 2; fold(); const y = clamp((t - 1.3) / 5); yaw.v = 0.34 * (1 - ease(y)); tilt.v = 0;
        if (t < 1.3 || y < 1 || !soft) { pass(b, w, h, area, -1); add.uniforms.a.value = 1; paint(add, b.sum, true); k = 1; } else if (k <= PASSES) { pass(b, w, h, area, k - 1); add.uniforms.a.value = 1 / Math.max(1, k < 7 ? k * 0.5 + 3 : k); paint(add, b.sum, false); k++; } show(b); return canvas; },
      done() { drop(b); free(); } };
    },
    /** Картинка нужного размера с мягкими тенями. */
    async snapshot(w, h, area, { passes = 36, fold: f = 1, turn = [0, 0] } = {}) {
      const free = hold(); let b = null, t8 = null; o = f; oGoal = f; yaw.v = turn[0]; tilt.v = turn[1]; fold();
      try { b = buffers(w, h); const lim = soft ? passes : 1; for (let i = 0; i < lim; i++) { pass(b, w, h, area, soft ? i : -1); add.uniforms.a.value = 1 / (i + 1); paint(add, b.sum, !i); if (i % 4 === 3) await new Promise((ok) => setTimeout(ok)); }
        t8 = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); show(b, t8); const a = new Uint8Array(w * h * 4); r.readRenderTargetPixels(t8, 0, 0, w, h, a); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(a.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); return c;
      } finally { drop(b); t8?.dispose(); free(); }
    },
    info: () => { let tris = 0, calls = 0; card.traverse((x) => { if (x.geometry) { calls++; tris += (x.geometry.index || x.geometry.attributes.position).count / 3 * (x.isInstancedMesh ? x.count : 1); } }); return { tris: Math.round(tris), calls, dpr, n, o }; },
  };
}
