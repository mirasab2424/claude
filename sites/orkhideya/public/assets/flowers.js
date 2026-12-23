// Процедурные цветы: лепестки строятся формулами, без внешних моделей.
// Каждый цветок — одна геометрия с цветами вершин; основание в (0,0,0), «лицо» смотрит вверх по +Y.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const GOLD = Math.PI * (3 - Math.sqrt(5));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const C = (hex) => new THREE.Color(hex);

/** Сетка nu×nv: pos(u,v) → [x,y,z], col(u,v,out) пишет цвет. u ∈ [-1,1], v ∈ [0,1]. */
function sheet(nu, nv, pos, col) {
  const p = [], c = [], idx = [], out = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = (i / nu) * 2 - 1, v = j / nv;
    p.push(...pos(u, v));
    col(u, v, out); c.push(out.r, out.g, out.b);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Лепесток «вокруг оси»: роза, пион, тюльпан. */
function wrapPetal(o) {
  return sheet(o.nu || 10, o.nv || 10, (u, v) => {
    const ang = o.phi + u * o.w * (o.width ? o.width(v) : 1);
    const edge = 1 - o.round * Math.pow(Math.abs(u), 2.6);
    const vv = v * edge;
    const curl = Math.max(0, vv - 0.62);
    const ruf = o.ruffle ? Math.sin(u * 7 + o.phi * 5) * o.ruffle * vv * vv : 0;
    const r = o.r(vv) + curl * curl * o.curl + u * o.twist + ruf;
    const y = o.y0 + o.h * vv - curl * curl * o.drop + ruf * 0.6;
    return [Math.cos(ang) * r, y, Math.sin(ang) * r];
  }, o.col);
}

/** Плоский лепесток: растёт от центра наружу под углом e к горизонту. */
function flatPetal(o) {
  const ce = Math.cos(o.e), se = Math.sin(o.e), cp = Math.cos(o.phi), sp = Math.sin(o.phi);
  return sheet(o.nu || 6, o.nv || 10, (u, v) => {
    const s = u * o.W * o.shape(v);
    const ruf = o.ruffle ? Math.sin(v * 11 + u * 4) * o.ruffle * u * u * v : 0;
    const n = o.cup * u * u * o.shape(v) + o.bend * v * v + ruf;
    const a = (o.r0 || 0) + o.L * v * ce - n * se;
    const y = (o.y0 || 0) + o.L * v * se + n * ce;
    return [cp * a - sp * s, y, sp * a + cp * s];
  }, o.col);
}

function ball(r, color, x = 0, y = 0, z = 0, sy = 1, seg = 10) {
  const g = new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)); g.scale(1, sy, 1); g.translate(x, y, z);
  return paint(g, color);
}
function paint(g, color) {
  const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
}
export function tube(points, r, color, seg = 14, rad = 6) {
  return paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, rad), color);
}
// профиль лепестка: узкое основание, скруглённый кончик; k сдвигает широкую часть
const petalTip = (v, k) => Math.pow(clamp(Math.sin(Math.PI * Math.pow(clamp(v * 0.95 + 0.05), k))), 0.6);
/** Склейка индексированных геометрий с position/normal/color в одну. */
function merge(list) {
  const out = new THREE.BufferGeometry(), idx = [];
  let base = 0;
  for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < n; i++) idx.push(i + base); base += n; }
  for (const key of ['position', 'normal', 'color']) {
    const a = new Float32Array(base * 3); let o = 0;
    for (const g of list) { a.set(g.attributes[key].array, o); o += g.attributes[key].array.length; }
    out.setAttribute(key, new THREE.BufferAttribute(a, 3));
  }
  out.setIndex(idx);
  return out;
}
const grad = (deep, body, tip, k = 0) => {
  const a = C(deep), b = C(body), c = C(tip);
  return (u, v, o) => { if (v < 0.55) o.copy(a).lerp(b, smooth(0, 0.55, v)); else o.copy(b).lerp(c, smooth(0.55, 1, v)); if (k) o.multiplyScalar(1 - k * (1 - v)); };
};

