// Цветы для букетов второго сайта: 22 вида, зелень, упаковка и сцена. Всё считается формулами, файлов моделей нет.
// Только для «Вашего букета» и «Букета из имени»: общий с каталогом flowers.js не трогаем. Цветок стоит в (0,0,0), «лицо» по +Y.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2, GOLD = Math.PI * (3 - Math.sqrt(5)), { sin, cos, abs, sqrt, min, max, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/* ---------- сборщик геометрии: сетки с цветом, затенением и силой прожилок ---------- */
class Bag {
  constructor(q = 1) { this.p = []; this.c = []; this.s = []; this.i = []; this.q = q; this.m = null; this.v = new THREE.Vector3(); }
  n(k, least = 2) { return max(least, Math.round(k * this.q)); }
  /** f(u −1…1, v 0…1) → [x, y, z, цвет, затенение, прожилки 0…1 (0 — не лепесток)] */
  grid(nu, nv, f) {
    const s = this.p.length / 3, v3 = this.v;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1, v = j / nv, [x, y, z, c, ao = 1, k = 0] = f(u, v);
      if (this.m) { v3.set(x, y, z).applyMatrix4(this.m); this.p.push(v3.x, v3.y, v3.z); } else this.p.push(x, y, z);
      this.c.push(c[0], c[1], c[2]); this.s.push(u, v, ao, k);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, b = a + 1, d = a + nu + 1; this.i.push(a, d, b, b, d, d + 1); }
  }
  /** Всё, что нарисует f, сдвинуть, повернуть «лицом» по dir и уменьшить. */
  at(pos, dir, spin, k, f) {
    const old = this.m, q = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), q, new THREE.Vector3(k, k, k)); this.m = old ? old.clone().multiply(m) : m; f(this); this.m = old;
  }
  done() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(this.s, 4));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
const UP = new THREE.Vector3(0, 1, 0);

/** Контур лепестка: b — ширина у основания, m — где шире всего, k — острота кончика (0,5 круглый, 1 и больше острый). */
const outline = (v, m = 0.6, b = 0.3, k = 0.5) => (v < m ? mix(b, 1, sin((v / m) * PI / 2)) : max(0, 1 - ((v - m) / (1 - m)) ** 2) ** k);
/** Обычная раскраска: глубина у основания, тело, светлый край. */
const paint = ([deep, body, tip], a = 0.5, b = 0.72, side = 0.35) => (u, v) => lerp(lerp(deep, body, smooth(0, a, v)), tip, smooth(b, 1, v) * 0.75 + smooth(0.6, 1, abs(u)) * side * v);

/** Лепесток, растущий от центра: наклон меняется от e0 к e1, cup — желобок, roll — отогнутые края, wave — волна по краю. */
function petal(b, o) {
  const { a = 0, L, W, e0 = 0.4, e1 = 0, r0 = 0.05, y0 = 0, m = 0.6, w0 = 0.3, k = 0.5, cup = 0, roll = 0, wave = 0, wf = 9, ph = 0, twist = 0, notch = 0, col, ao = 0.5, vein = 0.6, pw = 1 } = o;
  const nu = b.n(o.nu || 8, 2), nv = b.n(o.nv || 10, 3), ca = cos(a), sa = sin(a), S = 24, sp = [[r0, y0, e0]];
  for (let i = 1; i <= S; i++) { const e = mix(e0, e1, ((i - 0.5) / S) ** pw), [d, h] = sp[i - 1]; sp.push([d + (cos(e) * L) / S, h + (sin(e) * L) / S, e]); }
  b.grid(nu, nv, (u, t) => {
    const v0 = 1 - (1 - t) ** 1.5, v = v0 * (1 - notch * (1 - abs(u)) ** 2 * v0 ** 4), x = v * S, i = min(S - 1, x | 0), f = x - i, d = mix(sp[i][0], sp[i + 1][0], f), h = mix(sp[i][1], sp[i + 1][1], f), e = mix(e0, e1, v ** pw), w = W * outline(v0, m, w0, k), s = u * w;
    const n = cup * w * u * u - roll * w * abs(u) ** 4 * v + wave * sin(v * wf + u * 2.2 + ph) * u * u * v + twist * u * v * W, D = d - sin(e) * n, H = h + cos(e) * n;
    return [ca * D - sa * s, H, sa * D + ca * s, col(u, v0), mix(ao, 1, min(1, v0 * 1.7)), vein];
  });
}
/** Лепесток-чаша вокруг оси: роза, пион, тюльпан. r(q), h(q) — профиль, curl — отворот края наружу. */
function bowl(b, o) {
  const { a, half, r, h, y0 = 0, w = () => 1, round = 0.2, rp = 2.6, curl = 0, drop = 0.6, side = 0, wave = 0, wf = 7, ph = 0, tip = 0, col, ao = 0.4, ao1 = 1, vein = 0.45 } = o;
  b.grid(b.n(o.nu || 10, 3), b.n(o.nv || 9, 3), (u, t) => {
    const v = 1 - (1 - t) ** 1.25, q = v * (1 - round * abs(u) ** rp + tip * (1 - abs(u)) ** 3 * v ** 3), c = max(0, q - 0.6) / 0.4, k = a + u * half * w(v);
    const z = wave * q ** 3 * (sin(u * wf + ph) + 0.45 * sin(u * wf * 2.1 + ph * 2)), R = r(q, u) + curl * c * c + side * u ** 4 * q + z * 0.7, y = y0 + h(q) - curl * drop * c ** 3 - side * 0.5 * u ** 6 * q + z * 0.6;
    return [cos(k) * R, y, sin(k) * R, col(u, v), mix(ao, ao1, v ** 1.1), vein];
  });
}
function dome(b, r, y, k, c1, c2, n = 12, ao = 0.7) { b.grid(b.n(n, 6), b.n(5, 3), (u, v) => { const a = u * PI, s = sin(v * 1.6) * r; return [cos(a) * s, y + cos(v * 1.6) * r * k, -sin(a) * s, lerp(c1, c2, v), mix(1, ao, v)]; }); }
/** Капля: ягоды, бутоны, пыльники. */
function drop(b, p, r, k, c1, c2 = c1, n = 8, vein = 0) { b.grid(max(4, b.n(n)), max(3, b.n(n * 0.7)), (u, v) => { const a = u * PI, t = v * PI, s = sin(t) * r; return [p[0] + cos(a) * s, p[1] - cos(t) * r * k, p[2] - sin(a) * s, lerp(c1, c2, v), mix(0.6, 1, v), vein]; }); }
/** Зёрнышки по спирали. */
function seeds(b, n, r, y, k, s, c1, c2) { n = Math.round(n * b.q); for (let i = 0; i < n; i++) { const f = sqrt((i + 0.5) / n), a = i * GOLD, d = f * r, h = y + sqrt(max(0, 1 - f * f * 0.9)) * r * k, c = lerp(c1, c2, f); b.grid(4, 2, (u, v) => { const q = u * PI, z = sin(v * 1.7) * s; return [cos(a) * d + cos(q) * z, h + cos(v * 1.7) * s * 1.6, sin(a) * d - sin(q) * z, lerp(c, [c[0] * 0.4, c[1] * 0.35, c[2] * 0.3], v), 1]; }); } }
/** Тычинки с пыльниками. */
function stamens(b, n, r0, r1, h0, h1, c, tip, s = 0.02, R = rng(5), thin = 0.006) { for (let i = 0; i < n; i++) { const a = i * GOLD, rr = r1 * (0.7 + 0.3 * R()), hh = h1 * (0.86 + 0.2 * R()); b.grid(2, 3, (u, v) => { const d = mix(r0, rr, v * v), w = u * thin; return [cos(a) * d - sin(a) * w, mix(h0, hh, v), sin(a) * d + cos(a) * w + (1 - abs(u)) * thin, c, mix(0.5, 1, v)]; }); drop(b, [cos(a) * rr, hh, sin(a) * rr], s, 1.5, tip, tip, 5); } }
function pipe(b, pts, r, c1, c2 = c1, n = 10, m = 6, vein = 0) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = b.n(n, 3), fr = cv.computeFrenetFrames(N), P = [];
  for (let i = 0; i <= N; i++) P.push(cv.getPointAt(i / N));
  b.grid(b.n(m, 4), N, (u, v) => { const i = Math.round(v * N), a = u * PI, n1 = fr.normals[i], n2 = fr.binormals[i], R = typeof r === 'function' ? r(v) : r, x = cos(a) * R, y = sin(a) * R, p = P[i]; return [p.x + n1.x * x + n2.x * y, p.y + n1.y * x + n2.y * y, p.z + n1.z * x + n2.z * y, lerp(c1, c2, v), 1, vein]; });
}
const G0 = C('#26401f'), G1 = C('#3f6a31'), G2 = C('#6c9350'), G3 = C('#a3bd74'), YOLK = C('#f3b51c'), AMBER = C('#b8650c'), CREAM = C('#efe3a4'), DARK = C('#241420');
const LEAF = [C('#1d3d22'), C('#2f6135'), C('#517f45')], leafCol = (c) => (u, v) => lerp(lerp(c[0], c[1], smooth(0, 0.4, v)), c[2], smooth(0.5, 1, v) * 0.55 + smooth(0.08, 0, abs(u)) * 0.5);
const leafOn = (b, a, L, W, e0, e1, o = {}) => petal(b, { a, L, W, e0, e1, r0: 0.02, m: 0.42, w0: 0.12, k: 0.95, cup: 0.35, col: leafCol(o.c || LEAF), vein: 0.95, ao: 0.6, nu: 6, nv: 10, ...o });
const calyx = (b, r, y0, y1, c1 = G1, c2 = G2) => b.grid(b.n(10, 6), 4, (u, v) => { const a = u * PI, s = sin(v * 2.1 + 0.3) * r; return [cos(a) * s, mix(y0, y1, v), -sin(a) * s, lerp(c1, c2, v), 0.8]; });
const sepals = (b, n, L, W, y = 0.02, e = 0.1) => { for (let i = 0; i < n; i++) petal(b, { a: (i / n) * TAU, L, W, e0: e, e1: e - 0.9, r0: 0.03, y0: y, m: 0.3, w0: 0.6, k: 1.1, cup: 0.3, nu: 4, nv: 6, col: leafCol([G0, G1, G2]), vein: 0.7 }); };

