// Сцена шкатулки: стол, комната, завод пружины, ход мелодии, крышка и платформа. Кадры для картинки и видео рисует этот же холст.
import { THREE, makeStage, rng } from '../assets/blooms.js?v=4';
import { buildCase, SIZE } from './case.js?v=1';
const { sin, cos, min, max, abs, PI, tan, hypot, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (x) => x * x * (3 - 2 * x);

export const LOOK = {
  evening: { sky: ['#5a2440', '#2a0f24'], low: '#170812', table: '#4a2430', bokeh: ['#ffb36b', '#ff8fb0', '#ffd9a0'], key: '#ffe6cc', shine: 1 },
  garden: { sky: ['#4f7a5c', '#1d3c30'], low: '#0d2119', table: '#6a4a30', bokeh: ['#ffe39a', '#c8eab0', '#ffc98a'], key: '#fff0d4', shine: 1 },
  night: { sky: ['#27386f', '#121a40'], low: '#090d24', table: '#26305c', bokeh: ['#ffd9a0', '#9fc0ff', '#ffffff'], key: '#f2ecff', shine: 1 },
  morning: { sky: ['#fbe9e4', '#eec9cd'], low: '#dba9b1', table: '#f1dfd6', bokeh: ['#ffffff', '#ffe3d2', '#ffd3e2'], key: '#fff4e6', shine: 0.55 },
};
/** Сколько секунд играет полный завод. */
export const SPRING = 60;

export async function createScene(canvas, fonts, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 24, shadow: 2048, key: 1.9 }), { scene, camera, renderer } = stage, key = scene.children.find((x) => x.isDirectionalLight && x.castShadow), rim = scene.children.find((x) => x.isDirectionalLight && !x.castShadow);
  renderer.shadowMap.autoUpdate = false; key.position.set(-4.5, 9.5, 8.5); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6.4, bottom: -5.6 }); const small = min(innerWidth, innerHeight) < 600; let dpr = min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  const lamp = new THREE.PointLight('#ffc27a', 0, 9, 1.5), spot = new THREE.PointLight('#fff0da', 0, 9, 1.4); lamp.position.set(0, 2.1, 1.5); spot.position.set(-1.6, 4.6, 3.4); scene.add(lamp, spot);
  let box = null, st = {}, look = LOOK.evening, frame = null, yaw = 0.16, pitch = 0.37, vYaw = 0, drag = null, idle = 9, T = 0, open = 0, goal = 0, energy = 0, wound = 0, windTo = 0, turn = 0, pos = 0, next = 0, frameCost = 16, onnote = null, onclick = null, onend = null, raf = 0, last = 0, clicks = 0, stale = 0;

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

  /* ---------- шкатулка ---------- */
  function set(n) {
    const same = box && ['body', 'ornament', 'lining', 'figure', 'tone', 'font', 'tune', 'name'].every((k) => st[k] === n[k]), song = st.tune !== n.tune; st = { ...n }; look = LOOK[st.scene]; U.uA.value.set(look.sky[0]); U.uB.value.set(look.sky[1]); U.uC.value.set(look.low); look.bokeh.forEach((c, i) => U.uK.value[i].set(c)); U.uShine.value = look.shine; tableM.color.set(look.table); key.color.set(look.key);
    if (!same) { if (box) { scene.remove(box); box.userData.dispose(); } box = buildCase(st, fonts, small); scene.add(box); if (song) { pos = next = 0; } } pose(); place(); kick();
  }
  let frames = 0; function pose(easy) { if (!box) return; box.userData.pose({ open, pos, wind: wound, turn }); if (!easy || frames++ % 3 === 0) renderer.shadowMap.needsUpdate = true; } // на телефоне тень обновляется через два кадра на третий
  /** Камера: шкатулка целиком в рамке; пока крышка закрыта, стоим ближе. */
  function place(W = canvas.clientWidth, H = canvas.clientHeight, f = frame) {
    if (!box || !W || !H) return; const a = f || { x: 0, y: 0, w: W, h: H }, o = ease(open), topY = mix(2.5, SIZE.H + 3.75, ease(clamp(open * 1.1))), low = -0.42, cy = (topY + low) / 2, cz = mix(0, -0.35, o), half = tan((camera.fov * PI) / 360), hy = half * (a.h / H), hx = half * (a.w / H), sn = sin(pitch), cs = cos(pitch), sy = sin(yaw), cy2 = cos(yaw); let need = 4;
    const w = SIZE.W / 2 + 0.2, d = SIZE.D / 2 + 0.2, back = -SIZE.D / 2 - 1; for (const [x, y, z] of [[-w, low, d], [w, low, d], [-w, SIZE.H, d], [w, SIZE.H, d], [-w, low, -d], [w, low, -d], [w + 0.65, 0.9, 0], [-w, topY, mix(-d, back, o)], [w, topY, mix(-d, back, o)], [-w, mix(topY, 2.4, o), mix(d, -d, o)], [w, mix(topY, 2.4, o), mix(d, -d, o)]]) { const zz = z - cz, X = x * cy2 - zz * sy, Z = x * sy + zz * cy2, q = y - cy, near = q * sn + Z * cs; need = max(need, abs(q * cs - Z * sn) / hy + near, abs(X) / hx + near); }
    camera.aspect = W / H; camera.position.set(sy * cs * need, cy + sn * need, cz + cy2 * cs * need); camera.lookAt(0, cy, cz); camera.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); camera.updateMatrixWorld();
    const p = new THREE.Vector3(0, 2.4, 0).project(camera); U.uW.value = W / H; U.uGlow.value.x = p.x / 2 + 0.5; U.uGlow.value.y = p.y / 2 + 0.5; const h = new THREE.Vector3(-sy * 11, -0.3, -cy2 * 11).project(camera); U.uHor.value = clamp(h.y / 2 + 0.5, 0.1, 0.8); U.uYaw.value = yaw;
  }

  /* ---------- ход времени ---------- */
  /** Скорость механизма: пружина слабеет, и мелодия замедляется, как у настоящей. */
  const speed = () => (open > 0.78 && energy > 0 ? mix(0.32, 1, ease(clamp(energy / 0.16))) : 0);
  function step(dt) {
    T += dt; idle += dt; const was = open; open = goal > open ? min(goal, open + dt / 2.3) : max(goal, open - dt / 1.2);
    if (wound < windTo) { const v = min(windTo - wound, dt * 7.5); wound += v; energy = min(1, energy + v / (PI * 6)); const c = Math.floor(wound / (PI / 7)); if (c !== clicks) { clicks = c; onclick?.(); } } else if (speed()) { wound -= dt * 0.28; windTo = wound; clicks = Math.floor(wound / (PI / 7)); }
    const v = speed(); if (v) { const { song, total } = box.userData; pos += dt * v; turn += dt * v * 0.62; energy = max(0, energy - dt / SPRING); // ноты ставим с запасом 0,25 с, чтобы редкие кадры не сбивали ритм
      for (let guard = 0; guard < 40; guard++) { let at = Math.floor(next / song.length) * total; for (let i = 0; i < next % song.length; i++) at += song[i][1]; if (at > pos + 0.25 * v) break; const n = song[next % song.length][0]; if (n !== null && at > pos - 0.4) onnote?.(n, max(0, (at - pos) / v)); next++; }
      if (!energy) onend?.(); }
    if (!drag) { yaw += vYaw * dt; vYaw *= exp(-dt * 2.4); if (idle > 3 && !calm) { yaw += (0.16 + sin(T * 0.2) * 0.2 - yaw) * (1 - exp(-dt * 0.5)); pitch += (0.37 - pitch) * (1 - exp(-dt * 0.35)); } }
    const o = ease(clamp(open * 1.2 - 0.1)); lamp.intensity = o * mix(4.6, 1.4, look.shine < 1 ? 1 : 0); spot.intensity = o * (look.shine < 1 ? 1 : 4.2); key.intensity = mix(1.7, 1.45, o); rim.intensity = 0.8; U.uT.value = T % 1000; U.uL.value = mix(0.75, 0.5, o * look.shine); U.uGlow.value.z = o * 0.75 * look.shine;
    if (was !== open || v || wound !== windTo || stale++ > 30) { stale = 0; pose(small && !held); }
  }
  const draw = () => renderer.render(scene, camera), busy = () => abs(open - goal) > 0.001 || speed() > 0 || wound < windTo;
  let held = false; let shown = true; function tick(now) { raf = 0; if (held || document.hidden || !shown || !box) return; const dt = min(0.12, (now - last) / 1000 || 0.016); frameCost += (now - last - frameCost) * 0.04; last = now; if (frameCost > 34 && dpr > 1 && frameCost < 200) { dpr = max(1, dpr * 0.85); frameCost = 20; renderer.setPixelRatio(dpr); size(); } step(dt); place(); draw(); if (!calm || busy() || drag) kick(); }
  function kick() { if (!raf && !held) { if (calm && !busy()) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function size() { if (held) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); place(); kick(); }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); }); new IntersectionObserver((l) => { shown = l.at(-1).isIntersecting; if (shown) { last = performance.now(); kick(); } }).observe(canvas); // вне экрана не рисуем

  /* ---------- пальцы: вращать шкатулку, а за ключ — заводить ---------- */
  const atKey = (e) => { const b = canvas.getBoundingClientRect(), q = box.userData.key.clone().project(camera); return hypot((q.x / 2 + 0.5) * b.width + b.left - e.clientX, (0.5 - q.y / 2) * b.height + b.top - e.clientY) < 46; }; let onkey = null;
  canvas.addEventListener('pointerdown', (e) => { if (!box) return; drag = { x: e.clientX, y: e.clientY, key: atKey(e) }; idle = 0; vYaw = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} if (drag.key) onkey?.(); kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) { if (box && e.pointerType === 'mouse') canvas.style.cursor = atKey(e) ? 'pointer' : ''; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; idle = 0; if (drag.key) { windTo = min(windTo + (abs(dx) + abs(dy)) * 0.03, wound + PI * 2); kick(); return; } vYaw = dx * 0.25; yaw += dx * 0.0065; pitch = clamp(pitch + dy * 0.004, 0.06, 1.15); kick(); });
  canvas.addEventListener('pointerup', () => { drag = null; kick(); }); canvas.addEventListener('pointercancel', () => { drag = null; });

  /* ---------- снимок и видео ---------- */
  function hold(w, h) { held = true; const keep = [yaw, pitch, open, goal, energy, wound, windTo, turn, pos, next, T, vYaw]; renderer.setPixelRatio(1); renderer.setSize(w, h, false); return () => { [yaw, pitch, open, goal, energy, wound, windTo, turn, pos, next, T, vYaw] = keep; held = false; renderer.setPixelRatio(dpr); last = performance.now(); pose(); size(); }; }
  const shot = (w, h, area) => { place(w, h, area); draw(); };
  return {
    set, setFrame(r) { const b = canvas.getBoundingClientRect(); frame = r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; place(); kick(); },
    /** Крышка: 0 — закрыта, 1 — открыта. */
    lid(x, now) { goal = x; if (now) { open = x; pose(); place(); } kick(); },
    /** Повернуть ключ на столько-то оборотов; промис — когда докрутили. */
    wind(turns = 3) { windTo = max(windTo, wound) + turns * PI * 2; kick(); return new Promise((ok) => { const w = () => (wound >= windTo - 0.001 ? ok() : setTimeout(w, 60)); w(); }); },
    /** Сначала: мелодия с первой ноты, пружина пустая. */
    reset() { pos = next = energy = turn = 0; windTo = wound = 0; clicks = 0; pose(); kick(); }, get energy() { return energy; }, get playing() { return speed() > 0; },
    onnote(f) { onnote = f; }, onclick(f) { onclick = f; }, onend(f) { onend = f; }, onkey(f) { onkey = f; },
    snapshot(w, h, area, o = {}) { const back = hold(w, h); open = goal = o.open ?? 1; energy = 0; yaw = o.yaw ?? 0.2; pitch = o.pitch ?? 0.37; turn = o.turn ?? 0.35; T = 3; vYaw = 0; step(0.00001); pose(); yaw = o.yaw ?? 0.2; shot(w, h, area); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); back(); return c; },
    /** Видео: ключ крутится, крышка открывается, фигурка танцует. */
    film(w, h, area) { const back = hold(w, h); let t0 = 0, part = 0; open = goal = energy = wound = windTo = turn = pos = next = T = vYaw = clicks = 0; pose(); return { next(t) { let d = max(0, t - t0); t0 = t; while (d > 0) { const s = min(d, 0.033); d -= s; if (!part && T > 0.4) { part = 1; windTo = PI * 4; } if (part === 1 && T > 2.1) { part = 2; goal = 1; } step(s); yaw = mix(0.5, -0.12, ease(clamp(T / 12))); pitch = mix(0.26, 0.34, ease(clamp(T / 9))); } shot(w, h, area); return renderer.domElement; }, done: back }; },
    info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, dpr, cost: frameCost, open, energy, pos }),
  };
}