/* ---------- цветы ---------- */
function rose([deep, body, tip]) {
  const parts = [], N = 26, R = rng(7);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), rim = 0.05 + 0.5 * Math.pow(t, 0.85);
    parts.push(wrapPetal({
      phi: i * GOLD * 1.02 + R() * 0.2, w: mix(1.7, 0.82, Math.pow(t, 0.5)), round: mix(0.08, 0.24, t),
      r: (v) => rim * Math.pow(Math.sin(clamp(v * 1.25 + 0.04) * Math.PI / 2), 0.75) + 0.01,
      twist: mix(0.02, 0.035, t), curl: mix(0.1, 1.75, t * t), drop: mix(0, 1.35, t * t),
      h: mix(0.86, 0.66, t) + R() * 0.04, y0: 0, ruffle: 0.012 * t,
      col: grad(deep, body, tip, mix(0.55, 0.25, t)),
    }));
  }
  for (let i = 0; i < 5; i++) parts.push(flatPetal({ phi: i * TAU / 5, e: -0.25, L: 0.5, W: 0.09, shape: (v) => Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.15)), cup: 0.05, bend: -0.15, col: grad('#2f5a30', '#3f7440', '#5a8f4d') }));
  return merge(parts);
}

function peony([deep, body, tip]) {
  const parts = [], R = rng(21), N = 46;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), rim = 0.08 + 0.54 * Math.pow(t, 0.8);
    parts.push(wrapPetal({
      nu: 12, phi: i * GOLD + R() * 0.5, w: mix(0.9, 0.62, t), round: 0.22 + R() * 0.1,
      r: (v) => rim * Math.pow(Math.sin(clamp(v * 1.1 + 0.05) * Math.PI / 2), 0.7) + 0.01,
      twist: (R() - 0.5) * 0.09, curl: mix(-0.25, 0.9, t), drop: mix(0, 0.8, t * t),
      h: mix(0.8, 0.52, t) + R() * 0.1, y0: 0, ruffle: 0.035,
      col: grad(deep, body, tip, mix(0.5, 0.25, t)),
    }));
  }
  return merge(parts);
}

function tulip([deep, body, tip]) {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const outer = i >= 3;
    parts.push(wrapPetal({
      nu: 12, nv: 16, phi: (i % 3) * TAU / 3 + (outer ? Math.PI / 3 : 0), w: outer ? 0.98 : 1.05, round: 0.16,
      width: (v) => Math.pow(clamp(1 - Math.pow(v, 3.4)), 0.6) * 0.97 + 0.03,
      r: (v) => (outer ? 0.36 : 0.31) * Math.pow(Math.sin(Math.PI * clamp(v * 0.72 + 0.06)), 0.72),
      twist: 0.012, curl: outer ? 0.35 : 0.1, drop: 0, h: outer ? 1.02 : 1.0, y0: 0,
      col: grad(deep, body, tip, 0.15),
    }));
  }
  for (let i = 0; i < 6; i++) parts.push(ball(0.035, '#3a2a18', Math.cos(i * TAU / 6) * 0.09, 0.42, Math.sin(i * TAU / 6) * 0.09, 2.4, 6));
  return merge(parts);
}

function chrys([deep, body, tip]) {
  const parts = [], R = rng(5), rings = 8;
  for (let k = 0; k < rings; k++) {
    const t = k / (rings - 1), n = Math.round(mix(7, 24, t));
    for (let i = 0; i < n; i++) parts.push(flatPetal({
      nu: 2, nv: 7, phi: (i / n) * TAU + k * 0.37 + R() * 0.1, e: mix(1.4, 0.02, Math.pow(t, 0.8)) + (R() - 0.5) * 0.12,
      r0: 0.03 + 0.05 * t, y0: mix(0.2, 0.06, t), L: mix(0.26, 0.62, t) * (0.94 + R() * 0.12), W: mix(0.045, 0.072, t),
      shape: (v) => petalTip(v, 0.9), cup: 0.06, bend: mix(-0.12, 0.13, t),
      col: grad(deep, body, tip, 0.25),
    }));
  }
  return merge(parts);
}

function gerbera([deep, body, tip]) {
  const parts = [], R = rng(9);
  for (const [n, L, e, y] of [[22, 0.68, 0.12, 0.03], [20, 0.6, 0.26, 0.06], [18, 0.3, 0.6, 0.09]])
    for (let i = 0; i < n; i++) parts.push(flatPetal({ nu: 4, nv: 8, phi: (i / n) * TAU + L * 9 + R() * 0.06, e: e + R() * 0.08, r0: 0.12, y0: y, L, W: L * 0.115 + 0.008, shape: (v) => petalTip(v, 0.9), cup: 0.05, bend: -0.08, col: grad(deep, body, tip, 0.15) }));
  for (let i = 0; i < 90; i++) { const r = 0.19 * Math.sqrt(i / 90), a = i * GOLD; parts.push(ball(0.017, i > 58 ? '#d9b93a' : '#3b2417', Math.cos(a) * r, 0.17 - r * r * 1.3, Math.sin(a) * r, 1.4, 5)); }
  return merge(parts);
}