/* ---------- цветы ---------- */
function rose(b, [deep, body, tip], R, open = 1) {
  sepals(b, 5, 0.42, 0.07, 0.04, -0.1);
  // бокал: в середине тугой бутон, он выше всех; дальше лепестки шире, ниже и сильнее отвёрнуты, края загнуты назад и сходятся в мягкий носик
  const n = b.q < 0.8 ? 17 : 23, core = 7;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), g = max(0, (i - core) / (n - 1 - core)), rad = i < core ? 0.05 + 0.017 * i : mix(0.18, 0.44, g ** 0.85) * mix(0.84, 1, open), H = mix(0.7, 0.47, g ** 1.2) - (i < core ? 0.012 * (core - i) : 0) + (R() - 0.5) * 0.03, bend = g ** 1.25 * open;
    const c = paint([lerp(deep, body, 0.1 + 0.35 * f), lerp(deep, body, 0.8 + 0.2 * f), lerp(body, tip, 0.45 + 0.55 * f)], 0.62, 0.86, 0.3);
    bowl(b, { a: i * GOLD + (R() - 0.5) * 0.22, half: i < core ? 2.3 : mix(1.25, 0.86, g), y0: 0, nu: mix(12, 24, f), nv: mix(8, 14, f), w: (v) => mix(0.55, 1, sin(min(1, v * 1.25) * 1.5708)),
      r: (q, u) => 0.02 + rad * sin(min(1.5708, q * 1.75)) ** 0.62 * (1 - mix(0.3, 0.02, g) * smooth(0.5, 1, q)) + (i < core ? 0.02 * u : 0.012 * u), h: (q) => H * q ** mix(0.95, 1.2, g),
      round: mix(0.03, 0.2, g), rp: 2.6, tip: 0.05 * g, curl: mix(0.015, 0.2, bend), drop: mix(0.25, 0.75, g), side: 0.085 * bend, wave: 0.004 + 0.009 * g, wf: 2.6, ph: R() * 6, col: c, ao: mix(0.42, 0.5, g), ao1: mix(0.96, 1, g), vein: 0.3 });
  }
}
function peony(b, [deep, body, tip], R) {
  sepals(b, 5, 0.34, 0.1); const n = b.q < 0.8 ? 30 : 46;
  for (let i = 0; i < 11; i++) bowl(b, { a: i * GOLD + R() * 0.3, half: 0.66, r: (q) => 0.03 + mix(0.62, 0.72, i / 10) * sin(min(1.5, q * 1.6)) ** 0.8, h: (q) => mix(0.52, 0.36, i / 10) * q ** 1.5, round: 0.2, rp: 2.4, tip: -0.12 * R(), wave: 0.026, wf: 4, ph: R() * 6, curl: 0.05, nu: 13, nv: 9, w: (v) => outline(v * 0.86, 0.72, 0.4), col: paint([lerp(deep, body, 0.4), body, lerp(body, tip, 0.85)], 0.5, 0.6, 0.6), ao: 0.34, vein: 0.55 });
  for (let i = 0; i < n; i++) { // махровая середина: мелкие чаши, каждая заворачивает соседнюю
    const f = i / (n - 1), rad = 0.06 + 0.46 * f ** 0.8, c = lerp(deep, body, 0.45 + 0.55 * R()), lean = (R() - 0.5) * 0.1;
    bowl(b, { a: i * GOLD + (R() - 0.5) * 0.8, half: mix(1.5, 0.62, sqrt(f)), y0: 0, r: (q) => 0.03 + rad * sin(min(1.5708, q * 1.8)) ** 0.5 * (1 - (0.42 + lean) * smooth(0.5, 1, q) * (1 - f * 0.4)), h: (q) => (0.52 + 0.07 * sin(PI * f)) * (1 + lean) * q, round: 0.2, rp: 2.2, tip: -0.2 * R(), wave: 0.03, wf: 4 + R() * 4, ph: R() * 6, curl: 0.02, nu: 11, nv: 8, w: (v) => mix(0.45, 1, min(1, v * 1.5)), col: paint([lerp(deep, c, 0.35), lerp(c, body, 0.5), tip], 0.66, 0.74, 0.55), ao: 0.16, ao1: mix(0.8, 1, f), vein: 0.45 });
  }
}
function tulip(b, [deep, body, tip], R) {
  const base = lerp(CREAM, body, 0.35), open = 0.06 + R() * 0.12;
  for (let k = 0; k < 6; k++) { const o = k < 3, rr = o ? 0.35 : 0.31, streak = lerp(body, deep, 0.75);
    bowl(b, { a: ((k + (o ? 0 : 0.5)) / 3) * TAU, half: o ? 1.0 : 0.95, w: (v) => outline(v * 0.99, 0.5, 0.55, 0.62), r: (q, u) => 0.03 + rr * sin(min(1, q * 1.02) * 2.3) ** 0.8 + open * q ** 3 - 0.018 * (1 - abs(u)) ** 3 * q, h: (q) => (o ? 0.92 : 0.95) * q ** 1.05, round: 0.02, tip: 0.05, wave: 0.006, ph: k, nu: 12, nv: 14, curl: 0.03, ao: 0.4, vein: 0.85, col: (u, v) => lerp(lerp(lerp(base, body, smooth(0.02, 0.3, v)), streak, 0.55 * smooth(0.42, 0, abs(u)) * smooth(0.98, 0.35, v) * smooth(0.05, 0.3, v)), tip, smooth(0.62, 1, abs(u)) * 0.55 + smooth(0.86, 1, v) * 0.35) }); }
  stamens(b, 6, 0.04, 0.12, 0.05, 0.4, CREAM, DARK, 0.026, R); drop(b, [0, 0.28, 0], 0.05, 3, G2, G3);
}
function chrys(b, [deep, body, tip], R) {
  calyx(b, 0.2, -0.1, 0.06); const N = 9;
  for (let s = 0; s < N; s++) { const f = s / (N - 1), n = b.n(mix(24, 9, f), 7); for (let k = 0; k < n; k++) petal(b, { a: ((k + s * 0.5 + (R() - 0.5) * 0.4) / n) * TAU, L: mix(0.6, 0.27, f) * (0.93 + R() * 0.14), W: mix(0.062, 0.05, f), e0: mix(0.05, 1.25, f), e1: mix(0.25, 2.7, f ** 1.2) + (R() - 0.5) * 0.35, r0: mix(0.1, 0.05, f), y0: 0.05 + f * 0.09, m: 0.7, w0: 0.55, k: 0.5, cup: 0.55, nu: 3, nv: 7, ao: mix(0.4, 0.5, f), vein: 0.55, col: paint([lerp(deep, body, 0.3 * (1 - f)), lerp(body, deep, 0.22 * f), tip], 0.75, 0.7, 0.2) }); }
}
function gerbera(b, [deep, body, tip], R) {
  calyx(b, 0.18, -0.14, 0.03);
  for (const s of [0, 1, 2]) { const n = b.n(s === 2 ? 20 : 24, 11); for (let k = 0; k < n; k++) petal(b, { a: ((k + s * 0.5 + (R() - 0.5) * 0.26) / n) * TAU, L: (s === 2 ? 0.34 : 0.55) * (0.94 + R() * 0.12), W: s === 2 ? 0.045 : 0.07, e0: 0.4 + s * 0.1, e1: -0.22 + s * 0.2 + (R() - 0.5) * 0.22, r0: 0.14, y0: 0.03 + s * 0.022, m: 0.68, w0: 0.5, k: 0.42, notch: 0.05, cup: 0.18, twist: (R() - 0.5) * 0.35, nu: 4, nv: 8, ao: 0.42, vein: 0.95, col: paint([deep, lerp(body, deep, s * 0.12), tip], 0.4, 0.7, 0.2) }); }
  const n = b.n(44, 14); for (let k = 0; k < n; k++) petal(b, { a: (k / n) * TAU * 2 + R() * 0.1, L: 0.12 + R() * 0.05, W: 0.017, e0: 1.2, e1: 0.3, r0: 0.12 + (k % 2) * 0.025, y0: 0.06, nu: 2, nv: 3, ao: 0.7, vein: 0, col: paint([deep, lerp(deep, body, 0.6), tip]) });
  dome(b, 0.145, 0.05, 0.35, C('#4a3216'), C('#2a1610')); seeds(b, 90, 0.14, 0.055, 0.35, 0.012, C('#c7b35a'), C('#5a2a14'));
}
function lily(b, [deep, body, tip], R) {
  for (let k = 0; k < 6; k++) { const o = k % 2, a = (k / 6) * TAU, L = 0.88, W = o ? 0.235 : 0.17, e0 = 1.12, e1 = -0.55 - R() * 0.2, y0 = o ? 0.012 : 0;
    petal(b, { a, L, W, e0, e1, r0: 0.03, y0, m: 0.48, w0: 0.3, k: 0.8, cup: -0.18, roll: -0.1, wave: o ? 0.03 : 0.012, wf: 11, ph: k * 1.7, nu: 11, nv: 18, ao: 0.42, vein: 0.75, col: (u, v) => { const mid = smooth(0.55, 0, abs(u)) * smooth(1, 0.35, v); let c = lerp(tip, body, 0.25 + 0.75 * mid); c = lerp(c, deep, 0.72 * smooth(0.13, 0, abs(u)) * smooth(0.95, 0.3, v) + 0.25 * mid); return lerp(G3, c, smooth(0.02, 0.24, v)); } });
    // крапинки-сосочки у горла
    if (b.q > 0.8) for (let i = 0; i < 12; i++) { const v = 0.2 + 0.36 * R(), u = (R() - 0.5) * 1.1; let d = 0.03, h = y0; for (let j = 0; j < 12; j++) { const e = mix(e0, e1, ((j + 0.5) / 12) * v); d += (cos(e) * L * v) / 12; h += (sin(e) * L * v) / 12; } const e = mix(e0, e1, v), s = u * W * outline(v, 0.48, 0.3, 0.8); drop(b, [cos(a) * (d - sin(e) * 0.004) - sin(a) * s, h + cos(e) * 0.004, sin(a) * d + cos(a) * s], 0.009, 0.7, lerp(deep, C('#6d1030'), 0.55), undefined, 4); } }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5, x = cos(a), z = sin(a), d = 0.27; pipe(b, [[x * 0.02, 0.02, z * 0.02], [x * 0.09, 0.34, z * 0.09], [x * d, 0.62, z * d]], 0.0085, G3, lerp(G3, tip, 0.5), 7, 5); b.at([x * d, 0.625, z * d], [x * 0.5, 1, z * 0.5], a, 1, () => b.grid(6, 5, (u, v) => { const q = u * PI, t = v * PI, s = sin(t) * 0.02; return [cos(q) * s, sin(q) * s + 0.01, (v - 0.5) * 0.15, lerp(C('#8a3a10'), C('#c9641c'), 0.5 + 0.5 * sin(q)), 1]; })); }
  pipe(b, [[0, 0, 0], [0.02, 0.36, 0], [0.05, 0.72, 0.02]], (v) => 0.013 + 0.014 * smooth(0.92, 1, v), G2, G3, 7, 6);
}
function orchid(b, [deep, body, lip], R) {
  const vein = lerp(body, deep, 0.5), col = (u, v) => lerp(lerp(lerp(body, deep, 0.55), body, smooth(0, 0.34, v)), vein, 0.18 * smooth(0.9, 0.3, abs(u)) * smooth(1, 0.4, v)), T = C('#fff3cf');
  for (const [a, W] of [[-PI / 2, 0.21], [0.62, 0.2], [PI - 0.62, 0.2]]) petal(b, { a, L: 0.72, W, e0: 0.22, e1: -0.2, r0: 0.02, y0: 0, m: 0.52, w0: 0.28, k: 0.62, cup: 0.22, nu: 9, nv: 12, col, ao: 0.45, vein: 1 });
  for (const a of [-0.24, PI + 0.24]) petal(b, { a, L: 0.78, W: 0.45, e0: 0.36, e1: -0.24, r0: 0.02, y0: 0.035, m: 0.6, w0: 0.1, k: 0.46, cup: -0.1, roll: 0.05, wave: 0.02, wf: 7, ph: a, nu: 15, nv: 15, col, ao: 0.5, vein: 1 });
  const lc = (u, v) => lerp(lerp(T, lip, smooth(0.05, 0.4, v)), lerp(lip, body, 0.35), smooth(0.75, 1, v) * 0.6);
  petal(b, { a: PI / 2, L: 0.42, W: 0.14, e0: 0.75, e1: -0.55, r0: 0.05, y0: 0.05, m: 0.62, w0: 0.35, k: 0.75, cup: 0.5, nu: 8, nv: 11, col: lc, vein: 0.5 });
  for (const s of [-1, 1]) { petal(b, { a: PI / 2 + s * 0.95, L: 0.27, W: 0.125, e0: 1.25, e1: 0.75, r0: 0.05, y0: 0.06, m: 0.62, w0: 0.4, k: 0.45, cup: 0.75, nu: 7, nv: 8, col: (u, v) => lerp(lc(u, v), C('#8c1b2e'), 0.45 * smooth(0.5, 0, v)), vein: 0.7 }); pipe(b, [[0, 0.17, 0.44], [s * 0.03, 0.2, 0.5], [s * 0.075, 0.27, 0.48]], (v) => 0.011 * (1 - v * 0.8), lip, T, 6, 5); }
  drop(b, [0, 0.12, 0.1], 0.045, 1, YOLK, C('#ffd95c'), 8); // мозоль
  b.at([0, 0.04, -0.01], [0, 1, 0.55], 0, 1, () => b.grid(10, 8, (u, v) => { const a = u * PI, s = 0.058 * sin(min(1, v * 1.15 + 0.2) * PI * 0.86) ** 0.7; return [cos(a) * s, v * 0.25, -sin(a) * s, lerp(lerp(body, lip, 0.35), lerp(body, [1, 1, 1], 0.4), v), 0.85, 0.2]; }));
}
function sprayrose(b, c, R) {
  const at = [[0, 0.42, 0, 0.62], [0.4, 0.28, 0.1, 0.5], [-0.26, 0.24, 0.36, 0.48], [-0.24, 0.2, -0.34, 0.5], [0.22, 0.12, -0.42, 0.38]]; const q = b.q; b.q = q * 0.72;
  for (const [i, [x, y, z, s]] of at.entries()) { pipe(b, [[0, -0.45, 0], [x * 0.5, y * 0.35 - 0.1, z * 0.5], [x, y, z]], 0.018, G1, G2, 6, 5); b.at([x, y, z], [x * 1.1, 1, z * 1.1], i * 1.7, s, () => rose(b, c, R, i === 4 ? 0.55 : 0.95)); }
  for (const [x, y, z] of [[0.05, 0.34, 0.5], [0.52, 0.3, -0.24]]) { pipe(b, [[0, -0.35, 0], [x * 0.6, 0.05, z * 0.6], [x, y, z]], 0.012, G1, G2, 6, 5); b.at([x, y, z], [x * 0.6, 1, z * 0.6], 0, 1, () => { drop(b, [0, 0.08, 0], 0.062, 1.6, c[0], c[1], 9, 0.4); sepals(b, 5, 0.13, 0.028, 0, 1.25); }); }
  b.q = q; for (const a of [0.7, 2.6, 4.4]) leafOn(b, a, 0.55, 0.13, 0.35, -0.3, { y0: -0.1 });
}
function eustoma(b, [deep, body, tip], R) {
  sepals(b, 5, 0.3, 0.035, 0, 0.5); const n = 13;
  for (let i = 0; i < n; i++) { const f = i / (n - 1), rad = 0.12 + 0.36 * f; bowl(b, { a: i * GOLD + (R() - 0.5) * 0.3, half: mix(1.25, 0.86, f), y0: 0, w: (v) => mix(0.35, 1, min(1, v * 1.25)), r: (q) => 0.03 + rad * q ** 0.75, h: (q) => mix(0.62, 0.52, f) * q ** mix(1, 1.15, f), round: 0.16, wave: 0.045, wf: 5 + R() * 2, ph: R() * 6, curl: mix(0.03, 0.17, f), drop: 0.55, nu: 13, nv: 11, ao: 0.26, vein: 0.7, col: (u, v) => lerp(lerp(lerp(G3, deep, 0.35), body, smooth(0.02, 0.5, v)), tip, smooth(0.74, 1, v + abs(u) * 0.08)) }); }
  stamens(b, 6, 0.02, 0.08, 0.05, 0.3, G3, YOLK, 0.022, R); drop(b, [0, 0.27, 0], 0.045, 2, G2, G3);
}
function ranunculus(b, [deep, body, tip], R) {
  sepals(b, 5, 0.26, 0.09); const n = b.q < 0.8 ? 34 : 50, green = C('#8fae3e');
  for (let i = 0; i < n; i++) { const f = i / (n - 1), rad = 0.03 + 0.46 * f ** 0.88, g = smooth(0.24, 0, f), out = smooth(0.8, 1, f), c = paint([lerp(lerp(deep, body, 0.3 + f * 0.5), green, g), lerp(body, green, g * 0.85), lerp(tip, green, g * 0.6)], 0.7, 0.8, 0.5);
    bowl(b, { a: i * GOLD + (R() - 0.5) * 0.4, half: mix(1.4, 0.74, sqrt(f)), y0: 0.03 * (1 - f), w: (v) => mix(0.5, 1, min(1, v * 1.5)), r: (q) => 0.02 + rad * sin(min(1.5708, q * 1.75)) ** mix(0.4, 0.62, f) * (1 - mix(0.3, 0.02, f) * q ** 4), h: (q) => mix(0.44, 0.34, f ** 1.5) * q ** 1.05, round: mix(0.12, 0.24, f), curl: 0.09 * out + 0.012, drop: 0.7, wave: 0.006 + 0.012 * out, ph: R() * 6, nu: 9, nv: 7, col: c, ao: 0.24, ao1: mix(0.8, 1, f), vein: 0.35 }); }
}
function hydrangea(b, [deep, body, tip], R) {
  const n = b.q < 0.8 ? 52 : 78, Q = b.q; b.q = 1;
  for (let i = 0; i < n; i++) { const t = Math.acos(1 - 1.35 * ((i + 0.5) / n)), a = i * GOLD, r = 0.58 + (R() - 0.5) * 0.08, d = [sin(t) * cos(a), cos(t), sin(t) * sin(a)], c = lerp(body, R() < 0.4 ? tip : deep, R() * 0.45), low = mix(1, 0.62, i / n);
    b.at([d[0] * r, 0.12 + d[1] * r * 0.72, d[2] * r], [d[0] + (R() - 0.5) * 0.5, d[1] + 0.12, d[2] + (R() - 0.5) * 0.5], R() * 6, 0.9 + R() * 0.25, () => { for (let k = 0; k < 4; k++) petal(b, { a: (k * PI) / 2 + (R() - 0.5) * 0.15, L: 0.125, W: 0.078, e0: 0.35 + (k % 2) * 0.15, e1: -0.2 - R() * 0.3, r0: 0.004, y0: (k % 2) * 0.006, m: 0.6, w0: 0.25, k: 0.55, cup: 0.18, nu: Q < 0.8 ? 2 : 4, nv: Q < 0.8 ? 3 : 4, col: (u, v) => lerp(lerp(CREAM, c, 0.45), lerp(c, tip, 0.3 * abs(u)), smooth(0.05, 0.6, v)), ao: 0.55 * low, vein: 0.85 }); drop(b, [0, 0.014, 0], 0.013, 1, lerp(CREAM, c, 0.3), CREAM, 4); }); }
  b.q = Q; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pipe(b, [[0, -0.3, 0], [cos(a) * 0.2, -0.08, sin(a) * 0.2], [cos(a) * 0.42, 0.2, sin(a) * 0.42]], 0.014, G1, G3, 5, 4); }
  dome(b, 0.5, 0.06, 0.7, G1, G0, 10, 0.3);
}
function carnation(b, [deep, body, tip], R) {
  b.grid(b.n(12, 6), 6, (u, v) => { const a = u * PI, r = 0.1 + 0.035 * sin(v * 3) + 0.03 * v; return [cos(a) * r, -0.32 + v * 0.42, -sin(a) * r, lerp(G1, C('#8fb089'), v), 0.9]; }); // длинная чашечка
  const n = b.q < 0.8 ? 30 : 46;
  for (let i = 0; i < n; i++) { const f = i / (n - 1), a = i * GOLD, e = mix(1.4, 0.18, f ** 0.8), L = mix(0.4, 0.55, f) * (0.92 + R() * 0.14), W = mix(0.17, 0.25, f), ph = R() * 6, T = 7 + ((R() * 3) | 0), ca = cos(a), sa = sin(a);
    b.grid(b.n(14, 9), b.n(7, 4), (u, v) => { const z = v ** 1.2, tooth = 1 - 0.075 * abs(((u + 1) * T * 0.5) % 1 - 0.5) * 2 * smooth(0.8, 1, v), l = z * L * tooth * (1 - 0.12 * u * u), w = u * W * mix(0.12, 1, smooth(0.05, 0.85, z)), q = e - z * 0.5 * f, wv = (0.05 * sin(u * 6 + ph) + 0.028 * sin(u * 13 + ph * 2)) * z * z, d = 0.03 + cos(q) * l - sin(q) * wv, h = 0.08 + sin(q) * l + cos(q) * wv; return [ca * d - sa * w, h, sa * d + ca * w, lerp(lerp(deep, body, smooth(0.1, 0.7, v)), tip, smooth(0.86, 1, v) * 0.85), mix(0.2, 1, v ** 1.2), 0.5]; }); }
}
function anemone(b, [deep, body, tip], R) {
  for (let i = 0; i < 9; i++) { const o = i > 4; petal(b, { a: (i / (o ? 4 : 5)) * TAU + (o ? 0.5 : 0) + (R() - 0.5) * 0.2, L: 0.6 * (0.94 + R() * 0.1), W: 0.27, e0: o ? 0.62 : 0.42, e1: o ? 0.05 : -0.12, r0: 0.05, y0: o ? 0.03 : 0, m: 0.6, w0: 0.25, k: 0.48, cup: 0.22, wave: 0.03, wf: 8, ph: R() * 6, nu: 11, nv: 12, ao: 0.42, vein: 1, col: (u, v) => lerp(lerp(lerp(deep, [1, 1, 1], 0.55), body, smooth(0.16, 0.4, v)), tip, smooth(0.7, 1, v) * 0.7) }); }
  dome(b, 0.095, 0.1, 0.9, C('#332a3c'), C('#120c18'), 14); seeds(b, 60, 0.094, 0.1, 0.9, 0.009, C('#4a4258'), C('#1c1424')); stamens(b, b.n(46, 20), 0.07, 0.24, 0.07, 0.17, C('#2a2036'), C('#1a1222'), 0.0165, R);
  for (let i = 0; i < 9; i++) leafOn(b, (i / 9) * TAU, 0.34, 0.035, -0.1, -0.5, { y0: -0.16, wave: 0.02, c: [G0, G1, G2] });
}
function calla(b, [deep, body, tip]) {
  b.grid(b.n(34, 18), b.n(18, 10), (u, v) => { // один лист-крыло, свёрнутый воронкой
    const a = u * PI * 1.16 + PI / 2 + PI, back = 0.5 + 0.5 * cos(u * PI), lipn = v ** 3.2, point = back ** 5 * v ** 5, side = smooth(0.8, 1, abs(u)), r = 0.045 + 0.13 * v ** 1.1 + lipn * mix(0.13, 0.24, back) + point * 0.16 + (u > 0 ? 0.016 : 0) * v + 0.04 * side * v, y = v * mix(0.44, 0.95, back ** 0.8) - lipn * 0.07 * (1 - back) + point * 0.06;
    const x = cos(a) * r, z = sin(a) * r; return [x, y - 0.05, z + 0.03 * v, lerp(lerp(lerp(G2, body, 0.25), body, smooth(0.04, 0.42, v)), tip, smooth(0.8, 1, v)), mix(0.5, 1, v), 0.75]; });
  pipe(b, [[0, 0.02, 0], [0, 0.34, 0.01], [0.01, 0.62, 0.03]], (v) => 0.036 * (1 - 0.35 * v ** 3) * smooth(1.02, 0.94, v) + 0.002, C('#e3a51a'), C('#ffd24a'), 16, 10); seeds(b, 1, 0, 0, 0, 0, YOLK, YOLK);
}
function sunflower(b, [deep, body, tip], R) {
  calyx(b, 0.34, -0.16, 0.02); for (let i = 0; i < 16; i++) petal(b, { a: (i / 16) * TAU, L: 0.34, W: 0.09, e0: 0.1, e1: -0.7, r0: 0.2, y0: -0.03, m: 0.3, w0: 0.7, k: 1.2, nu: 4, nv: 6, col: leafCol([G0, G1, G2]), vein: 0.7 });
  for (const s of [0, 1, 2]) { const n = b.n(18, 11); for (let k = 0; k < n; k++) petal(b, { a: ((k + s * 0.37 + (R() - 0.5) * 0.35) / n) * TAU, L: 0.47 * (0.88 + R() * 0.24), W: 0.092, e0: 0.5 + s * 0.2, e1: -0.25 + s * 0.22 + (R() - 0.5) * 0.35, r0: 0.3, y0: 0.0 + s * 0.02, m: 0.42, w0: 0.5, k: 0.95, cup: 0.35, twist: (R() - 0.5) * 0.5, nu: 5, nv: 9, ao: 0.42, vein: 1, col: paint([deep, lerp(body, deep, R() * 0.2), tip], 0.5, 0.7, 0.2) }); }
  dome(b, 0.34, 0.03, 0.22, C('#3b2610'), C('#1c0f08'), 18); seeds(b, 230, 0.335, 0.035, 0.22, 0.0155, C('#6b5a20'), C('#2d170b')); const n = b.n(50, 20); for (let i = 0; i < n; i++) { const a = i * GOLD, r = 0.27 + 0.055 * R(); drop(b, [cos(a) * r, 0.085 - (r - 0.27) * 0.4, sin(a) * r], 0.014, 2, AMBER, YOLK, 4); }
}
function iris(b, [deep, body, tip], R) {
  calyx(b, 0.075, -0.18, 0.12, G1, G3);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + PI / 6;
    petal(b, { a, L: 0.82, W: 0.235, e0: 1.15, e1: -1.35, r0: 0.03, y0: 0.04, m: 0.72, w0: 0.24, k: 0.5, cup: -0.12, wave: 0.035, wf: 10, ph: k * 2, pw: 0.8, nu: 11, nv: 17, ao: 0.42, vein: 1, col: (u, v) => { const s = smooth(0.42, 0.05, abs(u) + abs(v - 0.44) * 0.75); return lerp(lerp(lerp(G3, body, smooth(0.05, 0.3, v)), deep, smooth(0.6, 1, v) * 0.5), lerp(YOLK, [1, 1, 1], smooth(0.12, 0.34, abs(u)) * 0.5), s); } });
    petal(b, { a: a + PI / 3, L: 0.74, W: 0.17, e0: 0.95, e1: 1.95, r0: 0.03, y0: 0.05, m: 0.62, w0: 0.22, k: 0.55, cup: 0.4, wave: 0.03, wf: 9, ph: k, nu: 9, nv: 13, ao: 0.45, vein: 0.95, col: paint([lerp(deep, body, 0.4), body, tip], 0.5, 0.65, 0.5) });
    petal(b, { a, L: 0.42, W: 0.095, e0: 1.2, e1: 0.05, r0: 0.02, y0: 0.08, m: 0.7, w0: 0.5, k: 0.45, cup: -0.5, notch: 0.25, nu: 6, nv: 8, ao: 0.6, vein: 0.6, col: paint([lerp(body, tip, 0.5), tip, tip]) }); }
}
function alstroemeria(b, [deep, body, tip], R) {
  const one = () => { for (let k = 0; k < 6; k++) { const o = k % 2, a = (k / 6) * TAU; petal(b, { a, L: o ? 0.42 : 0.44, W: o ? 0.082 : 0.115, e0: 1.0, e1: o ? 0.15 : 0.05 + R() * 0.15, r0: 0.02, m: o ? 0.55 : 0.64, w0: 0.16, k: o ? 0.8 : 0.52, cup: 0.35, nu: 7, nv: 9, ao: 0.45, vein: 0.8, col: (u, v) => { const base = lerp(lerp(G3, body, smooth(0.02, 0.4, v)), tip, o ? 0 : smooth(0.6, 1, v) * 0.6); return o ? lerp(base, YOLK, 0.62 * smooth(0.95, 0.35, v) * smooth(0.15, 0.4, v)) : base; } });
    if (o && b.q > 0.6) for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.03, d = 0.17 + (i % 2) * 0.04, h = 0.225 + (i % 2) * 0.03; petal(b, { a: a + u * 3, L: 0.08, W: 0.0045, e0: 0.62, e1: 0.45, r0: d, y0: h + 0.012, nu: 2, nv: 3, vein: 0, col: () => lerp(deep, DARK, 0.55) }); } }
    stamens(b, 5, 0.015, 0.12, 0.05, 0.36, lerp(body, CREAM, 0.4), C('#7a5a3a'), 0.015, R); };
  for (const [i, [x, y, z, s]] of [[0.06, 0.34, 0.08, 1], [0.4, 0.16, 0.12, 0.95], [-0.3, 0.2, 0.3, 0.95], [-0.26, 0.16, -0.3, 0.95], [0.22, 0.12, -0.36, 0.9]].entries()) { pipe(b, [[0, -0.4, 0], [x * 0.5, y * 0.3 - 0.12, z * 0.5], [x, y, z]], 0.014, G1, G2, 6, 5); b.at([x, y, z], [x * 1.7, 0.9, z * 1.7], i * 2.1, s, one); }
  for (let i = 0; i < 6; i++) leafOn(b, i * 1.05, 0.5, 0.06, 0.2, -0.4, { y0: -0.24 }); drop(b, [0.02, 0.46, -0.16], 0.05, 1.8, G2, lerp(body, G3, 0.3), 8, 0.4);
}
function camomile(b, [deep, body, tip], R) {
  const pts = [[0, 0.44, 0.04, 1], [0.38, 0.34, 0.12, 0.92], [-0.2, 0.34, 0.36, 0.96], [-0.36, 0.3, -0.14, 0.9], [0.1, 0.28, -0.4, 0.9], [0.34, 0.2, 0.44, 0.78], [0.44, 0.18, -0.26, 0.76], [-0.42, 0.14, 0.42, 0.7]];
  for (const [i, [x, y, z, s]] of pts.entries()) { pipe(b, [[0, -0.45, 0], [x * 0.55, y * 0.4 - 0.12, z * 0.55], [x, y, z]], 0.0095, G1, G2, 6, 4);
    b.at([x, y, z], [x * 0.9 + (R() - 0.5) * 0.3, 1, z * 0.9], i, s, () => { const n = b.n(17, 10); for (let k = 0; k < n; k++) petal(b, { a: ((k + (R() - 0.5) * 0.3) / n) * TAU, L: 0.17 * (0.93 + R() * 0.14), W: 0.031, e0: 0.35, e1: -0.35 - R() * 0.3, r0: 0.05, m: 0.65, w0: 0.5, k: 0.42, notch: 0.04, cup: 0.12, nu: 2, nv: 5, ao: 0.6, vein: 0.9, col: paint([deep, body, tip], 0.3) }); dome(b, 0.07, 0.0, 0.75, YOLK, AMBER, 10); if (b.q > 0.6) seeds(b, 34, 0.069, 0.003, 0.75, 0.0085, C('#ffd23e'), C('#e08a10')); calyx(b, 0.05, -0.05, 0.0); }); }
  for (let i = 0; i < 12; i++) leafOn(b, i * GOLD, 0.34, 0.016, 0.5, -0.2, { y0: -0.24 + (i % 3) * 0.1, nu: 2, nv: 5 });
}

