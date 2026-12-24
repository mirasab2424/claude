// Из чего сделано панно: лепестки, листья, тычинки. Геометрия строится один раз на вид, цвета — отдельно на каждую палитру.
import * as THREE from 'three';
const TAU = Math.PI * 2, V = (x, y, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

/* ---------- цвет: штрихи вдоль лепестка и рельеф к ним ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), css = (c, a) => `rgba(${c},${a})`;
const sheet = (S) => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
const tex = (c, color) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
function silk([base, mid, tip, dark, light], { n = 380, k = 0.6, fan = 0.55, bump = 0.7 } = {}) {
  const S = 512, [c, g] = sheet(S), [b, q] = sheet(S), G = g.createLinearGradient(0, S, 0, 0), D = rgb(dark), L = rgb(light);
  G.addColorStop(0, base); G.addColorStop(0.42, mid); G.addColorStop(1, tip); g.fillStyle = G; g.fillRect(0, 0, S, S); q.fillStyle = '#808080'; q.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const u = R(-1, 1), lit = R() > 0.5, a = R(0.1, 1) * k, w = R(0.6, 2.4), y0 = R(0, 0.35), y1 = R(0.55, 1.02);
    const path = (x) => { x.lineWidth = w; x.beginPath(); for (let s = 0; s <= 10; s++) { const v = mix(y0, y1, s / 10), X = S / 2 + u * S / 2 * mix(1 - fan, 1, v) + Math.sin(v * 5 + i) * 2.2; if (s) x.lineTo(X, S - v * S); else x.moveTo(X, S - v * S); } x.stroke(); };
    g.strokeStyle = css(lit ? L : D, a * 0.6); path(g); q.strokeStyle = lit ? `rgba(255,255,255,${a * bump})` : `rgba(0,0,0,${a * bump})`; path(q);
  }
  return [tex(c, true), tex(b)];
}
/** Бумажный лист с прорезными жилками. */
function cutLeaf([a, b, vein]) {
  const S = 512, [c, g] = sheet(S), [d, q] = sheet(S), G = g.createLinearGradient(0, S, S * 0.7, 0); G.addColorStop(0, a); G.addColorStop(1, b); g.fillStyle = G; g.fillRect(0, 0, S, S); q.fillStyle = '#fff'; q.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '255,240,210' : '40,20,5'},${R(0.02, 0.07)})`; g.fillRect(R(0, S), R(0, S), R(1, 2), R(8, 40)); }
  for (const [x, col] of [[g, vein], [q, '#000']]) {
    x.fillStyle = col; x.beginPath(); x.moveTo(S / 2 - 7, S); x.lineTo(S / 2 + 7, S); x.lineTo(S / 2 + 1, S * 0.05); x.lineTo(S / 2 - 1, S * 0.05); x.fill();
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = S * (0.9 - i * 0.088), l = S * 0.4; x.beginPath(); x.moveTo(S / 2, y + 5); x.quadraticCurveTo(S / 2 + s * l * 0.55, y - 14, S / 2 + s * l, y - S * 0.12); x.quadraticCurveTo(S / 2 + s * l * 0.5, y - 26, S / 2, y - 7); x.fill(); }
  }
  return [tex(c, true), tex(d)];
}
/** Едва заметное волокно бумаги для фона и букв. */
function fibre() { const S = 256, [c, g] = sheet(S); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.09)'; const x = R(0, S), y = R(0, S), a = R(0, TAU), l = R(2, 9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

const CREAM = ['#b89f7c', '#efe3d0', '#fff8ec', '#9a8262', '#ffffff'], GREEN = [['#0c2a0c', '#2f7a22', '#79bd3c', '#06230a', '#c9ef7a'], ['#08210f', '#1f6a2c', '#5aa83c', '#06230a', '#b4e87a']];
const WHITE = ['#7f86a6', '#dfe3f0', '#ffffff', '#8088ad', '#ffffff'], BLUE = ['#141a78', '#1f43e0', '#5f96ff', '#0a1160', '#b4d0ff'], YELLOW = ['#a85a00', '#f2b30c', '#ffe34d', '#a35c00', '#fff6a8'], VIOLET = ['#1e0850', '#5212c4', '#8a3cf6', '#220a5c', '#cfa8ff'], RED = ['#1d0206', '#a00712', '#e8121c', '#3a0006', '#ff5a48'], ORANGE = ['#5a1a00', '#cf5a0c', '#ffa63c', '#6a2000', '#ffd48a'];
const PINK = ['#6a0d3c', '#e0488c', '#ffa6cc', '#7a1048', '#ffe0ee'], FUCHSIA = ['#2a0220', '#a80a62', '#f0308e', '#4a0230', '#ff9acb'], WINE = ['#22020e', '#70062e', '#b81a50', '#30020f', '#ff7aa0'], PEACH = ['#a04a2c', '#f0a078', '#ffd9b8', '#a2583a', '#fff0dc'];
/** Палитры. bg — фон, ink — буквы. */
export const LOOKS = {
  night: { bg: '#28303d', ink: '#f7ecd9', a: CREAM, b: CREAM, c: ['#8a5a22', '#dca356', '#f2cb8c', '#7c4e1c', '#fff0cc'], stem: '#96452a', leaves: [['#a86a2e', '#e0ab62'], ['#8c4a28', '#c98a55'], ['#c08a45', '#ecc488'], ['#6f3322', '#a8603c'], ['#27352f', '#4a5d50']], vein: '#2b160d' },
  emerald: { bg: '#11382f', ink: '#e9b85c', gold: true, a: CREAM, b: ['#b0786a', '#eec4b4', '#ffe9df', '#a06a5c', '#ffffff'], c: ['#8a5a22', '#dca356', '#f2cb8c', '#7c4e1c', '#fff0cc'], stem: '#b98a3e', leaves: [['#c08a3a', '#efc676'], ['#2f6a50', '#6fa583'], ['#b07a35', '#e2b368'], ['#1f5040', '#4c8468'], ['#8fae8a', '#c4d6b4']], vein: '#0c211b' },
  powder: { bg: '#e6c6bd', ink: '#8c2348', light: true, a: ['#d8b9a6', '#fbf1e8', '#ffffff', '#c4a590', '#ffffff'], b: ['#8c2b46', '#d77a8c', '#f0a9b2', '#7a2038', '#ffdfe0'], c: ['#7a1f3c', '#b1395c', '#d8627c', '#5e1430', '#ffc4cc'], stem: '#8a4a3a', leaves: [['#b3623f', '#e0986c'], ['#6d7a5c', '#a5b08c'], ['#c98a5a', '#f0bd90'], ['#8c3a48', '#c0687a'], ['#55654e', '#8c9c7c']], vein: '#4a1a1c' },
  poppy: { bg: '#000000', ink: '#fff6e6', poppy: RED, daisy: WHITE, cosmos: YELLOW, corn: BLUE, dahlia: ORANGE, spike: VIOLET },
  berry: { bg: '#050006', ink: '#ffeaf3', poppy: FUCHSIA, daisy: PINK, cosmos: WHITE, corn: VIOLET, dahlia: PEACH, spike: WINE },
  sunny: { bg: '#00050a', ink: '#fff3cf', poppy: ORANGE, daisy: YELLOW, cosmos: PEACH, corn: BLUE, dahlia: WHITE, spike: ['#06264a', '#1668b0', '#5ab8f2', '#04203c', '#c4ecff'] },
};
/** Материалы палитры по именам слотов. env — отражения для золота. */
export function materials(style, look, env) {
  const M = (maps, o = {}) => new THREE.MeshPhysicalMaterial({ map: maps[0], bumpMap: maps[1], bumpScale: o.bs ?? 1.4, roughness: o.rough ?? 0.8, side: THREE.DoubleSide, sheen: o.sheen ?? 0, sheenColor: new THREE.Color(o.sc || '#ffffff'), sheenRoughness: 0.4 });
  const plain = (color, roughness = 0.7, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...more }), gold = plain('#e0a240', 0.32, { metalness: 0.85, envMap: env, envMapIntensity: 1.3 }), f = fibre();
  if (style === 'paper') {
    const o = { n: 150, k: 0.4, fan: 0.62, bump: 0.9 }, m = { a: M(silk(look.a, o)), b: M(silk(look.b, o)), c: M(silk(look.c, o)), gold, thread: plain('#f0dcae'), stem: plain(look.stem, 0.75) }; look.leaves.forEach((c, i) => { m['leaf' + i] = M(cutLeaf([...c, look.vein]), { bs: 4.5, rough: 0.72 }); });
    m.ink = look.gold ? plain(look.ink, 0.34, { metalness: 0.9, envMap: env, envMapIntensity: 1.35, bumpMap: f, bumpScale: 0.2 }) : plain(look.ink, 0.72, { bumpMap: f, bumpScale: 0.5 }); f.repeat.set(1, 1);
    const g = f.clone(); g.repeat.set(26, 20); m.ground = plain(look.bg, 0.95, { bumpMap: g, bumpScale: 0.7 }); return m;
  }
  const s = (p, x = {}) => M(silk(p, x), { bs: 2, rough: 0.55, sheen: 0.15, sc: p[4] });
  return { poppy: s(look.poppy), daisy: s(look.daisy, { k: 0.5 }), cosmos: s(look.cosmos), corn: s(look.corn), dahlia: s(look.dahlia), spike: s(look.spike), g0: s(GREEN[0], { fan: 0.1, n: 300 }), g1: s(GREEN[1], { fan: 0.1, n: 300 }), pollen: plain('#eeb01c', 0.55), pod: plain('#7f9a3a', 0.6), podline: plain('#2f3b16'), stem: plain('#4b8a2e', 0.55), black: plain('#14181c', 0.4, { clearcoat: 0.5 }), shell: plain('#d5160f', 0.25, { clearcoat: 1 }), ink: plain(look.ink, 0.4, { clearcoat: 0.6, clearcoatRoughness: 0.3 }) };
}

/* ---------- геометрия ---------- */
/** Собирает части вида в одну сетку на каждый материал. */
class Kit {
  constructor() { this.parts = {}; }
  add(slot, g, ...chain) { const m = new THREE.Matrix4(); for (const c of chain) { const o = new THREE.Object3D(); o.position.set(c.x || 0, c.y || 0, c.z || 0); o.rotation.set(c.rx || 0, c.ry || 0, c.rz || 0); if (c.s) { if (c.s.length) o.scale.set(...c.s); else o.scale.setScalar(c.s); } o.updateMatrix(); m.multiply(o.matrix); } g.applyMatrix4(m); (this.parts[slot] ||= []).push(g); return this; }
  done() {
    return Object.entries(this.parts).map(([slot, list]) => {
      let n = 0, k = 0; for (const g of list) { n += g.attributes.position.count; k += g.index.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new Uint32Array(k); let v = 0, i = 0;
      for (const g of list) { pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); uv.set(g.attributes.uv.array, v * 2); for (const x of g.index.array) ix[i++] = x + v; v += g.attributes.position.count; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return { slot, geo: g };
    });
  }
}
/** Лепесток вдоль +Y, вверх по Z. shape(v) — ширина, bend(v) — подъём, z(u, v) — складки. */
function petal({ L = 1, W = 0.5, shape, bend = () => 0.3, cup = 0, z = () => 0, side = 0, tip = () => 0, nu = 20, nv = 20 }) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv, ys = [0], zs = [0];
  for (let i = 1; i <= nv; i++) { const e = bend((i - 0.5) / nv); ys.push(ys[i - 1] + Math.cos(e) * L / nv); zs.push(zs[i - 1] + Math.sin(e) * L / nv); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = (nv - j) * (nu + 1) + i, v = j / nv, u = i / nu * 2 - 1, w = W * shape(v); p.setXYZ(k, u * w + side * v * v * L, ys[j] + tip(u, v) * L * v ** 4, zs[j] + cup * (u * w) ** 2 / W + z(u, v)); uv.setXY(k, i / nu, v); }
  g.computeVertexNormals(); return g;
}
const broad = (v) => Math.pow(Math.sin(Math.PI * Math.pow(cl(v * 0.93 + 0.03), 1.45)), 0.62) * (v < 0.12 ? mix(0.45, 1, v / 0.12) : 1), lance = (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.95), spoon = (v) => mix(0.22, 1, ss(0, 0.5, v)) * Math.sqrt(cl(1 - ((cl(v - 0.62) / 0.385) ** 2.4)));
const ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
function pipe(pts, r0, r1, n = 8, m = 5) { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, m), a = g.attributes.position, q = V(0, 0); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = mix(r0, r1, i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(a, k).sub(o).multiplyScalar(r).add(o); a.setXYZ(k, q.x, q.y, q.z); } } return g; }

/* бумага */
const sheetPetal = (n, back, L = 1.2, W = 0.5) => { const ph = R(0, 6), nt = R(0.03, 0.07); return petal({ L: L * R(0.96, 1.05), W: W * (n === 5 ? 1.16 : 1) * R(0.96, 1.05), nu: 26, nv: 26, shape: broad, bend: (v) => mix(back ? 0.28 : 0.5, back ? -0.02 : 0.12, ss(0, 0.95, v)), cup: 0.5, tip: (u) => -nt * Math.exp(-u * u * 26) - 0.1 * u * u + 0.012 * Math.sin(u * 7 + ph), z: (u, v) => 0.03 * Math.sin(u * 3.2 + ph) * v * v + 0.012 * Math.sin(u * 17 + ph) * v * (1 - v) * 2 + 0.03 * v ** 6 * Math.sin(u * 5 + ph * 2) - 0.16 * v ** 7 * (0.5 + 0.5 * Math.cos(u * 2 + ph)) - 0.06 * Math.abs(u) ** 6 * v }); };
function blossom(k, n = 6) {
  for (let i = 0; i < n; i++) { const back = i % 2 && !(n === 5 && i === 4); k.add('a', sheetPetal(n, back), { rz: i / n * TAU + R(-0.05, 0.05), z: back ? -0.03 : 0.1 }); }
  for (let q = 0; q < 3; q++) { const N = [11, 14, 12][q], r = [0.3, 0.47, 0.6][q]; for (let i = 0; i < N; i++) { const a = (i + R(-0.25, 0.25)) / N * TAU + q * 0.3, rr = r * R(0.88, 1.1), h = 0.3 + [0.22, 0.2, 0.12][q] * R(0.8, 1.15), c = Math.cos(a), s = Math.sin(a); k.add('thread', pipe([V(0, 0, 0.12), V(c * rr * 0.5, s * rr * 0.5, h * 0.92), V(c * rr, s * rr, h)], 0.0095, 0.007, 6, 4)); k.add('gold', ball(0.031 * R(0.85, 1.2)), { x: c * rr, y: s * rr, z: h + 0.01, rz: a, s: [1.15, 0.9, 0.9] }); } }
  k.add('gold', ball(0.1, 16, 10), { z: 0.17 }); for (let i = 0; i < 20; i++) { const f = Math.sqrt((i + 0.5) / 20), a = i * 2.4; k.add('gold', ball(0.026, 6, 5), { x: Math.cos(a) * f * 0.1, y: Math.sin(a) * f * 0.1, z: 0.17 + Math.sqrt(1 - f * f) * 0.1 }); }
}
function rose(k) { [[6, 1.12, 0.47, 0.22, -0.12], [6, 0.92, 0.42, 0.45, -0.1], [5, 0.72, 0.38, 0.75, 0], [5, 0.53, 0.3, 1.0, 0.15], [4, 0.36, 0.24, 1.2, 0.4], [3, 0.24, 0.18, 1.4, 0.8]].forEach(([n, L, W, e0, e1], q) => { for (let i = 0; i < n; i++) { const ph = R(0, 6); k.add('b', petal({ L: L * R(0.95, 1.05), W, nu: 22, nv: 20, shape: broad, bend: (v) => mix(e0, e1, ss(0.05, 1, v)), cup: q > 1 ? 1.1 : 0.55, tip: (u) => -0.09 * u * u + 0.02 * Math.sin(u * 6 + ph), z: (u, v) => 0.035 * Math.sin(u * 4 + ph) * v ** 3 - 0.13 * v ** 8 }), { rz: (i + q * 0.47) / n * TAU + R(-0.06, 0.06), z: q * 0.045 }); } }); }
function dahlia(k, slot) { [[16, 1.04, 0.2, -0.12], [14, 0.86, 0.5, 0.05], [12, 0.67, 0.8, 0.25], [9, 0.47, 1.1, 0.6], [6, 0.29, 1.35, 1.1]].forEach(([n, L, e0, e1], q) => { for (let i = 0; i < n; i++) k.add(slot, petal({ L: L * R(0.95, 1.05), W: 0.155 - q * 0.012, nu: 6, nv: 10, shape: (v) => mix(0.3, 1, ss(0, 0.45, v)) * Math.pow(cl(1 - (cl(v - 0.55) / 0.46) ** 1.8), 0.7), bend: (v) => mix(e0, e1, v), cup: 1.5 }), { rz: (i + q * 0.5) / n * TAU + R(-0.03, 0.03), z: q * 0.05 }); }); }
const leaf = (k, slot) => k.add(slot, petal({ L: 1.5, W: 0.36, nu: 16, nv: 24, shape: lance, bend: (v) => 0.2 - v * 0.5, cup: 0.5, side: 0.07, z: (u, v) => -0.05 * (1 - Math.abs(u)) * Math.sin(v * 3.1) }));
const bell = (k, x, y, z, s, rz) => { const at = { x, y, z, s, rz }; for (const a of [-0.62, 0, 0.62]) k.add('a', petal({ L: 0.56, W: 0.17, nu: 10, nv: 12, shape: spoon, bend: (v) => mix(0.35, -0.35, v), cup: 0.45, tip: (u) => -0.16 * Math.exp(-u * u * 9) - 0.05 * u * u }), at, { rz: a, z: a ? 0 : 0.05 }); k.add('stem', ball(0.055, 8, 6), at, { z: 0.02 }); };
function sprig(k) { k.add('stem', pipe([V(0, 0, -0.1), V(0.08, 0.7, 0.02), V(-0.02, 1.35, 0.08), V(0.1, 2, 0.1)], 0.042, 0.016, 16, 6)); [[0.1, 2, 0.1], [-0.5, 1.75, 0.12], [0.62, 1.62, 0.1], [-0.42, 1.15, 0.1], [0.6, 1.05, 0.12]].forEach(([a, b, z], i) => { if (i) k.add('stem', pipe([V(0.03, b - 0.62, 0.04), V(a * 0.55, b - 0.32, 0.1), V(a, b, z)], 0.026, 0.013, 8, 5)); bell(k, a, b, z, 0.86, -a * 0.75); }); }
function butterfly(k) {
  for (const s of [-1, 1]) for (const [a, L, W] of [[0.98, 0.95, 0.3], [2.25, 0.62, 0.23]]) k.add(a < 1 ? 'leaf2' : 'leaf0', petal({ L, W, nu: 16, nv: 18, shape: (v) => mix(0.16, 1, ss(0, 0.75, v)) * Math.sqrt(cl(1 - (cl(v - 0.7) / 0.31) ** 2.2)), cup: 0.1, bend: () => 0.1, tip: (u) => 0.13 * u * s }), { ry: -s * 0.42, z: 0.1 }, { rz: -s * a, z: a < 1 ? 0.02 : 0 });
  k.add('stem', ball(0.05, 10, 8), { z: 0.12, y: -0.02, s: [0.9, 5.2, 0.9] }); for (const s of [-1, 1]) k.add('stem', pipe([V(0, 0.22, 0.13), V(s * 0.09, 0.4, 0.2), V(s * 0.2, 0.5, 0.2)], 0.01, 0.006, 6, 4));
}
/* сочная графика */
const ring = (k, slot, n, make, a0 = 0, z = 0, at = {}) => { for (let i = 0; i < n; i++) k.add(slot, petal(make(i)), at, { rz: a0 + i / n * TAU + R(-0.07, 0.07), z: z + R(-0.02, 0.02) }); };
function poppy(k) {
  const pl = (W, L, e0, e1) => () => { const p = R(0, 6); return { L, W, nu: 38, nv: 22, shape: (v) => Math.pow(Math.sin(Math.PI / 2 * cl(v * 1.35 + 0.06)), 0.8) * Math.sqrt(cl(1 - (cl(v - 0.8) / 0.23) ** 3)), bend: (v) => mix(e0, e1, ss(0.05, 1, v)), cup: 0.36, tip: (u) => -0.2 * u * u + 0.022 * Math.sin(u * 9 + p) + 0.012 * Math.sin(u * 23 + p), z: (u, v) => (0.05 * Math.sin(u * 8 + p) + 0.028 * Math.sin(u * 21 + p * 2)) * v * v + 0.09 * v ** 5 * Math.sin(u * 5 + p * 1.7) }; };
  ring(k, 'poppy', 3, pl(1.12, 1.55, 0.4, -0.12), 0.35, -0.12); ring(k, 'poppy', 3, pl(1.02, 1.36, 0.95, 0.18), 1.4, 0.02); k.add('pod', ball(0.23, 20, 14), { z: 0.3, s: [1, 1, 1.1] });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = Math.cos(a), s = Math.sin(a); k.add('podline', pipe([V(0, 0, 0.56), V(c * 0.12, s * 0.12, 0.54), V(c * 0.215, s * 0.215, 0.42)], 0.013, 0.018, 5, 4)); }
  for (let i = 0; i < 64; i++) { const a = R(0, TAU), r = R(0.3, 0.56), h = R(0.3, 0.6), c = Math.cos(a), s = Math.sin(a); k.add('black', pipe([V(c * 0.16, s * 0.16, 0.12), V(c * r * 0.8, s * r * 0.8, h * 0.8), V(c * r, s * r, h)], 0.007, 0.006, 3, 3)); k.add('black', ball(0.027, 6, 4), { x: c * r, y: s * r, z: h, rz: R(0, 3), s: [1.5, 0.8, 0.8] }); }
}
function daisy(k, slot, n, W) {
  const o = (L, e) => () => ({ L: L * R(0.92, 1.06), W, nu: 10, nv: 12, shape: spoon, bend: (v) => mix(e, -0.35, v), cup: 0.7, side: R(-0.08, 0.08), tip: (u) => -0.05 * Math.exp(-u * u * 20), z: (u, v) => 0.02 * Math.sin(u * 7) * v });
  ring(k, slot, n, o(1.35, 0.35), 0, -0.06); ring(k, slot, Math.max(3, n - 2), o(1.15, 0.7), 0.3, 0.04); for (let i = 0; i < 52; i++) { const f = Math.sqrt((i + 0.5) / 52), a = i * 2.4; k.add('pollen', ball(0.042, 6, 4), { x: Math.cos(a) * f * 0.23, y: Math.sin(a) * f * 0.23, z: 0.2 + Math.sqrt(1 - f * f) * 0.17 }); }
}
function corn(k) {
  for (let q = 0; q < 4; q++) { const N = [11, 10, 8, 6][q]; for (let i = 0; i < N; i++) { const L = [0.92, 0.76, 0.58, 0.4][q] * R(0.9, 1.1), at = { rz: (i + q * 0.45) / N * TAU + R(-0.1, 0.1), z: q * 0.06 }; for (const d of [-0.34, 0, 0.34]) k.add('corn', petal({ L: L * (d ? 0.88 : 1), W: 0.085, nu: 4, nv: 9, shape: (v) => (v < 0.45 ? mix(0.22, 0.4, v / 0.45) : mix(0.4, 1, ss(0.45, 0.68, v)) * Math.pow(cl(1 - (v - 0.68) / 0.33), 0.8)), bend: (v) => mix([0.35, 0.6, 0.9, 1.15][q], [-0.3, 0.05, 0.35, 0.7][q], v), cup: 1.2, side: d * 0.55 }), at, { rz: d * 0.55, z: d ? 0 : 0.02 }); } }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, f = Math.sqrt(i / 16) * 0.17, c = Math.cos(a) * f, s = Math.sin(a) * f; k.add('spike', pipe([V(0, 0, 0.1), V(c * 0.7, s * 0.7, 0.35), V(c * 1.5, s * 1.5, 0.56)], 0.016, 0.02, 4, 4)); }
}
function spike(k) { for (let i = 0; i < 20; i++) { const t = i / 20, a = i * 2.4, at = { x: Math.cos(a) * mix(0.34, 0.06, t), y: t * 1.6 + 0.1, z: Math.sin(a) * 0.2 + 0.1, rz: -Math.cos(a) * 1.25 * mix(1, 0.5, t), s: mix(1, 0.55, t) }; for (const d of [-0.6, -0.15, 0.3, 0.65]) k.add('spike', petal({ L: 0.5, W: 0.145, nu: 4, nv: 6, shape: lance, bend: (v) => mix(0.8, -0.5, v), cup: 1.4 }), at, { rz: d, z: R(0, 0.08) }); } }
function blade(k, slot, q) {
  const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(q ? 0.15 : -0.1, 0.8, 0.3), V(q ? 0.05 : 0.2, 1.6, 0.34), V(q ? 0.7 : 0.95, 2.25, 0)]), g = new THREE.PlaneGeometry(1, 1, 10, 28), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j <= 28; j++) { const v = j / 28, o = c.getPointAt(v), t = c.getTangentAt(v), n = V(-t.y, t.x, 0).normalize(), w = 0.27 * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.985 + 0.012, 0.75)), 0.8), r = Math.sin(v * 3.1 + 0.4) * 0.6; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, m = j * 11 + i; p.setXYZ(m, o.x + n.x * u * w * Math.cos(r), o.y + n.y * u * w * Math.cos(r), o.z + u * w * Math.sin(r) + 0.55 * u * u * w - 0.1 * w * Math.exp(-u * u * 60)); uv.setXY(m, i / 10, v); } }
  g.computeVertexNormals(); k.add(slot, g);
}
function bud(k) { k.add('stem', pipe([V(0, 0, -0.1), V(0.12, 0.6, 0.12), V(0, 1.25, 0.2)], 0.055, 0.045, 12, 7)); const y0 = 1.45; k.add('g1', ball(0.23, 14, 10), { y: y0, z: 0.2, s: [1, 1.25, 1] }); for (let q = 0; q < 5; q++) for (let i = 0; i < 9; i++) { const a = (i + q * 0.5) / 9 * TAU, r = [0.2, 0.27, 0.27, 0.2, 0.1][q]; k.add(q > 2 ? (i % 2 ? 'spike' : 'dahlia') : 'g' + i % 2, petal({ L: 0.3, W: 0.1, nu: 4, nv: 6, shape: lance, bend: () => 0.22, cup: 1 }), { x: Math.cos(a) * r, y: y0 - 0.3 + q * 0.15, z: 0.2 + Math.sin(a) * r, ry: Math.PI / 2 - a }); } }
function ladybird(k) {
  k.add('shell', ball(1, 28, 20), { s: [0.86, 1.05, 0.62] }).add('black', ball(0.5, 16, 12), { y: 1, s: [1.1, 0.7, 0.8] }).add('black', ball(1, 24, 16), { z: 0.012, s: [0.035, 1.05, 0.63] });
  for (const [x, y] of [[0.4, 0.45], [0.5, -0.2], [0.27, -0.65], [-0.4, 0.45], [-0.5, -0.2], [-0.27, -0.65]]) k.add('black', ball(0.17, 12, 8), { x, y, z: Math.sqrt(1 - (x / 0.86) ** 2 - (y / 1.05) ** 2) * 0.6, s: [1, 1, 0.35] });
  for (const x of [-1, 1]) { for (const y of [0.5, 0, -0.5]) k.add('black', pipe([V(x * 0.6, y, 0), V(x * 1.1, y + 0.1, 0.1), V(x * 1.35, y + 0.3 * Math.sign(y || 0.4), -0.25)], 0.06, 0.04, 6, 5)); k.add('black', pipe([V(x * 0.2, 1.25, 0.1), V(x * 0.4, 1.6, 0.2), V(x * 0.65, 1.75, 0.1)], 0.035, 0.03, 6, 5)); }
}
const MAKE = {
  paper: { blossom, blossom5: (k) => blossom(k, 5), rose, dahlia: (k) => dahlia(k, 'c'), sprig, butterfly, ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => ['leaf' + i, (k) => leaf(k, 'leaf' + i)])) },
  lush: { poppy, daisy: (k) => daisy(k, 'daisy', 8, 0.33), cosmos: (k) => daisy(k, 'cosmos', 6, 0.33), corn, dahlia: (k) => dahlia(k, 'dahlia'), spike, blade: (k) => blade(k, 'g0', 0), blade2: (k) => blade(k, 'g1', 1), bud, ladybird },
};
const made = new Map();
/** Сетки вида: [{ slot, geo }], строятся при первом обращении. */
export function parts(style, kind) { const id = style + kind; if (!made.has(id)) { seed = 11 + id.length * 97 + id.charCodeAt(id.length - 1); const k = new Kit(); MAKE[style][kind](k); made.set(id, k.done()); } return made.get(id); }

/** Буквы с фаской из контуров fonts.json. */
export function glyph(d, k, style) {
  const T = d.match(/[MLQC][^MLQC]*/g) || [], rings = []; let p;
  for (const t of T) { const a = t.slice(1).trim().split(/\s+/).map((x) => x * k); if (t[0] === 'M') rings.push(p = new THREE.Path().moveTo(a[0], a[1])); else if (t[0] === 'L') p.lineTo(a[0], a[1]); else if (t[0] === 'Q') p.quadraticCurveTo(...a); else p.bezierCurveTo(...a); }
  const pts = rings.map((r) => r.getPoints(6)), area = pts.map((x) => THREE.ShapeUtils.area(x)), big = area[area.reduce((m, x, i) => (Math.abs(x) > Math.abs(area[m]) ? i : m), 0)], solid = [], holes = [];
  rings.forEach((r, i) => (Math.sign(area[i]) === Math.sign(big) ? solid : holes).push(i));
  const inside = (q, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i].y > q.y) !== (poly[j].y > q.y) && q.x < (poly[j].x - poly[i].x) * (q.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) c = !c; return c; };
  const shapes = solid.map((i) => { const s = new THREE.Shape(); s.curves = rings[i].curves; s.currentPoint = rings[i].currentPoint; s.holes = holes.filter((h) => inside(pts[h][0], pts[i])).map((h) => rings[h]); return s; });
  const K = k / 0.0024, lush = style === 'lush', g = new THREE.ExtrudeGeometry(shapes, { depth: (lush ? 0.16 : 0.13) * K, bevelEnabled: true, bevelThickness: (lush ? 0.06 : 0.02) * K, bevelSize: (lush ? 0.03 : 0.018) * K, bevelOffset: -0.004 * K, bevelSegments: lush ? 4 : 2, curveSegments: 6 });
  return g;
}