export function orchid([deep, body, lip]) {
  const parts = [], b = C(body), d = C(deep), l = C(lip), y = C('#f0b429');
  const veins = (u, v, o) => {
    const line = Math.pow(Math.abs(Math.cos(u * 9 + Math.sin(v * 5) * 0.4)), 10);
    o.copy(b).lerp(d, clamp(0.55 * (1 - smooth(0, 0.5, v)) + line * 0.28 * (1 - v * 0.6)));
  };
  const sepal = (v) => petalTip(v, 0.8);
  const wide = (v) => petalTip(v, 1.05);
  const deg = Math.PI / 180;
  for (const a of [-90, 40, 140]) parts.push(flatPetal({ nu: 20, nv: 14, phi: a * deg, e: -0.04, y0: -0.05, L: 0.95, W: 0.29, shape: sepal, cup: 0.09, bend: -0.12, col: veins }));
  for (const a of [-12, 192]) parts.push(flatPetal({ nu: 28, nv: 18, phi: a * deg, e: 0.08, y0: 0.07, L: 1.0, W: 0.52, shape: wide, cup: -0.05, bend: -0.1, ruffle: 0.025, col: veins }));
  const lipCol = (u, v, o) => { o.copy(y).lerp(l, smooth(0.05, 0.32, v)); o.multiplyScalar(1 - 0.18 * Math.abs(Math.sin(u * 8))); };
  for (const s of [-1, 1]) parts.push(flatPetal({ nu: 10, nv: 10, phi: (90 + s * 48) * deg, e: 0.75, y0: 0.05, L: 0.34, W: 0.14, shape: sepal, cup: 0.22, bend: 0.12, col: lipCol }));
  parts.push(flatPetal({ nu: 12, nv: 14, phi: 90 * deg, e: 0.42, y0: 0.05, L: 0.5, W: 0.2, shape: (v) => 0.35 + 0.65 * Math.exp(-Math.pow((v - 0.6) / 0.24, 2)) - smooth(0.78, 1, v) * 0.42, cup: 0.12, bend: -0.24, col: lipCol }));
  parts.push(ball(0.075, body, 0, 0.13, -0.03, 1.7, 12), ball(0.05, '#f0b429', 0, 0.1, 0.07, 1, 8));
  return merge(parts);
}

function lily([deep, body, tip]) {
  const parts = [], b = C(body), d = C(deep), t = C(tip);
  const col = (u, v, o) => { o.copy(b).lerp(d, Math.exp(-u * u * 7) * 0.75 * (1 - v * 0.7)).lerp(t, smooth(0.6, 1, Math.abs(u)) * 0.6); };
  for (let i = 0; i < 6; i++) parts.push(flatPetal({ nu: 10, nv: 18, phi: (i * TAU) / 6, e: 0.95, y0: i % 2 ? 0 : 0.03, L: 0.98, W: i % 2 ? 0.17 : 0.24, shape: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v * 0.92 + 0.06, 0.9)), 0.8), cup: 0.14, bend: -0.62, ruffle: 0.03, col }));
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5, x = Math.cos(a), z = Math.sin(a); parts.push(tube([[0, 0.1, 0], [x * 0.09, 0.45, z * 0.09], [x * 0.22, 0.7, z * 0.22]], 0.01, '#cfe0a0', 6, 4)); parts.push(ball(0.03, '#8a3a12', x * 0.22, 0.71, z * 0.22, 1.9, 6)); }
  return merge(parts);
}

