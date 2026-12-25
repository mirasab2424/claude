// Сцена торта: стол, комната с огоньками, пламя свечей, дуновение, дым и лепестки. Кадры для картинки и видео рисует этот же холст.
import { THREE, makeStage, petalMaterial, greenMaterial, rng } from '../assets/blooms.js?v=4';
import { buildCake } from './cake.js?v=1';
const { sin, cos, min, max, abs, PI, tan, sqrt, hypot, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;

export const LOOK = {
  evening: { sky: ['#5a2440', '#2a0f24'], low: '#170812', table: '#4a2430', bokeh: ['#ffb36b', '#ff8fb0', '#ffd9a0'], key: '#ffe6cc', shine: 1 },
  garden: { sky: ['#4f7a5c', '#1d3c30'], low: '#0d2119', table: '#6a4a30', bokeh: ['#ffe39a', '#c8eab0', '#ffc98a'], key: '#fff0d4', shine: 1 },
  night: { sky: ['#27386f', '#121a40'], low: '#090d24', table: '#26305c', bokeh: ['#ffd9a0', '#9fc0ff', '#ffffff'], key: '#f2ecff', shine: 1 },
  morning: { sky: ['#fbe9e4', '#eec9cd'], low: '#dba9b1', table: '#f1dfd6', bokeh: ['#ffffff', '#ffe3d2', '#ffd3e2'], key: '#fff4e6', shine: 0.55 },
};
const FALL = { blush: ['#f6b9ca', '#fbdbe2', '#e9bd62'], red: ['#c21a35', '#8f0f28', '#e9bd62'], white: ['#ffffff', '#f7ecd8', '#e9bd62'], lilac: ['#b99bd6', '#e4d6f2', '#e9bd62'], sunny: ['#ffd45c', '#ffb27a', '#fff1c4'] };

export async function createScene(canvas, fonts, { calm = false } = {}) {
  const stage = makeStage(canvas, { fov: 24, shadow: 2048, key: 1.9 }), { scene, camera, renderer } = stage, key = scene.children.find((x) => x.isDirectionalLight && x.castShadow), rim = scene.children.find((x) => x.isDirectionalLight && !x.castShadow);
  renderer.shadowMap.autoUpdate = false; key.position.set(-5.5, 9.5, 7); const small = min(innerWidth, innerHeight) < 600; let dpr = min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  const lamp = new THREE.PointLight('#ff9a42', 0, 14, 1.6), fill = new THREE.PointLight('#ffb066', 0, 12, 1.4); scene.add(lamp, fill);
  let cake = null, st = {}, look = LOOK.evening, frame = null, yaw = 0, pitch = 0.2, vYaw = 0, drag = null, idle = 9, light = 0.45, goal = 0.45, T = 0, wind = 0, blowing = 0, windX = 0, busy = false, fall = -99, frameCost = 16, onout = null, onpuff = null, raf = 0, last = 0, mats = [], life = [], power = [], puffs = [], order = [];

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
  const tableM = new THREE.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 1.2, alphaMap: fade, transparent: true, roughness: 0.9, envMapIntensity: 0.5 }), table = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-PI / 2), tableM); table.position.y = -1.2; table.receiveShadow = true; table.renderOrder = -5; scene.add(table);
  { const uv = table.geometry.attributes.uv; alphaUv: { tableM.alphaMap.channel = 0; void uv; } } // затухание и ткань делят одну развёртку, у ткани свой повтор

  /* ---------- пламя и дым ---------- */
  const N = 24, quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), buf = (n) => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n), geo = () => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv; g.instanceCount = 0; return g; };
  const FG = geo(), aPos = buf(3), aOn = buf(4); FG.setAttribute('aPos', aPos); FG.setAttribute('aOn', aOn); const FU = { uT: U.uT, uWind: { value: new THREE.Vector2() }, uHalo: { value: 0 }, uDay: { value: 0 } };
  const fire = (halo) => new THREE.ShaderMaterial({ uniforms: { ...FU, uHalo: { value: halo } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: halo ? THREE.OneMinusSrcColorFactor : THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec3 aPos; attribute vec4 aOn; uniform float uHalo,uT; varying vec2 v; varying vec4 vO; void main(){ v=uv; vO=aOn; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(0.,1.,0.); float s=aOn.z; vec3 p=uHalo>.5?aPos+(r*position.x+u*(position.y-.42))*1.6*s*aOn.x:aPos+r*position.x*.34*s+u*(position.y*.44*s*mix(.35,1.,aOn.x)-.03); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 v; varying vec4 vO; uniform float uT,uHalo,uDay; uniform vec2 uWind;
void main(){ float on=vO.x,sd=vO.y; if(on<.01) discard; if(uHalo>.5){ vec2 q=(v-.5)*2.; float r=length(q),a=(exp(-r*r*7.)*.3+exp(-r*r*46.)*.5)*vO.w; a*=smoothstep(1.,.5,r)*on*(.9+.1*sin(uT*11.+sd*7.)); gl_FragColor=vec4(vec3(1.,.5,.17)*a*mix(1.,.4,uDay),0.); }
 else { float y=clamp((v.y-.05)/.9,0.,1.),x=(v.x-.5)*2.; x-=uWind.x*y*y*1.1+(sin(uT*8.+sd*9.+y*3.5)*.09+sin(uT*17.+sd*5.+y*6.)*.04)*y; float t=y*(1.+.1*sin(uT*13.+sd*3.)+.45*uWind.y); if(t>=1.||y<=0.) discard; float w=.62*pow(t,.42)*pow(1.-t,.8)*1.15,d=1.-abs(x)/max(w,.001); if(d<=0.) discard;
  float a=smoothstep(0.,.42,d),core=smoothstep(.18,.85,d)*smoothstep(.02,.3,t); vec3 c=mix(vec3(1.,.36,.05),vec3(1.,.72,.24),core); c=mix(c,vec3(1.,.95,.76),smoothstep(.45,1.,d)*smoothstep(.12,.4,t)*smoothstep(1.02,.55,t)); float base=smoothstep(.2,.03,t); c=mix(c,vec3(.18,.32,1.),base*.8); a*=mix(1.,.45,base)*smoothstep(0.,.12,on); gl_FragColor=vec4(c*a,a*.75); }
 #include <colorspace_fragment>
 }` });
  const halos = new THREE.Mesh(FG, fire(1)), flames = new THREE.Mesh(FG, fire(0)); for (const [m, o] of [[halos, 20], [flames, 21]]) { m.frustumCulled = false; m.renderOrder = o; scene.add(m); }
  const SG = geo(), sPos = buf(3), sT = buf(2); SG.setAttribute('aPos', sPos); SG.setAttribute('aT', sT);
  const smoke = new THREE.Mesh(SG, new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 aPos; attribute vec2 aT; varying vec2 v; varying vec2 vT; uniform float uT; void main(){ v=uv; vT=vec2(uT-aT.x,aT.y); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); gl_Position=projectionMatrix*viewMatrix*vec4(aPos+r*position.x*1.1+vec3(0.,position.y*2.3-.04,0.),1.); }',
    fragmentShader: `varying vec2 v; varying vec2 vT; void main(){ float t=vT.x; if(t<0.||t>4.2) discard; float y=v.y,s=vT.y*6.3,x=(v.x-.5)*2.; float k=y*.9; float c=(sin(y*7.-t*2.6+s)*.34+sin(y*13.-t*3.7+s*2.)*.13)*k; float w=.035+.2*y*(.5+.25*t); float d=abs(x-c)/w; float a=exp(-d*d*1.6)*(.35+.65*smoothstep(.2,.9,d)*step(d,1.2)+.25); float rise=smoothstep(t*1.1+.05,t*1.1-.3,y)*smoothstep(-.2+(t-1.2)*.5,.1+(t-1.2)*.6,y); a*=rise*smoothstep(1.,.5,y)*smoothstep(4.2,1.6,t)*.5; gl_FragColor=vec4(vec3(.86,.87,.92),a); }` })); smoke.frustumCulled = false; smoke.renderOrder = 22; scene.add(smoke);

  /* ---------- падающие лепестки и золото ---------- */
  const PN = calm ? 0 : small ? 110 : 170, PG = new THREE.InstancedBufferGeometry(); { const p = [], n = 4; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = j / n, w = sqrt(max(0, 1 - (v * 1.9 - 0.95) ** 2)) * mix(0.7, 1, v); p.push(u * w * 0.5, v - 0.5, u * u * 0.2 + v * v * 0.16); } const id = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; id.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } PG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); PG.setIndex(id); }
  const pc = new THREE.InstancedBufferAttribute(new Float32Array(max(1, PN) * 3), 3), ps = new THREE.InstancedBufferAttribute(new Float32Array(max(1, PN) * 4), 4); { const R = rng(8); for (let i = 0; i < PN * 4; i++) ps.array[i] = R(); } PG.setAttribute('aC', pc); PG.setAttribute('aS', ps); PG.instanceCount = PN;
  const PU = { uA: { value: -1 } }, petals = new THREE.Mesh(PG, new THREE.ShaderMaterial({ uniforms: PU, side: THREE.DoubleSide, transparent: true, vertexShader: 'attribute vec3 aC; attribute vec4 aS; uniform float uA; varying vec3 vC; varying float vA; mat2 r(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); } void main(){ float t=uA-aS.x*3.2; float gold=step(.66,fract(aS.w*7.13)); float sp=mix(1.15,1.7,aS.y); vec3 p=position*mix(vec3(.24),vec3(.1,.16,.02),gold)*(.75+.5*aS.z); vec3 n=vec3(0.,0.,1.); float a=t*(1.4+2.5*aS.y)+aS.w*6.3; p.yz=r(a)*p.yz; n.yz=r(a)*n.yz; p.xz=r(a*.6+aS.z*6.)*p.xz; n.xz=r(a*.6+aS.z*6.)*n.xz; float an=aS.w*6.283,R=mix(1.2,6.2,sqrt(aS.z)); vec3 c=vec3(cos(an)*R+sin(t*1.6+an)*.35,7.2-t*sp,sin(an)*R*.8+cos(t*1.3+an)*.3); vA=smoothstep(0.,.3,t)*smoothstep(-1.2,-.7,c.y); vC=aC*(.62+.45*abs(n.y)+gold*pow(abs(n.z),6.)*.7); gl_Position=projectionMatrix*viewMatrix*vec4(p+c,1.); }', fragmentShader: 'varying vec3 vC; varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(vC,vA);\n#include <colorspace_fragment>\n}' })); petals.frustumCulled = false; petals.visible = false; petals.renderOrder = 15; scene.add(petals);

  /* ---------- торт ---------- */
  function set(next) {
    const same = cake && ['tiers', 'finish', 'cream', 'decor', 'tone', 'candles', 'font', 'name', 'age'].every((k) => st[k] === next[k]); st = { ...next }; look = LOOK[st.scene]; U.uA.value.set(look.sky[0]); U.uB.value.set(look.sky[1]); U.uC.value.set(look.low); look.bokeh.forEach((c, i) => U.uK.value[i].set(c)); U.uShine.value = look.shine; tableM.color.set(look.table); key.color.set(look.key);
    FALL[st.tone].forEach((c, i) => { const k = new THREE.Color(c); for (let j = i; j < PN; j += 3) pc.setXYZ(j, k.r, k.g, k.b); }); for (let j = 0; j < PN; j++) if ((ps.getW(j) * 7.13) % 1 >= 0.66) pc.setXYZ(j, 0.8, 0.52, 0.14); pc.needsUpdate = true;
    if (!same) { const on = cake ? max(...life) > 0.5 : true; if (cake) { scene.remove(cake); cake.userData.dispose(); } cake = buildCake(st, fonts, small); scene.add(cake); mats = []; cake.traverse((o) => { for (const m of [o.material].flat()) if (m && !mats.includes(m)) { m.userData.env ??= m.envMapIntensity; mats.push(m); } });
      const F = cake.userData.flames; life = F.map(() => (on ? 1 : 0)); power = F.map(() => 0); FG.instanceCount = F.length; F.forEach((f, i) => { aPos.setXYZ(i, f.p.x, f.p.y, f.p.z); }); aPos.needsUpdate = true; order = F.map((f, i) => [f.p.z + 0.35 * sin(i * 5), i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]); renderer.shadowMap.needsUpdate = true; }
    place(); kick();
  }
  /** Камера: торт целиком в рамке, рамка — часть экрана в точках холста. */
  function place(W = canvas.clientWidth, H = canvas.clientHeight, f = frame) {
    if (!cake || !W || !H) return; const a = f || { x: 0, y: 0, w: W, h: H }, D = cake.userData, cy = (D.top + D.bottom) / 2, half = tan((camera.fov * PI) / 360), hy = half * (a.h / H), hx = half * (a.w / H), sn = sin(pitch), cs = cos(pitch); let need = 4;
    for (const [y, r] of [[D.top, 0.35], ...D.levels.map(([y, r]) => [y + 0.25, r + 0.3]), [0.1, D.radius], [D.bottom, 1.25]]) for (let i = 0; i < 16; i++) { const t = (i / 16) * PI * 2, x = cos(t) * r, z = sin(t) * r, q = y - cy, near = q * sn + z * cs; need = max(need, abs(q * cs - z * sn) / hy + near, abs(x) / hx + near); }
    camera.aspect = W / H; camera.position.set(sin(yaw) * cs * need, cy + sn * need, cos(yaw) * cs * need); camera.lookAt(0, cy, 0); camera.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); camera.updateMatrixWorld();
    const p = D.glow.clone().project(camera); U.uW.value = W / H; U.uGlow.value.x = p.x / 2 + 0.5; U.uGlow.value.y = p.y / 2 + 0.5; const h = new THREE.Vector3(-sin(yaw) * 11, -1.2, -cos(yaw) * 11).project(camera); U.uHor.value = clamp(h.y / 2 + 0.5, 0.1, 0.75); U.uYaw.value = yaw;
  }

  /* ---------- ход времени ---------- */
  const lit = () => life.reduce((s, x) => s + (x > 0.5 ? 1 : 0), 0);
  function step(dt) {
    T += dt; idle += dt; light += (goal - light) * (1 - exp(-dt * 1.9)); blowing = max(0, blowing - dt * 2.2); wind += (blowing - wind) * (1 - exp(-dt * 9)); FU.uWind.value.set((windX || 0.7) * wind * 1.6 + 0.02 * sin(T * 1.3), wind * 1.3);
    if (!drag) { yaw += vYaw * dt; vYaw *= exp(-dt * 2.4); if (idle > 3 && !calm) yaw += (sin(T * 0.22) * 0.34 - yaw) * (1 - exp(-dt * 0.5)); }
    let sum = 0; order.forEach((i, k) => { const F = cake.userData.flames[i]; if (life[i] > 0.02) { if (blowing > 0.12 && busy) power[i] += dt * blowing * (1.5 - k / order.length); else power[i] = max(0, power[i] - dt * 0.25); if (busy && power[i] > 0.42 + 0.62 * (k / order.length)) puff(i); }
      const fl = life[i] * (1 - 0.35 * min(1, wind * 1.2)) * (0.93 + 0.07 * sin(T * 9 + i * 2.1) * sin(T * 5.3 + i)); aOn.setXYZW(i, fl, i * 0.37, F.s, 1 / sqrt(max(1, life.length * 0.7))); sum += fl; }); aOn.needsUpdate = true;
    const share = life.length ? sum / life.length : 0, glow = sqrt(share) * (0.94 + 0.04 * sin(T * 7.1) + 0.03 * sin(T * 12.7)); lamp.position.copy(cake.userData.glow); lamp.intensity = glow * mix(9, 3.2, light); fill.position.set(sin(yaw) * 3.2, cake.userData.glow.y + 0.5, cos(yaw) * 3.2 + 0.6); fill.intensity = glow * mix(5.2, 0.6, light);
    U.uT.value = T % 1000; U.uL.value = light; U.uGlow.value.z = share; FU.uDay.value = light * (look === LOOK.morning ? 1 : 0.4); const env = mix(0.16, 1, light); for (const m of mats) m.envMapIntensity = m.userData.env * env; tableM.envMapIntensity = 0.5 * env; key.intensity = mix(0.12, 1.75, light); rim.intensity = mix(0.18, 0.7, light);
    const age = T - fall; petals.visible = age >= 0 && age < 11 && PN > 0; PU.uA.value = age; if (busy && !lit()) { busy = false; onout?.(); }
  }
  function puff(i) { if (life[i] <= 0.02) return; life[i] = 0; power[i] = 0; const p = cake.userData.flames[i].p, n = puffs.length % N; puffs.push(i); sPos.setXYZ(n, p.x, p.y, p.z); sT.setXY(n, U.uT.value, (i * 0.37) % 1); sPos.needsUpdate = sT.needsUpdate = true; SG.instanceCount = min(N, puffs.length); onpuff?.(p.x / 2); }
  const draw = () => renderer.render(scene, camera);
  let held = false; let shown = true; function tick(now) { raf = 0; if (held || document.hidden || !shown) return; const dt = min(0.12, (now - last) / 1000 || 0.016); frameCost += (now - last - frameCost) * 0.04; last = now; if (frameCost > 34 && dpr > 1 && frameCost < 200) { dpr = max(1, dpr * 0.85); frameCost = 20; renderer.setPixelRatio(dpr); size(); } step(dt); place(); draw(); if (!calm || busy || drag || abs(light - goal) > 0.004) kick(); }
  function kick() { if (!raf && !held) { if (calm && !busy) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function size() { if (held) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); place(); kick(); }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); }); new IntersectionObserver((l) => { shown = l.at(-1).isIntersecting; if (shown) { last = performance.now(); kick(); } }).observe(canvas); // вне экрана не рисуем

  /* ---------- пальцы: вращать, а при зажжённых свечах — смахивать пламя ---------- */
  const near = (x, y, r) => { const b = canvas.getBoundingClientRect(); return cake.userData.flames.map((f, i) => { const q = f.p.clone().setY(f.p.y + 0.12).project(camera); return [hypot((q.x / 2 + 0.5) * b.width + b.left - x, (0.5 - q.y / 2) * b.height + b.top - y), i]; }).filter(([d, i]) => d < r && life[i] > 0.02).sort((a, b2) => a[0] - b2[0]).map((x2) => x2[1]); };
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, wipe: busy && near(e.clientX, e.clientY, 90).length > 0, moved: 0 }; idle = 0; vYaw = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += abs(dx) + abs(dy); drag.x = e.clientX; drag.y = e.clientY; idle = 0; if (busy) { const hit = near(e.clientX, e.clientY, 34); if (hit.length) drag.wipe = true; if (drag.wipe) { windX = clamp(dx / 8, -1, 1) || windX; blowing = max(blowing, min(0.1, abs(dx) * 0.02)); if (abs(dx) + abs(dy) > 1) hit.forEach(puff); kick(); return; } } vYaw = dx * 0.25; yaw += dx * 0.0065; pitch = clamp(pitch + dy * 0.004, 0.02, 0.95); kick(); });
  const up = () => { if (drag && busy && drag.moved < 8) near(drag.x, drag.y, 44).slice(0, 1).forEach(puff); drag = null; kick(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; });

  /* ---------- снимок и видео ---------- */
  function hold(w, h) { held = true; const keep = { yaw, pitch, light, goal, life: [...life], fall, T, vYaw, busy, sm: SG.instanceCount }; busy = false; renderer.setPixelRatio(1); renderer.setSize(w, h, false); return () => { ({ yaw, pitch, light, goal, fall, T, vYaw, busy } = keep); life = keep.life; SG.instanceCount = keep.sm; blowing = wind = 0; held = false; renderer.setPixelRatio(dpr); last = performance.now(); size(); }; }
  const shot = (w, h, area) => { place(w, h, area); draw(); };
  return {
    set, setFrame(r) { const b = canvas.getBoundingClientRect(); frame = r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; place(); kick(); },
    /** Свет в комнате: 0 — только свечи, 1 — всё видно. */
    room(x, now) { x = look.shine < 1 ? max(x, 0.6) : x; goal = x; if (now) light = x; kick(); },
    /** Сразу зажечь или погасить без дыма. */
    all(on) { life = life.map(() => (on ? 1 : 0)); power = power.map(() => 0); busy = false; SG.instanceCount = 0; fall = -99; kick(); },
    /** Свечи загораются по очереди. each — на каждый огонёк. */
    async ignite(each) { busy = false; const L = [...order].reverse(); for (const i of L) { life[i] = 1; power[i] = 0; each?.(cake.userData.flames[i].p.x / 2); kick(); if (!calm) await new Promise((ok) => setTimeout(ok, 130)); } },
    /** Ждать дуновения: теперь свечи можно задуть. */
    wait() { busy = true; kick(); }, stop() { busy = false; },
    blow(p) { blowing = max(blowing, clamp(p)); if (!windX) windX = 0.7; idle = 0; kick(); }, onout(f) { onout = f; }, onpuff(f) { onpuff = f; }, petals() { fall = T; kick(); }, get lit() { return lit(); },
    snapshot(w, h, area, o = {}) { const back = hold(w, h); life = life.map(() => 1); light = goal = o.light ?? 0.42; pitch = o.pitch ?? 0.2; yaw = o.yaw ?? 0; fall = -99; T = 3; SG.instanceCount = 0; if (o.lit === false) life = life.map(() => 0); step(0.0001); yaw = o.yaw ?? 0; if (o.fall) { petals.visible = PN > 0; PU.uA.value = o.fall; } shot(w, h, area); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); back(); return c; },
    /** Видео: свечи горят, на blowAt секунде их задувают, зажигается свет и летят лепестки. */
    film(w, h, area, { blowAt = 5.4 } = {}) { const back = hold(w, h); let t0 = 0, done = false; life = life.map(() => 1); power = power.map(() => 0); light = goal = look.shine < 1 ? 0.6 : 0.12; fall = -99; T = 0; pitch = 0.17; SG.instanceCount = 0; puffs = []; busy = false; return { blowAt, next(t) { let d = max(0, t - t0); t0 = t; while (d > 0) { const s = min(d, 0.033); d -= s; yaw = -0.32 + 0.09 * T; vYaw = 0; if (T > blowAt && T < blowAt + 1.5 && lit()) { busy = true; blowing = 1; windX = 0.8; } else if (!lit() && !done) { done = true; goal = 0.95; fall = T; } step(s); } yaw = -0.32 + 0.09 * T; shot(w, h, area); return renderer.domElement; }, done: back }; },
    info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, dpr, cost: frameCost, lit: lit(), light }),
  };
}
