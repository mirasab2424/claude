// Сцена ростка: подоконник, окно с погодой, горшок, лейка. Растение растёт на глазах, камера отходит вместе с ним.
import { THREE, makeStage, rng } from '../assets/blooms.js?v=4';
import { buildPlant } from './plant.js?v=1';
import { buildPot, buildCan } from './pot.js?v=1';
const { sin, cos, min, max, abs, PI, tan, sqrt, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
export const LOOK = {
  morning: { sky: ['#f7c9b8', '#fbe6d2'], far: '#b9a6b8', near: '#8d9a86', sill: '#f3e9df', wood: '#fbf4ec', key: '#ffe2c4', power: 2.1, dots: ['#fff3da', '#ffd9c4', '#ffffff'], env: 0.95 },
  day: { sky: ['#7fb4e4', '#dcecf6'], far: '#8fa9c4', near: '#7fa26a', sill: '#f4f0e8', wood: '#fdfaf4', key: '#fff3df', power: 2.2, dots: ['#ffffff', '#eaf7d8', '#fdf3c8'], env: 1 },
  evening: { sky: ['#231c4a', '#8a4a6c'], far: '#2b2348', near: '#1a1730', sill: '#8a6a58', wood: '#a98a78', key: '#ffd2a0', power: 1.75, dots: ['#ffc27a', '#ffe3a8', '#ff9d78'], env: 0.62 },
  snow: { sky: ['#aebfd6', '#e6edf5'], far: '#9fb0c8', near: '#dfe7f0', sill: '#eceef2', wood: '#f8fafc', key: '#fff1e2', power: 1.95, dots: ['#ffffff', '#fff0d0', '#e4efff'], env: 0.9 },
};
/** Доля роста в конце дня d из n. */
export const growth = (d, n) => (d <= 0 ? 0 : d >= n ? 1 : (d / n) ** 0.72 * 0.9);

export async function createScene(canvas, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 26, shadow: 2048, key: 2 }), { scene, camera, renderer } = stage, key = scene.children.find((x) => x.isDirectionalLight && x.castShadow), rim = scene.children.find((x) => x.isDirectionalLight && !x.castShadow);
  renderer.shadowMap.autoUpdate = false; key.position.set(-4.6, 7.6, 5.6); key.shadow.normalBias = 0.03; const small = min(innerWidth, innerHeight) < 600; let dpr = min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  let st = null, frame = null, plant = null, pot = null, g = 1, goal = 1, speed = 0.3, tall = 2.4, yaw = 0, pitch = 0.12, vYaw = 0, drag = null, idle = 9, T = 0, pour = -1, wet = 0, fall = -99, frameCost = 16, raf = 0, last = 0, ongrow = null, onpour = null, ontap = null, sound = 0, whole = false;
  const hold = new THREE.Group(); scene.add(hold);

  /* ---------- за окном ---------- */
  const U = { uT: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uF: { value: new THREE.Color() }, uN: { value: new THREE.Color() }, uK: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }, uW: { value: 1 }, uHor: { value: 0.4 }, uYaw: { value: 0 }, uSnow: { value: 0 }, uNight: { value: 0 }, uZ: { value: 1 } };
  const out = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: `varying vec2 v; uniform vec3 uA,uB,uF,uN,uK[3]; uniform float uT,uW,uHor,uYaw,uSnow,uNight,uZ;
float h(float n){ return fract(sin(n*91.7)*43758.5); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+9.)*.17; }
void main(){ vec2 p=vec2((v.x-.5)*uW,v.y-uHor)/uZ; p.x+=uYaw*.55; vec3 c=mix(uB,uA,smoothstep(0.,.62,p.y)); float cl=smoothstep(.5,.8,fb(vec2(p.x*2.2+uT*.006,p.y*5.+2.))); c=mix(c,vec3(1.,.97,.95),cl*.55*(1.-uNight)*smoothstep(.02,.2,p.y));
 float m=.13+.13*fb(vec2(p.x*2.6+4.,1.))+.05*fb(vec2(p.x*9.,7.)); float e=.012; float cap=m-.035-.07*fb(vec2(p.x*11.,p.y*5.)); vec3 mt=uF*(.94+.12*fb(vec2(p.x*6.,p.y*12.))); mt=mix(mt,vec3(1.),(1.-uNight)*smoothstep(cap-.012,cap+.03,p.y)*smoothstep(.17,.21,m)*.8); c=mix(c,mt,smoothstep(m+e,m-e,p.y));
 float n=.03+.05*fb(vec2(p.x*4.+20.,3.)); vec3 gr=uN*(.86+.28*fb(p*9.)); c=mix(c,gr,smoothstep(n+.035,n-.035,p.y));
 for(int i=0;i<34;i++){ float k=float(i),d=h(k+3.); vec2 q=vec2((h(k)-.5)*2.3,mix(-.12,mix(.12,.1,uNight),h(k+50.))); float r=mix(.012,.042,d*d),l=length(p-q),a=smoothstep(r,r*.84,l)*(.5+.5*smoothstep(r*.5,r,l)); float tw=.8+.2*sin(uT*(.4+h(k+9.))+k); vec3 kc=i%3==0?uK[0]:i%3==1?uK[1]:uK[2]; c+=kc*a*tw*mix(.1,.42,uNight); }
 if(uSnow>.5) for(int j=0;j<4;j++){ float s=float(j),z=mix(5.,15.,s/3.); vec2 q=vec2(p.x*z+sin(uT*.35+s*2.+p.y*3.)*.5+s*7.,p.y*z+uT*mix(.34,.75,s/3.)); vec2 id=floor(q),f=fract(q)-.5; float r0=h2(id+s*17.); vec2 o=vec2(h2(id+3.)-.5,h2(id+8.)-.5)*.6; float r=mix(.05,.2,r0)*mix(1.2,.8,s/3.); c=mix(c,vec3(1.),step(.42,r0)*smoothstep(r,r*.45,length(f-o))*mix(.5,.85,s/3.)); }
 c+=(h2(gl_FragCoord.xy)-.5)/220.; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })); out.renderOrder = -10; out.frustumCulled = false; scene.add(out);
  const soft = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,.68+.32*(1.-exp(-(outgoingLight-.68)/.32)),step(.68,outgoingLight));\n#include <opaque_fragment>'); }, std = (o) => { const m = new THREE.MeshStandardMaterial(o); m.onBeforeCompile = soft; m.customProgramCacheKey = () => 'soft-room'; return m; };
  const grainy = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), R = rng(6); c.width = 1024; c.height = 256; x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, 1024, 256); for (let i = 0; i < 420; i++) { const y = R() * 256; x.strokeStyle = `rgba(${R() < 0.6 ? '90,70,55' : '255,255,255'},${R() * 0.13})`; x.lineWidth = 0.6 + R() * 2.4; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(300, y + (R() - 0.5) * 18, 700, y + (R() - 0.5) * 18, 1024, y + (R() - 0.5) * 6); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(0.16, 0.5); return t; })();
  const sillM = std({ map: grainy, roughness: 0.55, envMapIntensity: 0.6 }), woodM = std({ roughness: 0.5, envMapIntensity: 0.7 }), box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }, F = -1.24;
  box(30, 0.3, 4.4, 0, F - 0.15, 0.75, sillM); box(30, 0.12, 0.1, 0, F - 0.32, 2.88, sillM); box(30, 9, 0.2, 0, F - 4.86, 2.72, woodM); const zf = -1.62; box(30, 0.34, 0.3, 0, F + 0.17, zf, woodM); box(30, 0.05, 0.36, 0, F + 0.37, zf, woodM); for (const x of [-2.05, 3.1, -7.2, 8.25]) { box(0.3, 14, 0.24, x, F + 7, zf, woodM); box(0.1, 14, 0.3, x, F + 7, zf, woodM); } box(30, 0.2, 0.2, 0, F + 5.6, zf, woodM);
  // занавеска слева: лён со складками, пропускает свет
  const cg = new THREE.PlaneGeometry(2.6, 14, 90, 30); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.13 * sin(x * 7.4 + 0.3 * sin(y * 0.6)) + 0.05 * sin(x * 17 + y * 0.4)); } cg.computeVertexNormals(); } const linen = std({ color: '#fbf5ec', roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.86, envMapIntensity: 0.9 }), cur = new THREE.Mesh(cg, linen); cur.position.set(-3.5, F + 7.2, -1.05); cur.receiveShadow = true; scene.add(cur);

  /* ---------- лейка и вода ---------- */
  const can = buildCan(); can.visible = false; scene.add(can); const DN = 60, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6).scale(0.75, 1.9, 0.75), new THREE.MeshPhysicalMaterial({ color: '#cfe6f5', roughness: 0.05, transparent: true, opacity: 0.72, envMapIntensity: 1.6 }), DN), dm = new THREE.Matrix4(); drops.visible = false; drops.frustumCulled = false; scene.add(drops); const DR = Array.from({ length: DN }, ((R) => () => [R(), R(), R()])(rng(2)));
  /* ---------- лепестки в последний день ---------- */
  const PN = calm ? 0 : small ? 70 : 110, pg = new THREE.SphereGeometry(0.1, 8, 5, 0, PI * 2, 0, 1.1).scale(0.8, 0.45, 1.2), pm = std({ side: THREE.DoubleSide, roughness: 0.6 }), petals = new THREE.InstancedMesh(pg, pm, max(1, PN)); petals.visible = false; petals.frustumCulled = false; scene.add(petals); const PR = Array.from({ length: PN }, ((R) => () => [R(), R(), R(), R()])(rng(4))), eu = new THREE.Euler(), qu = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(1, 1, 1);
  const PET = { red: '#c01a30', blush: '#f0a0b8', white: '#fbf3e6', lilac: '#a583cc', sunny: '#f6c23c' };

  /** n = { plant, tone, pot, scene, name }. */
  function set(n) {
    const same = (k) => st && st[k] === n[k]; if (!same('plant') || !same('tone')) { if (plant) { hold.remove(plant.g); plant.dispose(); } plant = buildPlant(n.plant, n.tone, small); plant.g.position.y = -0.06; hold.add(plant.g); plant.grow(g); tall = plant.height; pm.color.set(PET[n.tone]); if (n.plant === 'sunflower') pm.color.set('#f6c23c'); if (n.plant === 'camomile') pm.color.set('#ffffff'); }
    if (!same('pot') || !same('name')) { if (pot) { hold.remove(pot); pot.userData.dispose(); } pot = buildPot(n.pot, n.name); hold.add(pot); }
    st = { ...n }; const L = LOOK[st.scene]; U.uA.value.set(L.sky[0]); U.uB.value.set(L.sky[1]); U.uF.value.set(L.far); U.uN.value.set(L.near); L.dots.forEach((c, i) => U.uK.value[i].set(c)); U.uSnow.value = st.scene === 'snow' ? 1 : 0; U.uNight.value = st.scene === 'evening' ? 1 : 0; sillM.color.set(L.sill); woodM.color.set(L.wood); key.color.set(L.key); key.intensity = L.power; rim.color.set(L.sky[1]); rim.intensity = st.scene === 'evening' ? 0.5 : 1.1; linen.color.set(st.scene === 'evening' ? '#b99a90' : '#fbf5ec'); renderer.shadowMap.needsUpdate = true; place(); kick();
  }
  function place(W = canvas.clientWidth, H = canvas.clientHeight, f = frame) {
    if (!plant || !W || !H) return; const a = f || { x: 0, y: 0, w: W, h: H }, half = tan((camera.fov * PI) / 360), hy = half * (a.h / H), hx = half * (a.w / H), q = whole ? 1 : g, top = mix(0.95, tall, ease(clamp(q))) + 0.12, low = F - 0.02, my = (top + low) / 2, sn = sin(pitch), cs = cos(pitch), sy = sin(yaw), cy = cos(yaw), wide = mix(1.06, 1.42, clamp(q * 1.2)); let need = 3;
    for (const [y, r] of [[low, 1.02], [top, wide * 0.8], [mix(low, top, 0.75), wide]]) for (let i = 0; i < 8; i++) { const t = (i / 8) * PI * 2, x = cos(t) * r, z = sin(t) * r, dy = y - my, near = dy * sn + z * cs; need = max(need, abs(dy * cs - z * sn) / hy + near, abs(x) / hx + near); }
    camera.aspect = W / H; camera.position.set(sy * cs * need, my + sn * need, cy * cs * need); camera.lookAt(0, my, 0); camera.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); camera.updateMatrixWorld(); U.uW.value = W / H; const h = v1.set(-sy * 14, F + 0.7, -cy * 14).project(camera); U.uHor.value = h.y / 2 + 0.5; U.uYaw.value = yaw; U.uZ.value = clamp(11 / need, 0.7, 1.5) * (W < H ? 0.8 : 1);
  }
  function step(dt) {
    T += dt; idle += dt; if (!drag) { yaw += vYaw * dt; vYaw *= exp(-dt * 2.4); if (idle > 3 && !calm) yaw += (sin(T * 0.22) * 0.14 - yaw) * (1 - exp(-dt * 0.5)); yaw = clamp(yaw, -0.62, 0.62); }
    if (pour >= 0) { pour += dt; const inn = ease(clamp(pour / 0.8)), back = ease(clamp((pour - 3.1) / 0.8)), on = inn * (1 - back), tilt = ease(clamp((pour - 0.7) / 0.5)) * (1 - ease(clamp((pour - 2.7) / 0.5))); can.visible = pour < 3.9; const hx = 0.42, hy = 1.12; can.position.set(hx + (1 - on) * 3.4, hy + (1 - on) * 1.5, 0.62); can.rotation.set(0, -0.32, tilt * 0.62); const flow = pour > 1.15 && pour < 3.0; drops.visible = pour > 1.1 && pour < 3.6;
      if (drops.visible) { for (let i = 0; i < DN; i++) { const [a, b, c] = DR[i], cyc = 0.52, born = 1.15 + a * cyc, k = Math.floor((pour - born) / cyc), t = (pour - born) - max(0, k) * cyc, s0 = born + max(0, k) * cyc, ok = pour > born && s0 < 2.95; const y = hy + (b - 0.5) * 0.1 - 0.5 * t - 4.2 * t * t; dm.makeScale(ok && y > -0.04 ? 1 : 0, ok && y > -0.04 ? 1 : 0, ok && y > -0.04 ? 1 : 0); dm.setPosition(hx - 0.02 - (0.35 + 0.5 * c) * t + (b - 0.5) * 0.12, y, 0.62 - (0.5 + 0.5 * a) * t + (c - 0.5) * 0.16); drops.setMatrixAt(i, dm); } drops.instanceMatrix.needsUpdate = true; }
      if (flow && !sound) { sound = 1; onpour?.(); } if (flow) wet = min(1, wet + dt * 0.8); if (pour > 4) { pour = -1; can.visible = drops.visible = false; } renderer.shadowMap.needsUpdate = true; } else wet = max(0, wet - dt * 0.012);
    pot?.userData.wet(wet);
    if (g !== goal && (pour < 0 || pour > 2.2)) { const was = g; g += clamp(goal - g, -dt * 0.8, dt * speed); plant.grow(g); renderer.shadowMap.needsUpdate = true; if (g === goal && was !== goal) { if (g >= 1 && !calm) fall = T; ongrow?.(); } }
    if (plant && !calm) { plant.g.rotation.z = 0.008 * sin(T * 0.9); plant.g.rotation.x = 0.006 * sin(T * 0.7 + 1); }
    const age = T - fall; petals.visible = PN > 0 && age >= 0 && age < 11; if (petals.visible) { for (let i = 0; i < PN; i++) { const [a, b, c, d] = PR[i], t = age - a * 3.4, y = mix(4.6, 5.6, b) - t * mix(0.75, 1.15, c); const o = t > 0 && y > F; eu.set(t * (1 + 2 * b), t * 1.3 + d * 6, t * (0.7 + c)); dm.compose(v1.set((d - 0.5) * 6 + 0.35 * sin(t * 1.6 + a * 6), y, (b - 0.62) * 3 + 0.2 * cos(t * 1.4)), qu.setFromEuler(eu), v2.setScalar(o ? 0.7 + 0.6 * c : 0)); petals.setMatrixAt(i, dm); } petals.instanceMatrix.needsUpdate = true; }
    U.uT.value = T % 2000;
  }
  const draw = () => renderer.render(scene, camera), busy = () => g !== goal || pour >= 0 || T - fall < 11;
  let held = false; let shown = true; function tick(now) { raf = 0; if (held || document.hidden || !shown) return; const dt = min(0.1, (now - last) / 1000 || 0.016); frameCost += (now - last - frameCost) * 0.04; last = now; if (frameCost > 34 && dpr > 1 && frameCost < 200) { dpr = max(1, dpr * 0.85); frameCost = 20; renderer.setPixelRatio(dpr); size(); } step(dt); place(); draw(); if (!calm || busy() || drag) kick(); }
  function kick() { if (!raf && !held) { if (calm && !busy()) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function size() { if (held) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); place(); kick(); }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); }); new IntersectionObserver((l) => { shown = l.at(-1).isIntersecting; if (shown) { last = performance.now(); kick(); } }).observe(canvas); // вне экрана не рисуем
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; idle = 0; vYaw = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += abs(dx) + abs(dy); drag.x = e.clientX; drag.y = e.clientY; idle = 0; vYaw = dx * 0.2; yaw = clamp(yaw + dx * 0.004, -0.62, 0.62); pitch = clamp(pitch + dy * 0.003, 0.02, 0.6); kick(); });
  canvas.addEventListener('pointerup', () => { if (drag && drag.moved < 9) ontap?.(); drag = null; kick(); }); canvas.addEventListener('pointercancel', () => { drag = null; });
  function freeze(w, h) { held = true; const keep = [yaw, pitch, T, g, goal, pour, fall, wet, speed]; renderer.setPixelRatio(1); renderer.setSize(w, h, false); return () => { [yaw, pitch, T, g, goal, pour, fall, wet, speed] = keep; can.visible = drops.visible = petals.visible = false; plant.grow(g); renderer.shadowMap.needsUpdate = true; held = false; renderer.setPixelRatio(dpr); last = performance.now(); size(); }; }
  return {
    set, setFrame(r) { const b = canvas.getBoundingClientRect(); frame = r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; place(); kick(); },
    /** Сразу показать рост q. */
    show(q) { pour = -1; can.visible = drops.visible = false; fall = -99; g = goal = q; plant?.grow(g); renderer.shadowMap.needsUpdate = true; kick(); },
    /** Вырасти до q за sec секунд. */
    growTo(q, sec = 3.4) { goal = q; speed = max(0.02, abs(q - g) / sec); if (g === q) ongrow?.(); kick(); },
    water() { pour = 0; sound = 0; kick(); }, celebrate() { if (!calm) fall = T; kick(); },
    ongrow(f) { ongrow = f; }, onpour(f) { onpour = f; }, ontap(f) { ontap = f; },
    snapshot(w, h, area, o = {}) { const back = freeze(w, h); yaw = o.yaw ?? -0.06; pitch = o.pitch ?? 0.12; T = 3; g = goal = o.g ?? 1; pour = -1; fall = -99; wet = 0; plant.grow(g); step(0); if (o.pour) { pour = o.pour; step(0.0001); } renderer.shadowMap.needsUpdate = true; whole = Boolean(o.whole); place(w, h, area); whole = false; draw(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); back(); return c; },
    /** Видео: за 12 секунд из земли вырастает цветок. */
    film(w, h, area) { const back = freeze(w, h); let t0 = 0; g = 0; goal = 0; T = 0; pour = -1; fall = -99; wet = 0; yaw = 0.3; pitch = 0.16; plant.grow(0); sound = 0; let part = 0; return { next(t) { let d = max(0, t - t0); t0 = t; while (d > 0) { const s = min(d, 0.034); d -= s; if (!part && T > 0.3) { part = 1; pour = 0; } if (part === 1 && T > 2.6) { part = 2; goal = 1; speed = 1 / 6.2; } step(s); yaw = mix(0.32, -0.12, ease(clamp(T / 11))); } place(w, h, area); draw(); return renderer.domElement; }, done: back }; },
    info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, dpr, cost: frameCost, g, goal, pour }),
  };
}