/* ---------- зелень ---------- */
const leafShape = (v) => Math.pow(Math.sin(Math.PI * Math.pow(v * 0.94 + 0.03, 0.8)), 0.9);
function eucalyptus() {
  const parts = [tube([[0, -1, 0], [0, 0, 0], [0.06, 0.5, 0], [0.02, 1.05, 0]], 0.014, '#7d8f6a', 10, 5)];
  for (let i = 0; i < 15; i++) { const v = i / 14, y = 0.02 + v * 1.03; parts.push(flatPetal({ nu: 6, nv: 6, phi: i * 1.9, e: 0.55, r0: 0.02, y0: y, L: mix(0.33, 0.16, v), W: mix(0.15, 0.08, v), shape: (q) => Math.pow(Math.sin(Math.PI * (q * 0.9 + 0.05)), 0.55), cup: 0.05, bend: -0.05, col: grad('#5d7f6c', '#86a693', '#a9c2ae') })); }
  return merge(parts);
}
function gypsophila() {
  const parts = [], R = rng(33);
  parts.push(tube([[0, -1, 0], [0, 0, 0]], 0.012, '#7f9a63', 3, 4));
  for (let i = 0; i < 46; i++) {
    const a = i * GOLD, th = 0.85 * Math.sqrt((i + 0.5) / 46), d = 0.62 + R() * 0.4;
    const x = Math.cos(a) * Math.sin(th) * d, z = Math.sin(a) * Math.sin(th) * d, y = Math.cos(th) * d - 0.1;
    if (i % 2) parts.push(tube([[0, -0.1, 0], [x * 0.45, y * 0.55, z * 0.45], [x, y, z]], 0.005, '#8fa873', 4, 3));
    const g = new THREE.IcosahedronGeometry(0.036 + R() * 0.018, 1); g.translate(x, y, z); g.setIndex([...Array(g.attributes.position.count).keys()]);
    parts.push(paint(g, R() > 0.25 ? '#ffffff' : '#f3ecd9'));
  }
  return merge(parts);
}
function fern() {
  const parts = [tube([[0, -1, 0], [0, 0, 0], [0, 0.7, 0.1], [0, 1.15, 0.32]], 0.012, '#3d6b35', 10, 4)];
  for (let i = 0; i < 22; i++) for (const s of [0, Math.PI]) { const v = i / 21, y = v * 1.1, z = Math.max(0, y) ** 2 * 0.24; const g = flatPetal({ nu: 3, nv: 6, phi: s, e: 0.35, y0: y, L: 0.42 * Math.sin(Math.PI * (v * 0.8 + 0.17)), W: 0.035, shape: leafShape, cup: 0.02, bend: -0.05, col: grad('#285a2c', '#3c7a3a', '#6aa552') }); g.translate(0, 0, z); parts.push(g); }
  return merge(parts);
}
export function leaf(L = 1, W = 0.2, bend = -0.25) {
  return flatPetal({ nu: 8, nv: 16, phi: 0, e: 0.5, L, W, shape: leafShape, cup: 0.18, bend, col: grad('#1f4a28', '#2f6b38', '#4c8b4a') });
}

/* Палитры: [глубина, тело, край] */
export const FLOWERS = {
  rose: { make: rose, r: 0.6, colors: { red: ['#5e0615', '#b30f28', '#d42a3c'], pink: ['#c14b78', '#ef94b3', '#fbd0dc'], white: ['#d9c79a', '#f6efdf', '#fffdf6'], peach: ['#d9713f', '#f3ac82', '#fbd9bd'] } },
  peony: { make: peony, r: 0.68, colors: { pink: ['#c23a74', '#ee82a9', '#fbc6d6'], white: ['#e2c7a6', '#f8eee6', '#ffffff'], crimson: ['#5f0a30', '#a8164f', '#d1447a'] } },
  tulip: { make: tulip, r: 0.46, colors: { yellow: ['#c98a10', '#f6c42c', '#ffe27a'], red: ['#7d1010', '#cf2323', '#ec5a3e'], purple: ['#3d1650', '#7a3796', '#b07cc9'], white: ['#c9d3a4', '#f5f4ea', '#ffffff'] } },
  chrys: { make: chrys, r: 0.6, colors: { white: ['#c9d489', '#f4f4e8', '#ffffff'], yellow: ['#c27a08', '#f2b91f', '#ffdf66'], lilac: ['#8a3f8f', '#cf90d2', '#efcdf0'] } },
  gerbera: { make: gerbera, r: 0.68, colors: { orange: ['#c23c06', '#f36a1d', '#ff9a4a'], pink: ['#b81f62', '#ee4f8f', '#ff93bb'], yellow: ['#d58a05', '#fcc419', '#ffe173'] } },
  lily: { make: lily, r: 0.78, colors: { pink: ['#c42a68', '#f3a3c0', '#fff0f4'], white: ['#c5d58d', '#fbfaf2', '#ffffff'] } },
  orchid: { make: orchid, r: 0.78, colors: { white: ['#e6bcd6', '#fffafd', '#c2187a'], magenta: ['#7a0a58', '#cf3f9c', '#6d0746'], lemon: ['#b7b83a', '#f1ec9c', '#b3204f'] } },
};
export const GREENS = { eucalyptus: { make: eucalyptus }, gypsophila: { make: gypsophila }, fern: { make: fern } };
export const WRAPS = { kraft: '#b98f63', white: '#f4f0ee', lilac: '#c9a6d8', green: '#3f6b54', black: '#2b2430' };

