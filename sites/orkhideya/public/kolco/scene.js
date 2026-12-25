// Сцена «Кольца в розах»: комната, крышка, украшение над коробочкой, искры на камне и лепестки. Кадры для картинки и видео рисует этот же холст.
import { THREE, makeStage, rng } from '../assets/blooms.js?v=4';
import { buildBox, SIZE, PETAL } from './box.js?v=1';
const { sin, cos, min, max, abs, PI, tan, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

export const LOOK = {
  evening: { sky: ['#5a2440', '#2a0f24'], low: '#170812', table: '#4a2430', bokeh: ['#ffb36b', '#ff8fb0', '#ffd9a0'], key: '#ffe6cc', shine: 1 },
  garden: { sky: ['#4f7a5c', '#1d3c30'], low: '#0d2119', table: '#6a4a30', bokeh: ['#ffe39a', '#c8eab0', '#ffc98a'], key: '#fff0d4', shine: 1 },
  night: { sky: ['#27386f', '#121a40'], low: '#090d24', table: '#26305c', bokeh: ['#ffd9a0', '#9fc0ff', '#ffffff'], key: '#f2ecff', shine: 1 },
  morning: { sky: ['#fbe9e4', '#eec9cd'], low: '#dba9b1', table: '#f1dfd6', bokeh: ['#ffffff', '#ffe3d2', '#ffd3e2'], key: '#fff4e6', shine: 0.55 },
};

export async function createScene(canvas, fonts, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 24, shadow: 2048, key: 1.9 }), { scene, camera, renderer } = stage, key = scene.children.find((x) => x.isDirectionalLight && x.castShadow), rim = scene.children.find((x) => x.isDirectionalLight && !x.castShadow);
  renderer.shadowMap.autoUpdate = false; key.position.set(-4, 9.5, 7.5); Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6 }); const small = min(innerWidth, innerHeight) < 600; let dpr = min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  const lamp = new THREE.PointLight('#ffe2b4', 0, 7, 1.6); scene.add(lamp);
  let box = null, st = {}, look = LOOK.evening, frame = null, yaw = 0.2, pitch = 0.36, vYaw = 0, drag = null, idle = 9, T = 0, open = 0, goal = 0, up = 0, upGoal = 0, turn = 0, rain = 0, frameCost = 16, raf = 0, last = 0, stale = 0, held = false;

  /* ---------- комната ---------- */
  const U = { uT: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uL: { value: 1 }, uS: { value: 1 }, uW: { value: 1 }, uK: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }, uShine: { value: 1 }, uGlow: { value: new THREE.Vector3(0.5, 0.5, 0) }, uYaw: { value: 0 }, uHor: { value: 0.35 } };
  const room = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 uA,uB,uC,uK[3],uGlow; uniform float uL,uS,uW,uT,uShine,uYaw,uHor; float h(float n){ return fract(sin(n*91.7)*43758.5); }