function dahlia(b, [deep, body, tip], R) {
  calyx(b, 0.2, -0.16, 0.0); dome(b, 0.27, 0.0, 1.25, lerp(deep, body, 0.5), deep, 14, 0.5); const n = b.n(118, 66); for (let i = 0; i < n; i++) { const f = i / (n - 1), g = f ** 0.62, y = mix(0.4, -0.02, g ** 1.7), e = mix(1.5, -0.12, g ** 0.9); petal(b, { a: i * GOLD + (R() - 0.5) * 0.08, L: mix(0.16, 0.36, g) * (0.95 + R() * 0.1), W: mix(0.042, 0.092, g), e0: e + 0.1, e1: e + mix(0.6, -0.05, g), r0: mix(0.0, 0.25, g), y0: y, m: 0.66, w0: 0.42, k: 0.62, cup: mix(1.3, 0.85, g), nu: 5, nv: 6, ao: 0.3, vein: 0.8, col: paint([deep, lerp(body, deep, (1 - g) * 0.35), tip], 0.5, 0.7, 0.3) }); }
}
function protea(b, [deep, body, tip], R) {
  const hair = lerp(tip, CREAM, 0.6); pipe(b, [[0, -0.42, 0], [0, -0.2, 0], [0, 0.0, 0]], (v) => 0.03 + 0.23 * smooth(0, 0.75, v), G1, G3, 8, 14); for (let q = 0; q < 5; q++) { const n = [13, 12, 11, 9, 8][q], f = q / 4; for (let k = 0; k < n; k++) petal(b, { a: ((k + q * 0.5 + (R() - 0.5) * 0.2) / n) * TAU, L: mix(0.68, 0.3, f) * (0.95 + R() * 0.1), W: mix(0.11, 0.075, f), e0: mix(1.0, 0.1, f), e1: mix(1.42, 1.25, f), r0: mix(0.2, 0.25, f), y0: mix(0.02, -0.24, f), m: 0.55, w0: 0.6, k: 1.05, cup: 0.45, nu: 5, nv: 9, ao: 0.4, vein: 0.9, col: (u, v) => lerp(lerp(lerp(G3, body, smooth(0, 0.35, v)), deep, smooth(0.65, 1, v) * 0.35), hair, smooth(0.8, 1, abs(u)) * 0.6 + smooth(0.95, 1, v) * 0.5) }); }
  dome(b, 0.24, -0.05, 2.0, lerp(tip, CREAM, 0.7), lerp(deep, body, 0.5), 16, 0.45); const n = b.n(190, 90); for (let i = 0; i < n; i++) { const t = sqrt((i + 0.5) / n) * 1.35, a = i * GOLD, s = sin(t) * 0.24, y = -0.05 + cos(t) * 0.48; petal(b, { a, L: 0.13, W: 0.009, e0: 1.45 - t * 0.35, e1: 1.7 - t * 0.3, r0: s, y0: y, m: 0.4, w0: 0.8, nu: 2, nv: 3, ao: 0.6, vein: 0.1, col: (u, v) => lerp(lerp(deep, body, 0.5), hair, smooth(0.1, 0.8, v)) }); }
}
function delphinium(b, [deep, body, tip], R) {
  pipe(b, [[0, -0.7, 0], [0, 0.1, 0], [0.02, 0.95, 0.02]], (v) => 0.024 * (1 - v * 0.6), G1, G2, 10, 6); const n = b.n(30, 20); for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * GOLD, r = mix(0.2, 0.05, t ** 0.9), y = mix(-0.5, 0.95, t), k = mix(1, 0.36, t ** 1.5); pipe(b, [[0, y - 0.05, 0], [cos(a) * r, y, sin(a) * r]], 0.007, G1, G2, 2, 4);
    b.at([cos(a) * r, y, sin(a) * r], [cos(a), mix(0.2, 0.9, t), sin(a)], R() * 6, k, () => { if (t > 0.86) { drop(b, [0, 0.05, 0], 0.075, 1.3, G3, body, 7, 0.4); return; } for (let p = 0; p < 10; p++) { const o = p < 5; petal(b, { a: p * (TAU / 5) + (o ? 0 : 0.6), L: o ? 0.19 : 0.13, W: o ? 0.092 : 0.06, e0: mix(0.45, 1.0, t) + (o ? 0 : 0.25), e1: mix(-0.1, 0.8, t) + (o ? 0 : 0.2), r0: 0.012, y0: o ? 0 : 0.012, m: 0.6, w0: 0.35, k: 0.6, cup: 0.2, nu: 4, nv: 4, ao: 0.4, vein: 0.8, col: paint([deep, body, tip], 0.4, 0.75, 0.3) }); } for (let p = 0; p < 4; p++) drop(b, [cos(p * 1.6) * 0.018, 0.04, sin(p * 1.6) * 0.018], 0.02, 1.2, CREAM, CREAM, 5); }); }
}
function cotton(b, [deep, body, tip], R) {
  for (const [i, [x, y, z, s]] of [[0, 0.3, 0.06, 1], [0.36, 0.1, 0.12, 0.86], [-0.3, 0.12, 0.24, 0.9], [-0.1, 0.06, -0.36, 0.84]].entries()) { pipe(b, [[0, -0.5, 0], [x * 0.5, y * 0.4 - 0.2, z * 0.5], [x, y, z]], 0.014, C('#5a3f2c'), C('#7a5a3e'), 6, 5);
    b.at([x, y, z], [x * 1.2, 0.8, z * 1.2 + 0.1], i * 1.3, s, () => { for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; b.grid(b.n(14, 9), b.n(11, 7), (u, v) => { const q = u * PI, w = v * PI, n = 0.5 + 0.5 * sin(q * 5 + k) * sin(w * 6 + k * 2), rr = 0.128 * (1 + 0.1 * n + 0.05 * sin(q * 11 + w * 9)), sx = sin(w); return [cos(a) * 0.105 + cos(q) * sx * rr, 0.13 - cos(w) * rr * 1.05, sin(a) * 0.105 + sin(q) * sx * rr, lerp(deep, lerp(body, tip, n), smooth(0, 0.45, v)), mix(0.45, 1, v) * mix(0.8, 1, n), 0]; }); petal(b, { a: a + PI / 5, L: 0.33, W: 0.07, e0: 0.35, e1: 0.75, r0: 0.02, y0: 0, m: 0.35, w0: 0.5, k: 1.2, cup: 0.6, nu: 5, nv: 7, ao: 0.6, vein: 0.8, col: leafCol([C('#4a3122'), C('#7b563a'), C('#a98058')]) }); } }); }
}