const cache = new Map();
export function geometry(type, color) {
  const key = type + ':' + (color || '');
  if (!cache.has(key)) cache.set(key, FLOWERS[type] ? FLOWERS[type].make(FLOWERS[type].colors[color]) : GREENS[type].make());
  return cache.get(key);
}

export const petalMaterial = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, sheen: 0.12, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.72 });
export const greenMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, envMapIntensity: 0.72 });

let bedGeo; const bedLeaf = () => (bedGeo ||= leaf(0.95, 0.24, -0.2));

/* ---------- букет ---------- */
const UP = new THREE.Vector3(0, 1, 0);
const flowerMesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };

/** spec: { flowers:[{type,color,count}], greens:[id], wrap:id|'none' } → Group, userData.size для камеры */
export function buildBouquet(spec) {
  const root = new THREE.Group(), group = new THREE.Group(), R = rng(11), own = [];
  root.add(group);
  const batches = new Map(); // одинаковые цветы рисуем одним InstancedMesh
  const put = (g, mat) => { const o = new THREE.Object3D(); if (!batches.has(g)) batches.set(g, { mat, list: [] }); batches.get(g).list.push(o); return o; };
  const heads = [];
  for (const f of spec.flowers) for (let i = 0; i < f.count; i++) heads.push(f);
  for (let i = heads.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [heads[i], heads[j]] = [heads[j], heads[i]]; }
  const N = heads.length;
  const area = heads.reduce((s, h) => s + FLOWERS[h.type].r ** 2, 0) || 0.4;
  const maxT = mix(0.2, 0.74, smooth(1, 15, N));
  const D = Math.max(2.5, Math.sqrt((area * 0.62) / (2 * (1 - Math.cos(maxT)))));
  const K = Math.max(1, D / 3.6); // ручка большого букета толще
  const dir = (th, a) => new THREE.Vector3(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a));
  const stems = [];
  const stem = (d, len, r = 0.03, color = '#4f7d3c') => { const t = d.clone().multiplyScalar(-1).setY(-d.y); stems.push(tube([[t.x * 0.75 * K, -1.45 * K, t.z * 0.75 * K], [0.06 * d.x * K, 0, 0.06 * d.z * K], [d.x * len, d.y * len, d.z * len]], r, color, 10, 5)); };

  const slots = heads.map((_, i) => dir(N === 1 ? 0.03 : Math.acos(1 - ((i + 0.5) / N) * (1 - Math.cos(maxT))), i * GOLD + 0.4));
  // орхидеи и лилии — на видное место, ближе к зрителю
  const front = slots.map((d, i) => [d.y * 0.6 + d.z * 0.8, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  const star = (h) => h.type === 'orchid' || h.type === 'lily', order = [];
  const stars = heads.filter(star), rest = heads.filter((h) => !star(h));
  for (const i of front) order[i] = stars.length && (order.filter(Boolean).length % 2 === 0 || !rest.length) ? stars.pop() : rest.pop();

  order.forEach((h, i) => {
    const d = slots[i].clone();
    if (h.type === 'orchid' && N > 1) d.add(new THREE.Vector3(0, 0, 0.07)).normalize(); // чуть к зрителю, чтобы не входила в соседей
    const len = D + (R() - 0.5) * 0.18 + (h.type === 'tulip' ? -0.2 : h.type === 'orchid' && N > 1 ? 0.36 : 0);
    const m = put(geometry(h.type, h.color), petalMaterial);
    m.position.copy(d).multiplyScalar(len);
    // плоские цветы (орхидея, гербера, лилия) немного поворачиваем к зрителю
    const face = d.clone(); if (['orchid', 'gerbera', 'lily'].includes(h.type)) face.add(new THREE.Vector3(0, 0.05, 0.45)).normalize();
    m.quaternion.setFromUnitVectors(UP, face);
    m.rotateY(h.type === 'orchid' ? (R() - 0.5) * 0.7 : R() * TAU);
    m.scale.setScalar((0.96 + R() * 0.1) * (h.type === 'orchid' && N > 1 ? 0.76 : 1));
    stem(d, len + 0.02);
  });

  const greens = spec.greens || [];
  const per = greens.length ? Math.max(4, Math.round((5 + N * 0.45) / Math.sqrt(greens.length))) : 0;
  greens.forEach((id, gi) => {
    for (let i = 0; i < per; i++) {
      const inner = id === 'gypsophila' && i % 2 === 0;
      const th = inner ? maxT * (0.35 + 0.4 * R()) : maxT - 0.02 + R() * 0.1;
      const d = dir(th, (i / per) * TAU + gi * 0.9 + R() * 0.3);
      const m = put(geometry(id), greenMaterial), len = id === 'gypsophila' ? D - 0.15 : D - (id === 'eucalyptus' ? 0.02 : 0.25);
      m.position.copy(d).multiplyScalar(len); m.quaternion.setFromUnitVectors(UP, d); m.rotateY(R() * TAU); m.scale.setScalar(id === 'gypsophila' ? 0.85 : 1.12);
      stem(d, len, 0.014);
    }
  });
  // листья под цветами закрывают стебли
  const bed = Math.min(110, 10 + N * 2);
  for (let i = 0; i < bed; i++) {
    const d = dir(maxT * 0.8 * Math.sqrt((i + 0.5) / bed), i * GOLD + 1), m = put(bedLeaf(), greenMaterial);
    m.position.copy(d).multiplyScalar(D - 0.62); m.quaternion.setFromUnitVectors(UP, d); m.rotateY(R() * TAU); m.scale.setScalar((0.85 + R() * 0.3) * Math.sqrt((10 + N * 2) / bed));
  }
  for (const [g, { mat, list }] of batches) {
    const im = new THREE.InstancedMesh(g, mat, list.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    list.forEach((o, i) => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); own.push(im); group.add(im);
  }
  if (stems.length) { const g = merge(stems); own.push(g); group.add(flowerMesh(g, greenMaterial)); }

  const handle = new THREE.Group(); handle.scale.setScalar(K); group.add(handle);
  const rimR = D * Math.sin(maxT) + 0.62, rimY = D * Math.cos(maxT) + 0.1;
  if (spec.wrap && spec.wrap !== 'none' && N + per > 0) {
    const base = C(WRAPS[spec.wrap]);
    const mat = new THREE.MeshStandardMaterial({ color: base, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.72 }); own.push(mat);
    const paper = (off, lift, seedA, dark) => {
      const nu = 120, nv = 16, c0 = new THREE.Color(dark, dark, dark);
      const g = sheet(nu, nv, (u, v) => {
        const a = u * Math.PI, back = (1 - Math.sin(a)) / 2; // сзади бумага выше
        const fold = Math.sin(a * 9 + seedA) * 0.5 + Math.sin(a * 17 + seedA * 3) * 0.28;
        const corner = Math.pow(Math.abs(Math.sin(a * 2.5 + seedA)), 3);
        const r = mix(0.2 * K, rimR + off, 0.35 * v + 0.65 * v * v) + fold * 0.055 * v;
        const y = -0.06 + v * (rimY + lift - 0.25 + back * 0.55 + corner * 0.3 * v);
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      }, (u, v, o) => o.copy(c0));
      own.push(g); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; group.add(m);
    };
    paper(0.02, 0.02, 0.4, 1); paper(0.12, -0.28, 2.1, 1);
    const skirt = sheet(80, 6, (u, v) => { const a = u * Math.PI, r = mix(0.2, 0.5, v) + Math.sin(a * 8) * 0.05 * v; return [Math.cos(a) * r, -0.02 - v * 0.75 + Math.sin(a * 5) * 0.05 * v, Math.sin(a) * r]; }, (u, v, o) => o.set(1, 1, 1));
    own.push(skirt); const sk = new THREE.Mesh(skirt, mat); sk.castShadow = true; handle.add(sk);
  }
  // лента
  if (N + per > 0) {
    const mat = new THREE.MeshPhysicalMaterial({ color: spec.wrap === 'lilac' || spec.wrap === 'white' ? '#a3125f' : '#e3a5c9', side: THREE.DoubleSide, roughness: 0.38, sheen: 0.3, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.6 }); own.push(mat);
    const strip = (pts, w) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const q = new THREE.Vector3(); const g = sheet(4, 28, (u, v) => { cv.getPoint(v, q); const ww = w * (0.45 + 0.55 * Math.sin(Math.PI * clamp(v * 0.9 + 0.08))); return [q.x, q.y + u * ww, q.z + Math.abs(u) * 0.02]; }, (u, v, o) => o.set(1, 1, 1)); own.push(g); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; handle.add(m); };
    const band = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 40, 1, true); own.push(band); handle.add(new THREE.Mesh(band, mat));
    for (const s of [-1, 1]) {
      strip([[0, 0, 0.29], [s * 0.3, 0.17, 0.45], [s * 0.62, 0.16, 0.42], [s * 0.6, -0.04, 0.34], [s * 0.28, -0.05, 0.33], [0, 0, 0.29]], 0.13);
      strip([[0, 0, 0.3], [s * 0.16, -0.3, 0.44], [s * 0.2, -0.7, 0.5], [s * 0.36, -1.12, 0.56]], 0.1);
    }
    const knot = new THREE.SphereGeometry(0.1, 14, 10); own.push(knot); const k = new THREE.Mesh(knot, mat); k.position.set(0, 0, 0.32); handle.add(k);
  }
  const s = Math.min(1, 4 / D); // большой букет уменьшаем, чтобы он помещался в карту теней
  group.scale.setScalar(s);
  root.userData = { top: (D + 0.7) * s, bottom: -1.45 * K * s, radius: (rimR + 0.2) * s, dispose: () => own.forEach((x) => x.dispose()) };
  return root;
}

