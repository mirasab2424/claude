// Луг: трава, цветы, небо с горами, бабочки и светлячки. Свои шейдеры: на поле больше тысячи цветов и десятки тысяч травинок.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, io = (t) => t * t * (3 - 2 * t), TAU = Math.PI * 2;
const rgb = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const FIELD = 13; // половина стороны карты «где цветы» — под ними трава ниже и темнее

export const LOOK = {
  dawn: { top: '#6f86c9', low: '#ffd9c2', fog: '#f0c4bd', root: '#1f3f28', tip: '#8fae5c', sun: '#ffe3c0', dir: [-0.55, 0.42, -0.7], amb: 0.76, glow: 0, hill: '#8f86b0', snow: '#ffe9e2', ink: '#ffffff', shade: '#1b2a20', fly: '#fff0c8' },
  day: { top: '#3f8fd8', low: '#d6efff', fog: '#c3e2ea', root: '#1d4a1c', tip: '#7fb23c', sun: '#fffbe8', dir: [0.4, 0.8, 0.35], amb: 0.7, glow: 0, hill: '#7fa3bd', snow: '#ffffff', ink: '#ffffff', shade: '#16351a', fly: '#ffffff' },
  night: { top: '#0b1030', low: '#38406f', fog: '#1d2547', root: '#0c2030', tip: '#2f6f68', sun: '#b9c8ff', dir: [0.5, 0.6, -0.5], amb: 0.55, glow: 0.36, hill: '#1a2145', snow: '#5a679c', ink: '#ffffff', shade: '#060b18', fly: '#ffe08a' },
};
const U = { uTime: { value: 0 }, uWind: { value: 1 }, uTouch: { value: new THREE.Vector3(99, 0, 0) }, uFog: { value: rgb('#ffffff') }, uRange: { value: new THREE.Vector2(9, 34) }, uSun: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() }, uAmb: { value: 0.6 }, uGlow: { value: 0 }, uRoot: { value: rgb('#000000') }, uTip: { value: rgb('#000000') }, uMask: { value: null }, uFly: { value: 1 } };
const COMMON = `uniform float uTime,uWind; uniform vec3 uTouch;
vec2 sway(vec2 p,float ph){ float g=sin(p.x*.35+p.y*.22-uTime*1.15)*.5+.5; vec2 w=vec2(.16+.3*g*g,.05)*uWind; w+=vec2(sin(uTime*2.1+ph+p.x),cos(uTime*1.7+ph*1.3))*.045*uWind; vec2 d=p-uTouch.xy; float l=length(d)+.001; return w+d/l*uTouch.z*smoothstep(1.7,.0,l)*.75; }`;
const FOG = 'uniform vec3 uFog; uniform vec2 uRange; varying float vDist;';