/* ---------- зелень ---------- */
function olive(b, _, R) {
  const c = [C('#3a4a36'), C('#66785a'), C('#a3b092')], at = new THREE.CatmullRomCurve3([[0, -0.35, 0], [0.04, 0.25, 0.02], [-0.04, 0.75, 0], [0.06, 1.18, 0.02]].map((p) => new THREE.Vector3(...p))); pipe(b, at.points.map((p) => p.toArray()), (v) => 0.014 * (1 - v * 0.6), C('#6b5a48'), C('#8a8a68'), 12, 5);
  for (let i = 0; i < 24; i++) { const t = 0.16 + (i / 23) * 0.84, p = at.getPoint(t); b.at([p.x, p.y, p.z], [0, 1, 0], i * PI + (i >> 1) * 1.1, 1, () => petal(b, { a: 0, L: mix(0.38, 0.22, t) * (0.9 + R() * 0.2), W: 0.042, e0: 0.85, e1: 0.4 + R() * 0.3, r0: 0.008, m: 0.45, w0: 0.15, k: 0.9, cup: 0.3, nu: 4, nv: 7, ao: 0.65, vein: 0.4, col: leafCol(c) })); }
  for (let i = 0; i < 6; i++) { const p = at.getPoint(0.4 + i * 0.09), a = i * 2.1; pipe(b, [[p.x, p.y, p.z], [p.x + cos(a) * 0.09, p.y + 0.02, p.z + sin(a) * 0.09]], 0.004, G2, G2, 2, 3); drop(b, [p.x + cos(a) * 0.11, p.y - 0.02, p.z + sin(a) * 0.11], 0.034, 1.35, C('#2c3a1c'), C('#6f7f3a'), 8); }
}
function pampas(b, _, R) {
  const c1 = C('#a98a63'), c2 = C('#e2cdaa'), c3 = C('#f6ead4'); for (let s = 0; s < 3; s++) { const a = s * GOLD, r = s ? 0.16 : 0, H = 1.2 + R() * 0.2, cv = new THREE.CatmullRomCurve3([[0, -0.4, 0], [cos(a) * r * 0.5, 0.35, sin(a) * r * 0.5], [cos(a) * r * 1.8, H, sin(a) * r * 1.8]].map((p) => new THREE.Vector3(...p))); pipe(b, cv.points.map((p) => p.toArray()), 0.007, G3, c2, 6, 4);
    for (let i = 0; i < b.n(120, 60); i++) { const t = 0.45 + 0.55 * (i / b.n(120, 60)), p = cv.getPoint(t), f = (t - 0.45) / 0.55; b.at([p.x, p.y, p.z], [0, 1, 0], i * GOLD, 1, () => petal(b, { a: 0, L: 0.24 * sin(PI * (0.12 + 0.8 * f)) + 0.05, W: 0.011, e0: 1.25, e1: 0.35 + R() * 0.5, r0: 0.003, m: 0.5, w0: 0.6, nu: 2, nv: 4, ao: 0.6, vein: 0.1, col: (u, v) => lerp(lerp(c1, c2, smooth(0, 0.4, v)), c3, smooth(0.5, 1, v)) })); } }
}
function eucalyptus(b, _, R) {
  const cv = [[0, -0.35, 0], [0.04, 0.12, 0.02], [0, 0.56, 0], [0.09, 1.0, 0.03]], c = [C('#4d6f66'), C('#7d9f92'), C('#b4cabd')], at = new THREE.CatmullRomCurve3(cv.map((p) => new THREE.Vector3(...p))); pipe(b, cv, (v) => 0.018 * (1 - v * 0.6), C('#6d5548'), C('#93a88c'), 14, 6);
  for (let i = 0; i < 22; i++) { const t = 0.2 + (i / 21) * 0.8, p = at.getPoint(t), s = mix(0.2, 0.075, t) * (0.9 + R() * 0.25), a = i * PI + (i >> 1) * 1.35; b.at([p.x, p.y, p.z], [0, 1, 0], a, 1, () => petal(b, { a: 0, L: s * 1.75, W: s * 0.82, e0: 0.55 + R() * 0.3, e1: 0.05 + R() * 0.4, r0: 0.02, m: 0.5, w0: 0.16, k: 0.55, cup: 0.16, nu: 6, nv: 7, ao: 0.65, vein: 0.5, col: (u, v) => lerp(lerp(c[0], c[1], smooth(0, 0.5, v)), c[2], smooth(0.6, 1, abs(u)) * 0.5 + smooth(0.07, 0, abs(u)) * 0.5) })); }
}
function gypsophila(b, _, R) {
  const W1 = C('#ffffff'), W2 = C('#e4e8da');
  for (let i = 0; i < 9; i++) { const a = i * GOLD, r = 0.16 + 0.34 * sqrt(i / 9), h = 0.72 + R() * 0.24, x = cos(a) * r, z = sin(a) * r; pipe(b, [[0, -0.4, 0], [x * 0.3, 0.2, z * 0.3], [x, h, z]], 0.007, G1, G3, 6, 4);
    for (let k = 0; k < 7; k++) { const d = [(R() - 0.5) * 0.34, (R() - 0.2) * 0.3, (R() - 0.5) * 0.34], p = [x + d[0], h + d[1], z + d[2]]; pipe(b, [[x * 0.8, h - 0.16, z * 0.8], [x * 0.95 + d[0] * 0.5, h + d[1] * 0.4, z * 0.95 + d[2] * 0.5], p], 0.0035, G2, G3, 3, 3); b.at(p, [d[0] * 2, 0.8, d[2] * 2], R() * 6, 0.8 + R() * 0.5, () => { for (let j = 0; j < 8; j++) petal(b, { a: j * GOLD, L: 0.036, W: 0.02, e0: 0.3 + j * 0.13, e1: 0.1 + j * 0.13, r0: 0.002, y0: j * 0.002, m: 0.65, w0: 0.4, nu: 2, nv: 2, col: (u, v) => lerp(W2, W1, v), ao: 0.7, vein: 0.1 }); }); } }
}
function fern(b, _, R) {
  const c = [C('#1c4724'), C('#33703a'), C('#5f9550')], at = new THREE.CatmullRomCurve3([[0, -0.3, 0], [0, 0.3, 0.02], [0, 0.85, -0.1], [0, 1.18, -0.34]].map((p) => new THREE.Vector3(...p))); pipe(b, at.points.map((p) => p.toArray()), (v) => 0.013 * (1 - v * 0.7), G1, G2, 14, 5);
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, t = 0.18 + 0.81 * ((i >> 1) / 14.5), p = at.getPoint(t), L = 0.34 * sin(PI * clamp(1.04 - t) ** 0.72 * 0.92) + 0.03; b.at([p.x, p.y, p.z], [0, 1, -t * 0.5], 0, 1, () => petal(b, { a: s > 0 ? 0.12 : PI - 0.12, L, W: 0.055, e0: 0.62, e1: 0.1, r0: 0.004, m: 0.22, w0: 0.7, k: 1, cup: 0.35, nu: 4, nv: 6, ao: 0.7, vein: 0.9, col: leafCol(c) })); }
}
function ruscus(b, _, R) {
  const c = [C('#1a3f1f'), C('#2c6430'), C('#4f8a43')], at = new THREE.CatmullRomCurve3([[0, -0.35, 0], [0.05, 0.25, 0], [-0.03, 0.75, 0.05], [0.05, 1.15, 0]].map((p) => new THREE.Vector3(...p))); pipe(b, at.points.map((p) => p.toArray()), 0.012, G1, G2, 12, 5);
  for (let i = 0; i < 17; i++) { const t = 0.2 + (i / 16) * 0.8, p = at.getPoint(t); b.at([p.x, p.y, p.z], [0, 1, 0], i * 2.4, 1, () => petal(b, { a: 0, L: mix(0.36, 0.22, t), W: mix(0.1, 0.06, t), e0: 0.95, e1: 0.25 + R() * 0.3, r0: 0.01, m: 0.42, w0: 0.1, k: 1, cup: 0.4, nu: 6, nv: 8, ao: 0.6, vein: 0.8, col: leafCol(c) })); }
}
function hypericum(b, _, R) {
  const c1 = C('#7d1420'), c2 = C('#e0525a'); for (let i = 0; i < 13; i++) { const a = i * GOLD, r = 0.06 + 0.3 * sqrt(i / 13), x = cos(a) * r, z = sin(a) * r, h = 0.82 - r * 0.5 + R() * 0.16; pipe(b, [[0, -0.4, 0], [x * 0.35, 0.3, z * 0.35], [x, h, z]], 0.0085, G1, G2, 6, 4); b.at([x, h, z], [x, 1, z], a, 1, () => { sepals(b, 5, 0.075, 0.026, 0, 0.9); drop(b, [0, 0.07, 0], 0.055, 1.25, c1, c2, 10); pipe(b, [[0, 0.13, 0], [0, 0.165, 0]], 0.004, DARK, DARK, 3, 4); }); }
  for (let i = 0; i < 9; i++) leafOn(b, i * GOLD, 0.34, 0.075, 0.7, 0.05, { y0: 0.08 + i * 0.05, c: [C('#24472a'), C('#3f7040'), C('#6f9a58')] });
}
function lavender(b, _, R) {
  const c1 = C('#4f3a8c'), c2 = C('#8f78cf'), c3 = C('#c3b0ea'); for (let s = 0; s < 6; s++) { const a = s * GOLD, r = s ? 0.12 + 0.14 * R() : 0, H = 0.95 + R() * 0.3, x = cos(a) * r, z = sin(a) * r, cv = new THREE.CatmullRomCurve3([[0, -0.4, 0], [x * 0.5, 0.25, z * 0.5], [x * 1.4, H, z * 1.4]].map((p) => new THREE.Vector3(...p))); pipe(b, cv.points.map((p) => p.toArray()), 0.007, G1, G2, 6, 4);
    for (let j = 0; j < 10; j++) { const t = 0.62 + j * 0.042, p = cv.getPoint(min(1, t)); for (let k = 0; k < 6; k++) b.at([p.x, p.y + max(0, t - 1) * 1.2, p.z], [0, 1, 0], (k + j * 0.5) * (TAU / 6), 1, () => petal(b, { a: 0, L: 0.075 * mix(1.1, 0.7, j / 9), W: 0.024, e0: 0.75, e1: 0.4 + R() * 0.5, r0: 0.008, m: 0.6, w0: 0.6, cup: 0.5, nu: 2, nv: 3, ao: 0.5, vein: 0.2, col: (u, v) => lerp(lerp(c1, c2, v), c3, smooth(0.6, 1, v) * R()) })); } }
  for (let i = 0; i < 8; i++) leafOn(b, i * GOLD, 0.36, 0.02, 0.9, 0.5, { y0: -0.1 + (i % 4) * 0.08, nu: 2, nv: 5, c: [C('#4c6455'), C('#76907c'), C('#a2b7a2')] });
}
const bedLeaf = (b) => leafOn(b, 0, 0.95, 0.23, 0.6, 0.05, { nu: 8, nv: 12, wave: 0.02 });