/* ---------- ветка орхидеи для первого экрана ---------- */
export function buildBranch(palette = FLOWERS.orchid.colors.white) {
  const g = new THREE.Group(), blooms = [];
  const curve = new THREE.CatmullRomCurve3([[-3.6, -3.6, -0.5], [-3.1, -1.2, -0.3], [-2.1, 0.75, 0], [-0.4, 1.55, 0.1], [1.5, 1.25, 0.1], [3.1, 0.1, 0], [3.9, -1.15, -0.1]].map((p) => new THREE.Vector3(...p)));
  g.add(flowerMesh(paint(new THREE.TubeGeometry(curve, 90, 0.05, 8), '#4d6b34'), greenMaterial));
  const geo = orchid(palette), R = rng(4);
  const at = [0.36, 0.43, 0.5, 0.57, 0.64, 0.71, 0.78];
  at.forEach((t, i) => {
    const p = curve.getPoint(t), side = i % 2 ? 1 : -1, s = mix(1.18, 0.86, i / 6);
    const end = p.clone().add(new THREE.Vector3(side * 0.12, side * 0.62 - 0.12, 0.55));
    g.add(flowerMesh(tube([p.toArray(), p.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.1, 0)).toArray(), end.toArray()], 0.024, '#6f8a4a', 8, 6), greenMaterial));
    const pivot = new THREE.Group(); pivot.position.copy(end);
    const m = flowerMesh(geo, petalMaterial); m.rotation.set(Math.PI / 2 - 0.05, 0, 0); m.scale.setScalar(s);
    pivot.rotation.set((R() - 0.5) * 0.35 + 0.05, (R() - 0.5) * 0.8, (R() - 0.5) * 0.35);
    pivot.add(m); pivot.userData = { base: pivot.rotation.clone(), k: i * 1.3 }; g.add(pivot); blooms.push(pivot);
  });
  [0.85, 0.9, 0.945, 0.985].forEach((t, i) => { const p = curve.getPoint(t), r = 0.2 - i * 0.035; const b = flowerMesh(ball(r, i > 1 ? '#a9bd7c' : '#e6cfda', 0, 0, 0, 1.35, 16), petalMaterial); b.position.copy(p).add(new THREE.Vector3(0.05, i % 2 ? 0.16 : -0.2, 0.14)); b.rotation.z = -0.7; g.add(b); });
  g.userData = { blooms };
  return g;
}

