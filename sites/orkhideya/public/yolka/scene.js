// Сцена ёлки: комната или лес, огоньки, мерцание, снег, подлёт к шару. Кадры для картинки и видео рисует этот же холст.
import { THREE, makeStage, rng } from '../assets/blooms.js?v=5';
import { buildTree } from './tree.js?v=1';
const { sin, cos, min, max, abs, PI, tan, hypot, exp, sqrt } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (x) => x * x * (3 - 2 * x), turn = (a) => a - Math.round(a / (2 * PI)) * 2 * PI;

export const LOOK = {
  evening: { sky: ['#5a2440', '#2a0f24'], low: '#170812', table: '#4a2430', bokeh: ['#ffb36b', '#ff8fb0', '#ffd9a0'], key: '#ffe6cc', shine: 1, wood: 0 },
  forest: { sky: ['#16264f', '#3c5688'], low: '#8c9fc4', table: '#c9d6ec', bokeh: ['#ffffff', '#cfe0ff', '#ffffff'], key: '#dfe8ff', shine: 1, wood: 1 },
  emerald: { sky: ['#1d4a3a', '#0c2a22'], low: '#061711', table: '#173f33', bokeh: ['#ffd68a', '#ffb36b', '#d8f0c0'], key: '#fff0d4', shine: 1, wood: 0 },
  morning: { sky: ['#fbf1ea', '#efdcd6'], low: '#d9bfb8', table: '#f1e2d8', bokeh: ['#ffffff', '#ffe9d2', '#ffe0e2'], key: '#fff6ea', shine: 0.5, wood: 0 },
};

export async function createScene(canvas, fonts, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 24, shadow: 2048, key: 1.9 }), { scene, camera, renderer } = stage, key = scene.children.find((x) => x.isDirectionalLight && x.castShadow), rim = scene.children.find((x) => x.isDirectionalLight && !x.castShadow);
  renderer.shadowMap.autoUpdate = false; key.position.set(-5, 10.5, 9); key.target.position.set(0, 3.4, 0); scene.add(key.target); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5.4, bottom: -5.4 }); const small = min(innerWidth, innerHeight) < 600; let dpr = min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  const lamps = [[0.4, 1.9, 3.2], [-0.6, 4.4, 2.6]].map((p) => { const l = new THREE.PointLight('#ffb766', 0, 9, 1.4); l.userData.p = p; scene.add(l); return l; });
  let tree = null, st = {}, look = LOOK.evening, frame = null, yaw = 0, pitch = 0.06, vYaw = 0, drag = null, idle = 9, light = 0.5, goal = 0.5, T = 0, on = 1, onGoal = 1, speed = 0.42, zoom = 0, zoomGoal = 0, pick = 0, fly = { yaw: 0 }, burst = -99, frameCost = 16, onball = null, raf = 0, last = 0, mats = [], held = false, waiter = null;

  /* ---------- фон ---------- */
  const U = { uT: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uL: { value: 1 }, uW: { value: 1 }, uK: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }, uShine: { value: 1 }, uGlow: { value: new THREE.Vector3(0.5, 0.5, 0) }, uYaw: { value: 0 }, uHor: { value: 0.2 }, uWood: { value: 0 } };
  const room = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 uA,uB,uC,uK[3],uGlow; uniform float uL,uW,uT,uShine,uYaw,uHor,uWood; float h(float n){ return fract(sin(n*91.7)*43758.5); }