/* Палитры: [глубина, тело, край]. Названия цветов — они же ключи в ссылке на букет, старые не переименовывать. */
export const FLOWERS = {
  rose: { make: rose, r: 0.6, colors: { red: ['#4a0410', '#a80d24', '#c92338'], pink: ['#b8446f', '#ec92b0', '#fad3dd'], white: ['#d3c08e', '#f3ead6', '#fdf9ee'], peach: ['#cf6535', '#f0a67c', '#fad9bf'], burgundy: ['#26040f', '#5d0a22', '#8a1c38'], yellow: ['#c78408', '#f4c433', '#fde58e'], mauve: ['#7b5592', '#b795cb', '#e0cdea'], coral: ['#b52a25', '#ee6a55', '#ffa88e'] } },
  peony: { make: peony, r: 0.7, colors: { pink: ['#b83a6e', '#ea84a8', '#fbcbd9'], white: ['#dcb99c', '#f6e9de', '#fffdf8'], crimson: ['#56082a', '#9f1448', '#cd4578'], blush: ['#d58c8c', '#f6cfc8', '#fff0ea'], coral: ['#c23f3c', '#f5826f', '#ffc3a8'] } },
  tulip: { make: tulip, r: 0.46, colors: { yellow: ['#d08a0a', '#f3bf27', '#ffe37c'], red: ['#750c10', '#c31a20', '#e85a3c'], purple: ['#351046', '#6d2d8a', '#a873c6'], white: ['#c3cf9c', '#f3f0e4', '#ffffff'], pink: ['#c23d70', '#f088a9', '#fdd0da'], orange: ['#b53a08', '#f07a1e', '#ffc15c'] } },
  chrys: { make: chrys, r: 0.62, colors: { white: ['#b9c77a', '#f2f1e2', '#ffffff'], yellow: ['#b87405', '#efb41d', '#ffe06c'], lilac: ['#7e3a86', '#c685cb', '#eccbee'], green: ['#6b8a20', '#b4cf52', '#e2efa0'], bronze: ['#6b2408', '#b9571c', '#e79a50'] } },
  gerbera: { make: gerbera, r: 0.7, colors: { orange: ['#b83705', '#ee6418', '#ff9a4c'], pink: ['#ae1c5a', '#e94987', '#ff97bd'], yellow: ['#cc8204', '#f8bf17', '#ffe173'], red: ['#5f060c', '#c4141f', '#e2433e'], white: ['#d8cda6', '#f7f1e4', '#ffffff'], peach: ['#d0683c', '#f4ab84', '#fbd8c0'] } },
  lily: { make: lily, r: 0.8, colors: { pink: ['#b92562', '#ea86ac', '#fff0f4'], white: ['#cfdc9c', '#f8f6ea', '#ffffff'], orange: ['#a83206', '#f07f1f', '#ffb058'] } },
  orchid: { make: orchid, r: 0.78, colors: { white: ['#d9bfcb', '#fbf6f4', '#b81a70'], magenta: ['#6d0850', '#c2338f', '#5d063e'], lemon: ['#b0ac36', '#eee68e', '#a51e49'], blush: ['#d06a92', '#f8d3dd', '#a8124f'], peach: ['#cf7a48', '#f8cfa6', '#b02a3a'] } },
  sprayrose: { make: sprayrose, r: 0.74, colors: { pink: ['#b8446f', '#ec92b0', '#fad3dd'], cream: ['#cfa45e', '#f3dcb0', '#fdf2da'], red: ['#4a0410', '#a80d24', '#c92338'], peach: ['#cf6535', '#f0a67c', '#fad9bf'] } },
  eustoma: { make: eustoma, r: 0.6, colors: { white: ['#c6cf9c', '#f5f1e8', '#ffffff'], violet: ['#33185f', '#6a449f', '#9f7fcc'], pink: ['#bf5a86', '#efa6c0', '#fcdde6'], edge: ['#c9cf9c', '#f6f1ec', '#7a4aa5'] } },
  ranunculus: { make: ranunculus, r: 0.54, colors: { peach: ['#cf6a34', '#f4ab7c', '#fcdcc2'], white: ['#d9cca0', '#f7f1e4', '#ffffff'], pink: ['#b83a6e', '#ee8cae', '#fbcfdc'], yellow: ['#c78206', '#f6bf24', '#ffe588'], burgundy: ['#2c0412', '#6b0c28', '#962640'] } },
  hydrangea: { make: hydrangea, r: 0.78, colors: { blue: ['#4a64ad', '#7f9fdb', '#b8ccf2'], pink: ['#b95384', '#e795b6', '#f9d2e0'], white: ['#c6d3a2', '#f1f2e6', '#ffffff'], lilac: ['#70509a', '#a98bcd', '#d9c9ee'], green: ['#7f9d3c', '#bcd07a', '#e4edb8'] } },
  carnation: { make: carnation, r: 0.56, colors: { red: ['#5b0612', '#b81226', '#de4350'], pink: ['#c04577', '#ee8fb0', '#fcd0dc'], white: ['#d5d0ac', '#f6f2e8', '#ffffff'], moon: ['#4b2a6e', '#8c66b0', '#b99ad2'] } },
  alstroemeria: { make: alstroemeria, r: 0.74, colors: { pink: ['#a92c5e', '#ea7f9f', '#fbd3dc'], white: ['#b9b98a', '#f6f1e8', '#ffffff'], orange: ['#a83a08', '#f0832c', '#ffc27a'], violet: ['#4f2470', '#9a62b8', '#cfa9de'] } },
  anemone: { make: anemone, r: 0.64, colors: { white: ['#d8d4dc', '#f8f5f2', '#ffffff'], blue: ['#2a2a7e', '#4b4fb4', '#8088d6'], red: ['#6d0610', '#c4101f', '#e53c3a'], burgundy: ['#30061a', '#701338', '#a03a5c'] } },
  calla: { make: calla, r: 0.4, colors: { white: ['#d0d6a6', '#f7f4ea', '#ffffff'], pink: ['#b8447a', '#eb93b3', '#fbd9e2'], yellow: ['#c98c0a', '#f5c936', '#fff0a4'], plum: ['#1f0614', '#4a1030', '#7a2c50'] } },
  sunflower: { make: sunflower, r: 0.82, colors: { yellow: ['#c87a04', '#f4b412', '#ffd84a'], lemon: ['#c9a324', '#f6dc58', '#fff2a6'] } },
  iris: { make: iris, r: 0.66, colors: { blue: ['#1e1c6b', '#3f45ae', '#7f8ae0'], violet: ['#35125c', '#69379c', '#a67fd0'], white: ['#c9cfae', '#f6f4ee', '#ffffff'], yellow: ['#c08406', '#f3c02a', '#ffe888'] } },
  camomile: { make: camomile, r: 0.68, colors: { white: ['#dfe3c8', '#fbfaf4', '#ffffff'] } },
  dahlia: { make: dahlia, r: 0.6, colors: { burgundy: ['#2a0410', '#6e0f28', '#a83350'], peach: ['#c9602f', '#f2a878', '#fcdcc0'], pink: ['#a83266', '#e884a8', '#fad0dd'], white: ['#d3c79c', '#f6f0e2', '#ffffff'], yellow: ['#c27c06', '#f3bd2a', '#ffe38c'] } },
  protea: { make: protea, r: 0.66, colors: { pink: ['#a03c5c', '#dd8a9c', '#f8d8d6'], red: ['#5a0a1c', '#b22c40', '#e88a86'], white: ['#a8b284', '#efe9d4', '#fffdf4'] } },
  delphinium: { make: delphinium, r: 0.46, colors: { blue: ['#1d2b86', '#4a64cc', '#93a9ee'], violet: ['#3b1a72', '#7c55bd', '#b89be2'], pink: ['#b85a86', '#eda6c2', '#fbdbe6'], white: ['#c9d0b4', '#f5f4ee', '#ffffff'] } },
  cotton: { make: cotton, r: 0.62, colors: { white: ['#d2c6b2', '#f6f1e8', '#ffffff'] } },
};
export const GREENS = { eucalyptus: { make: eucalyptus }, gypsophila: { make: gypsophila }, fern: { make: fern }, ruscus: { make: ruscus }, hypericum: { make: hypericum }, lavender: { make: lavender }, olive: { make: olive }, pampas: { make: pampas } };
/** Бумага: [снаружи, внутренний лист, лента]. Последние две — коробка и корзина. */
export const WRAPS = { kraft: ['#b58a5c', '#efe4d0', '#8e2a4e'], white: ['#f3efec', '#fbf3f4', '#a3125f'], lilac: ['#c3a0d2', '#efe2f4', '#7a2b86'], green: ['#3b6450', '#dfe8d8', '#d9b46a'], black: ['#26202a', '#5a4e5c', '#d9a7bf'], blush: ['#ecc4c4', '#fbeae6', '#b2566c'], wine: ['#5d1230', '#d9a9b4', '#e8c9a4'], box: ['#f0dfe2', '#f8eeee', '#8a1f4c'], basket: ['#a9763f', '#7c5228', '#e9d3c0'], sky: ['#a9c3de', '#eaf2f9', '#5b7fae'], vase: ['#dcebec', '#c4dcd8', '#e6c3cf'] };
export const VARIANTS = 3;