void main(){ float y=(v.y-uHor)/(1.-uHor); vec3 c=mix(uB,uA,smoothstep(0.,.75,y)); c=mix(uC,c,smoothstep(-.25,.22,y)); float dim=mix(.2,1.,uL); c*=dim;
 for(int i=0;i<30;i++){ float n=float(i),d=h(n+3.); vec2 p=vec2(fract(h(n)+uYaw*(.08+.1*d))*1.3-.15,uHor+.12+.9*h(n+50.)*(1.-uHor)); vec2 q=vec2((v.x-p.x)*uW,v.y-p.y); float r=mix(.012,.05,d*d)*(uW<1.?.75:1.),l=length(q),a=smoothstep(r,r*.86,l)*(.55+.45*smoothstep(r*.55,r,l)); float tw=.75+.25*sin(uT*(.5+h(n+9.))+n*4.); vec3 k=i%3==0?uK[0]:i%3==1?uK[1]:uK[2]; c+=k*a*tw*.17*uShine*mix(1.,.8,uL); }
 float g=length(vec2((v.x-uGlow.x)*uW,v.y-uGlow.y)); c+=vec3(1.,.52,.2)*uGlow.z*(exp(-g*g*9.)*.26+exp(-g*3.2)*.1)*mix(1.,.35,uL); vec2 e=v-.5; c*=1.-dot(e,e)*.55*uShine; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/200.; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })); room.renderOrder = -10; room.frustumCulled = false; scene.add(room);
  const cloth = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(4); c.width = c.height = 512; g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 512; i += 2) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.09})`; g.fillRect(i, 0, 2, 512); g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.09})`; g.fillRect(0, i, 512, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.anisotropy = 8; return t; })();
  const fade = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256; const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(0.3, '#fff'); r.addColorStop(0.62, '#777'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const tableM = new THREE.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 1.2, alphaMap: fade, transparent: true, roughness: 0.9, envMapIntensity: 0.5 }), table = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-PI / 2), tableM); table.position.y = -0.3; table.receiveShadow = true; table.renderOrder = -5; scene.add(table);

  /* ---------- коробочка ---------- */
  function set(n) {
    const same = box && ['jewel', 'metal', 'stone', 'cut', 'shape', 'velvet', 'tone', 'font', 'name'].every((k) => st[k] === n[k]); st = { ...n }; look = LOOK[st.scene]; U.uA.value.set(look.sky[0]); U.uB.value.set(look.sky[1]); U.uC.value.set(look.low); look.bokeh.forEach((c, i) => U.uK.value[i].set(c)); U.uShine.value = look.shine; tableM.color.set(look.table); key.color.set(look.key);
    if (!same) { if (box) { scene.remove(box); box.userData.dispose(); } box = buildBox(st, fonts, small); scene.add(box); PETAL[st.tone].forEach((c, i) => tint[i].set(c)); for (let i = 0; i < COUNT; i++) petals.setColorAt(i, tint[0].clone().lerp(tint[1], seed[i].c)); petals.instanceColor.needsUpdate = true; stars.forEach((s, i) => { const list = box.userData.jewel.userData.stones; s.userData.stone = list[i % list.length]; s.visible = i < 5; }); } pose(); place(); kick();
  }
  let frames = 0; function pose(easy) { if (!box) return; box.userData.pose({ open, up, turn }); if (!easy || frames++ % 3 === 0) renderer.shadowMap.needsUpdate = true; }
  /** Камера: коробочка с розами в рамке; когда крышка открыта, кадр выше, когда украшение взлетело — ближе к нему. */
  function place(W = canvas.clientWidth, H = canvas.clientHeight, f = frame) {
    if (!box || !W || !H) return; const a = f || { x: 0, y: 0, w: W, h: H }, o = ease(open), u = ease(up), topY = mix(SIZE.H + SIZE.lid + 0.1, 3.72, o), low = mix(0, 0.5, u), cy = (topY + low) / 2, cz = mix(0, -0.25, o), half = tan((camera.fov * PI) / 360), hy = half * (a.h / H), hx = half * (a.w / H), sn = sin(pitch), cs = cos(pitch), sy = sin(yaw), cy2 = cos(yaw), tall = a.w < a.h * 0.9, w = mix(tall ? 2.15 : 3, tall ? 1.85 : 2.5, u); let need = 4;
    for (const [x, y, z] of [[-w, 0, 1.6], [w, 0, 1.6], [-w, 0.3, 0], [w, 0.3, 0], [-w * 0.7, low, 2.5], [w * 0.7, low, 2.5], [-1.3, topY, mix(0, -1.5, o)], [1.3, topY, mix(0, -1.5, o)]]) { const zz = z - cz, X = x * cy2 - zz * sy, Z = x * sy + zz * cy2, q = y - cy, near = q * sn + Z * cs; need = max(need, abs(q * cs - Z * sn) / hy + near, abs(X) / hx + near); }
    camera.aspect = W / H; camera.position.set(sy * cs * need, cy + sn * need, cz + cy2 * cs * need); camera.lookAt(0, cy, cz); camera.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); camera.updateMatrixWorld();
    const p = new THREE.Vector3(0, 1.8, 0).project(camera); U.uW.value = W / H; U.uGlow.value.x = p.x / 2 + 0.5; U.uGlow.value.y = p.y / 2 + 0.5; const h = new THREE.Vector3(-sy * 11, -0.3, -cy2 * 11).project(camera); U.uHor.value = clamp(h.y / 2 + 0.5, 0.1, 0.8); U.uYaw.value = yaw;
  }

  /* ---------- искры на камнях ---------- */
  const starT = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256; g.translate(128, 128); for (const [k, len, w] of [[0, 122, 5], [1, 122, 5], [0.5, 54, 3], [1.5, 54, 3]]) { g.save(); g.rotate(k * PI / 2); const q = g.createLinearGradient(-len, 0, len, 0); q.addColorStop(0, '#fff0'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.beginPath(); g.moveTo(-len, 0); g.lineTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.fill(); g.restore(); } const r = g.createRadialGradient(0, 0, 0, 0, 0, 40); r.addColorStop(0, '#ffff'); r.addColorStop(0.3, '#fff8'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(-60, -60, 120, 120); return new THREE.CanvasTexture(c); })();
  const stars = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 })); s.renderOrder = 20; scene.add(s); return s; }), P3 = new THREE.Vector3(), SPOTS = [[0.55, 0.2, 0.55], [-0.6, 0.15, 0.35], [0.1, 0.34, 0.2], [0.85, 0.02, 0.1], [-0.3, 0.3, 0.6]];
  function twinkle() { stars.forEach((s, i) => { const m = s.userData.stone; if (!m) return; const cyc = max(0, T) * (0.36 + i * 0.05) + i * 0.37, n = Math.floor(cyc), f = cyc - n, a = sin(clamp(f * 2.2) * PI) ** 2, q = SPOTS[(n * 3 + i) % 5]; P3.set(...q); m.localToWorld(P3); s.position.copy(P3).addScaledVector(camera.position.clone().sub(P3).normalize(), 0.12); const k = m.getWorldScale(new THREE.Vector3()).x; s.scale.setScalar(k * (2.2 + 1.3 * ((n * 7 + i) % 3)) * (0.5 + 0.5 * a)); s.material.opacity = a * 0.95 * ease(open * 1.6 - 0.6); s.material.rotation = 0.2 + n; }); }

  /* ---------- лепестки: часть лежит на столе, остальные падают после «Да» ---------- */
  const COUNT = 170, LIE = 46, tint = [new THREE.Color(), new THREE.Color()], RR = rng(77), O = new THREE.Object3D(), petalG = (() => { const p = [], idx = [], n = 7; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = j / n, w = 0.17 * (v < 0.6 ? 0.35 + 0.65 * sin((v / 0.6) * PI / 2) : Math.sqrt(max(0, 1 - ((v - 0.6) / 0.42) ** 2))), y = (v - 0.5) * 0.34; p.push(u * w, 0.05 * u * u + 0.1 * (v - 0.45) ** 2 - 0.02, y); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const petals = new THREE.InstancedMesh(petalG, new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.62, sheen: 0.12, sheenColor: new THREE.Color('#fff'), envMapIntensity: 0.45 }), COUNT); petals.frustumCulled = false; petals.castShadow = petals.receiveShadow = true; scene.add(petals);
  const seed = Array.from({ length: COUNT }, (_, i) => { const a = RR() * (PI * 2), r = i < LIE ? 2.5 + RR() * 2.2 : Math.sqrt(RR()) * 4.4; return { x: cos(a) * r, z: sin(a) * r + (i < LIE ? 0.5 : 0), a: RR() * 6, b: RR() * 6, c: RR(), v: 0.75 + RR() * 0.5, d: RR() * 5.5, s: 0.8 + RR() * 0.5, lie: (RR() - 0.5) * 0.4 }; });
  function fall() { seed.forEach((q, i) => { O.scale.setScalar(q.s); if (i < LIE) { O.position.set(q.x, -0.24, q.z); O.rotation.set(q.lie, q.a, q.lie * 1.4); } else { const t = rain - q.d, y = 6.6 - max(0, t) * q.v, land = y < -0.23, air = land ? (6.83) / q.v : max(0, t); if (rain <= 0 || t < 0) O.scale.setScalar(0); O.position.set(q.x + sin(air * 1.3 + q.a) * 0.45, max(-0.23, y), q.z + cos(air * 1.1 + q.b) * 0.35); const inside = Math.hypot(q.x, q.z) < 2.4; if (land && inside) O.scale.setScalar(0); O.rotation.set(land ? q.lie : q.a + air * 1.7, q.b + air * 0.9, land ? q.lie : sin(air * 2 + q.b) * 1.2); } O.updateMatrix(); petals.setMatrixAt(i, O.matrix); }); petals.instanceMatrix.needsUpdate = true; }

  /* ---------- ход времени ---------- */
  function step(dt) {
    T += dt; idle += dt; const was = open + up; open = goal > open ? min(goal, open + dt / 1.7) : max(goal, open - dt / 1.1); up = upGoal > up ? min(upGoal, up + dt / 2.1) : max(upGoal, up - dt / 1.1); if (up > 0) turn += dt * 0.75; else turn = 0; if (rain > 0) rain += dt;
    if (!drag) { yaw += vYaw * dt; vYaw *= exp(-dt * 2.4); if (idle > 3 && !calm) { yaw += (0.16 + sin(T * 0.22) * 0.26 - yaw) * (1 - exp(-dt * 0.5)); pitch += (0.36 - pitch) * (1 - exp(-dt * 0.35)); } }
    const o = ease(open * 1.3 - 0.3); lamp.intensity = o * 1.5; lamp.position.set(0, SIZE.H + 1.5, 0.1); key.intensity = mix(1.75, 1.6, o); rim.intensity = 0.8; U.uT.value = T % 1000; U.uL.value = mix(0.75, 0.55, o * look.shine); U.uGlow.value.z = o * 0.7 * look.shine; box.userData.jewel.userData.stones.forEach((m) => { m.userData.u.uLight.value = mix(0.7, 1.12, o); m.userData.u.uT.value = T; });
    if (was !== open + up || up > 0 || rain > 0 || stale++ > 30) { stale = 0; pose(small && !held); } fall(); twinkle();
  }
  const draw = () => renderer.render(scene, camera), busy = () => abs(open - goal) + abs(up - upGoal) > 0.001 || up > 0 || (rain > 0 && rain < 16);
  let shown = true; function tick(now) { raf = 0; if (held || document.hidden || !shown || !box) return; const dt = min(0.12, (now - last) / 1000 || 0.016); frameCost += (now - last - frameCost) * 0.04; last = now; if (frameCost > 34 && dpr > 1 && frameCost < 200) { dpr = max(1, dpr * 0.85); frameCost = 20; renderer.setPixelRatio(dpr); size(); } step(dt); place(); draw(); if (!calm || busy() || drag) kick(); }
  function kick() { if (!raf && !held) { if (calm && !busy()) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function size() { if (held) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); place(); kick(); }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); }); new IntersectionObserver((l) => { shown = l.at(-1).isIntersecting; if (shown) { last = performance.now(); kick(); } }).observe(canvas); // вне экрана не рисуем

  /* ---------- пальцы: крутить; короткое нажатие отдаём странице ---------- */
  let ontap = null; canvas.addEventListener('pointerdown', (e) => { if (!box) return; drag = { x: e.clientX, y: e.clientY, far: 0 }; idle = 0; vYaw = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += abs(dx) + abs(dy); idle = 0; vYaw = dx * 0.25; yaw += dx * 0.0065; pitch = clamp(pitch + dy * 0.004, 0.05, 1.2); kick(); });
  canvas.addEventListener('pointerup', () => { if (drag && drag.far < 8) ontap?.(); drag = null; kick(); }); canvas.addEventListener('pointercancel', () => { drag = null; });

  /* ---------- снимок и видео ---------- */
  function hold(w, h) { held = true; const keep = [yaw, pitch, open, goal, up, upGoal, turn, rain, T, vYaw]; renderer.setPixelRatio(1); renderer.setSize(w, h, false); return () => { [yaw, pitch, open, goal, up, upGoal, turn, rain, T, vYaw] = keep; held = false; renderer.setPixelRatio(dpr); last = performance.now(); pose(); size(); }; }
  const shot = (w, h, area) => { place(w, h, area); twinkle(); draw(); };
  return {
    set, setFrame(r) { const b = canvas.getBoundingClientRect(); frame = r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; place(); kick(); }, ontap(f) { ontap = f; },
    /** Крышка: 0 — закрыта, 1 — открыта. */
    lid(x, now) { goal = x; if (now) { open = x; pose(); place(); } kick(); },
    get isOpen() { return goal > 0.5; },
    /** Украшение взлетает, сыплются лепестки; false — всё на место. */
    joy(on, now) { upGoal = on ? 1 : 0; rain = on ? 0.001 : 0; if (now) { up = upGoal; pose(); } kick(); },
    snapshot(w, h, area, o = {}) { const back = hold(w, h); open = goal = o.open ?? 1; up = upGoal = o.up ?? 0; rain = o.rain ?? 0; T = o.t ?? 1.35; vYaw = 0; step(0.00001); turn = o.turn ?? 0; pose(); yaw = o.yaw ?? 0.24; pitch = o.pitch ?? 0.36; shot(w, h, area); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); back(); return c; },
    /** Видео: крышка открывается, кольцо поднимается, падают лепестки. */
    film(w, h, area) { const back = hold(w, h); let t0 = 0; open = goal = up = upGoal = turn = rain = T = vYaw = 0; pose(); return { next(t) { let d = max(0, t - t0); t0 = t; while (d > 0) { const s = min(d, 0.033); d -= s; if (T > 1) goal = 1; if (T > 6.4 && !upGoal) { upGoal = 1; rain = 0.001; } step(s); yaw = mix(0.62, -0.1, ease(T / 13)); pitch = mix(0.3, 0.4, ease(T / 9)); } shot(w, h, area); return renderer.domElement; }, done: back }; },
    info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, dpr, cost: frameCost, open, up }),
  };
}