float firs(float x,float d){ float i=floor(x),m=0.; for(int k=-1;k<2;k++){ float c=i+float(k),H=(.55+.45*h(c+d))*1.,px=x-c-.5-.3*(h(c*3.+d)-.5); for(int s=0;s<1;s++){ float a=abs(px); float saw=.06*fract((H-a*1.7)*7.); m=max(m,H-a*(1.9+.5*h(c+7.*d))-saw); } } return m; }
void main(){ float y=(v.y-uHor)/(1.-uHor); vec3 c=mix(uB,uA,smoothstep(0.,.8,y)); c=mix(uC,c,smoothstep(-.25,.22,y)); float dim=mix(.22,1.,uL);
 if(uWood<.5){ c*=dim; for(int i=0;i<30;i++){ float n=float(i),d=h(n+3.); vec2 p=vec2(fract(h(n)+uYaw*(.08+.1*d))*1.3-.15,uHor+.1+.9*h(n+50.)*(1.-uHor)); vec2 q=vec2((v.x-p.x)*uW,v.y-p.y); float r=mix(.012,.05,d*d)*(uW<1.?.75:1.),l=length(q),a=smoothstep(r,r*.86,l)*(.55+.45*smoothstep(r*.55,r,l)); float tw=.75+.25*sin(uT*(.5+h(n+9.))+n*4.); vec3 k=i%3==0?uK[0]:i%3==1?uK[1]:uK[2]; c+=k*a*tw*.16*uShine*mix(1.,.8,uL); } }
 else { c*=mix(.45,1.,uL); float px=(v.x-.5)*uW+uYaw*.35; vec2 mo=vec2((v.x-.76)*uW+uYaw*.1,v.y-.84); float ml=length(mo); c+=vec3(.95,.95,.86)*(smoothstep(.026,.0225,ml)*.85+exp(-ml*13.)*.16); for(int i=0;i<26;i++){ float n=float(i); vec2 q=vec2(fract(h(n+1.)+uYaw*.03)-v.x,.5+.5*h(n+30.)-v.y)*vec2(uW,1.); float l=length(q); c+=vec3(.9,.95,1.)*smoothstep(.0032,0.,l)*(.5+.5*sin(uT*(1.+h(n))+n)); }
  float yy=v.y-uHor; for(int k=0;k<3;k++){ float f=float(k),sc=mix(9.,3.6,f/2.),hh=mix(.2,.34,f/2.),b=.035-.02*f+.02*sin(px*(2.+f)+f*2.); float m=firs(px*sc*(1.+uYaw*0.)+f*17.3+uYaw*f*.35,f*3.+1.)*hh+b; float a=smoothstep(-.002,.003,m-yy); vec3 fc=mix(mix(uB,uA,.35)*.95,vec3(.03,.07,.12),.5+.24*f)*mix(.55,1.,uL); fc=mix(fc,uC*mix(.5,1.,uL),smoothstep(.1,0.,yy)*.6); c=mix(c,fc,a); } }
 float g=length(vec2((v.x-uGlow.x)*uW,v.y-uGlow.y)); c+=vec3(1.,.62,.28)*uGlow.z*(exp(-g*g*5.)*.2+exp(-g*2.6)*.08)*mix(1.,.3,uL)*uShine*(1.-.6*uWood); vec2 e=v-.5; c*=1.-dot(e,e)*.55*uShine; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/200.; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })); room.renderOrder = -10; room.frustumCulled = false; scene.add(room);
  const fade = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256; const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(0.3, '#fff'); r.addColorStop(0.62, '#666'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const floorM = new THREE.MeshStandardMaterial({ alphaMap: fade, transparent: true, roughness: 0.85, envMapIntensity: 0.5 }), floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64).rotateX(-PI / 2), floorM); floor.receiveShadow = true; floor.renderOrder = -5; scene.add(floor);

  /* ---------- огоньки гирлянды ---------- */
  const quad = new THREE.PlaneGeometry(1, 1), LG = new THREE.InstancedBufferGeometry(); LG.index = quad.index; LG.attributes.position = quad.attributes.position; LG.attributes.uv = quad.attributes.uv; const LN = 280, aP = new THREE.InstancedBufferAttribute(new Float32Array(LN * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(LN * 3), 3), aB = new THREE.InstancedBufferAttribute(new Float32Array(LN), 1); LG.setAttribute('aP', aP); LG.setAttribute('aC', aC); LG.setAttribute('aB', aB); const LU = { uT: U.uT, uOn: { value: 1 }, uDay: { value: 0 }, uTop: { value: 7 }, uSize: { value: 1 }, uSoft: { value: 1 } };
  const bulbs = new THREE.Mesh(LG, new THREE.ShaderMaterial({ uniforms: LU, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `attribute vec4 aP; attribute vec3 aC; attribute float aB; uniform float uT,uOn,uTop,uSize; varying vec2 v; varying vec3 vC; varying float vB; varying float vS; void main(){ v=uv; vS=step(1.,aB); vC=aC; float w=smoothstep(aP.y/uTop-.02,aP.y/uTop+.03,uOn*1.06); float fresh=exp(-max(0.,uOn*1.06-aP.y/uTop)*14.)*step(uOn,.995); vB=w*(.72+.28*sin(uT*(1.1+aP.w*2.2)+aP.w*40.))*(1.+fresh*1.4); vec4 m=viewMatrix*vec4(aP.xyz,1.); m.xy+=position.xy*aB*uSize*(1.+fresh); m.z+=.12; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 v; varying vec3 vC; varying float vB; uniform float uDay,uSoft; varying float vS; void main(){ if(vB<.01) discard; float r=length(v-.5)*2.; float core=smoothstep(.17,.07,r)*(1.-vS),halo=exp(-r*r*16.)*.5+exp(-r*r*4.5)*.12; halo*=smoothstep(1.,.6,r)*mix(uSoft,.8,vS); vec3 c=vC*halo*mix(1.,.5,uDay)+mix(vC,vec3(1.,.97,.88),.75)*core; gl_FragColor=vec4(c*vB,1.);\n#include <colorspace_fragment>\n}` })); bulbs.frustumCulled = false; bulbs.renderOrder = 20; scene.add(bulbs);

  /* ---------- снег и золотые искры ---------- */
  const SN = calm ? 0 : small ? 260 : 420, SG = new THREE.BufferGeometry(), S = rng(12); SG.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: max(1, SN) * 3 }, () => S()), 3)); const SU = { uT: U.uT, uH: { value: 800 }, uSnow: { value: 0 }, uAge: { value: -1 } };
  const snow = new THREE.Points(SG, new THREE.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, vertexShader: `uniform float uT,uH,uSnow,uAge; varying float a; varying vec3 k; void main(){ vec3 s=position; float an=s.x*6.283+s.y*40.; vec3 p; if(uSnow>.5){ float f=fract(s.y-uT*(.05+.05*s.z)); p=vec3((s.x-.5)*15.+sin(uT*.6+an)*.35,f*10.-.6,mix(-4.,6.,s.z)); a=.85*smoothstep(0.,.06,f)*smoothstep(1.,.9,f); k=vec3(1.); gl_PointSize=uH*.07; }
 else { float t=uAge-s.z*1.2; float r=.6+2.9*sqrt(s.x); p=vec3(sin(an)*r,8.2-t*(1.1+s.y)-t*t*.12+1.2*s.z,cos(an)*r); a=smoothstep(0.,.2,t)*smoothstep(0.,.7,p.y)*(.45+.55*sin(uT*9.+an*3.)); k=vec3(1.,.8,.42); gl_PointSize=uH*.06; } vec4 m=viewMatrix*vec4(p,1.); gl_PointSize*=(.5+.8*fract(s.x*17.))/-m.z*1.6; gl_Position=projectionMatrix*m; if(a<=.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying float a; varying vec3 k; void main(){ float r=length(gl_PointCoord-.5)*2.; float q=smoothstep(1.,.35,r)*a; if(q<.01) discard; gl_FragColor=vec4(k,q);\n#include <colorspace_fragment>\n}' })); snow.frustumCulled = false; snow.renderOrder = 22; scene.add(snow);

  /* ---------- ёлка ---------- */
  const C = new THREE.Color(), WARM = { warm: '#ffb05a', white: '#fff0dc', color: '#ffbd86' };
  function set(next) {
    const id = (s) => JSON.stringify(['tree', 'color', 'flower', 'light', 'top', 'font'].map((k) => s[k]).concat((s.balls || []).map((b) => b.name))), same = tree && id(st) === id(next); st = { ...next, balls: next.balls.map((b) => ({ ...b })) }; look = LOOK[st.scene]; U.uA.value.set(look.sky[0]); U.uB.value.set(look.sky[1]); U.uC.value.set(look.low); look.bokeh.forEach((c, i) => U.uK.value[i].set(c)); U.uShine.value = look.shine; U.uWood.value = look.wood; floorM.color.set(look.table); key.color.set(look.key); SU.uSnow.value = look.wood; lamps.forEach((l) => l.color.set(WARM[st.light]));
    if (!same) {
      if (tree) { scene.remove(tree); tree.userData.dispose(); } tree = buildTree(st, fonts, small); scene.add(tree); mats = []; tree.traverse((o) => { for (const m of [o.material].flat()) if (m && !mats.includes(m)) { m.userData.env ??= m.envMapIntensity; mats.push(m); } });
      const D = tree.userData, L = [...D.lights, [D.tip, D.star === 1 ? '#ffd27a' : '#ffe2b0', 0.5]], P = aP.array, K = aC.array, B = aB.array; L.forEach(([p, c, r], i) => { P.set([p.x, p.y, p.z, r], i * 4); C.set(c); K.set([C.r, C.g, C.b], i * 3); B[i] = i === L.length - 1 ? 2.6 * D.star : mix(0.5, 0.72, r); }); aP.needsUpdate = aC.needsUpdate = aB.needsUpdate = true; LU.uSoft.value = st.tree === 'snow' ? 0.42 : st.tree === 'silver' ? 0.6 : 0.85; LG.instanceCount = L.length; LU.uTop.value = D.tip.y; pick = min(pick, D.balls.length - 1); renderer.shadowMap.needsUpdate = true;
    }
    place(); kick();
  }
  /** Камера: вся ёлка в рамке, а при zoom = 1 — один шар крупно. */
  function place(W = canvas.clientWidth, H = canvas.clientHeight, f = frame) {
    if (!tree || !W || !H) return; const a = f || { x: 0, y: 0, w: W, h: H }, D = tree.userData, cy = D.top / 2 + 0.05, half = tan((camera.fov * PI) / 360), hy = half * (a.h / H), hx = half * (a.w / H), z = ease(clamp(zoom)), b = D.balls[pick], ang = z ? yaw + turn(b.a - yaw) * z : yaw, pt = mix(pitch, 0.03, z), sn = sin(pt), cs = cos(pt); let need = 6;
    for (const [y, r] of [[D.top, 0.3], [6, 0.75], [4, 1.5], [1.7, 2.35], [0.9, 2.45], [0, 2.3]]) for (let i = 0; i < 16; i++) { const t = (i / 16) * PI * 2, x = cos(t) * r, zz = sin(t) * r, q = y - cy, near = q * sn + zz * cs; need = max(need, abs(q * cs - zz * sn) / hy + near, abs(x) / hx + near); }
    const c = new THREE.Vector3(0, cy, 0); if (z) { c.lerp(b.p, z); need = mix(need, b.r / (0.44 * min(hx, hy)) + 0.35, z ** 0.8); }
    camera.aspect = W / H; camera.position.set(c.x + sin(ang) * cs * need, c.y + sn * need, c.z + cos(ang) * cs * need); camera.lookAt(c); camera.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); camera.updateMatrixWorld();
    const p = new THREE.Vector3(0, 3.4, 0).project(camera); U.uW.value = W / H; U.uGlow.value.x = p.x / 2 + 0.5; U.uGlow.value.y = p.y / 2 + 0.5; const h = new THREE.Vector3(-sin(ang) * 9, 0, -cos(ang) * 9).project(camera); U.uHor.value = mix(clamp(h.y / 2 + 0.5, 0.04, 0.6), 0.1, z); U.uYaw.value = ang; SU.uH.value = H * (renderer.getPixelRatio()); LU.uSize.value = mix(1, 0.5, z);
  }

  /* ---------- ход времени ---------- */
  function step(dt) {
    T += dt; idle += dt; light += (goal - light) * (1 - exp(-dt * 1.7)); on = onGoal > on ? min(onGoal, on + dt * speed) : max(onGoal, on - dt * 1.4); if (waiter && on === onGoal) { const f = waiter; waiter = null; if (on === 1) burst = T; f(); }
    zoom += (zoomGoal - zoom) * (1 - exp(-dt * 3.2)); if (abs(zoomGoal - zoom) < 0.002) zoom = zoomGoal; if (!drag) { yaw += vYaw * dt; vYaw *= exp(-dt * 2.4); if (idle > 3 && !calm && !zoomGoal) yaw += (sin(T * 0.2) * 0.3 - turn(yaw)) * (1 - exp(-dt * 0.5)); } void fly;
    const g = on * (0.95 + 0.03 * sin(T * 1.7) + 0.02 * sin(T * 2.9)); lamps.forEach((l, i) => { const [x, y, z] = l.userData.p; l.position.set(x * cos(yaw) + z * sin(yaw), y, z * cos(yaw) - x * sin(yaw)); l.intensity = g * [7, 4.5][i] * mix(1, 0.35, light); });
    U.uT.value = T % 1000; U.uL.value = light; U.uGlow.value.z = on; LU.uOn.value = on; LU.uDay.value = look === LOOK.morning ? 0.8 : 0; const env = mix(0.2, 1, light); for (const m of mats) m.envMapIntensity = m.userData.env * env; floorM.envMapIntensity = 0.5 * env; key.intensity = mix(0.18, 1.7, light); rim.intensity = mix(0.3, 0.9, light); SU.uAge.value = T - burst; snow.visible = SN > 0 && (look.wood === 1 || T - burst < 9);
  }
  const draw = () => renderer.render(scene, camera);
  let shown = true; function tick(now) { raf = 0; if (held || document.hidden || !shown) return; const dt = min(0.12, (now - last) / 1000 || 0.016); frameCost += (now - last - frameCost) * 0.04; last = now; if (frameCost > 34 && dpr > 1 && frameCost < 200) { dpr = max(1, dpr * 0.85); frameCost = 20; renderer.setPixelRatio(dpr); size(); } step(dt); place(); draw(); if (!calm || drag || abs(light - goal) > 0.004 || on !== onGoal || zoom !== zoomGoal) kick(); }
  function kick() { if (!raf && !held) { if (calm) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function size() { if (held) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); place(); kick(); }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); }); new IntersectionObserver((l) => { shown = l.at(-1).isIntersecting; if (shown) { last = performance.now(); kick(); } }).observe(canvas); // вне экрана не рисуем

  /* ---------- пальцы: вращать ёлку, нажать на шар ---------- */
  const hit = (x, y) => { const b = canvas.getBoundingClientRect(), dir = camera.position.clone(); let best = -1, near = 1e9; tree.userData.balls.forEach((q, i) => { const c = q.p.clone().project(camera), e = q.p.clone().add(new THREE.Vector3(0, q.r, 0)).project(camera), r = max(24, abs(e.y - c.y) * b.height / 2 * 1.15), d = hypot((c.x / 2 + 0.5) * b.width + b.left - x, (0.5 - c.y / 2) * b.height + b.top - y), far = dir.distanceTo(q.p); if (d < r && far < dir.distanceTo(new THREE.Vector3(0, q.p.y, 0)) && d < near) { near = d; best = i; } }); return best; };
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; idle = 0; vYaw = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) { canvas.style.cursor = tree && hit(e.clientX, e.clientY) >= 0 ? 'pointer' : ''; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += abs(dx) + abs(dy); drag.x = e.clientX; drag.y = e.clientY; idle = 0; if (zoomGoal || drag.moved < 5) return; vYaw = dx * 0.25; yaw += dx * 0.0065; pitch = clamp(pitch + dy * 0.003, 0.01, 0.5); kick(); });
  canvas.addEventListener('pointerup', (e) => { if (drag && drag.moved < 9) onball?.(hit(e.clientX, e.clientY)); drag = null; kick(); }); canvas.addEventListener('pointercancel', () => { drag = null; });

  /* ---------- снимок и видео ---------- */
  function hold(w, h) { held = true; const keep = { yaw, pitch, light, goal, on, onGoal, zoom, zoomGoal, T, vYaw, pick, burst }; renderer.setPixelRatio(1); renderer.setSize(w, h, false); return () => { ({ yaw, pitch, light, goal, on, onGoal, zoom, zoomGoal, T, vYaw, pick, burst } = keep); held = false; renderer.setPixelRatio(dpr); last = performance.now(); size(); }; }
  return {
    set, setFrame(r) { const b = canvas.getBoundingClientRect(); frame = r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; place(); kick(); },
    /** Свет в комнате: 0 — только гирлянда, 1 — всё видно. */
    room(x, now) { goal = look.shine < 1 ? max(x, 0.62) : x; if (now) light = goal; kick(); },
    /** Гирлянда: сразу или бегущей волной снизу вверх. */
    all(v) { on = onGoal = v ? 1 : 0; waiter = null; kick(); }, run() { onGoal = 1; if (calm) on = 1; kick(); return new Promise((ok) => { waiter = ok; }); },
    /** Подлететь к шару; −1 — отойти ко всей ёлке. */
    focus(i) { idle = 0; vYaw = 0; if (i < 0) zoomGoal = 0; else { if (zoom > 0.5) zoom = min(zoom, 0.72); pick = i; zoomGoal = 1; } if (calm) zoom = zoomGoal; kick(); }, onball(f) { onball = f; }, sparkle() { burst = T; kick(); },
    snapshot(w, h, area, o = {}) { const back = hold(w, h); light = goal = look.shine < 1 ? 0.8 : o.light ?? 0.5; on = onGoal = 1; pitch = o.pitch ?? 0.06; yaw = o.yaw ?? 0; zoom = zoomGoal = o.ball === undefined ? 0 : 1; if (o.ball !== undefined) pick = o.ball; T = 3; burst = o.gold ? 0.6 : -99; step(0.0001); yaw = o.yaw ?? 0; place(w, h, area); draw(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); back(); return c; },
    /** Видео: гирлянда загорается, камера обходит ёлку. */
    film(w, h, area) { const back = hold(w, h); let t0 = 0; light = goal = look.shine < 1 ? 0.62 : 0.16; on = 0; onGoal = 0; zoom = zoomGoal = 0; T = 0; burst = -99; pitch = 0.05; return { next(t) { let d = max(0, t - t0); t0 = t; while (d > 0) { const s = min(d, 0.033); d -= s; if (T > 0.8 && !onGoal) { onGoal = 1; waiter = () => { goal = 0.55; }; } idle = 0; vYaw = 0; step(s); } yaw = -0.42 + 0.07 * T; place(w, h, area); draw(); return renderer.domElement; }, done() { waiter = null; back(); } }; },
    info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, dpr, cost: frameCost, light, on, zoom }),
  };
}
void sqrt;