const cache = new Map();
/** Готовая геометрия. variant — слегка другой цветок того же вида, light — упрощённый, для больших букетов. */
export function geometry(type, color, variant = 0, light = false) {
  const key = [type, color, variant, light].join();
  if (!cache.has(key)) { const b = new Bag(light ? 0.62 : 1), f = FLOWERS[type]; if (type === 'bed') bedLeaf(b); else if (f) f.make(b, f.colors[color].map(C), rng(7 + variant * 31)); else GREENS[type].make(b, null, rng(5 + variant * 17)); cache.set(key, b.done()); }
  return cache.get(key);
}

/* ---------- материал: прожилки, просвет на солнце, тень в глубине, мягкий предел яркости ---------- */
export function living(shader, extra) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vSurf;
float ridge(float x){ float w=fwidth(x); return (1.-smoothstep(0.,.42,abs(fract(x)-.5)))*(1.-smoothstep(.22,.6,w)); }
vec3 bend(vec3 pos, vec3 n, float h){ vec3 dx=dFdx(pos),dy=dFdy(pos),r1=cross(dy,n),r2=cross(n,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n-g); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
float su=vSurf.x, sv=vSurf.y, ao=vSurf.z, ve=vSurf.w; float isP=step(.02,ve);
float fan=su*(5.+3.*sv)+.35*sin(sv*9.)*su, r1=ridge(fan*.8), r2=ridge(fan*2.3+.3); float vn=(r1*.65+r2*.35)*ve*smoothstep(1.02,.55,sv);
diffuseColor.rgb*=mix(vec3(1.),diffuseColor.rgb*.75+.12,vn*.3);
vec2 gp=vec2(su*70.,sv*110.); float gr=fract(sin(dot(floor(gp),vec2(12.99,78.23)))*43758.5); diffuseColor.rgb*=1.+(gr-.5)*.09*isP*(1.-smoothstep(.25,.9,max(fwidth(gp.x),fwidth(gp.y))));
diffuseColor.rgb=mix(pow(diffuseColor.rgb,vec3(1.45)),diffuseColor.rgb,smoothstep(.1,.85,ao));`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=bend(-vViewPosition,normal,(vn*.0045-.004*exp(-su*su*40.)*ve*(1.-sv))*(1.-smoothstep(9.,22.,vViewPosition.z)));`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse*=mix(.55,1.,ao); reflectedLight.directDiffuse*=mix(.6,1.,ao); reflectedLight.indirectSpecular*=ao*.8;
#if NUM_DIR_LIGHTS > 0
{ vec3 thin=pow(diffuseColor.rgb,vec3(1.25)); float t0=max(-dot(normal,directionalLights[0].direction),0.), rimv=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
reflectedLight.directDiffuse+=thin*directionalLights[0].color*t0*.17*ao*isP; reflectedLight.indirectDiffuse+=thin*vec3(1.,.93,.88)*.17*mix(.6,1.,ao)*isP; /* свет, отражённый соседними лепестками */ reflectedLight.indirectDiffuse+=mix(diffuseColor.rgb,vec3(1.),.3)*rimv*.12*ao*isP; }
#endif`)
    .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,.5+.5*(1.-exp(-(outgoingLight-.5)/.5)),step(.5,outgoingLight));\n#include <opaque_fragment>');
  extra?.(shader);
}
const matter = (o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.66, ...o }); m.onBeforeCompile = (s) => living(s); m.customProgramCacheKey = () => 'living'; return m; };
export const petalMaterial = matter({ roughness: 0.58 }), greenMaterial = matter({ roughness: 0.5 });

