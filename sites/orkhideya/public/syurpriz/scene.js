// Сцена сюрпризов: стол, коробки с лентами. Коробку выбирают пальцем, крышка снимается, взлетают лепестки.
import { THREE, makeStage, rng } from '../assets/blooms.js?v=4';
import { buildBox, WRAP } from './boxes.js?v=1';
const { sin, cos, min, max, abs, PI, tan, sqrt, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;

export const LOOK = {
  evening: { sky: ['#5a2440', '#2a0f24'], low: '#170812', table: '#4a2430', bokeh: ['#ffb36b', '#ff8fb0', '#ffd9a0'], key: '#ffe6cc', shine: 1 },
  garden: { sky: ['#4f7a5c', '#1d3c30'], low: '#0d2119', table: '#6a4a30', bokeh: ['#ffe39a', '#c8eab0', '#ffc98a'], key: '#fff0d4', shine: 1 },
  night: { sky: ['#27386f', '#121a40'], low: '#090d24', table: '#26305c', bokeh: ['#ffd9a0', '#9fc0ff', '#ffffff'], key: '#f2ecff', shine: 1 },
  morning: { sky: ['#fbe9e4', '#eec9cd'], low: '#dba9b1', table: '#f1dfd6', bokeh: ['#ffffff', '#ffe3d2', '#ffd3e2'], key: '#fff4e6', shine: 0.55 },
};
const SIZE = [[1.9, 1.35, 1.7], [1.6, 1.75, 1.55], [1.75, 1.1, 1.6], [1.5, 1.45, 1.45], [1.35, 1.2, 1.35]];
/** Где стоят коробки: [x, z, поворот]. */
const PLAN = { 1: [[0, 0, 0.12]], 2: [[-1.25, 0.1, 0.22], [1.2, -0.05, -0.2]], 3: [[-2.15, 0.35, 0.3], [0, -0.55, -0.06], [2.1, 0.4, -0.28]], 4: [[-1.95, 0.95, 0.3], [-0.95, -1.35, 0.1], [0.55, 0.95, -0.12], [1.75, -1.0, -0.3]], 5: [[-2.35, 0.75, 0.32], [-1.15, -1.5, 0.14], [0, 1.0, -0.05], [1.35, -1.45, -0.18], [2.3, 0.8, -0.34]] };

export async function createScene(canvas, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 24, shadow: 2048, key: 1.9 }), { scene, camera, renderer } = stage, key = scene.children.find((x) => x.isDirectionalLight && x.castShadow), rim = scene.children.find((x) => x.isDirectionalLight && !x.castShadow); void rim;
  renderer.shadowMap.autoUpdate = false; key.position.set(-5, 9.5, 7); const small = min(innerWidth, innerHeight) < 600; let dpr = min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  let boxes = [], st = null, look = LOOK.evening, frame = null, yaw = 0, pitch = 0.38, vYaw = 0, drag = null, idle = 9, T = 0, fall = -99, frameCost = 16, onpick = null, raf = 0, last = 0, hover = -1;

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
  const tableM = new THREE.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 1.2, alphaMap: fade, transparent: true, roughness: 0.9, envMapIntensity: 0.5 }), table = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-PI / 2), tableM); table.position.y = 0; table.receiveShadow = true; table.renderOrder = -5; scene.add(table);

  /* ---------- падающие лепестки и золото ---------- */
  const PN = calm ? 0 : small ? 110 : 170, PG = new THREE.InstancedBufferGeometry(); { const p = [], n = 4; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = j / n, w = sqrt(max(0, 1 - (v * 1.9 - 0.95) ** 2)) * mix(0.7, 1, v); p.push(u * w * 0.5, v - 0.5, u * u * 0.2 + v * v * 0.16); } const id = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; id.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } PG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); PG.setIndex(id); }
  const pc = new THREE.InstancedBufferAttribute(new Float32Array(max(1, PN) * 3), 3), ps = new THREE.InstancedBufferAttribute(new Float32Array(max(1, PN) * 4), 4); { const R = rng(8); for (let i = 0; i < PN * 4; i++) ps.array[i] = R(); } PG.setAttribute('aC', pc); PG.setAttribute('aS', ps); PG.instanceCount = PN;
  const PU = { uA: { value: -1 } }, petals = new THREE.Mesh(PG, new THREE.ShaderMaterial({ uniforms: PU, side: THREE.DoubleSide, transparent: true, vertexShader: 'attribute vec3 aC; attribute vec4 aS; uniform float uA; varying vec3 vC; varying float vA; mat2 r(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); } void main(){ float t=uA-aS.x*3.2; float gold=step(.66,fract(aS.w*7.13)); float sp=mix(1.15,1.7,aS.y); vec3 p=position*mix(vec3(.24),vec3(.1,.16,.02),gold)*(.75+.5*aS.z); vec3 n=vec3(0.,0.,1.); float a=t*(1.4+2.5*aS.y)+aS.w*6.3; p.yz=r(a)*p.yz; n.yz=r(a)*n.yz; p.xz=r(a*.6+aS.z*6.)*p.xz; n.xz=r(a*.6+aS.z*6.)*n.xz; float an=aS.w*6.283,R=mix(1.2,6.2,sqrt(aS.z)); vec3 c=vec3(cos(an)*R+sin(t*1.6+an)*.35,7.2-t*sp,sin(an)*R*.8+cos(t*1.3+an)*.3); vA=smoothstep(0.,.3,t)*smoothstep(-1.2,-.7,c.y); vC=aC*(.62+.45*abs(n.y)+gold*pow(abs(n.z),6.)*.7); gl_Position=projectionMatrix*viewMatrix*vec4(p+c,1.); }', fragmentShader: 'varying vec3 vC; varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(vC,vA);\n#include <colorspace_fragment>\n}' })); petals.frustumCulled = false; petals.visible = false; petals.renderOrder = 15; scene.add(petals);

  /* ---------- коробки ---------- */
  /** n = { paper, scene, boxes: [{ done, locked }] }. */
  function set(n) {
    const same = st && st.paper === n.paper && st.boxes.length === n.boxes.length && st.boxes.every((b, i) => Boolean(b.done) === Boolean(n.boxes[i].done)); st = { ...n, boxes: n.boxes.map((b) => ({ ...b })) }; look = LOOK[st.scene]; U.uA.value.set(look.sky[0]); U.uB.value.set(look.sky[1]); U.uC.value.set(look.low); look.bokeh.forEach((c, i) => U.uK.value[i].set(c)); U.uShine.value = look.shine; U.uL.value = 0.8; tableM.color.set(look.table); key.color.set(look.key);
    if (!same) { for (const b of boxes) { scene.remove(b.g); b.g.userData.dispose(); } const plan = PLAN[st.boxes.length]; boxes = st.boxes.map((b, i) => { const g = buildBox(WRAP[st.paper][i], SIZE[i], i + 1, b.done ? 'done' : '', small), [x, z, a] = plan[i]; g.position.set(x, 0, z); g.rotation.y = a; scene.add(g); g.userData.index = i; const o = { g, open: b.done ? 1 : 0, goal: b.done ? 1 : 0, side: x < 0 || (!x && i % 2) ? -1 : 1, hop: 0 }; g.userData.pose(o.open, o.side); return o; });
      WRAP[st.paper].slice(0, 3).map((x) => x[3]).forEach((c, i) => { const k = new THREE.Color(c); for (let j = i; j < PN; j += 3) pc.setXYZ(j, k.r, k.g, k.b); }); pc.needsUpdate = true; renderer.shadowMap.needsUpdate = true; }
    place(); kick();
  }
  function place(W = canvas.clientWidth, H = canvas.clientHeight, f = frame) {
    if (!boxes.length || !W || !H) return; const a = f || { x: 0, y: 0, w: W, h: H }, half = tan((camera.fov * PI) / 360), hy = half * (a.h / H), hx = half * (a.w / H), sn = sin(pitch), cs = cos(pitch), sy = sin(yaw), cy = cos(yaw), my = 0.95; let need = 4;
    for (const { g, open, side } of boxes) { const { w, h, d } = g.userData, r = sqrt(w * w + d * d) / 2; const lx = side * open * 0.82; for (const y of [-0.05, h + 0.55]) for (let i = 0; i < 8; i++) { const t = (i / 8) * PI * 2, c = cos(t) * r, x = g.position.x + c + (c * lx > 0 ? lx : 0), z = g.position.z + sin(t) * r, X = x * cy - z * sy, Z = x * sy + z * cy, q = y - my, near = q * sn + Z * cs; need = max(need, abs(q * cs - Z * sn) / hy + near, abs(X) / hx + near); } }
    camera.aspect = W / H; camera.position.set(sy * cs * need, my + sn * need, cy * cs * need); camera.lookAt(0, my, 0); camera.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); camera.updateMatrixWorld();
    U.uW.value = W / H; const h = new THREE.Vector3(-sy * 11, 0, -cy * 11).project(camera); U.uHor.value = clamp(h.y / 2 + 0.5, 0.1, 0.85); U.uYaw.value = yaw;
  }
  function step(dt) {
    T += dt; idle += dt; if (!drag) { yaw += vYaw * dt; vYaw *= exp(-dt * 2.4); if (idle > 3 && !calm) yaw += (sin(T * 0.2) * 0.16 - yaw) * (1 - exp(-dt * 0.5)); yaw = clamp(yaw, -1.1, 1.1); }
    let moved = false; boxes.forEach((b, i) => { const was = b.open; b.open += clamp(b.goal - b.open, -dt / 0.9, dt / 1.5); const wait = !b.goal && !st.boxes[i].locked && !calm ? max(0, sin(T * 1.1 - i * 1.9) - 0.94) * 16 : 0, hop = i === hover && !b.goal ? 0.6 : wait; b.hop += (hop - b.hop) * (1 - exp(-dt * 10)); const y = b.hop * 0.07, tilt = b.hop * 0.025 * sin(T * 21); if (was !== b.open || abs(y - b.g.position.y) > 0.0004) moved = true; b.g.position.y = y; b.g.rotation.z = tilt; b.g.userData.pose(b.open, b.side); });
    if (moved) renderer.shadowMap.needsUpdate = true; U.uT.value = T % 1000; const age = T - fall; petals.visible = age >= 0 && age < 11 && PN > 0; PU.uA.value = age;
  }
  const draw = () => renderer.render(scene, camera), busy = () => boxes.some((b) => abs(b.goal - b.open) > 0.001) || T - fall < 9;
  let held = false; function tick(now) { raf = 0; if (held || document.hidden) return; const dt = min(0.12, (now - last) / 1000 || 0.016); frameCost += (now - last - frameCost) * 0.04; last = now; if (frameCost > 34 && dpr > 1 && frameCost < 200) { dpr = max(1, dpr * 0.85); frameCost = 20; renderer.setPixelRatio(dpr); size(); } step(dt); place(); draw(); if (!calm || busy() || drag) kick(); }
  function kick() { if (!raf && !held) { if (calm && !busy()) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function size() { if (held) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); place(); kick(); }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });

  /* ---------- пальцы ---------- */
  const ray = new THREE.Raycaster(), hit = (e) => { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera); let o = ray.intersectObjects(boxes.map((x) => x.g), true)[0]?.object; while (o && o.userData.index === undefined) o = o.parent; return o ? o.userData.index : -1; };
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; idle = 0; vYaw = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) { if (e.pointerType === 'mouse') { hover = hit(e); canvas.style.cursor = hover >= 0 ? 'pointer' : ''; kick(); } return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += abs(dx) + abs(dy); drag.x = e.clientX; drag.y = e.clientY; idle = 0; vYaw = dx * 0.2; yaw = clamp(yaw + dx * 0.005, -1.1, 1.1); pitch = clamp(pitch + dy * 0.004, 0.1, 1.1); kick(); });
  canvas.addEventListener('pointerup', (e) => { if (drag && drag.moved < 9) { const i = hit(e); if (i >= 0) onpick?.(i); } drag = null; kick(); }); canvas.addEventListener('pointercancel', () => { drag = null; }); canvas.addEventListener('pointerleave', () => { hover = -1; });

  return {
    /** Пока открыт подарок поверх страницы, коробки не рисуются. */
    pause(v) { held = v; last = performance.now(); if (!v) size(); },
    set, setFrame(r) { const b = canvas.getBoundingClientRect(); frame = r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; place(); kick(); },
    onpick(f) { onpick = f; },
    /** Снять крышку; now — сразу. */
    open(i, now) { const b = boxes[i]; if (!b) return; b.goal = 1; if (now) b.open = 1; else fall = T; kick(); }, close(i) { if (boxes[i]) boxes[i].goal = 0; kick(); },
    snapshot(w, h, area, o = {}) { held = true; const keep = [yaw, pitch, T]; renderer.setPixelRatio(1); renderer.setSize(w, h, false); yaw = o.yaw ?? 0; pitch = o.pitch ?? 0.38; T = 3; boxes.forEach((b) => { b.g.position.y = b.hop = 0; b.g.rotation.z = 0; }); petals.visible = false; if (o.fall && PN) { petals.visible = true; PU.uA.value = o.fall; } renderer.shadowMap.needsUpdate = true; place(w, h, area); draw(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); [yaw, pitch, T] = keep; held = false; renderer.setPixelRatio(dpr); last = performance.now(); size(); return c; },
    info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, dpr, cost: frameCost }),
  };
}