/* ---------- объёмный логотип с вывески ---------- */
export function buildLogo(data) {
  const root = new THREE.Group(), ring = new THREE.Group(), word = new THREE.Group(), blooms = [], R = rng(9); root.add(ring, word);
  const path = (pts, to) => { pts.forEach(([x, y], i) => (i ? to.lineTo(x, y) : to.moveTo(x, y))); return to; };
  const shapes = (list) => list.map(([outer, ...holes]) => { const s = path(outer, new THREE.Shape()); s.holes = holes.map((h) => path(h, new THREE.Path())); return s; });
  // сглаживаем боковины: ExtrudeGeometry даёт плоские грани, на изгибах букв они заметны
  const soften = (g) => {
    const p = g.attributes.position, n = g.attributes.normal, map = new Map(), key = (i) => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`, keys = [];
    for (let i = 0; i < p.count; i++) { const k = keys[i] = key(i), a = map.get(k); if (a) a.push(i); else map.set(k, [i]); }
    const src = n.array.slice(), at = (i) => [src[i * 3], src[i * 3 + 1], src[i * 3 + 2]];
    for (let i = 0; i < p.count; i++) { const [x, y, z] = at(i); let a = 0, b = 0, c = 0; for (const j of map.get(keys[i])) { const [u, v, w] = at(j); if (x * u + y * v + z * w > 0.75) { a += u; b += v; c += w; } } const l = Math.hypot(a, b, c) || 1; n.setXYZ(i, a / l, b / l, c / l); }
    return g;
  };
  const solid = (list, depth, bevel, mats, to, z = 0) => { const m = new THREE.Mesh(soften(new THREE.ExtrudeGeometry(shapes(list), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelOffset: -bevel * 0.5, bevelSegments: 4 })), mats); m.position.z = z; m.castShadow = m.receiveShadow = true; to.add(m); };
  const std = (color, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.8 });
  const letters = [std('#ece4e9', 0.45), std('#d9c6d3', 0.55)], leafs = [std('#64937c', 0.65), std('#4d7864')];
  solid(data.word, 0.5, 0.035, letters, word); solid(data.ring, 0.5, 0.035, letters, ring);
  solid(data.edges, 0.1, 0.02, letters, ring, 0.54); data.leaves.forEach((s) => solid(s, 0.03, 0.012, leafs, ring, 0.665)); solid(data.veins, 0.02, 0.008, letters, ring, 0.7);
  const geo = orchid(['#8e1547', '#f08fae', '#8a0f3c']);
  // стебель под цветами, от «О» к бутонам
  const at = [...data.blooms, ...data.buds].map(([x, y], i) => new THREE.Vector3(x, y, i < 3 ? 0.62 : 0.7));
  const stem = new THREE.CatmullRomCurve3([new THREE.Vector3(at[0].x - 0.75, at[0].y - 0.85, 0.3), ...at.slice(0, 4), at[6]]);
  ring.add(flowerMesh(paint(new THREE.TubeGeometry(stem, 60, 0.035, 8), '#5f8a4e'), greenMaterial));
  data.blooms.forEach(([x, y, d, a, t], i) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0.95 - i * 0.05);
    const m = flowerMesh(geo, petalMaterial); m.rotation.x = Math.PI / 2 - 0.05; m.scale.setScalar(d / 1.75);
    pivot.rotation.set(0.08, t, (-a * Math.PI) / 180); pivot.add(m); pivot.userData = { base: pivot.rotation.clone(), k: i * 1.3 }; ring.add(pivot); blooms.push(pivot);
  });
  data.buds.forEach(([x, y, d, a], i) => { const b = flowerMesh(ball(d * 0.4, i > 1 ? '#f3b6c8' : '#ea8dab', 0, 0, 0, 1.3, 18), petalMaterial); b.position.set(x, y, 0.75); b.rotation.z = (-a * Math.PI) / 180; ring.add(b); });
  return { root, ring, word, blooms };
}

/* ---------- сцена ---------- */
export function makeStage(canvas, { fov = 28, shadow = 1024 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: canvas.dataset.capture === '1' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose();
  const key = new THREE.DirectionalLight('#fff3e4', 1.75); key.position.set(-4, 9, 7); key.castShadow = true;
  key.shadow.mapSize.set(shadow, shadow); key.shadow.normalBias = 0.03; key.shadow.bias = -0.0006; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 });
  const rim = new THREE.DirectionalLight('#ffd3ee', 0.5); rim.position.set(6, 3, -5);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); return true; };
  return { renderer, scene, camera, resize, render: () => renderer.render(scene, camera) };
}

/** Камера так, чтобы букет целиком вошёл в кадр. */
export function frameBouquet(camera, g, pitch = 0.42, zoom = 1) {
  const { top, bottom, radius } = g.userData, h = (top - bottom) / 2 + 0.15, cy = (top + bottom) / 2;
  const half = Math.tan((camera.fov * Math.PI) / 360);
  let need = Math.max((h * Math.cos(pitch) + radius * Math.sin(pitch) * 0.55) / half, radius / (half * camera.aspect)) + radius * 0.28;
  // для наклонных видов: каждая крайняя точка букета должна попасть в кадр
  const sn = Math.sin(pitch), cs = Math.cos(pitch);
  for (const [y, r] of [[top, radius * (pitch < 0 ? 0.95 : 0.5)], [top * 0.8, radius * 1.04], [bottom, radius * 0.4]]) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, q = y - cy, near = q * sn + z * cs;
    need = Math.max(need, Math.abs(q * cs - z * sn) / (half * 0.86) + near, Math.abs(x) / (half * camera.aspect * 0.97) + near);
  }
  need /= zoom;
  camera.position.set(0, cy + Math.sin(pitch) * need, Math.cos(pitch) * need); camera.lookAt(0, cy, 0);
  return need;
}
export { THREE };