/* ---------- цветы ---------- */
// Каждый вид собирается дважды: подробно (для ближних к зрителю) и просто (для остального луга).
const G1 = [0.2, 0.36, 0.14], G2 = [0.36, 0.54, 0.24], YOLK = [1, 0.76, 0.1], AMBER = [0.93, 0.5, 0.04], DARK = [0.13, 0.07, 0.13], CREAM = [0.95, 0.88, 0.55];
const jit = (k, n = 1) => { const s = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }, mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
function build(make, q) {
  const pos = [], col = [], part = [], surf = [], idx = [];
  // f(u −1…1, v 0…1) → [точка, цвет, красится ли, это головка, затенение]
  const grid = (nu, nv, f) => { const s = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = (i / nu) * 2 - 1, v = j / nv, [p, c, t, h, ao = 1] = f(u, v); pos.push(...p); col.push(...(c || [1, 1, 1])); part.push(t, h); surf.push(u, v, ao); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  make(grid, q); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 2)); g.setAttribute('surf', new THREE.Float32BufferAttribute(surf, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const outline = (v, m, b) => (v < m ? mix(b, 1, Math.sin((v / m) * 1.5708)) : Math.sqrt(Math.max(0, 1 - ((v - m) / (1 - m)) ** 2)));
/** Лепесток-язычок: растёт от центра наружу, e0 → e1 — наклон у основания и у кончика. */
const tongue = (grid, nu, nv, { a, L, W, e0, e1, r0 = 0.1, y = 0, m = 0.6, b = 0.4, cup = 0, fold = 0, wave = 0, ph = 0, ao = 0.55, twist = 0 }) => grid(nu, nv, (u, t) => {
  const v = 1 - (1 - t) ** 1.6; let d = r0, h = y; for (let i = 0; i < 8; i++) { const e = mix(e0, e1, ((i + 0.5) / 8) * v); d += (Math.cos(e) * v * L) / 8; h += (Math.sin(e) * v * L) / 8; }
  const w = W * outline(v, m, b) * u; h += cup * u * u * outline(v, m, b) - fold * (1 - Math.abs(u)) * v * (1 - v) * 4 + wave * Math.sin(u * 5 + v * 6 + ph) * v * v + twist * u * v; return [[Math.cos(a) * d - Math.sin(a) * w, h, Math.sin(a) * d + Math.cos(a) * w], null, 1, 1, mix(ao, 1, Math.min(1, v * 1.7))];
});
/** Лепесток-чаша: часть поверхности вокруг оси (мак, тюльпан, роза). */
const bowl = (grid, nu, nv, { a, half, r, h, w = () => 1, round = 0.2, wave = 0, ph = 0, ao = (v) => mix(0.5, 1, v) }) => grid(nu, nv, (u, v) => { const q = v * (1 - round * u ** 4), k = a + u * half * w(v), z = wave * v ** 3 * (Math.sin(u * 7 + ph) + 0.5 * Math.sin(u * 15 + ph * 2)), R = r(q, u) + z * 0.6; return [[Math.cos(k) * R, h(q, u) + z, Math.sin(k) * R], null, 1, 1, ao(v, u)]; });
const dome = (grid, r, y, k, c, c2, n = 10) => grid(n, 4, (u, v) => { const a = u * Math.PI, s = Math.sin(v * 1.6) * r; return [[Math.cos(a) * s, y + Math.cos(v * 1.6) * r * k, -Math.sin(a) * s], mix3(c, c2, v), 0, 1, mix(1, 0.6, v)]; });
/** Зёрнышки серединки по спирали подсолнуха. */
const seeds = (grid, n, r, y, k, s, c, c2) => { for (let i = 0; i < n; i++) { const f = Math.sqrt((i + 0.5) / n), a = i * 2.39996, d = f * r, h = y + Math.sqrt(1 - f * f * 0.9) * r * k; grid(4, 2, (u, v) => { const q = u * Math.PI, z = Math.sin(v * 1.7) * s; return [[Math.cos(a) * d + Math.cos(q) * z, h + Math.cos(v * 1.7) * s * 1.5, Math.sin(a) * d - Math.sin(q) * z], mix3(c, c2, clamp(f * 0.8 + v * 0.3)), 0, 1, mix(1, 0.5, v)]; }); } };
/** Тычинки: тонкая ножка и пыльник. */
const stamens = (grid, n, r0, r1, h0, h1, c, tip, s = 0.028) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, R = r1 * (0.75 + 0.25 * jit(i)), H = h1 * (0.88 + 0.14 * jit(i, 2)); grid(1, 3, (u, v) => { const d = mix(r0, R, v * v), w = u * 0.007; return [[Math.cos(a) * d - Math.sin(a) * w, mix(h0, H, v), Math.sin(a) * d + Math.cos(a) * w], c, 0, 1, mix(0.5, 1, v)]; }); grid(4, 3, (u, v) => { const q = u * Math.PI, z = Math.sin(v * Math.PI) * s; return [[Math.cos(a) * R + Math.cos(q) * z, H + (0.5 - v) * s * 3, Math.sin(a) * R - Math.sin(q) * z], tip, 0, 1]; }); } };
const calyx = (grid, r, y0, y1, c = G1, c2 = G2, n = 8) => grid(n, 4, (u, v) => { const a = u * Math.PI, s = Math.sin(v * 2.1 + 0.25) * r; return [[Math.cos(a) * s, mix(y0, y1, v), -Math.sin(a) * s], mix3(c, c2, v), 0, 1, 0.8]; });
const stem = (grid, q, leaves, rad = 0.024) => {
  grid(q ? 7 : 3, q ? 5 : 3, (u, v) => { const a = u * Math.PI, r = rad * (1.25 - 0.35 * v); return [[Math.cos(a) * r, v, -Math.sin(a) * r], mix3(G1, G2, v), 0, 0, mix(0.35, 1, v)]; });
  for (const [a, y, L, W, up, drop] of q ? leaves : leaves.slice(0, 2)) grid(q ? 4 : 2, q ? 8 : 4, (u, v) => { const w = W * outline(v, 0.4, 0.25) * u, d = L * v * (1 - 0.15 * v), h = y + up * v - drop * v * v + Math.abs(u) * W * 0.45 * (1 - v); return [[Math.cos(a) * d - Math.sin(a) * w, h, Math.sin(a) * d + Math.cos(a) * w], mix3(G1, G2, v * 0.8 + 0.1 * (1 - Math.abs(u))), 0, 0, mix(0.5, 1, v)]; });
};
const LEAF = [[0.4, 0.22, 0.42, 0.05, 0.4, 0.2], [3.3, 0.36, 0.36, 0.045, 0.34, 0.18], [1.9, 0.5, 0.28, 0.035, 0.26, 0.14]], BLADE = [[0.3, 0.02, 0.36, 0.085, 0.85, 0.2], [3.2, 0.02, 0.32, 0.08, 0.72, 0.16]];
const KINDS = {
  daisy(g, q) { stem(g, q, LEAF, 0.02); calyx(g, 0.2, -0.13, 0.02); const n = q ? 13 : 9; for (const s of [0, 1]) for (let k = 0; k < n; k++) { const i = k + s * 40; tongue(g, q ? 4 : 2, q ? 8 : 4, { a: ((k + s * 0.5 + jit(i) * 0.13) / n) * TAU, L: 0.8 * (1 + jit(i, 2) * 0.07) - s * 0.03, W: q ? 0.115 : 0.15, e0: 0.32 - s * 0.16, e1: -0.3 + jit(i, 3) * 0.22, r0: 0.16, y: 0.02 - s * 0.03, m: 0.68, b: 0.45, cup: -0.02, fold: 0.012, twist: jit(i, 4) * 0.03, ao: s ? 0.5 : 0.66 }); } dome(g, 0.235, 0, 0.5, YOLK, AMBER, q ? 14 : 8); if (q) seeds(g, 90, 0.225, 0.005, 0.5, 0.019, YOLK, AMBER); },
  poppy(g, q) { stem(g, q, LEAF, 0.018); for (let k = 0; k < 4; k++) { const o = k < 2; bowl(g, q ? 16 : 6, q ? 9 : 4, { a: k * Math.PI + (o ? 0 : 1.5708 - Math.PI * 2) + jit(k) * 0.1, half: o ? 1.3 : 1.12, w: (v) => mix(0.55, 1, Math.min(1, v * 2)), r: (v) => 0.05 + (o ? 0.92 : 0.8) * Math.sin(v * 1.4), h: (v) => -0.02 + (o ? 0.42 : 0.52) * v ** 1.7 + (o ? 0 : 0.03), round: 0.16, wave: q ? 0.05 : 0.035, ph: k * 2.1, ao: (v) => mix(0.6, 1, v) }); } calyx(g, 0.12, 0, 0.26, [0.42, 0.52, 0.28], [0.62, 0.7, 0.42], q ? 12 : 6); g(q ? 16 : 6, 1, (u, v) => { const a = u * Math.PI, r = v * 0.125 * (1 + (q ? 0.1 * Math.cos(a * 8) : 0)); return [[Math.cos(a) * r, 0.275 - v * 0.02, -Math.sin(a) * r], mix3([0.3, 0.26, 0.2], [0.72, 0.76, 0.5], v), 0, 1]; }); if (q) stamens(g, 44, 0.1, 0.27, 0.04, 0.23, DARK, [0.2, 0.12, 0.2]); else g(8, 1, (u, v) => { const a = u * Math.PI, r = mix(0.1, 0.27, v); return [[Math.cos(a) * r, 0.1 + v * 0.1, -Math.sin(a) * r], DARK, 0, 1]; }); },
  corn(g, q) { stem(g, q, LEAF.map((l) => [l[0], l[1], l[2] * 1.2, l[3] * 0.6, l[4] * 1.3, l[5]]), 0.018); calyx(g, 0.17, -0.34, 0.03, [0.22, 0.34, 0.16], [0.4, 0.5, 0.26], q ? 12 : 6); const n = q ? 11 : 8;
    // краевые цветки — воронки с зубцами
    for (let k = 0; k < n; k++) { const a = ((k + jit(k) * 0.18) / n) * TAU, L = 0.84 * (1 + jit(k, 2) * 0.08), e = 0.42 + jit(k, 3) * 0.16; g(10, q ? 6 : 3, (u, v) => { const lobe = Math.abs(((u + 1) * 2.5) % 1 - 0.5) * 2, l = v * (1 - 0.34 * lobe * v ** 3) * (1 - 0.12 * u * u), w = u * (0.03 + 0.27 * v ** 1.5), d = 0.1 + l * L * Math.cos(e), h = l * L * Math.sin(e) - 0.24 * l * l + (1 - Math.abs(u)) * -0.09 * Math.sin(v * 2.6) + 0.05; return [[Math.cos(a) * d - Math.sin(a) * w, h, Math.sin(a) * d + Math.cos(a) * w], null, 1, 1, mix(0.45, 1, v)]; }); }
    for (let k = 0; k < (q ? 9 : 5); k++) tongue(g, 2, q ? 5 : 3, { a: k * 2.39996, L: 0.36 + jit(k) * 0.05, W: 0.045, e0: 1.25, e1: 0.5, r0: 0.05, y: 0.02, m: 0.7, ao: 0.4 }); if (q) stamens(g, 22, 0.05, 0.2, 0.02, 0.32, [0.42, 0.22, 0.6], [0.24, 0.1, 0.36], 0.022); else dome(g, 0.14, 0.08, 1.1, [0.36, 0.18, 0.52], [0.26, 0.12, 0.4], 6); },
  tulip(g, q) { stem(g, q, BLADE, 0.032); for (let k = 0; k < 6; k++) { const o = k < 3, R = o ? 0.4 : 0.35; bowl(g, q ? 10 : 4, q ? 11 : 5, { a: ((k + (o ? 0 : 0.5)) / 3) * TAU + jit(k) * 0.05, half: o ? 0.98 : 0.92, w: (v) => outline(v, 0.45, 0.6) * (v > 0.9 ? 1.02 : 1), r: (v, u) => 0.03 + R * Math.sin(Math.min(1, v * 1.02) * 2.15) ** 0.75 * (1 - 0.05 * u * u) + (o ? 0.09 : 0.03) * v ** 5, h: (v, u) => -0.02 + (o ? 0.98 : 1.03) * v ** 1.12 - 0.03 * (1 - Math.abs(u)) * v, round: 0.03, wave: 0.008, ph: k, ao: (v) => mix(0.62, 1, v) }); } calyx(g, 0.05, 0.02, 0.4, [0.5, 0.62, 0.3], [0.8, 0.82, 0.45], 6); if (q) stamens(g, 6, 0.05, 0.13, 0.02, 0.42, CREAM, [0.24, 0.14, 0.2], 0.035); },
  rose(g, q) { stem(g, q, LEAF.map((l) => [l[0], l[1], l[2] * 0.95, l[3] * 2, l[4] * 0.8, l[5]]), 0.026); for (let k = 0; k < 5; k++) tongue(g, 2, 4, { a: (k / 5) * TAU + 0.3, L: 0.36, W: 0.06, e0: 0.1, e1: -0.7, r0: 0.05, y: -0.06, m: 0.3 }); const n = q ? 24 : 13; for (let i = 0; i < n; i++) { const f = i / (n - 1), R = 0.07 + 0.66 * f ** 1.15, H = 0.66 - 0.36 * f ** 1.4; bowl(g, q ? 8 : 4, q ? 8 : 4, { a: i * 2.39996 + jit(i) * 0.15, half: mix(1.5, 0.72, Math.sqrt(f)), w: (v) => mix(0.5, 1, Math.sin(Math.min(1, v * 1.5) * 1.57)), r: (v) => 0.03 + R * Math.sin(v * 1.5) ** mix(0.45, 0.85, f) + (0.03 + 0.1 * f) * v ** 7, h: (v, u) => -0.08 + H * v ** mix(0.9, 1.25, f) + 0.09 * f - (0.02 + 0.09 * f) * v ** 9 - 0.03 * u * u * v, round: 0.18, wave: 0.01 + 0.012 * f, ph: i * 1.7, ao: (v) => mix(0.42, 1, v ** 1.2) * mix(0.9, 1, f) }); } },
  orchid(g, q) { const a = q ? 8 : 4, b = q ? 9 : 5; stem(g, q, BLADE.map((l) => [l[0], l[1], l[2], l[3], l[4] * 0.5, l[5]]), 0.022); for (const [i, t] of [-1.5708, 0.72, 2.42].entries()) tongue(g, a, b, { a: t, L: 0.86, W: 0.28, e0: 0.1, e1: -0.18, r0: 0.03, y: -0.02, m: 0.52, b: 0.3, cup: 0.05, fold: 0.02, ph: i, ao: 0.62 }); for (const t of [-0.2, 3.34]) tongue(g, a + 2, b, { a: t, L: 0.92, W: 0.56, e0: 0.26, e1: -0.24, r0: 0.02, y: 0.03, m: 0.56, b: 0.16, cup: -0.07, wave: 0.018, ph: t, ao: 0.68 });
    const lip = [0.72, 0.08, 0.36], lip2 = [0.9, 0.2, 0.5]; for (const [t, L, W, e] of [[1.5708, 0.5, 0.17, 0.5], [0.7, 0.3, 0.13, 1.0], [2.44, 0.3, 0.13, 1.0]]) grid0(g, a, b, { a: t, L, W, e0: e, e1: e - 0.9, r0: 0.05, y: 0.07, m: 0.6, b: 0.4, cup: 0.06 }, lip, lip2); dome(g, 0.07, 0.12, 1.5, [1, 0.96, 0.9], [0.95, 0.7, 0.2], 8); },
};
const grid0 = (g, nu, nv, o, c, c2) => tongue((a, b, f) => g(a, b, (u, v) => { const [p, , , , ao] = f(u, v); return [p, mix3(c, c2, v), 0, 1, ao]; }), nu, nv, o);
const CAP = 1300, BIG = 1e6, SUN = 'uniform vec3 uSun,uDir; uniform float uAmb,uGlow;';
const flowerMat = (kind) => new THREE.ShaderMaterial({ uniforms: { ...U, uKind: { value: kind } }, side: THREE.DoubleSide, vertexShader: `${COMMON}
attribute vec3 color,surf; attribute vec2 part; attribute vec4 iA,iB; attribute vec3 iC; varying vec3 vCol,vN,vS,vV,vTint; varying vec2 vPart; varying float vDist,vRnd;
void main(){ float t=uTime-iB.x, g=t<0.?0.:1.-pow(1.-min(t/1.2,1.),3.); float o=smoothstep(.35,1.7,t); vec3 p=position,n=normal; vec2 at=iA.xy; float tall=iB.w*g; vec2 s=sway(at,iB.z);
 if(part.y>.5){ float r=length(p.xz),l=length(p); if(o<1.&&p.y>-.01){ float a0=atan(p.y,r),f=atan(p.z,p.x),k=(1.-o)*smoothstep(.02,.25,l),a1=mix(a0,1.1+.25*a0,k); f+=k*1.3*l; p=vec3(cos(a1)*cos(f),sin(a1),cos(a1)*sin(f))*l; }
  p*=iA.z*g*mix(.6,1.,o)*(1.+.12*sin(min(max(t-1.2,0.)*5.,3.14159))); }
 else { p.xz*=.55; p.y*=tall; }
 float c=cos(iA.w),q=sin(iA.w); p.xz=mat2(c,q,-q,c)*p.xz; n.xz=mat2(c,q,-q,c)*n.xz;
 if(part.y>.5){ float a=.12+iB.y*.36+s.y*.6, b=-s.x*.9; float ca=cos(a),sa=sin(a); p.yz=mat2(ca,sa,-sa,ca)*p.yz; n.yz=mat2(ca,sa,-sa,ca)*n.yz; ca=cos(b); sa=sin(b); p.xy=mat2(ca,sa,-sa,ca)*p.xy; n.xy=mat2(ca,sa,-sa,ca)*n.xy; p.y+=tall; p.xz+=s*tall; }
 else { float v=position.y; p.xz+=s*tall*v*v; }
 vec3 w=vec3(p.x+at.x,p.y,p.z+at.y); vec4 m=viewMatrix*vec4(w,1.); vDist=-m.z; vCol=color; vTint=iC; vN=n; vS=surf; vPart=part; vV=cameraPosition-w; vRnd=iB.y; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `${FOG} ${SUN} uniform int uKind; varying vec3 vCol,vN,vS,vV,vTint; varying vec2 vPart; varying float vRnd;
float line(float x){ float w=fwidth(x); return (1.-smoothstep(0.,.32,abs(fract(x)-.5)))*(1.-smoothstep(.25,.7,w)); }
void main(){ vec3 n=normalize(vN),e=normalize(vV); if(!gl_FrontFacing) n=-n; float u=vS.x,v=vS.y; vec3 c=vCol; float thin=.25,soft=0.;
 if(vPart.x>.5){ vec3 k=vTint*(.94+.1*vRnd); float white=min(k.r,min(k.g,k.b)); vec3 deep=mix(k,k*k,.6)*.96; thin=.62; soft=.16;
  if(uKind==0){ c=mix(mix(deep,vec3(.8,.84,.55)*k,.6),k,smoothstep(0.,.5,v))*.97; c*=1.-.13*line(u*2.)*smoothstep(1.02,.6,v)-.1*exp(-u*u*18.)*smoothstep(1.,.3,v)-.12*smoothstep(.7,1.,abs(u)); thin=.42; }
  else if(uKind==1){ c=mix(deep*.8,k,smoothstep(.1,.85,v)); float cr=sin(u*47.+3.*sin(v*9.+u*4.))*.5+.5*sin(u*83.+v*14.); c*=1.+.05*cr*smoothstep(.1,.5,v)*smoothstep(9.,2.,vDist)-.12*exp(-u*u*30.)*(1.-v); c+=vec3(.08,.05,.03)*smoothstep(.8,1.,v); c=mix(c,vec3(.1,.04,.09),smoothstep(.36,.2,v+.05*abs(u))*(1.-.75*white)); thin=.8; }
  else if(uKind==2){ c=mix(mix(deep,vec3(.42,.2,.62),.35),k,smoothstep(.05,.6,v)); c+=.1*smoothstep(.7,1.,v); c*=1.-.12*line(u*4.); thin=.5; }
  else if(uKind==3){ c=mix(mix(deep,k,.55),k*1.04,smoothstep(.1,.8,v)); c=mix(c,vec3(.93,.9,.5),smoothstep(.24,.0,v)*.8); c=mix(c,k*k,.18*exp(-u*u*9.)*smoothstep(.95,.4,v)); c*=1.-.07*line(u*9.); c+=.07*smoothstep(.75,1.,abs(u)); thin=.95; soft=.2; }
  else if(uKind==4){ c=mix(deep*mix(k,vec3(1.),.6),k,smoothstep(.1,.9,v)); c+=.1*smoothstep(.86,1.,v); c*=1.-.05*line(u*7.); thin=.4; soft=.24; }
  else { c=mix(k,vec3(1.),.22*smoothstep(.2,.9,v)); float ve=line(u*6.+.12*sin(v*14.))*smoothstep(1.,.35,v); c=mix(c,k*k*.9,.34*ve); c=mix(c,vec3(1.,.95,.8),.45*smoothstep(.2,.0,v)); thin=.6; } }
 else if(vPart.y<.5){ c*=1.+.22*exp(-u*u*40.)-.06*line(u*4.); c.r+=.05*vRnd; thin=.55; }
 float d=dot(n,uDir),lit=max(d,0.),through=max(-d,0.)*thin,sky=n.y*.5+.5,ao=vS.z,rim=pow(1.-abs(dot(n,e)),3.);
 vec3 amb=mix(vec3(.62,.72,.56),vec3(.98,1.,1.1),sky)*(uAmb+.06); vec3 col=c*(amb*mix(.55,1.,ao)+uSun*(lit*.5+through*.55)*mix(.6,1.,ao));
 col+=through*uSun*c*c*.25; col*=mix(c,vec3(1.),mix(.72,1.,ao)); col+=soft*rim*mix(c,vec3(1.),.4)*uAmb; vec3 h=normalize(uDir+e); col+=uSun*pow(max(dot(n,h),0.),28.)*.07;
 col+=c*uGlow*vPart.y*mix(.6,1.,ao); col=mix(col,vec3(1.)-exp(-col*1.35)*1.04,smoothstep(.7,1.2,max(col.r,max(col.g,col.b)))*.85);
 gl_FragColor=vec4(mix(col,uFog,smoothstep(uRange.x,uRange.y,vDist)*.9),1.); }` });

export function createScene(canvas, { calm = false, light = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1.6 : 2)); renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.05, 300); let look = LOOK.dawn, time = 'dawn', size = [1, 1], frame = null;

  /* ---------- небо и горы ---------- */
  const skyU = { top: { value: rgb('#000000') }, low: { value: rgb('#000000') }, hill: { value: rgb('#000000') }, snow: { value: rgb('#000000') }, sun: U.uSun, dir: U.uDir, fog: U.uFog, night: { value: 0 }, uTime: U.uTime };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,low,hill,snow,sun,dir,fog; uniform float night,uTime; varying vec3 v; float h(float x){return fract(sin(x*127.1)*43758.5);} float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);} float h3(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*24634.6);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i),h3(i+vec2(1,0)),f.x),mix(h3(i+vec2(0,1)),h3(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){ vec3 d=normalize(v); float e=d.y; vec3 c=mix(low,top,pow(clamp(e*1.7,0.,1.),.62)); vec3 s=normalize(vec3(dir.x,min(dir.y,.34),-abs(dir.z)-.35)); float k=max(dot(d,s),0.); c+=sun*(pow(k,3200.)*1.1+pow(k,20.)*.26*(1.-night*.6)); 
 vec2 cp=d.xz/(max(e,.0)+.16)*1.1+vec2(uTime*.006,3.); float cl=0.,th=0.; if(e>.06){ cl=smoothstep(.47,.8,fb(cp))*smoothstep(.06,.24,e); if(cl>.01) th=fb(cp+dir.xz*.25); } c=mix(c,mix(mix(low,vec3(1.),.35)*.95,mix(sun,vec3(1.),.7),smoothstep(.7,.42,th)),cl*(night>.5?.18:.85));
 if(night>.5){ vec2 g=vec2(atan(d.x,d.z)*70.,e*90.); vec2 q=floor(g); float r=h2(q); c+=smoothstep(.32,.0,length(fract(g)-.5))*step(.965,r)*(.3+.7*h2(q+7.))*smoothstep(.05,.3,e); }
 float a=atan(d.x,-d.z); float m=.035+.1*n(a*5.+3.)+.045*n(a*13.)+.016*n(a*37.); float w=smoothstep(m+.002,m-.002,e); vec3 mt=mix(hill,snow,smoothstep(.085,.13,e+.02*n(a*60.+e*90.))); c=mix(c,mix(fog,mt,smoothstep(-.01,.12,e)),w);
 float f=.018+.022*n(a*9.+20.); c=mix(c,mix(fog,hill*.8,.45),smoothstep(f+.002,f-.002,e)); gl_FragColor=vec4(mix(c,fog,smoothstep(.012,-.01,e)),1.); }` })); sky.renderOrder = 2; scene.add(sky); // небо и земля последними: под травой их не считаем

  /* ---------- земля и трава ---------- */
  const mc = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), mg = mc.getContext('2d'), mask = new THREE.CanvasTexture(mc); mask.flipY = false; U.uMask.value = mask;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(190, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w; varying float vDist; void main(){ w=position; vec4 m=modelViewMatrix*vec4(position,1.); vDist=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `${FOG} uniform vec3 uRoot,uTip; varying vec3 w; void main(){ float n=sin(w.x*.7+sin(w.z*.5))*sin(w.z*.6)*.5+.5; vec3 c=mix(uRoot,uTip,mix(.12,.5+.12*n,smoothstep(6.,26.,length(w.xz)))); gl_FragColor=vec4(mix(c,uFog,smoothstep(uRange.x,uRange.y*1.5,vDist)),1.); }` })); ground.renderOrder = 1; scene.add(ground);
  const N = light ? 17000 : 34000, blade = new THREE.InstancedBufferGeometry(); blade.instanceCount = N; blade.setAttribute('position', new THREE.Float32BufferAttribute([[0.45, 0], [0.95, 0.24], [0.92, 0.43], [0.76, 0.63], [0.5, 0.82]].flatMap(([w, y]) => [-w, y, 0, w, y, 0]).concat(0, 1, 0), 3)); blade.setIndex([0, 2, 4, 6].flatMap((i) => [i, i + 1, i + 2, i + 2, i + 1, i + 3]).concat(8, 9, 10));
  { const a = new Float32Array(N * 4), b = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const f = (i * 0.618034) % 1, r = 24 * Math.pow((i * 0.7548777 + 0.01) % 1, 0.62), t = f * TAU, j = Math.sin(i * 12.9898) * 43758.5453, k = j - Math.floor(j); a.set([Math.cos(t) * r + k * 0.2, Math.sin(t) * r + ((k * 17) % 1) * 0.2, (0.26 + 0.26 * ((k * 7.3) % 1)) * (1 + r * 0.012), k * TAU], i * 4); b.set([(k * 31.7) % 1, 0.011 + 0.0075 * ((k * 53) % 1) + r * 0.0009], i * 2); } blade.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); blade.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 2)); }
  const grass = new THREE.Mesh(blade, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `${COMMON} uniform sampler2D uMask; uniform float uFly; attribute vec4 iA; attribute vec2 iB; varying float vY,vV,vM,vDist,vG,vX; varying vec3 vN,vE;
void main(){ vec2 at=iA.xy; float m=max(abs(at.x),abs(at.y))<${FIELD}.?texture2D(uMask,at/${(FIELD * 2).toFixed(1)}+.5).r:0.; float h=iA.z*(1.-mix(.34,.72,uFly)*m)*mix(1.12,1.,uFly),y=position.y; vec2 s=sway(at,iB.x*6.28); vec2 d=vec2(cos(iA.w),sin(iA.w)); vec3 p=vec3(position.x*iB.y*d.x*1.5,y*h,position.x*iB.y*d.y*1.5); vec2 lean=vec2(-d.y,d.x)*(.18+.3*iB.x)+s*1.15; p.xz+=lean*h*y*y; p.y-=dot(lean,lean)*h*y*y*.22; vec3 w=vec3(p.x+at.x,p.y,p.z+at.y); vec4 q=viewMatrix*vec4(w,1.); vX=position.x; vE=cameraPosition-w; vN=vec3(-d.y,.25+length(lean)*y,d.x); vN.xz-=lean*y*.6; vY=y; vV=iB.x; vM=m; vDist=-q.z; vG=sin(at.x*.35+at.y*.22-uTime*1.15)*.5+.5; gl_Position=projectionMatrix*q; }`,
    fragmentShader: `${FOG} ${SUN} uniform vec3 uRoot,uTip; varying float vY,vV,vM,vG,vX; varying vec3 vN,vE; void main(){ vec3 n=normalize(vN),e=normalize(vE); vec3 tip=uTip*mix(vec3(.72,.9,.86),vec3(1.2,1.08,.72),vV); vec3 c=mix(uRoot,tip,vY*vY*.5+vY*.5); float fold=n.x*uDir.x+n.z*uDir.z; float up=smoothstep(.08,.5,vY); c*=1.+up*(.16*sign(vX)*fold*smoothstep(.0,.35,abs(vX))+.2*exp(-vX*vX*60.)); c+=tip*uSun*vY*vY*(.16*vG*vG+.22*pow(max(dot(-e,uDir),0.),2.)); c+=uSun*pow(abs(dot(n,normalize(uDir+e))),18.)*.1*vY; c*=1.-.4*vM*(1.-.4*vY); gl_FragColor=vec4(mix(c,uFog,smoothstep(uRange.x,uRange.y,vDist)*.92),1.); }` })); grass.frustumCulled = false; scene.add(grass);

  /* ---------- цветы ---------- */
  const beds = {}; let near = light ? 70 : 170; Object.entries(KINDS).forEach(([k, make], kind) => { for (const q of [0, 1]) { const g = build(make, q), size = q ? 200 : CAP, mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(size * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('iA', mk(4)); g.setAttribute('iB', mk(4)); g.setAttribute('iC', mk(3)); g.instanceCount = 0; const m = new THREE.Mesh(g, flowerMat(kind)); m.frustumCulled = false; scene.add(m); beds[k + q] = g; } });
  let list = []; const tint = new Map(), colorOf = (h) => { if (!tint.has(h)) tint.set(h, rgb(h)); return tint.get(h); };
  /** Весь луг разом: у каждого цветка born — когда он прорастёт. */
  function setFlowers(next) {
    list = next.slice(0, CAP); const n = Object.fromEntries(Object.keys(beds).map((k) => [k, 0])); mg.fillStyle = '#000'; mg.fillRect(0, 0, 256, 256);
    const z1 = list.reduce((m, f) => Math.max(m, f.z), -99) + 2.3, d = list.map((f) => Math.hypot(f.x * 0.8, f.z - z1)), edge = d.slice().sort((p, q) => p - q)[near] ?? 99;
    for (const [j, f] of list.entries()) { const k = f.type + (d[j] < edge ? 1 : 0), g = beds[k], i = n[k]++, c = colorOf(f.color); g.attributes.iA.array.set([f.x, f.z, f.size * 0.56, f.type === 'orchid' ? (f.rot - 3.14) * 0.16 : f.rot], i * 4); g.attributes.iB.array.set([f.born ?? BIG, f.tilt, f.phase, f.tall + f.size * 0.3], i * 4); g.attributes.iC.array.set([c.x, c.y, c.z], i * 3);
      if ((f.born ?? BIG) < BIG) { const x = (f.x / (FIELD * 2) + 0.5) * 256, y = (f.z / (FIELD * 2) + 0.5) * 256, r = 4.4 + f.size * 6, q = mg.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#ffffffb0'); q.addColorStop(1, '#fff0'); mg.fillStyle = q; mg.fillRect(x - r, y - r, r * 2, r * 2); } }
    for (const k in beds) { beds[k].instanceCount = n[k]; for (const a of ['iA', 'iB', 'iC']) beds[k].attributes[a].needsUpdate = true; } mask.needsUpdate = true; dirty = true;
  }

  /* ---------- светлячки, пыльца, бабочки ---------- */
  const F = 70, fp = new THREE.BufferGeometry(); fp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(F * 3).map((_, i) => [((i * 0.377) % 1 - 0.5) * 22, 0.3 + ((i * 0.731) % 1) * 1.6, ((i * 0.571) % 1 - 0.5) * 22][i % 3]), 3));
  const flyU = { uTime: U.uTime, c: { value: rgb('#ffffff') }, k: { value: 1 }, h: { value: 800 } }, flies = new THREE.Points(fp, new THREE.ShaderMaterial({ uniforms: flyU, transparent: true, depthWrite: false, vertexShader: 'uniform float uTime,k,h; varying float a; void main(){ vec3 p=position; float s=p.x*3.+p.z*5.; p+=vec3(sin(uTime*.4+s),sin(uTime*.6+s*1.3)*.35,cos(uTime*.33+s))*.7; a=(.25+.75*pow(max(sin(uTime*1.1+s*2.),0.),2.))*k; vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(h*.085/-m.z,2.,34.); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c,a*(exp(-d*d*5.)-.0067)); }' })); flies.frustumCulled = false; scene.add(flies);
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.bezierCurveTo(0.05, 0.2, 0.34, 0.3, 0.32, 0.12); wing.bezierCurveTo(0.31, 0.02, 0.18, 0, 0.12, -0.01); wing.bezierCurveTo(0.26, -0.04, 0.24, -0.22, 0.12, -0.2); wing.bezierCurveTo(0.05, -0.18, 0.01, -0.08, 0, 0);
  const wg = new THREE.ShapeGeometry(wing, 6).rotateX(-Math.PI / 2), butter = ['#ffffff', '#ffd75e', '#ff9fc4', '#9fc9ff', '#ffb27a'].map((c, i) => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.rotation.x = 0.55; const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(...rgb(c).toArray(), THREE.SRGBColorSpace); const l = new THREE.Mesh(wg, m), r = new THREE.Mesh(wg, m); r.scale.x = -1; g.add(l, r); g.userData = { l, r, i }; scene.add(g); return g; });
  function flutter(t) { for (const b of butter) { const { l, r, i } = b.userData, q = t * (0.22 + i * 0.03) + i * 2.1, x = Math.sin(q) * (5 + i * 0.7) + Math.sin(q * 2.7) * 0.8, z = Math.cos(q + i * 0.2) * (3.4 + i * 0.5) + Math.cos(q * 2.3) * 0.7, dx = x - b.position.x, dz = z - b.position.z; b.position.set(x, 1.0 + Math.sin(q * 3.1) * 0.28 + Math.sin(t * 9 + i) * 0.05, z); if (Math.abs(dx) + Math.abs(dz) > 1e-4) b.rotation.y = Math.atan2(-dx, -dz); const f = Math.sin(t * 13 + i) * 0.75 + 0.35; l.rotation.z = f; r.rotation.z = -f; } }
  function setTime(k) { time = LOOK[k] ? k : 'dawn'; look = LOOK[time]; U.uFog.value.copy(rgb(look.fog)); U.uRoot.value.copy(rgb(look.root)); U.uTip.value.copy(rgb(look.tip)); U.uSun.value.copy(rgb(look.sun)); U.uDir.value.set(...look.dir).normalize(); U.uAmb.value = look.amb; U.uGlow.value = look.glow; for (const n of ['top', 'low', 'hill', 'snow']) skyU[n].value.copy(rgb(look[n])); skyU.night.value = k === 'night' ? 1 : 0; flyU.c.value.copy(rgb(look.fly)); flyU.k.value = k === 'night' ? 1 : 0.45; for (const b of butter) b.visible = k !== 'night'; dirty = true; }

  /* ---------- камера: сверху, чтобы читать, и из травы ---------- */
  const PITCH = 1.2, dir = new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH)), box = { x0: -5, x1: 5, z0: -3, z1: 3 }; let fly = 1, flyGoal = 1, speed = 0.24, spin = 0, spinGoal = 0, dirty = true, ended = null;
  const from = new THREE.Vector3(), to = new THREE.Vector3(), la = new THREE.Vector3(), lb = new THREE.Vector3();
  function aim() {
    if (!frame) return; camera.aspect = frame.w / frame.h; camera.fov = 36; camera.setViewOffset(frame.w, frame.h, -frame.x, -frame.y, size[0], size[1]);
    const half = Math.tan((camera.fov * Math.PI) / 360), cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2; let need = 4;
    for (const x of [box.x0 - cx, box.x1 - cx]) for (const z of [box.z0 - cz, box.z1 - cz]) for (const y of [0, 0.7]) { const near = y * dir.y + z * dir.z, v = y * dir.z - z * dir.y; need = Math.max(need, Math.abs(x) / (half * camera.aspect) + near, Math.abs(v) / half + near); }
    lb.set(cx, 0.2, cz); to.copy(lb).addScaledVector(dir, need);
    from.set(cx * 0.4, 0.62, box.z1 + 1.9); la.set(cx * 0.4, 0.95, box.z1 - 6);
    const f = io(fly), arc = Math.sin(f * Math.PI) * 0.8; camera.position.lerpVectors(from, to, f); camera.position.z += arc * 1.4; const at = la.clone().lerp(lb, io(clamp(fly * 1.12))); camera.position.x += Math.sin(spin) * mix(0.8, 1.5, f); camera.lookAt(at);
    U.uFly.value = f; const far = camera.position.distanceTo(at); U.uRange.value.set(mix(7, far * 1.25, f), mix(30, far * 3.2, f));
  }
  function setFrame(r) { const c = canvas.getBoundingClientRect(); if (!c.width || !c.height) return; size = [c.width, c.height]; renderer.setSize(c.width, c.height, false); flyU.h.value = c.height * renderer.getPixelRatio(); frame = { x: r.left - c.left, y: r.top - c.top, w: Math.max(60, r.width), h: Math.max(60, r.height) }; dirty = true; }

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), pt = new THREE.Vector2(); let touch = 0;
  function pick(x, y) { aim(); camera.updateMatrixWorld(); pt.set((x / size[0]) * 2 - 1, 1 - (y / size[1]) * 2); ray.setFromCamera(pt, camera); return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null; }
  function wind(x, y) { const p = pick(x, y); if (!p) return; U.uTouch.value.x = p[0]; U.uTouch.value.y = p[1]; touch = 1; if (fly < 0.5) spinGoal = (x / size[0] - 0.5) * 0.8; }

  let on = false, raf = 0, last = 0, clock = 0, frames = 0, spent = 0, eased = 0;
  // слабый телефон: если кадры идут медленно, убираем часть травы и лишнюю чёткость
  function ease(ms) { if (eased > 1 || calm || ms > 400) return; spent += ms; if (++frames < 45) return; if (spent / frames > 30) { eased++; near = eased > 1 ? 15 : 40; setFlowers(list); blade.instanceCount = Math.round(N * (eased > 1 ? 0.3 : 0.55)); renderer.setPixelRatio(eased > 1 ? 1 : Math.min(renderer.getPixelRatio(), 1.25)); renderer.setSize(size[0], size[1], false); flyU.h.value = size[1] * renderer.getPixelRatio(); } frames = spent = 0; }
  const draw = () => { aim(); renderer.render(scene, camera); };
  function tick(dt) {
    clock += dt; U.uTime.value = clock; const still = !calm || dirty;
    if (fly !== flyGoal) { fly = calm ? flyGoal : fly + clamp(flyGoal - fly, -dt * speed, dt * speed); dirty = true; if (fly === flyGoal) { ended?.(); ended = null; } }
    spin += (spinGoal - spin) * (1 - Math.exp(-dt * 2)); touch = Math.max(0, touch - dt * 0.7); U.uTouch.value.z += ((calm ? 0 : touch) - U.uTouch.value.z) * (1 - Math.exp(-dt * 6)); if (!calm) flutter(clock);
    if (still || dirty || calm) { dirty = false; draw(); }
  }
  const run = (now) => { raf = 0; if (!on || document.hidden) return; const dt = Math.min(0.06, Math.max(0, (now - last) / 1000)); ease(now - last); last = now; tick(dt); raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) kick(); }).observe(canvas); document.addEventListener('visibilitychange', kick);
  U.uWind.value = calm ? 0.35 : 1; setTime('dawn'); flutter(1);

  return {
    setFlowers, setTime, setFrame, pick, wind, get now() { return clock; },
    setBox(b) { Object.assign(box, b); dirty = true; },
    /** Сразу в траву (0) или над полем (1). */
    jump(v) { fly = flyGoal = v; ended = null; spinGoal = 0; dirty = true; },
    travel: (v, seconds = 4.2) => new Promise((ok) => { ended = ok; spinGoal = 0; speed = 1 / seconds; flyGoal = v; if (fly === v) { ended = null; ok(); } }),
    snapshot(w, h, r) { const k = { frame, size, fly, spin, t: U.uTime.value, z: U.uTouch.value.z, pr: renderer.getPixelRatio(), h: flyU.h.value }; renderer.setPixelRatio(1); renderer.setSize(w, h, false); size = [w, h]; frame = r; fly = r.low ? 0 : 1; spin = 0; U.uTime.value = clock + 60; U.uTouch.value.z = 0; flyU.h.value = h; draw(); const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(canvas, 0, 0); renderer.setPixelRatio(k.pr); ({ frame, size, fly, spin } = k); renderer.setSize(size[0], size[1], false); U.uTime.value = k.t; U.uTouch.value.z = k.z; flyU.h.value = k.h; draw(); return c; },
  };
}