/** Фактура бумаги: тонкие волокна и крупицы. */
let grain; function paperGrain() {
  if (grain) return grain; const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(3); c.width = c.height = 256; g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + R() * 0.1})`; const x = R() * 256, y = R() * 256, a = R() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * (3 + R() * 12), y + sin(a) * (3 + R() * 12)); g.stroke(); }
  grain = new THREE.CanvasTexture(c); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; return grain;
}

/* ---------- букет ---------- */
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
const TO_YOU = ['orchid', 'gerbera', 'lily', 'sunflower', 'anemone', 'iris', 'calla'], STAR = ['orchid', 'lily', 'hydrangea', 'sunflower'];
/** На сколько поднять или утопить головку: высокие цветы глубже, маленькие выше. */
const RISE = { tulip: -0.26, calla: -0.3, orchid: 0.34, iris: -0.1, sprayrose: -0.12, camomile: -0.05, alstroemeria: -0.08, hydrangea: -0.12, carnation: 0.05, ranunculus: 0.08, sunflower: 0.12, gerbera: 0.12, anemone: 0.12, dahlia: 0.05, delphinium: -0.12, protea: -0.08, cotton: -0.1 };

/* ---------- к букету: плюшевый мишка и гелевые шары ---------- */
function teddy(own, ribbon) {
  const g = new THREE.Group(), hair = new THREE.ConeGeometry(0.0095, 0.036, 3, 1, true).translate(0, 0.012, 0), hm = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.6 }), F = '#b98458', L = '#ecd2ae', tufts = [], R = rng(3), ball = new THREE.SphereGeometry(1, 28, 20); own.push(hair, hm, ball);
  const mats = new Map(), mat = (c, o = {}) => { if (!mats.has(c)) { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 1, envMapIntensity: 0.6, ...o }); mats.set(c, m); own.push(m); } return mats.get(c); };
  const lump = (p, k, c, rot = [0, 0, 0], fur = 1, o) => { const m = mesh(ball, mat(c, o)); m.position.set(...p); m.scale.set(...k); m.rotation.set(...rot); g.add(m); m.updateMatrix(); if (!fur) return;
    const n = Math.round(520 * (k[0] * k[1] + k[1] * k[2] + k[0] * k[2]) * 21), q = new THREE.Vector3(), d = new THREE.Vector3(), c1 = new THREE.Color(c); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, s = sqrt(1 - y * y), a = i * GOLD; q.set(cos(a) * s, y, sin(a) * s); d.set(q.x / k[0], q.y / k[1] - 1.9, q.z / k[2]).applyEuler(m.rotation).normalize(); d.x += (R() - 0.5) * 0.6; d.y += (R() - 0.5) * 0.6; d.z += (R() - 0.5) * 0.7; tufts.push([q.applyMatrix4(m.matrix).clone(), d.normalize().clone(), c1.clone().multiplyScalar(0.92 + R() * 0.2), 0.75 + R() * 0.5]); } };
  lump([0, 0.33, 0], [0.29, 0.33, 0.26], F); lump([0, 0.31, 0.075], [0.21, 0.25, 0.205], L); lump([0, 0.8, 0.02], [0.265, 0.24, 0.235], F); lump([0, 0.735, 0.2], [0.125, 0.095, 0.095], L);
  for (const d of [-1, 1]) { lump([d * 0.2, 0.99, 0], [0.095, 0.095, 0.055], F); lump([d * 0.2, 0.985, 0.03], [0.06, 0.06, 0.036], L); lump([d * 0.3, 0.39, 0.1], [0.095, 0.2, 0.1], F, [-0.55, 0, d * 0.5]); lump([d * 0.2, 0.11, 0.26], [0.115, 0.115, 0.2], F, [0, d * 0.28, 0]); lump([d * 0.25, 0.115, 0.43], [0.082, 0.084, 0.03], L, [0, d * 0.28, 0]);
    lump([d * 0.092, 0.835, 0.237], [0.026, 0.03, 0.02], '#1d1412', [0, 0, 0], 0, { roughness: 0.12, envMapIntensity: 1.4 }); }
  lump([0, 0.785, 0.288], [0.042, 0.03, 0.026], '#33211b', [0, 0, 0], 0, { roughness: 0.35 });
  const smile = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.05, 0.712, 0.29], [-0.022, 0.697, 0.3], [0, 0.712, 0.303], [0.022, 0.697, 0.3], [0.05, 0.712, 0.29]].map((p) => new THREE.Vector3(...p))), 20, 0.005, 5); own.push(smile); g.add(new THREE.Mesh(smile, mat('#33211b')));
  const im = new THREE.InstancedMesh(hair, hm, tufts.length), o = new THREE.Object3D(); im.receiveShadow = true; im.frustumCulled = false; tufts.forEach(([p, d, c, k], i) => { o.position.copy(p); o.quaternion.setFromUnitVectors(UP, d); o.scale.set(1, k, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); }); own.push(im); g.add(im);
  for (const d of [-1, 1]) { const m = mesh(ball, ribbon); m.position.set(d * 0.085, 0.575, 0.245); m.scale.set(0.085, 0.05, 0.03); m.rotation.z = d * 0.35; g.add(m); } { const m = mesh(ball, ribbon); m.position.set(0, 0.57, 0.262); m.scale.set(0.028, 0.034, 0.03); g.add(m); }
  return g;
}
function balloon(own, color, heart) {
  const b = new Bag(1), id = [1, 1, 1]; b.grid(48, 36, (u, v) => { const a = u * PI, t = v * PI, x = cos(a) * sin(t), y = -cos(t), z = -sin(a) * sin(t); if (heart) return [x * 0.98, y * 0.82 + 0.5 * sqrt(abs(x) + 0.012) * (1 - 0.25 * abs(x)) - 0.1, z * 0.56, id]; const k = y < 0 ? 1 - 0.13 * y * y : 1; return [x * 0.86 * k, y * (y < 0 ? 1.12 : 0.95), z * 0.86 * k, id]; });
  const g = b.done(), m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.85, transparent: true, opacity: 0.95, side: THREE.DoubleSide }), knot = new THREE.ConeGeometry(0.07, 0.12, 14).translate(0, heart ? -0.95 : -1.13, 0); own.push(g, m, knot); const q = new THREE.Group(); q.add(mesh(g, m), mesh(knot, m)); q.children.forEach((x) => { x.castShadow = false; }); return q;
}
export const GIFTS = ['bear', 'balloons'];

/** spec: { flowers:[{type,color,count}], greens:[id], wrap:id|'none' }. apart — головки не рисовать, а отдать списком (userData.heads). clear — зелень только по краям сзади. */
export function buildBouquet(spec, { apart = false, clear = false } = {}) {
  const root = new THREE.Group(), group = new THREE.Group(), R = rng(11), own = [], batches = new Map(), heads = []; root.add(group);
  const put = (g, mat) => { const o = new THREE.Object3D(); if (!batches.has(g)) batches.set(g, { mat, list: [] }); batches.get(g).list.push(o); return o; };
  const all = []; for (const f of spec.flowers) for (let i = 0; i < f.count; i++) all.push(f);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const N = all.length, light = N > 26, area = all.reduce((s, h) => s + FLOWERS[h.type].r ** 2, 0) || 0.4, maxT = mix(0.2, 0.76, smooth(1, 15, N)), D = max(2.35, sqrt((area * 0.5) / (2 * (1 - cos(maxT))))), K = max(1, D / 3.6);
  const inBox = spec.wrap === 'box' || spec.wrap === 'basket', dir = (th, a) => new THREE.Vector3(sin(th) * cos(a), cos(th), sin(th) * sin(a)), green = new Bag(0.8);
  const stem = (d, len, r = 0.03, c1 = G1, c2 = G2) => { const t = [-d.x * 0.75 * K, -1.45 * K, -d.z * 0.75 * K]; pipe(green, [inBox ? [0.5 * d.x * D, 0.75 * D * d.y, 0.5 * d.z * D] : t, inBox ? [0.7 * d.x * D, 0.86 * D * d.y, 0.7 * d.z * D] : [0.06 * d.x * K, 0, 0.06 * d.z * K], [d.x * len, d.y * len, d.z * len]], r, c1, c2, 10, 6); };
  const slots = all.map((_, i) => { const t = N === 1 ? 0.03 : Math.acos(1 - ((i + 0.5) / N) * (1 - cos(maxT))), a = i * GOLD + 0.4; return dir(inBox || spec.wrap === 'vase' || N < 12 ? t : t - 0.085 * (t / maxT) ** 4 * (0.75 - 0.25 * sin(a)), a); });
  // крупные и нарядные — на видное место, ближе к зрителю
  const front = slots.map((d, i) => [d.y * 0.6 + d.z * 0.8, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]), order = [], stars = all.filter((h) => STAR.includes(h.type)), rest = all.filter((h) => !STAR.includes(h.type)); let taken = 0;
  for (const i of front) { order[i] = stars.length && (taken % 2 === 0 || !rest.length) ? stars.pop() : rest.pop(); taken++; }
  order.forEach((h, i) => {
    const d = slots[i].clone(), big = N > 1; if (h.type === 'orchid' && big) d.add(new THREE.Vector3(0, 0, 0.07)).normalize();
    const len = D + (R() - 0.5) * 0.2 + (big ? RISE[h.type] || 0 : h.type === 'tulip' ? -0.2 : 0), g = geometry(h.type, h.color, i % VARIANTS, light), m = apart ? new THREE.Object3D() : put(g, petalMaterial);
    m.position.copy(d).multiplyScalar(len); const face = d.clone(); if (TO_YOU.includes(h.type)) face.add(new THREE.Vector3(0, 0.05, h.type === 'calla' ? 0.75 : 0.45)).normalize();
    m.quaternion.setFromUnitVectors(UP, face); m.rotateY(h.type === 'orchid' || h.type === 'calla' ? (R() - 0.5) * 0.7 : R() * TAU); m.rotateX((R() - 0.5) * 0.14); m.scale.setScalar((0.95 + R() * 0.12) * (h.type === 'orchid' && big ? 0.78 : h.type === 'tulip' ? 1.08 : 1));
    if (apart) { m.updateMatrix(); heads.push({ type: h.type, color: h.color, geometry: g, matrix: m.matrix }); } stem(d, len + 0.02);
  });
  const greens = (spec.greens || []).filter((id) => GREENS[id]), per = greens.length ? max(4, Math.round((6 + N * 0.45) / sqrt(greens.length))) : 0, airy = (id) => id === 'gypsophila' || id === 'lavender' || id === 'hypericum';
  greens.forEach((id, gi) => { for (let i = 0; i < per; i++) {
    const inner = airy(id) && i % 2 === 0, aa = (i / per) * TAU + gi * 0.9, th0 = inner ? maxT * (0.35 + 0.4 * R()) : maxT - 0.02 + R() * 0.12, a = aa + R() * 0.3, th = !inner && !inBox && spec.wrap !== 'vase' ? th0 - 0.17 * (0.5 - 0.5 * sin(a)) : th0, d = dir(th, a), len = D - (id === 'gypsophila' ? 0.15 : id === 'eucalyptus' || id === 'ruscus' ? 0.04 : airy(id) ? 0.42 : 0.22), r2 = R(), r3 = R();
    if (clear && (d.z * len > 0.35 || Math.hypot(d.x, d.z) * len < 0.6)) continue;
    if (!airy(id) && d.z > 0.72 * Math.hypot(d.x, d.z) && d.y < 0.96) continue; // прямо перед зрителем ветка смотрела бы торцом и закрывала цветы
    const near = d.z > 0.3 && d.y < 0.92 && !inner, m = put(geometry(id, '', i % 2, light), greenMaterial); m.position.copy(d).multiplyScalar(len - (near ? 0.42 : 0)); /* спереди зелень ниже, чтобы не закрывать цветы */ m.quaternion.setFromUnitVectors(UP, d); m.rotateY(r2 * TAU); m.scale.setScalar(((id === 'gypsophila' ? 0.88 : 1.08) + r3 * 0.12) * (near ? 0.78 : 1)); stem(d, len, 0.014);
  } });
  const bed = min(110, 12 + N * 2); // листья под цветами закрывают стебли
  for (let i = 0; i < bed; i++) { const d = dir(maxT * 0.72 * sqrt((i + 0.5) / bed), i * GOLD + 1), m = put(geometry('bed'), greenMaterial); m.position.copy(d).multiplyScalar(D - 0.56); m.quaternion.setFromUnitVectors(UP, d); m.rotateY(R() * TAU); m.scale.setScalar((0.7 + R() * 0.25) * sqrt((10 + N * 2) / bed)); }
  const tone = new THREE.Color();
  for (const [g, { mat, list }] of batches) { const im = new THREE.InstancedMesh(g, mat, list.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; list.forEach((o, i) => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); const k = 0.9 + R() * 0.14; im.setColorAt(i, tone.setRGB(k, k * (0.975 + R() * 0.05), k * (0.97 + R() * 0.06))); }); own.push(im); group.add(im); }
  if (N + per) { const g = green.done(); own.push(g); group.add(mesh(g, greenMaterial)); }

  const handle = new THREE.Group(); handle.scale.setScalar(K); group.add(handle); let rimR = D * sin(maxT) + 0.62, bottom = -1.45 * K; const rimY = D * cos(maxT) + 0.1, any = N + per > 0, [out, inn, rib] = WRAPS[spec.wrap] || [0, 0, '#d9a7bf'];
  const cloth = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.86, envMapIntensity: 0.7, ...o }); own.push(m); return m; }, sheet = (nu, nv, f, mat, to = group, uv = 1) => { const b = new Bag(1), id = [1, 1, 1]; b.grid(nu, nv, (u, v) => [...f(u, v), id]); const g = b.done(); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.s.flatMap((_, i, a) => (i % 4 === 0 ? [a[i] * 4 * uv, a[i + 1] * uv * 2] : [])), 2)); own.push(g); const m = mesh(g, mat); to.add(m); return m; };
  const silk = cloth(rib, { roughness: 0.36, envMapIntensity: 0.62 });
  if (any && spec.wrap === 'vase') { // стеклянная ваза: перетянута лентой у горла, стебли видны в воде
    const turn = (pts, mat, o) => { const cv = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r * K, y * K))), P = cv.getPoints(48), g = new THREE.LatheGeometry(P, 72); own.push(g); const m = mesh(g, mat); m.castShadow = false; m.renderOrder = o; group.add(m); }, glass = (color, opacity, side) => cloth(color, { transparent: true, opacity, side, roughness: 0.06, envMapIntensity: 1.7, depthWrite: false });
    const wall = [[0.02, -1.62], [0.5, -1.62], [0.66, -1.5], [0.72, -1.1], [0.62, -0.6], [0.36, -0.22], [0.25, 0], [0.33, 0.18], [0.56, 0.36]], water = [[0.02, -1.55], [0.48, -1.55], [0.62, -1.45], [0.68, -1.1], [0.6, -0.66], [0.58, -0.62], [0.02, -0.62]];
    turn(water, glass('#9fc6c4', 0.26, THREE.FrontSide), 1); turn(wall, glass('#9dbcc2', 0.34, THREE.BackSide), 2); turn(wall, glass(out, 0.16, THREE.FrontSide), 3); const lip = new THREE.TorusGeometry(0.565 * K, 0.018 * K, 8, 72).rotateX(PI / 2); own.push(lip); const m = mesh(lip, glass('#ffffff', 0.55, THREE.FrontSide)); m.position.y = 0.36 * K; group.add(m); bottom = -1.66 * K;
  }
  if (any && out && !inBox && spec.wrap !== 'vase') {
    const outer = cloth(out, { bumpMap: paperGrain(), bumpScale: 0.6 }), inner = cloth(inn, { roughness: 0.7 }); outer.shadowSide = inner.shadowSide = THREE.DoubleSide;
    // лист бумаги: острые складки сходятся к ленте, углы листа торчат выше
    /* у большого букета лист почти прямой и сзади шире, внутренний лист отступает внутрь: сквозь бумагу ничего не выходит */ const wide = mix(0.45, 0.86, smooth(1.4, 3.6, rimR)), bulge = 0.06 + 0.16 * smooth(1.8, 3.4, rimR), paper = (off, lift, s, mat, corners, n = 1, inset = 0) => sheet(168, 18, (u, v) => { const a = u * PI, back = (1 - sin(a)) / 2, z = a * 11 + s, tri = abs((((z / TAU) % 1) + 1) % 1 - 0.5) * 4 - 1, tri2 = abs((((a * 19 + s * 3) / TAU) % 1 + 1) % 1 - 0.5) * 4 - 1, fold = (tri * 0.62 + tri2 * 0.24) * n, cor = abs(sin(a * corners + s)) ** 2.2, lipn = smooth(0.72, 1, v), w = mix(0.36, wide, smooth(0.12, 0.42, v)) /* у ленты лист узкий, чтобы не закрывать бант */, r = mix(0.2 * K + off * 0.7 + 0.05, rimR + off + back * 0.42, w * v + (1 - w) * v * v) + (inset ? -inset * min(1, v * 3) : bulge * sin(PI * min(1, v * 0.8)) * smooth(0.1, 0.4, v)) + fold * (0.034 + 0.075 * v) * min(1, v * 4) + lipn * lipn * (0.1 + 0.14 * cor) * (inset ? 0.3 : 1) + 0.03 * sin(a * 3 + v * 5 + s) * v, y = -0.06 + v * (rimY + lift - 0.28 + back * 0.5 + cor * 0.34 * v) - lipn * 0.05; return [cos(a) * r, y, sin(a) * r]; }, mat);
    const up = 0.12 + 0.2 * smooth(20, 80, N); paper(-0.06, up + 0.14, 1.2, inner, 3.5, 1, 0.12); paper(0.04, up, 0.4, outer, 2.5, 1.2); paper(0.15, up - 0.4, 2.6, outer, 2, 1);
    sheet(120, 8, (u, v) => { const a = u * PI, f = abs((((a * 9) / TAU) % 1 + 1) % 1 - 0.5) * 4 - 1, r = mix(0.2, 0.52, v ** 0.9) + f * 0.045 * v; return [cos(a) * r, -0.02 - v * 0.78 + sin(a * 5) * 0.05 * v, sin(a) * r]; }, outer, handle);
  }
  if (any && inBox) { // шляпная коробка или корзина вместо ручки
    const y1 = rimY - 0.3, rr = rimR - 0.5, h = rr * (spec.wrap === 'box' ? 1.08 : 0.86), y0 = y1 - h; bottom = y0 - 0.05; rimR = max(rimR, rr + 0.1);
    const soil = mesh(new THREE.CircleGeometry(rr * 0.97, 48).rotateX(-PI / 2), cloth('#2e4a2c')); own.push(soil.geometry); soil.position.y = y1 - 0.1; group.add(soil);
    if (spec.wrap === 'box') { const m = cloth(out, { roughness: 0.55, bumpMap: paperGrain(), bumpScale: 0.25 }), ring = (r0, r1, a, b) => sheet(72, 2, (u, v) => [cos(u * PI) * mix(r0, r1, v), mix(a, b, v), -sin(u * PI) * mix(r0, r1, v)], m);
      ring(rr * 0.985, rr, y0, y1); ring(rr, rr * 0.94, y1, y1 + 0.02); ring(rr * 0.94, rr * 0.94, y1 + 0.02, y1 - 0.3); ring(0.01, rr * 0.985, y0, y0);
      sheet(72, 2, (u, v) => { const r = rr + 0.012; return [cos(u * PI) * r, y0 + h * 0.64 + v * h * 0.13, -sin(u * PI) * r]; }, silk); handle.position.set(0, y0 + h * 0.705, rr - 0.28); handle.scale.setScalar(max(0.85, rr / 1.9)); handle.userData.box = 1;
    } else { const m = cloth(out, { roughness: 0.72 }), dark = cloth(inn, { roughness: 0.8 }), n = 26, rows = 13; // плетение: прутья через стойки
      for (let k = 0; k < rows; k++) { const t = (k + 0.5) / rows, r = rr * mix(0.78, 1, t ** 0.8), th = (h / rows) * 0.56; sheet(208, 5, (u, v) => { const a = u * PI, q = v * TAU, R0 = r + 0.05 * sin(a * n + (k % 2) * PI) + cos(q) * th * 0.8; return [cos(a) * R0, y0 + t * h + sin(q) * th, -sin(a) * R0]; }, k % 5 === 4 ? dark : m); }
      const wov = (R1, y, tw) => { for (const s of [0, PI]) sheet(208, 6, (u, v) => { const a = u * PI, q = v * TAU, w = a * tw + s, r = R1 + cos(w) * 0.05 + cos(q) * 0.055, yy = y + sin(w) * 0.05 + sin(q) * 0.055; return [cos(a) * r, yy, -sin(a) * r]; }, s ? dark : m); }; wov(rr + 0.03, y1, 22); wov(rr * 0.79, y0, 18);
      const top = D + 1.1; for (const s of [0, PI]) sheet(6, 90, (u, v) => { const a = v * PI, w = v * 60 + s, r = rr + 0.03 + cos(w) * 0.05, x = cos(a) * r, y = y1 + sin(a) ** 0.8 * (top - y1); return [x + cos(u * PI) * 0.05 * cos(a), y + cos(u * PI) * 0.05 * sin(a), sin(w) * 0.05 + sin(u * PI) * 0.05]; }, s ? dark : m); root.userData.tall = top;
      handle.position.set(0, y1 - 0.05, rr - 0.18); handle.userData.box = 1; }
  }
  if (any) { // лента: бант из петель с изломом и два хвоста
    const free = !handle.userData.box && spec.wrap !== 'vase', dy = free ? -0.17 : 0, dz = free ? 0.05 : 0 /* бант чуть ниже и ближе края бумаги */, strip = (pts, w, tail) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1] + dy, p[2] + dz))), q = new THREE.Vector3(), t = new THREE.Vector3(); sheet(6, 40, (u, v) => { cv.getPoint(v, q); cv.getTangent(v, t); const ww = w * (tail ? mix(0.4, 1, smooth(0, 0.3, v)) : 0.32 + 0.68 * sin(PI * clamp(v * 0.94 + 0.03)) ** 0.7), cut = tail ? smooth(0.93, 1, v) * (1 - abs(u)) * 0.1 : 0, k = Math.hypot(t.x, t.y) || 1; return [q.x - (t.y / k) * u * ww * (tail ? 1 : 0.25) - (t.x / k) * cut, q.y + (tail ? (t.x / k) * u * ww : u * ww) - (t.y / k) * cut, q.z + 0.03 * cos(u * 3) + 0.012 * sin(v * 20 + u * 2)]; }, silk, handle, 0); };
    if (!handle.userData.box) sheet(48, 4, (u, v) => { const a = u * PI, r = 0.262 + 0.012 * sin(v * 15); return [cos(a) * r, (v - 0.5) * 0.24, -sin(a) * r]; }, silk, handle, 0);
    for (const s of [-1, 1]) {
      strip([[0, 0, 0.29], [s * 0.26, 0.2, 0.44], [s * 0.6, 0.26, 0.45], [s * 0.72, 0.08, 0.38], [s * 0.42, -0.04, 0.33], [0, 0, 0.29]], 0.125); strip([[0, 0, 0.3], [s * 0.2, 0.05, 0.47], [s * 0.46, 0.02, 0.5], [s * 0.5, -0.12, 0.42], [s * 0.24, -0.08, 0.34], [0, 0, 0.3]], 0.1);
      if (!handle.userData.box || spec.wrap === 'box') strip([[0, 0, 0.31], [s * 0.13, -0.24, 0.43], [s * 0.18, -0.58, 0.4 + s * 0.03], [s * 0.34, -0.9, 0.47], [s * 0.36, -1.18 + s * 0.08, 0.45]], 0.075, true);
    }
    const b = new Bag(1); b.grid(16, 10, (u, v) => { const a = u * PI, t = v * PI, s = sin(t); return [cos(a) * s * 0.1, cos(t) * 0.095 + 0.008 * sin(a * 5) + dy, 0.33 + dz - sin(a) * s * 0.075, [1, 1, 1]]; }); const g = b.done(); own.push(g); handle.add(mesh(g, silk));
  }
  const gifts = any ? (spec.gifts || []).filter((x) => GIFTS.includes(x)) : [];
  if (gifts.includes('bear')) { const k = 1.32 * K, x = (inBox ? rimR * 0.98 + 0.18 : spec.wrap === 'vase' ? 0.72 * K + 0.42 * k : 0.62 * K + 0.3 * k), b = teddy(own, silk); b.scale.setScalar(k); b.position.set(x - (inBox ? 0.12 * rimR : 0), bottom, inBox ? rimR * 0.62 : 0.45 * K); b.rotation.y = -0.22; group.add(b); rimR = max(rimR, x + 0.42 * k); }
  if (gifts.includes('balloons')) { const line = cloth('#e9dfe4', { roughness: 0.5 }); // нитки сходятся там же, где лента
    [['#b3173c', 0, 0.15, 1.55, 0.74, 1], [rib, -1.05, 0.62, 0.95, 0.6, 0], ['#f6eee8', 1.1, 0.7, 1.05, 0.6, 0]].forEach(([c, x, z, up, r, heart], i) => { const y = D + up * K, q = balloon(own, c, heart), X = x * K, Z = -(0.75 + z) * K; q.scale.setScalar(r * K); q.position.set(X, y, Z); q.rotation.set(0.06, [0.1, 0.4, -0.4][i], [0.05, 0.14, -0.13][i]); group.add(q);
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(X, y - r * K, Z), new THREE.Vector3(X * 0.75, D * 0.7, Z * 0.95), new THREE.Vector3(X * 0.2, 0.2, inBox ? -rimR * 0.4 : -0.3 * K)]), 24, 0.008 * K, 5); own.push(g); group.add(mesh(g, line)); }); root.userData.tall = max(root.userData.tall || 0, D + 2.35 * K); rimR = max(rimR, 1.85 * K); }
  const s = min(1, 4 / D); group.scale.setScalar(s); // большой букет уменьшаем, чтобы он помещался в карту теней
  root.userData = { top: max(D + 0.7, root.userData.tall || 0) * s, bottom: bottom * s, radius: (rimR + 0.2) * s, scale: s, heads, dispose: () => own.forEach((x) => x.dispose()) };
  return root;
}

/* ---------- сцена ---------- */
export function makeStage(canvas, { fov = 26, shadow = 2048, key: power = 2.1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: canvas.dataset.capture === '1' }); renderer.setPixelRatio(min(devicePixelRatio || 1, 2)); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose();
  const key = new THREE.DirectionalLight('#fff1df', power); key.position.set(-5, 9, 6.5); key.castShadow = true; key.shadow.mapSize.set(shadow, shadow); key.shadow.normalBias = 0.022; key.shadow.bias = -0.0005; key.shadow.radius = 4; Object.assign(key.shadow.camera, { left: -5.4, right: 5.4, top: 5.6, bottom: -5.6, near: 1, far: 26 });
  const rim = new THREE.DirectionalLight('#ffd9ec', 0.7); rim.position.set(6, 3, -5); scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100), resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); return true; };
  return { renderer, scene, camera, resize, render: () => renderer.render(scene, camera) };
}
/** Камера так, чтобы букет целиком вошёл в кадр. */
export function frameBouquet(camera, g, pitch = 0.42, zoom = 1) {
  const { top, bottom, radius } = g.userData, h = (top - bottom) / 2 + 0.15, cy = (top + bottom) / 2, half = Math.tan((camera.fov * PI) / 360), sn = sin(pitch), cs = cos(pitch);
  let need = max((h * cs + radius * sn * 0.55) / half, radius / (half * camera.aspect)) + radius * 0.28;
  for (const [y, r] of [[top, radius * (pitch < 0 ? 0.95 : 0.5)], [top * 0.8, radius * 1.04], [bottom, radius * 0.4]]) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = cos(a) * r, z = sin(a) * r, q = y - cy, near = q * sn + z * cs; need = max(need, abs(q * cs - z * sn) / (half * 0.86) + near, abs(x) / (half * camera.aspect * 0.97) + near); }
  need /= zoom; camera.position.set(0, cy + sn * need, cs * need); camera.lookAt(0, cy, 0); return need;
}
export { THREE };
