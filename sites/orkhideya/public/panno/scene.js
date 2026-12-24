// Панно в 3D. Пока его поворачивают, рисуем один кадр с резкими тенями; как только замерло, копим кадры со светом из разных точек, и тени становятся мягкими.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LOOKS, COLORS, shop, tint, parts, glyph } from './craft.js?v=5';
import { FORMATS, RADIUS, formatOf, letters, compose, clean, areaOf } from './layout.js?v=3';
import { TEMPLATES, LIMIT, RANGE } from './codec.js?v=3';

const PASSES = 40, LIGHT = { paper: { key: [-0.55, 0.75, 0.95], sun: 2.7, sky: 1.25 }, lush: { key: [-0.5, 0.8, 1], sun: 3.3, sky: 1.3 } };
export { LOOKS, COLORS, tint };
export async function createScene(canvas, fonts, { calm = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }), coarse = matchMedia('(pointer:coarse)').matches;
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false;
  const soft = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'), type = soft ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  const scene = new THREE.Scene(), panel = new THREE.Group(), cam = new THREE.PerspectiveCamera(20, 1, 1, 120), hemi = new THREE.HemisphereLight('#eef2ff', '#b9a98f', 1); scene.add(panel, hemi);
  const lamp = (color) => { const l = new THREE.DirectionalLight(color, 1); l.castShadow = true; l.shadow.mapSize.setScalar(coarse ? 1536 : 2048); Object.assign(l.shadow.camera, { near: 0.1, far: 40 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.014; scene.add(l); return l; }, sun = lamp('#fff4e6'), sky = lamp('#e8efff');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 60)); ground.position.z = -0.32; ground.receiveShadow = true; scene.add(ground);

  /* накопление кадров */
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; uniform float a; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,a); }', transparent: true, depthTest: false, depthWrite: false });
  const out = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, vig: { value: 0 }, c: { value: new THREE.Vector2(0.5, 0.5) }, asp: { value: 1 } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform float vig,asp; uniform vec2 c; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 x=texture2D(t,v).rgb; vec2 d=(v-c)*vec2(asp,1.)/max(asp,1.); x*=1.-vig*smoothstep(.25,.95,length(d)*1.35);
 x=mix(x,.72+.28*(1.-exp(-(x-.72)/.28)),step(.72,x)); x=mix(x*12.92,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x)); gl_FragColor=vec4(x+(h(gl_FragCoord.xy)-.5)/255.,1.); }` });
  const paint = (m, target, clear) => { quad.material = m; r.setRenderTarget(target); if (clear) r.clear(); r.render(quad, flat); };
  const buffers = (w, h) => ({ w, h, one: new THREE.WebGLRenderTarget(w, h, { type, samples: 4 }), sum: new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false }) }), drop = (b) => { b?.one.dispose(); b?.sum.dispose(); };

  /* содержимое */
  let st = null, format = '', box = null, mats = null, matKey = '', bodies = [], rect = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, buf = null, dpr = Math.min(devicePixelRatio || 1, coarse ? 2 : 2), n = 0, t0 = -1, alive = true, wake = null;
  const yaw = { v: 0, to: 0 }, tilt = { v: 0, to: 0 }; let hidden = false;
  function look() { if (st.style !== matKey) { mats?.sweep(true); matKey = st.style; mats = shop(st.style, env); glyphs.forEach((g) => g.dispose()); glyphs.clear(); }
    const L = LOOKS[st.theme]; ground.visible = st.style === 'paper'; ground.material = mats.ground(st.theme); scene.background = new THREE.Color(L.bg); out.uniforms.vig.value = st.style === 'paper' ? (L.light ? 0.28 : 0.45) : 0; }
  const glyphs = new Map(), tpl = () => TEMPLATES[st.tpl || 0], wanted = () => st.own?.format || formatOf(rect.w / rect.h);
  function fit(f) {
    format = f; const font = fonts[st.font], name = clean(font, st.name), size = FORMATS[f], own = st.own; if (!own) { box = letters(font, name, size, areaOf(tpl().form, f)); return; }
    box = letters(font, name, size); const q = own.size / 100; box.k *= q; box.w *= q; box.h *= q; for (const l of box.items) { l.x *= q; l.y *= q; } box.x = own.tx; box.y = own.ty;
  }
  /** Предметы панно: свои или из шаблона, у каждого известен цвет. */
  function things() {
    if (st.own) return st.own.items.map((o) => ({ kind: o.k, c: o.c, x: o.x, y: o.y, z: low(o.z), s: o.s, rot: o.r, flip: o.flip, at: Math.hypot(o.x / FORMATS[format][0], o.y / FORMATS[format][1]) }));
    const T = tpl(); return compose(st.style, st.seed, format, box, T.form, T.mix).map((o) => (T.swap?.[o.kind] ? { ...o, kind: T.swap[o.kind], s: o.s * ({ leaf: 0.72, ladybird: 2.6 }[o.kind] || 1) } : o)).map((o) => ({ ...o, c: T.theme === st.theme && T.map?.[o.kind === 'bud' ? 'spike' : o.kind] || tint(st.theme, o.kind, o.n) }));
  }
  /** В «Бумаге» сзади стена: ниже неё предмет не виден. */
  const low = (z) => (st.style === 'paper' ? Math.max(-0.2, z) : z), lean = () => (st.style === 'lush' ? 0.6 : 0.2);
  function build(f = wanted()) {
    look(); fit(f); panel.clear(); bodies = [];
    const put = (g, at, x, y, z, s, rx = 0, ry = 0, rz = 0) => { g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.userData = { at, s, rz, z }; g.scale.copy(s); panel.add(g); bodies.push(g); return g; };
    const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; }, lush = st.style === 'lush', ink = mats.ink(st.theme, st.own?.ink), K = Math.round(box.k * 1e6), [FW, FH] = FORMATS[format], tilt = lean();
    if (glyphs.size > 60) { glyphs.forEach((g) => g.dispose()); glyphs.clear(); }
    for (const l of box.items) { const id = st.font + l.c + K; if (!glyphs.has(id)) glyphs.set(id, glyph(fonts[st.font].glyphs[l.c][1], box.k, st.style)); const g = new THREE.Group(); g.add(mesh(glyphs.get(id), ink)); put(g, (l.x / box.w + 0.5) * 0.35, l.x + box.x, l.y + box.y, lush ? 0.42 : 0.14, new THREE.Vector3(1, 1, 1)).own = true; }
    for (const o of things()) { const g = new THREE.Group(), t = RADIUS[o.kind] ? tilt : 0; for (const p of parts(o.kind)) g.add(mesh(p.geo, mats.slot(p.slot, o.kind, o.c, st.theme))); put(g, 0.3 + o.at * 1.5 + (['butterfly', 'ladybird', 'dragonfly'].includes(o.kind) ? 0.5 : 0), o.x, o.y, o.z, new THREE.Vector3(o.flip ? -o.s : o.s, o.s, o.s), -o.y / FH * t, o.x / FW * t, o.rot); }
    mats.sweep(false);
    lastPass = 0; const reach = Math.max(...FORMATS[format]) / 2 + 1.2; for (const l of [sun, sky]) { Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach }); l.shadow.camera.updateProjectionMatrix(); }
    if (hidden || grown() < 1) grow(); redo();
  }
  /** Точка экрана → точка на высоте z над стеной. */
  const ray = new THREE.Raycaster(), wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), spot = new THREE.Vector3();
  function ground2(px, py, z = 0) { aim(W, H, rect); cam.updateMatrixWorld(); const c = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((px - c.left) / W * 2 - 1, 1 - (py - c.top) / H * 2), cam); wall.constant = -z; return ray.ray.intersectPlane(wall, spot) ? { x: spot.x, y: spot.y } : null; }
  function toScreen(x, y, z) { aim(W, H, rect); cam.updateMatrixWorld(); const c = canvas.getBoundingClientRect(); spot.set(x, y, z).project(cam); return { x: c.left + (spot.x + 1) / 2 * W, y: c.top + (1 - spot.y) / 2 * H }; }
  /** Середина и радиус предмета: у листьев и веток точка опоры на краю. */
  const LONG = { leaf: [0.75, 0.6], blade: [1.1, 0.95], blade2: [1.1, 0.95], sprig: [1.1, 0.95], spike: [0.9, 0.85], bud: [0.95, 0.85], eucalyptus: [1.05, 0.95], berries: [0.95, 0.85], tulip: [1.1, 1.05], calla: [1.15, 1.1], fern: [1.1, 1.0], olive: [1.1, 1.0], monstera: [1.0, 0.95], ginkgo: [1.1, 1.0] }, SMALL = { dragonfly: 1.0, bow: 1.0, butterfly: 0.75, ladybird: 1.4, heart: 0.75, pearls: 0.5 };
  const middle = (o) => { const l = LONG[o.k]; return l ? { x: o.x - Math.sin(o.r) * l[0] * o.s, y: o.y + Math.cos(o.r) * l[0] * o.s, r: l[1] * o.s } : { x: o.x, y: o.y, r: (RADIUS[o.k] || SMALL[o.k] || 1) * o.s }; };

  /** Сборка: сначала буквы, потом цветы от имени к краям. */
  const SPAN = 2.6, grown = () => (t0 < 0 ? 1 : Math.min(1, (performance.now() - t0) / 1000 / SPAN)), back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
  function grow() { const t = hidden ? -1 : t0 < 0 ? 99 : (performance.now() - t0) / 1000; for (const b of bodies) { const u = b.userData, x = Math.min(1, Math.max(0, (t - u.at) / 0.95)), e = back(x); b.visible = x > 0; b.scale.copy(u.s).multiplyScalar(Math.max(0.001, e)); b.rotation.z = u.rz + (1 - x) ** 2 * (b.own ? 0 : 0.9); b.position.z = u.z + (1 - x) ** 2 * 1.4; } }

  /* свет и камера */
  sky.shadow.autoUpdate = false; let lastPass = 0; const key = new THREE.Vector3(), H2 = (i, b) => { let f = 1, x = 0; while (i) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };
  function lights(i) {
    const L = LIGHT[st.style], pale = LOOKS[st.theme].light ? 0.86 : 1; key.set(...L.key).normalize(); key.x += yaw.v * 0.9; key.y -= tilt.v * 0.9;
    if (i < 0) { sun.position.copy(key).multiplyScalar(16); sky.position.set(0.35, 0.25, 1).normalize().multiplyScalar(16); sun.intensity = L.sun * pale; sky.intensity = L.sky * 0.45 * pale; hemi.intensity = L.sky * 0.42 * pale; }
    else { const a = H2(i + 1, 2) * 6.283, q = Math.sqrt(H2(i + 1, 3)), b = H2(i + 1, 5) * 6.283, s = Math.sqrt(H2(i + 1, 7)) * 0.32; sun.position.copy(key).add(new THREE.Vector3(Math.cos(b) * s, Math.sin(b) * s, 0)).multiplyScalar(16); sky.position.set(Math.cos(a) * q, Math.sin(a) * q, Math.sqrt(1 - q * q) + 0.12).normalize().multiplyScalar(16); sun.intensity = L.sun * pale; sky.intensity = L.sky * pale; hemi.intensity = L.sky * (st.style === 'paper' ? 0.3 : 0.16) * pale; }
    // второй свет в движении стоит на месте: его тени пересчитываем, только когда растут цветы или сменился режим
    sky.shadow.needsUpdate = i >= 0 || lastPass !== -1 || t0 >= 0; lastPass = i; r.shadowMap.needsUpdate = true;
  }
  function aim(w, h, area, jx = 0, jy = 0) {
    const [fw, fh] = FORMATS[format].map((x) => x + 0.6), px = Math.min(area.w / fw, area.h / fh), D = h / px / 2 / Math.tan(cam.fov * Math.PI / 360); cam.aspect = w / h; cam.far = D + 60;
    cam.position.set(Math.sin(yaw.v) * Math.cos(tilt.v) * D, Math.sin(tilt.v) * D, Math.cos(yaw.v) * Math.cos(tilt.v) * D); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, w / 2 - (area.x + area.w / 2) + jx, h / 2 - (area.y + area.h / 2) + jy, w, h);
    out.uniforms.c.value.set((area.x + area.w / 2) / w, 1 - (area.y + area.h / 2) / h); out.uniforms.asp.value = w / h;
  }
  /** Один проход: i < 0 — живой кадр, иначе очередной кадр накопления. */
  function pass(b, w, h, area, i) { lights(i); const j = i < 0 ? [0, 0] : [H2(i + 1, 2) - 0.5, H2(i + 1, 3) - 0.5]; aim(w, h, area, j[0] * w / b.w, j[1] * h / b.h); r.setRenderTarget(b.one); r.clear(); r.render(scene, cam); add.uniforms.t.value = b.one.texture; }
  const show = (b, target = null) => { out.uniforms.t.value = b.sum.texture; paint(out, target, true); };
  const redo = () => { n = 0; go(); };

  let raf = 0, last = 0, slow = 0, count = 0; const go = () => { if (!raf && alive && st) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0; if (!st || document.hidden || W < 2) return; const dt = Math.min(0.1, (now - last) / 1000 || 0.016), gap = now - last; last = now;
    const e = 1 - Math.exp(-dt * 7); let moving = false; for (const a of [yaw, tilt]) { const d = a.to - a.v; if (Math.abs(d) > 0.0012) { a.v += d * e; moving = true; } }
    const growing = t0 >= 0; if (growing) { grow(); if (performance.now() - t0 > SPAN * 1000) { t0 = -1; grow(); wake?.(); wake = null; } }
    if (!buf || buf.w !== Math.round(W * dpr) || buf.h !== Math.round(H * dpr)) { drop(buf); buf = buffers(Math.round(W * dpr), Math.round(H * dpr)); r.setPixelRatio(1); r.setSize(buf.w, buf.h, false); n = 0; }
    if (moving || growing || n === 0) { n = 0; pass(buf, W, H, rect, -1); add.uniforms.a.value = 1; paint(add, buf.sum, true); n = 1;
      // медленный телефон: картинка в движении становится чуть мягче, чистовая остаётся подробной за счёт накопления
      if ((moving || growing) && gap < 400) { slow += gap; if (++count === 12) { if (slow / 12 > 42 && dpr > 1) dpr = Math.max(1, dpr - 0.35); slow = count = 0; } } }
    else if (soft && n <= PASSES && !hidden) { pass(buf, W, H, rect, n - 1); add.uniforms.a.value = 1 / Math.max(1, n < 7 ? n * 0.5 + 3 : n - 0.0); paint(add, buf.sum, false); n++; }
    show(buf); if (moving || growing || (soft && n <= PASSES && !hidden)) go();
  }
  document.addEventListener('visibilitychange', go);

  return {
    set(next, f) { const same = st && !st.own && !next.own && ['name', 'font', 'style', 'theme', 'seed', 'tpl'].every((k) => st[k] === next[k]); st = { ...next }; if (!same || f) build(f); },
    setFrame(b) { const c = canvas.getBoundingClientRect(); if (!b.width || !b.height || !c.width) return; W = c.width; H = c.height; rect = { x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }; if (st && wanted() !== format) build(); else redo(); },
    turn(x, y) { yaw.to = Math.max(-1, Math.min(1, x)) * 0.36; tilt.to = Math.max(-1, Math.min(1, y)) * 0.24; go(); },
    /** Нынешнее панно как список предметов, чтобы его можно было менять руками. */
    unpack() {
      const base = letters(fonts[st.font], clean(fonts[st.font], st.name), FORMATS[format]), l = things().sort((p, q) => !!p.back - !!q.back).slice(0, LIMIT.items - 20);
      return { format, tx: box.x, ty: box.y, size: Math.max(RANGE.size[0], Math.min(RANGE.size[1], Math.round(box.k / base.k * 100))), ink: 'auto', items: l.map((o) => ({ k: o.kind, c: o.c, x: o.x, y: o.y, s: o.s, r: o.rot, z: o.z, flip: !!o.flip })) };
    },
    /** Что под точкой экрана: номер предмета, 'text' или null. */
    pick(px, py) {
      if (!st?.own) return null; const g = ground2(px, py, 0.4); if (!g) return null; let top = null; const slack = 14 / this.scale;
      st.own.items.forEach((o, i) => { const m = middle(o), long = LONG[o.k], d = Math.hypot(g.x - m.x, g.y - m.y); let hit = d < Math.max(m.r * 0.86, slack); if (long) { const u = -(g.x - m.x) * Math.sin(o.r) + (g.y - m.y) * Math.cos(o.r), v = (g.x - m.x) * Math.cos(o.r) + (g.y - m.y) * Math.sin(o.r); hit = Math.abs(u) < m.r && Math.abs(v) < Math.max(0.32 * o.s, slack); } if (hit && (!top || o.z > top.z)) top = { i, z: o.z }; });
      const text = Math.abs(g.x - box.x) < box.w / 2 + 0.1 && Math.abs(g.y - box.y) < box.h / 2 + 0.05; return text && (!top || top.z < (st.style === 'lush' ? 0.42 : 0.14)) ? 'text' : top ? top.i : null;
    },
    /** Предмет или имя сдвинули, повернули или изменили в размере: без полной сборки. */
    nudge(what) {
      const k = box.items.length, own = st.own; if (what === 'text') { box.x = own.tx; box.y = own.ty; box.items.forEach((l, i) => bodies[i].position.set(l.x + box.x, l.y + box.y, bodies[i].userData.z)); redo(); return; }
      const o = own.items[what], g = bodies[k + what]; if (!g) return; const [FW, FH] = FORMATS[format], t = RADIUS[o.k] ? lean() : 0; g.position.set(o.x, o.y, low(o.z)); g.rotation.set(-o.y / FH * t, o.x / FW * t, o.r); g.scale.set(o.flip ? -o.s : o.s, o.s, o.s); Object.assign(g.userData, { rz: o.r, z: low(o.z) }); g.userData.s.copy(g.scale); redo();
    },
    point: (px, py) => ground2(px, py, 0.4),
    /** Где на экране рамка вокруг предмета или имени. */
    frame(what) { const q = this.scale; if (what === 'text') { const c = toScreen(box.x, box.y, 0.3); return { ...c, w: box.w * q + 26, h: box.h * q + 22, r: 0 }; } const o = st.own.items[what], m = middle(o), c = toScreen(m.x, m.y, 0.4); return { ...c, w: m.r * 2 * q + 12, h: m.r * 2 * q + 12, r: o.r }; },
    middle, get size() { return FORMATS[format]; }, get scale() { const [fw, fh] = FORMATS[format].map((x) => x + 0.6); return Math.min(rect.w / fw, rect.h / fh); },
    get angle() { return [yaw.to / 0.36, tilt.to / 0.24]; },
    hide() { hidden = true; t0 = -1; grow(); redo(); },
    /** Собрать на глазах. */
    play() { hidden = false; if (calm) { t0 = -1; grow(); redo(); return Promise.resolve(); } t0 = performance.now(); grow(); redo(); return new Promise((ok) => { wake = ok; }); },
    still() { hidden = false; t0 = -1; grow(); wake?.(); wake = null; redo(); },
    get ready() { return !!st && n > (soft ? PASSES : 0); },
    /** Съёмка ролика w×h: панно собирается, потом тени становятся мягкими. next(секунда) рисует кадр, done() возвращает всё на место. */
    film(w, h, area, f) {
      if (st.own) f = st.own.format; const was = [format, yaw.v, tilt.v, hidden, t0]; alive = false; hidden = true; t0 = -1; build(f); grow(); const b = buffers(w, h); r.setPixelRatio(1); r.setSize(w, h, false); let k = 0;
      return { next(t) {
        const e = t - 0.4, turn = Math.min(1, Math.max(0, e) / (SPAN + 1.6)), q = 1 - (1 - turn) ** 3; hidden = e < 0; t0 = e >= 0 && e < SPAN ? performance.now() - e * 1000 : -1; if (e < SPAN + 0.3) grow(); yaw.v = 0.3 * (1 - q); tilt.v = -0.1 * (1 - q);
        if (turn < 1 || !soft) { pass(b, w, h, area, -1); add.uniforms.a.value = 1; paint(add, b.sum, true); k = 1; } else if (k <= PASSES) { pass(b, w, h, area, k - 1); add.uniforms.a.value = 1 / Math.max(1, k < 7 ? k * 0.5 + 3 : k); paint(add, b.sum, false); k++; }
        show(b); return canvas; },
      done() { drop(b); r.setRenderTarget(null); alive = true; [, yaw.v, tilt.v, hidden, t0] = was; if (buf) r.setSize(buf.w, buf.h, false); build(was[0]); grow(); redo(); } };
    },
    /** Картинка нужного размера с мягкими тенями; панно в области area. */
    async snapshot(w, h, area, f, passes = 36) { if (st.own) f = st.own.format;
      const was = [format, yaw.v, tilt.v, hidden, t0]; alive = false; hidden = false; t0 = -1; yaw.v = tilt.v = 0; let b = null, t8 = null;
      try {
        build(f); grow(); b = buffers(w, h); const lim = soft ? passes : 1;
        for (let i = 0; i < lim; i++) { pass(b, w, h, area, soft ? i : -1); add.uniforms.a.value = 1 / (i + 1); paint(add, b.sum, !i); if (i % 4 === 3) await new Promise((ok) => setTimeout(ok)); }
        t8 = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); show(b, t8); const a = new Uint8Array(w * h * 4); r.readRenderTargetPixels(t8, 0, 0, w, h, a);
        const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(a.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); return c;
      } finally { drop(b); t8?.dispose(); r.setRenderTarget(null); alive = true; [, yaw.v, tilt.v, hidden, t0] = was; build(was[0]); grow(); redo(); }
    },
    info: () => { let tris = 0, calls = 0; panel.traverse((o) => { if (o.geometry) { calls++; tris += (o.geometry.index || o.geometry.attributes.position).count / 3; } }); return { tris, calls, dpr, n, format }; },
  };
}
