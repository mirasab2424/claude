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
/** Крыло бабочки: шёлк, жилки от плеча и тёмная кайма со светлыми пятнами. */
function wing(p, paper) {
  const out = silk(p, { n: 260, k: 0.45, fan: 0.75 }), S = 512, [g, q] = out.map((t) => t.image.getContext('2d')), D = paper ? p[3] : '#150d12', rim = (x, c, k) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, S); x.lineTo(0, 0); x.lineTo(S, 0); x.lineTo(S, S); x.lineTo(S * (1 - 0.03 * k), S * 0.9); for (let i = 0; i <= 8; i++) { const X = S * mix(1 - 0.05 * k, 0.05 * k, i / 8), Y = S * (0.15 * k); if (!i) x.lineTo(X, S * 0.3); x.quadraticCurveTo(X + (i ? S * 0.056 : 0), Y + (i ? S * 0.07 : 0), X, Y); } x.lineTo(S * 0.05 * k, S * 0.3); x.lineTo(S * 0.03 * k, S * 0.9); x.fill(); };
  rim(g, D, 1); rim(q, 'rgba(0,0,0,.55)', 1);
  for (const [x, c, w] of [[g, D, 6], [q, 'rgba(0,0,0,.8)', 9]]) { x.strokeStyle = c; x.lineCap = 'round'; for (const u of [-0.86, -0.56, -0.28, 0, 0.28, 0.56, 0.86]) { x.lineWidth = w; x.beginPath(); x.moveTo(S / 2 + u * S * 0.18, S); x.quadraticCurveTo(S / 2 + u * S * 0.3, S * 0.5, S / 2 + u * S * 0.49, S * 0.1); x.stroke(); } }
  g.fillStyle = p[4]; for (let i = 0; i < 9; i++) { const u = i / 8; g.beginPath(); g.ellipse(S * mix(0.09, 0.91, u), S * 0.07, 10, 8, 0, 0, TAU); g.fill(); } for (const t of out) t.needsUpdate = true; return out;
}
/** Едва заметное волокно бумаги для фона и букв. */
function fibre() { const S = 256, [c, g] = sheet(S); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.09)'; const x = R(0, S), y = R(0, S), a = R(0, TAU), l = R(2, 9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

/** Цвета: [у основания, середина, край, тёмный штрих, блик]. Порядок держит старые ссылки: новое — только в конец. */
export const COLORS = {
  cream: ['#b89f7c', '#efe3d0', '#fff8ec', '#9a8262', '#ffffff'], white: ['#7f86a6', '#dfe3f0', '#ffffff', '#8088ad', '#ffffff'], blush: ['#b0786a', '#eec4b4', '#ffe9df', '#a06a5c', '#ffffff'], pink: ['#6a0d3c', '#e0488c', '#ffa6cc', '#7a1048', '#ffe0ee'],
  fuchsia: ['#2a0220', '#a80a62', '#f0308e', '#4a0230', '#ff9acb'], red: ['#1d0206', '#a00712', '#e8121c', '#3a0006', '#ff5a48'], wine: ['#22020e', '#70062e', '#b81a50', '#30020f', '#ff7aa0'], coral: ['#8c2b46', '#d77a8c', '#f0a9b2', '#7a2038', '#ffdfe0'],
  peach: ['#a04a2c', '#f0a078', '#ffd9b8', '#a2583a', '#fff0dc'], orange: ['#5a1a00', '#cf5a0c', '#ffa63c', '#6a2000', '#ffd48a'], yellow: ['#a85a00', '#f2b30c', '#ffe34d', '#a35c00', '#fff6a8'], gold: ['#8a5a22', '#dca356', '#f2cb8c', '#7c4e1c', '#fff0cc'],
  sky: ['#06264a', '#1668b0', '#5ab8f2', '#04203c', '#c4ecff'], blue: ['#141a78', '#1f43e0', '#5f96ff', '#0a1160', '#b4d0ff'], violet: ['#1e0850', '#5212c4', '#8a3cf6', '#220a5c', '#cfa8ff'], lilac: ['#5a3a86', '#a884d8', '#dcc6f8', '#5c3c8c', '#f6ecff'],
  green: ['#0c2a0c', '#2f7a22', '#79bd3c', '#06230a', '#c9ef7a'], leaf: ['#08210f', '#1f6a2c', '#5aa83c', '#06230a', '#b4e87a'], pine: ['#1c2822', '#27352f', '#4a5d50', '#101815', '#8aa090'], emerald: ['#164032', '#1f5040', '#4c8468', '#0c211b', '#8cc4a4'], jade: ['#1c4c3a', '#2f6a50', '#6fa583', '#0c211b', '#b8e0c4'],
  sage: ['#5c6e58', '#8fae8a', '#c4d6b4', '#33452f', '#eef8e4'], moss: ['#48543a', '#6d7a5c', '#a5b08c', '#2c3420', '#dfe8c8'], amber: ['#7c4a1c', '#a86a2e', '#e0ab62', '#2b160d', '#ffdca0'], honey: ['#8c5e28', '#c08a45', '#ecc488', '#2b160d', '#fff0c8'], clay: ['#6a3418', '#8c4a28', '#c98a55', '#2b160d', '#f0bc8c'], rust: ['#501f12', '#6f3322', '#a8603c', '#2b160d', '#d89068'],
  steel: ['#46586c', '#7c94ac', '#c6d6e4', '#26384a', '#f4faff'],
};
export const COLOR = Object.keys(COLORS);
/** Палитры: bg — фон, ink — буквы, map — цвета видов, rest — цвета видов, которых нет в map, leaves — листья. */
export const LOOKS = {
  night: { bg: '#28303d', ink: '#f7ecd9', map: { dahlia: 'gold', sunflower: 'gold', hydrangea: 'blush' }, rest: ['cream', 'cream', 'white'], stem: '#96452a', leaves: ['amber', 'clay', 'honey', 'rust', 'pine'] },
  emerald: { bg: '#11382f', ink: '#e9b85c', gold: true, map: { rose: 'blush', dahlia: 'gold', sunflower: 'gold', berries: 'gold' }, rest: ['cream', 'cream', 'blush'], stem: '#b98a3e', leaves: ['honey', 'jade', 'amber', 'emerald', 'sage'] },
  powder: { bg: '#e6c6bd', ink: '#8c2348', light: true, map: { rose: 'coral', dahlia: 'wine', hydrangea: 'coral' }, rest: ['cream', 'white', 'coral'], stem: '#8a4a3a', leaves: ['clay', 'moss', 'honey', 'rust', 'moss'] },
  poppy: { bg: '#000000', ink: '#fff6e6', map: { poppy: 'red', rose: 'red', daisy: 'white', cosmos: 'yellow', corn: 'blue', dahlia: 'orange', spike: 'violet', sunflower: 'yellow', lily: 'orange', orchid: 'fuchsia', hydrangea: 'blue' }, rest: ['red'], leaves: ['green', 'leaf'] },
  berry: { bg: '#050006', ink: '#ffeaf3', map: { poppy: 'fuchsia', rose: 'fuchsia', daisy: 'pink', cosmos: 'white', corn: 'violet', dahlia: 'peach', spike: 'wine', orchid: 'pink', hydrangea: 'lilac' }, rest: ['pink'], leaves: ['green', 'leaf'] },
  sunny: { bg: '#00050a', ink: '#fff3cf', map: { poppy: 'orange', rose: 'orange', daisy: 'yellow', cosmos: 'peach', corn: 'blue', dahlia: 'white', spike: 'sky', sunflower: 'yellow', hydrangea: 'sky' }, rest: ['yellow'], leaves: ['green', 'leaf'] },
  sage: { bg: '#b9c6ad', ink: '#143320', light: true, map: { dahlia: 'blush', hydrangea: 'white' }, rest: ['white', 'cream', 'white'], stem: '#6b5a3c', leaves: ['jade', 'moss', 'emerald', 'sage', 'honey'] },
  mist: { bg: '#5d7792', ink: '#ffffff', map: { rose: 'steel', dahlia: 'gold', hydrangea: 'steel' }, rest: ['white', 'cream', 'white'], stem: '#c9a063', leaves: ['steel', 'honey', 'pine', 'steel', 'amber'] },
  wine: { bg: '#47101f', ink: '#efc27a', gold: true, map: { rose: 'coral', dahlia: 'gold', orchid: 'cream', poppy: 'red' }, rest: ['cream', 'blush', 'coral'], stem: '#c8924a', leaves: ['honey', 'rust', 'amber', 'emerald', 'clay'] },
  dusk: { bg: '#0a0416', ink: '#fbeaff', map: { orchid: 'white', rose: 'fuchsia', corn: 'violet', daisy: 'lilac', cosmos: 'pink', poppy: 'fuchsia', dahlia: 'lilac', spike: 'violet', hydrangea: 'lilac', lily: 'pink' }, rest: ['lilac'], leaves: ['green', 'leaf'] },
  snow: { bg: '#030806', ink: '#ffffff', map: { spike: 'sage', corn: 'white', dahlia: 'cream' }, rest: ['white'], leaves: ['leaf', 'emerald'] },
  frost: { bg: '#020a18', ink: '#eaf6ff', map: { hydrangea: 'blue', rose: 'white', corn: 'sky', daisy: 'white', orchid: 'sky', spike: 'violet', dahlia: 'sky', cosmos: 'lilac', poppy: 'blue', lily: 'white' }, rest: ['sky'], leaves: ['leaf', 'emerald'] },
};
const ACCENT = { heart: 'gold', pearls: 'cream', berries: 'red', butterfly: 'gold', sprig: 'cream', ginkgo: 'gold', dragonfly: 'sky', bow: 'blush' }, GREENERY = ['leaf', 'blade', 'blade2', 'eucalyptus', 'fern', 'olive', 'monstera'], BLOOMS = ['blossom', 'lily', 'orchid', 'rose', 'poppy', 'hydrangea', 'daisy', 'dahlia', 'cosmos', 'corn', 'sunflower', 'spike', 'bud', 'garden', 'ranunculus', 'iris', 'plumeria', 'tulip', 'calla'];
/** Цвет вида в палитре, если свой не выбран. */
export function tint(look, kind, n = 0) { const L = LOOKS[look], k = kind === 'blossom5' ? 'blossom' : kind === 'bud' ? 'spike' : kind; return L.map[k] || (GREENERY.includes(k) ? L.leaves[n % L.leaves.length] : k === 'butterfly' && L.stem ? 'honey' : ACCENT[k] || L.rest[Math.max(0, BLOOMS.indexOf(k)) % L.rest.length]); }
/** Из чего сделан главный слот вида. */
const FINISH = { leaf: 'cut', butterfly: 'wing', blade: 'blade', blade2: 'blade', eucalyptus: 'blade', berries: 'solid', heart: 'solid', pearls: 'solid', fern: 'blade', olive: 'blade', monstera: 'blade' };
/** Цвет букв в «Продвинутом». Первый — из палитры; порядок не менять. */
export const INKS = { auto: '', white: '#ffffff', cream: '#f7ecd9', gold: '#e9b85c', red: '#c8142c', wine: '#8c2348', blue: '#2b55d8', green: '#24452f', black: '#15171c' };
/** Склад материалов стиля: каждый строится при первом обращении. env — отражения для золота. */
export function shop(style, env) {
  const paper = style === 'paper', have = new Map(), used = new Set(), f = fibre();
  const M = (maps, o = {}) => new THREE.MeshPhysicalMaterial({ map: maps[0], bumpMap: maps[1], bumpScale: o.bs ?? 1.4, roughness: o.rough ?? 0.8, side: THREE.DoubleSide, sheen: o.sheen ?? 0, sheenColor: new THREE.Color(o.sc || '#ffffff'), sheenRoughness: 0.4 });
  const plain = (color, roughness = 0.7, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...more }), metal = (c, more = {}) => plain(c, 0.34, { metalness: 0.88, envMap: env, envMapIntensity: 1.35, ...more });
  const FIXED = { gold: () => metal('#e0a240'), thread: () => plain('#f0dcae'), pollen: () => (paper ? metal('#e0a240') : plain('#eeb01c', 0.55)), pod: () => plain('#7f9a3a', 0.6), podline: () => plain('#2f3b16'), black: () => plain(paper ? '#33211c' : '#14181c', 0.4, { clearcoat: paper ? 0 : 0.5 }), shell: () => plain('#d5160f', 0.25, { clearcoat: 1 }), seed: () => plain('#4a2812', 0.6), anther: () => plain('#9a3c10', 0.7) };
  const petal = (c, fin) => { const p = COLORS[c]; if (fin === 'solid') return c === 'gold' ? metal('#e6b050') : plain(p[1], 0.32, { clearcoat: 0.8, clearcoatRoughness: 0.25 }); if (fin === 'wing') return M(wing(p, paper), { bs: 2.4, rough: 0.55, sheen: 0.25, sc: p[4] }); if (fin === 'cut') return M(cutLeaf([p[1], p[2], p[3]]), { bs: 4.5, rough: 0.72 }); if (paper) return M(silk(p, { n: 150, k: 0.4, fan: fin === 'blade' ? 0.1 : 0.62, bump: 0.9 })); return M(silk(p, fin === 'blade' ? { fan: 0.1, n: 300 } : { k: c === 'white' ? 0.5 : 0.6 }), { bs: 2, rough: 0.55, sheen: 0.15, sc: p[4] }); };
  const get = (id, make) => { used.add(id); if (!have.has(id)) have.set(id, make()); return have.get(id); };
  return {
    slot(slot, kind, color, look) {
      if (slot === 'main') { const fin = FINISH[kind] || 'petal'; return get(color + fin, () => petal(color, fin)); }
      if (slot === 'sun') return this.slot('main', 'rose', 'yellow');
      if (slot === 'lip') return this.slot('main', 'rose', ['fuchsia', 'pink', 'red', 'wine', 'violet'].includes(color) ? 'yellow' : 'fuchsia'); if (slot === 'eye') return this.slot('main', 'rose', color === 'violet' ? 'fuchsia' : 'violet');
      if (slot === 'g0' || slot === 'g1') return this.slot('main', 'blade', slot === 'g0' ? 'green' : 'leaf'); if (slot === 'stem') { const c = LOOKS[look].stem || '#4b8a2e'; return get('stem' + c, () => plain(c, 0.7)); }
      return get(slot, FIXED[slot]);
    },
    ink(look, ink = 'auto') { const L = LOOKS[look], c = INKS[ink] || L.ink, gold = ink === 'gold' || ink === 'auto' && L.gold; return get('ink' + c + gold, () => (gold ? metal(c, paper ? { bumpMap: f, bumpScale: 0.2 } : {}) : paper ? plain(c, 0.72, { bumpMap: f, bumpScale: 0.5 }) : plain(c, 0.4, { clearcoat: 0.6, clearcoatRoughness: 0.3 }))); },
    ground(look) { return get('ground' + look, () => { const g = f.clone(); g.repeat.set(26, 20); return plain(LOOKS[look].bg, 0.95, { bumpMap: g, bumpScale: 0.7 }); }); },
    /** Убирает то, что не понадобилось в последней сборке. */
    sweep(all) { for (const [id, m] of have) if (all || have.size > 26 && !used.has(id)) { m.map?.dispose(); if (m.bumpMap !== f) m.bumpMap?.dispose(); m.dispose(); have.delete(id); } used.clear(); if (all) f.dispose(); },
  };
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
let fine = 1; // подробность сетки: 1 — панно, меньше — там, где цветов много
/** Лепесток вдоль +Y, вверх по Z. shape(v) — ширина, bend(v) — подъём, z(u, v) — складки. */
function petal({ L = 1, W = 0.5, shape, bend = () => 0.3, cup = 0, z = () => 0, side = 0, tip = () => 0, nu = 20, nv = 20 }) {
  if (fine < 1) { nu = Math.max(4, Math.round(nu * fine)); nv = Math.max(6, Math.round(nv * fine)); }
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
  for (let i = 0; i < n; i++) { const back = i % 2 && !(n === 5 && i === 4); k.add('main', sheetPetal(n, back), { rz: i / n * TAU + R(-0.05, 0.05), z: back ? -0.03 : 0.1 }); }
  for (let q = 0; q < 3; q++) { const N = [11, 14, 12][q], r = [0.3, 0.47, 0.6][q]; for (let i = 0; i < N; i++) { const a = (i + R(-0.25, 0.25)) / N * TAU + q * 0.3, rr = r * R(0.88, 1.1), h = 0.3 + [0.22, 0.2, 0.12][q] * R(0.8, 1.15), c = Math.cos(a), s = Math.sin(a); k.add('thread', pipe([V(0, 0, 0.12), V(c * rr * 0.5, s * rr * 0.5, h * 0.92), V(c * rr, s * rr, h)], 0.0095, 0.007, 6, 4)); k.add('gold', ball(0.031 * R(0.85, 1.2)), { x: c * rr, y: s * rr, z: h + 0.01, rz: a, s: [1.15, 0.9, 0.9] }); } }
  k.add('gold', ball(0.1, 16, 10), { z: 0.17 }); for (let i = 0; i < 20; i++) { const f = Math.sqrt((i + 0.5) / 20), a = i * 2.4; k.add('gold', ball(0.026, 6, 5), { x: Math.cos(a) * f * 0.1, y: Math.sin(a) * f * 0.1, z: 0.17 + Math.sqrt(1 - f * f) * 0.1 }); }
}
function rose(k) { [[6, 1.12, 0.47, 0.22, -0.12], [6, 0.92, 0.42, 0.45, -0.1], [5, 0.72, 0.38, 0.75, 0], [5, 0.53, 0.3, 1.0, 0.15], [4, 0.36, 0.24, 1.2, 0.4], [3, 0.24, 0.18, 1.4, 0.8]].forEach(([n, L, W, e0, e1], q) => { for (let i = 0; i < n; i++) { const ph = R(0, 6); k.add('main', petal({ L: L * R(0.95, 1.05), W, nu: 22, nv: 20, shape: broad, bend: (v) => mix(e0, e1, ss(0.05, 1, v)), cup: q > 1 ? 1.1 : 0.55, tip: (u) => -0.09 * u * u + 0.02 * Math.sin(u * 6 + ph), z: (u, v) => 0.035 * Math.sin(u * 4 + ph) * v ** 3 - 0.13 * v ** 8 }), { rz: (i + q * 0.47) / n * TAU + R(-0.06, 0.06), z: q * 0.045 }); } }); }
function dahlia(k, slot = 'main') { [[16, 1.04, 0.2, -0.12], [14, 0.86, 0.5, 0.05], [12, 0.67, 0.8, 0.25], [9, 0.47, 1.1, 0.6], [6, 0.29, 1.35, 1.1]].forEach(([n, L, e0, e1], q) => { for (let i = 0; i < n; i++) k.add(slot, petal({ L: L * R(0.95, 1.05), W: 0.155 - q * 0.012, nu: 6, nv: 10, shape: (v) => mix(0.3, 1, ss(0, 0.45, v)) * Math.pow(cl(1 - (cl(v - 0.55) / 0.46) ** 1.8), 0.7), bend: (v) => mix(e0, e1, v), cup: 1.5 }), { rz: (i + q * 0.5) / n * TAU + R(-0.03, 0.03), z: q * 0.05 }); }); }
const leaf = (k) => k.add('main', petal({ L: 1.5, W: 0.36, nu: 16, nv: 24, shape: lance, bend: (v) => 0.2 - v * 0.5, cup: 0.5, side: 0.07, z: (u, v) => -0.05 * (1 - Math.abs(u)) * Math.sin(v * 3.1) }));
const bell = (k, x, y, z, s, rz) => { const at = { x, y, z, s, rz }; for (const a of [-0.62, 0, 0.62]) k.add('main', petal({ L: 0.56, W: 0.17, nu: 10, nv: 12, shape: spoon, bend: (v) => mix(0.35, -0.35, v), cup: 0.45, tip: (u) => -0.16 * Math.exp(-u * u * 9) - 0.05 * u * u }), at, { rz: a, z: a ? 0 : 0.05 }); k.add('stem', ball(0.055, 8, 6), at, { z: 0.02 }); };
function sprig(k) { k.add('stem', pipe([V(0, 0, -0.1), V(0.08, 0.7, 0.02), V(-0.02, 1.35, 0.08), V(0.1, 2, 0.1)], 0.042, 0.016, 16, 6)); [[0.1, 2, 0.1], [-0.5, 1.75, 0.12], [0.62, 1.62, 0.1], [-0.42, 1.15, 0.1], [0.6, 1.05, 0.12]].forEach(([a, b, z], i) => { if (i) k.add('stem', pipe([V(0.03, b - 0.62, 0.04), V(a * 0.55, b - 0.32, 0.1), V(a, b, z)], 0.026, 0.013, 8, 5)); bell(k, a, b, z, 0.86, -a * 0.75); }); }
function butterfly(k) {
  const fore = (v) => mix(0.1, 1, ss(-0.05, 0.86, v) ** 0.9) * Math.sqrt(cl(1 - (cl(v - 0.7) / 0.31) ** 2.4)), hind = (v) => mix(0.14, 1, ss(-0.05, 0.62, v)) * Math.sqrt(cl(1 - (cl(v - 0.62) / 0.39) ** 2.3));
  for (const s of [-1, 1]) for (const [a, L, W, sh, o] of [[0.86, 1.18, 0.42, fore, (u) => 0.13 * u * s - 0.05 * (1 - u * u)], [2.12, 0.82, 0.38, hind, (u) => 0.02 * Math.cos(u * 15) - 0.03 * u * s]]) k.add('main', petal({ L, W, nu: 26, nv: 22, shape: sh, cup: 0.12, bend: (v) => mix(0.3, -0.16, v), tip: o, side: a < 1 ? -s * 0.05 : 0 }), { ry: -s * 0.4, z: 0.1 }, { rz: -s * a, z: a < 1 ? 0.035 : 0 });
  k.add('black', ball(0.062, 14, 12), { z: 0.13, y: 0.1, s: [1, 2.1, 1] }).add('black', ball(0.045, 12, 12), { z: 0.12, y: -0.2, s: [1, 4.8, 1] }).add('black', ball(0.058, 12, 10), { z: 0.15, y: 0.27 });
  for (const s of [-1, 1]) k.add('black', pipe([V(s * 0.02, 0.3, 0.15), V(s * 0.1, 0.52, 0.22), V(s * 0.23, 0.68, 0.22)], 0.009, 0.007, 10, 5)).add('black', ball(0.021, 8, 6), { x: s * 0.235, y: 0.69, z: 0.22, s: [1, 1.5, 1] });
}
/* сочная графика */
const ring = (k, slot, n, make, a0 = 0, z = 0, at = {}) => { for (let i = 0; i < n; i++) k.add(slot, petal(make(i)), at, { rz: a0 + i / n * TAU + R(-0.07, 0.07), z: z + R(-0.02, 0.02) }); };
function poppy(k) {
  const pl = (W, L, e0, e1) => () => { const p = R(0, 6); return { L, W, nu: 38, nv: 22, shape: (v) => Math.pow(Math.sin(Math.PI / 2 * cl(v * 1.35 + 0.06)), 0.8) * Math.sqrt(cl(1 - (cl(v - 0.8) / 0.23) ** 3)), bend: (v) => mix(e0, e1, ss(0.05, 1, v)), cup: 0.36, tip: (u) => -0.2 * u * u + 0.022 * Math.sin(u * 9 + p) + 0.012 * Math.sin(u * 23 + p), z: (u, v) => (0.05 * Math.sin(u * 8 + p) + 0.028 * Math.sin(u * 21 + p * 2)) * v * v + 0.09 * v ** 5 * Math.sin(u * 5 + p * 1.7) }; };
  ring(k, 'main', 3, pl(1.12, 1.55, 0.4, -0.12), 0.35, -0.12); ring(k, 'main', 3, pl(1.02, 1.36, 0.95, 0.18), 1.4, 0.02); k.add('pod', ball(0.23, 20, 14), { z: 0.3, s: [1, 1, 1.1] });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = Math.cos(a), s = Math.sin(a); k.add('podline', pipe([V(0, 0, 0.56), V(c * 0.12, s * 0.12, 0.54), V(c * 0.215, s * 0.215, 0.42)], 0.013, 0.018, 5, 4)); }
  for (let i = 0; i < 64; i++) { const a = R(0, TAU), r = R(0.3, 0.56), h = R(0.3, 0.6), c = Math.cos(a), s = Math.sin(a); k.add('black', pipe([V(c * 0.16, s * 0.16, 0.12), V(c * r * 0.8, s * r * 0.8, h * 0.8), V(c * r, s * r, h)], 0.007, 0.006, 3, 3)); k.add('black', ball(0.027, 6, 4), { x: c * r, y: s * r, z: h, rz: R(0, 3), s: [1.5, 0.8, 0.8] }); }
}
function daisy(k, slot, n, W) {
  const o = (L, e) => () => ({ L: L * R(0.92, 1.06), W, nu: 10, nv: 12, shape: spoon, bend: (v) => mix(e, -0.35, v), cup: 0.7, side: R(-0.08, 0.08), tip: (u) => -0.05 * Math.exp(-u * u * 20), z: (u, v) => 0.02 * Math.sin(u * 7) * v });
  ring(k, slot, n, o(1.35, 0.35), 0, -0.06); ring(k, slot, Math.max(3, n - 2), o(1.15, 0.7), 0.3, 0.04); for (let i = 0; i < 52; i++) { const f = Math.sqrt((i + 0.5) / 52), a = i * 2.4; k.add('pollen', ball(0.042, 6, 4), { x: Math.cos(a) * f * 0.23, y: Math.sin(a) * f * 0.23, z: 0.2 + Math.sqrt(1 - f * f) * 0.17 }); }
}
function corn(k) {
  for (let q = 0; q < 4; q++) { const N = [11, 10, 8, 6][q]; for (let i = 0; i < N; i++) { const L = [0.92, 0.76, 0.58, 0.4][q] * R(0.9, 1.1), at = { rz: (i + q * 0.45) / N * TAU + R(-0.1, 0.1), z: q * 0.06 }; for (const d of [-0.34, 0, 0.34]) k.add('main', petal({ L: L * (d ? 0.88 : 1), W: 0.085, nu: 4, nv: 9, shape: (v) => (v < 0.45 ? mix(0.22, 0.4, v / 0.45) : mix(0.4, 1, ss(0.45, 0.68, v)) * Math.pow(cl(1 - (v - 0.68) / 0.33), 0.8)), bend: (v) => mix([0.35, 0.6, 0.9, 1.15][q], [-0.3, 0.05, 0.35, 0.7][q], v), cup: 1.2, side: d * 0.55 }), at, { rz: d * 0.55, z: d ? 0 : 0.02 }); } }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, f = Math.sqrt(i / 16) * 0.17, c = Math.cos(a) * f, s = Math.sin(a) * f; k.add('eye', pipe([V(0, 0, 0.1), V(c * 0.7, s * 0.7, 0.35), V(c * 1.5, s * 1.5, 0.56)], 0.016, 0.02, 4, 4)); }
}
function spike(k) { k.add('stem', pipe([V(0, 0, 0), V(0.02, 0.5, 0.06), V(0, 1.1, 0.1)], 0.045, 0.02, 8, 5)); for (let i = 0; i < 20; i++) { const t = i / 20, a = i * 2.4, at = { x: Math.cos(a) * mix(0.34, 0.06, t), y: t * 1.6 + 0.1, z: Math.sin(a) * 0.2 + 0.1, rz: -Math.cos(a) * 1.25 * mix(1, 0.5, t), s: mix(1, 0.55, t) }; for (const d of [-0.6, -0.15, 0.3, 0.65]) k.add('main', petal({ L: 0.5, W: 0.145, nu: 4, nv: 6, shape: lance, bend: (v) => mix(0.8, -0.5, v), cup: 1.4 }), at, { rz: d, z: R(0, 0.08) }); } }
function blade(k, slot, q) {
  const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(q ? 0.15 : -0.1, 0.8, 0.3), V(q ? 0.05 : 0.2, 1.6, 0.34), V(q ? 0.7 : 0.95, 2.25, 0)]), g = new THREE.PlaneGeometry(1, 1, 10, 28), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j <= 28; j++) { const v = j / 28, o = c.getPointAt(v), t = c.getTangentAt(v), n = V(-t.y, t.x, 0).normalize(), w = 0.27 * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.985 + 0.012, 0.75)), 0.8), r = Math.sin(v * 3.1 + 0.4) * 0.6; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, m = j * 11 + i; p.setXYZ(m, o.x + n.x * u * w * Math.cos(r), o.y + n.y * u * w * Math.cos(r), o.z + u * w * Math.sin(r) + 0.55 * u * u * w - 0.1 * w * Math.exp(-u * u * 60)); uv.setXY(m, i / 10, v); } }
  g.computeVertexNormals(); k.add(slot, g);
}
function bud(k) { k.add('stem', pipe([V(0, 0, -0.1), V(0.12, 0.6, 0.12), V(0, 1.25, 0.2)], 0.055, 0.045, 12, 7)); const y0 = 1.45; k.add('g1', ball(0.23, 14, 10), { y: y0, z: 0.2, s: [1, 1.25, 1] }); for (let q = 0; q < 5; q++) for (let i = 0; i < 9; i++) { const a = (i + q * 0.5) / 9 * TAU, r = [0.2, 0.27, 0.27, 0.2, 0.1][q]; k.add(q > 2 ? 'main' : 'g' + i % 2, petal({ L: 0.3, W: 0.1, nu: 4, nv: 6, shape: lance, bend: () => 0.22, cup: 1 }), { x: Math.cos(a) * r, y: y0 - 0.3 + q * 0.15, z: 0.2 + Math.sin(a) * r, ry: Math.PI / 2 - a }); } }
function ladybird(k) {
  k.add('shell', ball(1, 28, 20), { s: [0.86, 1.05, 0.62] }).add('black', ball(0.5, 16, 12), { y: 1, s: [1.1, 0.7, 0.8] }).add('black', ball(1, 24, 16), { z: 0.012, s: [0.035, 1.05, 0.63] });
  for (const [x, y] of [[0.4, 0.45], [0.5, -0.2], [0.27, -0.65], [-0.4, 0.45], [-0.5, -0.2], [-0.27, -0.65]]) k.add('black', ball(0.17, 12, 8), { x, y, z: Math.sqrt(1 - (x / 0.86) ** 2 - (y / 1.05) ** 2) * 0.6, s: [1, 1, 0.35] });
  for (const x of [-1, 1]) { for (const y of [0.5, 0, -0.5]) k.add('black', pipe([V(x * 0.6, y, 0), V(x * 1.1, y + 0.1, 0.1), V(x * 1.35, y + 0.3 * Math.sign(y || 0.4), -0.25)], 0.06, 0.04, 6, 5)); k.add('black', pipe([V(x * 0.2, 1.25, 0.1), V(x * 0.4, 1.6, 0.2), V(x * 0.65, 1.75, 0.1)], 0.035, 0.03, 6, 5)); }
}
/* новые цветы */
function orchid(k) {
  const sep = (L, W) => petal({ L, W, nu: 14, nv: 18, shape: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v * 0.96 + 0.02, 0.85)), 0.7), bend: (v) => mix(0.28, -0.22, v), cup: 0.35, z: (u, v) => 0.015 * Math.sin(u * 5) * v });
  k.add('main', sep(1.22, 0.36), { rz: 0, z: -0.02 }).add('main', sep(1.12, 0.33), { rz: 2.28, z: -0.02 }).add('main', sep(1.12, 0.33), { rz: -2.28, z: -0.02 });
  for (const s of [-1, 1]) k.add('main', petal({ L: 1.22, W: 0.68, nu: 22, nv: 20, shape: (v) => Math.pow(Math.sin(Math.PI * Math.pow(cl(v * 0.96 + 0.015), 1.12)), 0.66), bend: (v) => mix(0.42, -0.25, v), cup: 0.22, tip: (u) => -0.05 * u * u + 0.02 * Math.sin(u * 6), z: (u, v) => 0.05 * Math.sin(u * 4 + s) * v * v }), { rz: -s * 1.36, z: 0.07 });
  for (const s of [-1, 1]) k.add('lip', petal({ L: 0.42, W: 0.17, nu: 10, nv: 10, shape: spoon, bend: (v) => mix(1.15, 0.5, v), cup: 1.2 }), { rz: -s * 1.0 + Math.PI * 0, z: 0.1, y: -0.04 });
  k.add('lip', petal({ L: 0.62, W: 0.24, nu: 12, nv: 14, shape: (v) => mix(0.35, 1, ss(0.1, 0.6, v)) * Math.sqrt(cl(1 - (cl(v - 0.62) / 0.385) ** 2)), bend: (v) => mix(0.95, -0.5, v), cup: 1.1, tip: (u) => -0.22 * Math.exp(-u * u * 12) }), { rz: Math.PI, z: 0.1 });
  k.add('main', ball(0.1, 12, 9), { z: 0.24, y: 0.05, s: [0.8, 1.15, 1] }).add('pollen', ball(0.045, 8, 6), { z: 0.32, y: 0 });
}
function lily(k) {
  for (let i = 0; i < 6; i++) { const wide = i % 2; k.add('main', petal({ L: 1.42 * R(0.97, 1.03), W: wide ? 0.4 : 0.3, nu: 14, nv: 22, shape: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v * 0.98 + 0.01, 0.92)), 0.75), bend: (v) => mix(0.95, -0.85, ss(0, 1, v)), cup: 0.5, z: (u, v) => 0.03 * Math.sin(u * 5 + i) * v + 0.05 * Math.exp(-u * u * 40) * (1 - v) }), { rz: i / 6 * TAU, z: wide ? 0.03 : 0 }); }
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, c = Math.cos(a), s = Math.sin(a); k.add('thread', pipe([V(0, 0, 0.08), V(c * 0.2, s * 0.2, 0.5), V(c * 0.46, s * 0.46, 0.78)], 0.016, 0.011, 7, 5)).add('anther', ball(0.042, 8, 6), { x: c * 0.47, y: s * 0.47, z: 0.79, rz: a + 1.57, s: [2.3, 0.8, 0.8] }); }
  k.add('g1', pipe([V(0, 0, 0.05), V(0.03, 0, 0.5), V(0.1, -0.05, 0.92)], 0.026, 0.022, 7, 6)).add('g1', ball(0.05, 8, 6), { x: 0.1, y: -0.05, z: 0.93 });
}
function sunflower(k) {
  const o = (L, e) => () => ({ L: L * R(0.93, 1.07), W: 0.17, nu: 6, nv: 12, shape: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v * 0.97 + 0.015, 0.8)), 0.8), bend: (v) => mix(e, -0.18, v), cup: 0.9, side: R(-0.07, 0.07) });
  ring(k, 'main', 19, o(1.36, 0.16), 0, -0.05); ring(k, 'main', 17, o(1.2, 0.42), 0.17, 0.02); k.add('seed', ball(0.52, 26, 14), { z: 0, s: [1, 1, 0.42] });
  for (let i = 0; i < 120; i++) { const f = Math.sqrt((i + 0.5) / 120), a = i * 2.39996; k.add(f > 0.74 ? 'pollen' : 'seed', ball(0.036, 5, 4), { x: Math.cos(a) * f * 0.52, y: Math.sin(a) * f * 0.52, z: Math.sqrt(1 - f * f * 0.96) * 0.22 + 0.01 }); }
}
function hydrangea(k) { for (let i = 0; i < 40; i++) { const f = Math.sqrt((i + 0.4) / 40), a = i * 2.39996, r = f * 0.86, t = f * 1.05, at = { x: Math.cos(a) * r, y: Math.sin(a) * r, z: Math.sqrt(1 - f * f * 0.85) * 0.55 }; for (let j = 0; j < 4; j++) k.add('main', petal({ L: 0.25, W: 0.125, nu: 4, nv: 5, shape: (v) => Math.sqrt(Math.sin(Math.PI * (v * 0.92 + 0.06))), bend: () => 0.12, cup: 0.4 }), at, { rx: -Math.sin(a) * t * 0.8, ry: Math.cos(a) * t * 0.8, rz: j / 4 * TAU + i }); k.add('pollen', ball(0.026, 5, 4), at, { z: 0.03 }); } }
function eucalyptus(k) { const c = new THREE.CatmullRomCurve3([V(0, 0, -0.05), V(0.1, 0.7, 0.06), V(0, 1.4, 0.1), V(0.16, 2.05, 0.08)]); k.add('stem', new THREE.TubeGeometry(c, 16, 0.02, 5)); for (let i = 0; i < 13; i++) { const t = 0.14 + i / 13 * 0.86, p = c.getPointAt(Math.min(1, t)), s = i % 2 ? 1 : -1, z = mix(0.44, 0.26, t); k.add('main', petal({ L: z, W: z * 0.46, nu: 8, nv: 9, shape: (v) => Math.sqrt(Math.sin(Math.PI * (v * 0.96 + 0.02))), bend: (v) => mix(0.5, -0.2, v), cup: 0.5 }), { x: p.x, y: p.y, z: p.z, rz: i === 12 ? -0.1 : -s * mix(1.25, 0.7, t) }); } }
function berries(k) { k.add('stem', pipe([V(0, 0, -0.08), V(-0.05, 0.6, 0.04), V(0.06, 1.2, 0.08), V(0, 1.7, 0.1)], 0.03, 0.014, 14, 5)); [[0, 1.76], [0.3, 1.5], [-0.27, 1.42], [0.36, 1.12], [-0.34, 1.02], [0.28, 0.74], [-0.3, 0.66]].forEach(([x, y], i) => { k.add('stem', pipe([V(0, y - 0.3, 0.05), V(x * 0.6, y - 0.12, 0.09), V(x, y, 0.1)], 0.014, 0.01, 6, 4)); k.add('main', ball(0.125 - i * 0.002, 14, 10), { x, y: y + 0.03, z: 0.13 }).add('black', ball(0.024, 6, 4), { x: x * 1.12, y: y + 0.12, z: 0.18 }); }); }
function heart(k) { const s = new THREE.Shape().moveTo(0, -0.62).bezierCurveTo(-0.95, 0.02, -0.72, 0.72, -0.3, 0.66).bezierCurveTo(-0.1, 0.63, 0, 0.45, 0, 0.36).bezierCurveTo(0, 0.45, 0.1, 0.63, 0.3, 0.66).bezierCurveTo(0.72, 0.72, 0.95, 0.02, 0, -0.62), g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.12, bevelOffset: -0.08, bevelSegments: 6, curveSegments: 18 }), n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); k.add('main', g); }
function pearls(k) { [[0, 0, 0.2], [0.34, 0.12, 0.15], [-0.28, 0.2, 0.13], [0.12, -0.33, 0.12], [-0.24, -0.22, 0.1], [0.4, -0.2, 0.09], [0.1, 0.36, 0.09]].forEach(([x, y, q]) => k.add('main', ball(q, 20, 14), { x, y, z: q * 0.8 })); }
/* второй набор */
/** Лепесток-чаша вокруг оси Z: a — куда смотрит, half — полуширина (рад), r(v) и h(v) — профиль. */
function shell({ a = 0, half = 1, r, h, w = (v) => mix(0.55, 1, Math.sin(Math.min(1, v * 1.5) * 1.57)), round = 0.14, curl = 0, ph = 0, nu = 16, nv = 14 }) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = (nv - j) * (nu + 1) + i, v = j / nv, u = i / nu * 2 - 1, q = v * (1 - round * u * u * u * u), A = a - u * half * w(v), z = curl * v ** 3 * Math.sin(u * 4 + ph), x = r(q) + z * 0.5; p.setXYZ(k, Math.cos(A) * x, Math.sin(A) * x, h(q) + z); uv.setXY(k, i / nu, mix(0.3, 1, v)); }
  g.computeVertexNormals(); return g;
}
function garden(k) { const n = 21; for (let i = 0; i < n; i++) { const f = i / (n - 1), Q = 0.09 + 0.86 * f ** 1.1, H = 0.86 - 0.46 * f ** 1.3; k.add('main', shell({ a: i * 2.39996 + R(-0.1, 0.1), half: mix(1.7, 0.66, Math.sqrt(f)), r: (v) => 0.03 + Q * Math.sin(v * 1.5) ** mix(0.4, 0.9, f) + (0.02 + 0.17 * f) * v ** 6, h: (v) => H * v ** mix(0.9, 1.3, f) - (0.02 + 0.17 * f) * v ** 9 - 0.05 * f, curl: 0.02 + 0.03 * f, ph: i * 1.7, round: mix(0.05, 0.16, f) })); } }
function ranunculus(k) { const n = 30; for (let i = 0; i < n; i++) { const f = i / (n - 1), Q = 0.05 + 0.6 * f, H = mix(0.3, 0.34, f); k.add('main', shell({ a: i * 2.39996 + R(-0.15, 0.15), half: mix(1.5, 0.78, f), nu: 14, nv: 14, r: (v) => 0.02 + Q * Math.sin(v * 1.57) ** 0.6 + (0.03 + 0.24 * f ** 1.3) * v ** 4, h: (v) => H * v * (1.15 - 0.15 * v) + 0.3 * (1 - f * f) - (0.03 + 0.12 * f) * v ** 6, curl: 0.012 + 0.03 * f, ph: i, round: mix(0.05, 0.12, f) })); } k.add('g1', ball(0.06, 10, 8), { z: 0.5, s: [1, 1, 0.8] }); }
function iris(k) {
  for (const a of [Math.PI, 1.72, -1.72]) { const p = R(0, 6); k.add('main', petal({ L: 1.32, W: 0.5, nu: 24, nv: 22, shape: (v) => mix(0.26, 1, ss(0.12, 0.66, v)) * Math.sqrt(cl(1 - (cl(v - 0.68) / 0.33) ** 2.2)), bend: (v) => mix(0.62, -0.75, ss(0, 0.9, v)), cup: -0.16, z: (u, v) => 0.05 * Math.sin(u * 10 + p) * v ** 3 * Math.abs(u) }), { rz: a, z: 0.05 }); for (let i = 0; i < 16; i++) { const t = i / 15, y = 0.12 + t * 0.44, x = R(-0.035, 0.035); k.add('pollen', ball(0.035 * mix(0.7, 1.1, Math.sin(t * 3)), 6, 4), { rz: a, z: 0.05 }, { x, y, z: 0.12 + y * 0.42 }); } }
  for (const [a, z] of [[0.62, 0.1], [-0.62, 0.1], [0, 0.2]]) { const p = R(0, 6); k.add('main', petal({ L: 1.18, W: 0.4, nu: 20, nv: 20, shape: (v) => mix(0.22, 1, ss(0.05, 0.6, v)) * Math.sqrt(cl(1 - (cl(v - 0.62) / 0.39) ** 2.2)), bend: (v) => mix(0.95, -0.35, v), cup: 0.5, z: (u, v) => 0.045 * Math.sin(u * 8 + p) * v ** 3 }), { rz: a, z }); }
}
function plumeria(k) { for (let i = 0; i < 5; i++) { const at = { rz: i / 5 * TAU, z: 0 }, shape = (v) => Math.pow(Math.sin(Math.PI * Math.pow(cl(v * 0.95 + 0.02), 1.15)), 0.7), o = { nu: 20, nv: 20, side: 0.16, bend: (v) => mix(0.55, -0.1, v), cup: 0.2 }; k.add('main', petal({ ...o, L: 1.24, W: 0.46, shape, z: (u, v) => u * 0.13 * Math.sin(v * 3) - 0.07 * Math.max(0, -u) ** 4 * v }), at).add('sun', petal({ ...o, L: 0.62, W: 0.24, side: 0.08, bend: (v) => mix(0.55, 0.22, v), shape: (v) => Math.pow(cl(1 - v), 0.6) * mix(0.5, 1, ss(0, 0.3, v)), z: (u, v) => u * 0.07 * Math.sin(v * 1.5) + 0.014 }), at); } k.add('sun', ball(0.07, 10, 8), { z: 0.02 }); }
function tulip(k) { k.add('stem', pipe([V(0.1, 0, -0.1), V(0.03, 0.6, 0), V(0, 1.2, 0.05)], 0.05, 0.045, 12, 8)); k.add('g1', petal({ L: 1.35, W: 0.17, nu: 10, nv: 20, shape: lance, bend: (v) => mix(0.5, -0.3, v), cup: 0.9, side: 0.16 }), { x: 0.06, rz: -0.34 }).add('g0', petal({ L: 1.1, W: 0.16, nu: 10, nv: 20, shape: lance, bend: (v) => mix(0.45, -0.3, v), cup: 0.9, side: -0.14 }), { x: 0.05, rz: 0.4 });
  for (let i = 0; i < 6; i++) { const o = i % 2; k.add('main', shell({ a: i / 6 * TAU - 1.57 + (o ? 0 : 0.02), half: 0.72, round: 0.24, nu: 18, nv: 18, w: (v) => Math.pow(Math.sin(Math.PI * cl(0.2 + v * 0.74)), 0.6), r: (v) => (o ? 0.4 : 0.44) * Math.sin(cl(v * 1.45 + 0.12, 0, 1.75)) ** 0.7 * (1 - 0.16 * v * v) + 0.05 * v ** 6, h: (v) => v * (o ? 1.02 : 0.95) }), { y: 1.18, z: 0.05, rx: -Math.PI / 2 + 0.22 }); } }
function calla(k) {
  k.add('stem', pipe([V(0.16, 0, -0.1), V(0.04, 0.6, 0), V(0, 1.12, 0.05)], 0.06, 0.075, 12, 8)); const nu = 44, nv = 26, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const m = (nv - j) * (nu + 1) + i, v = j / nv, u = i / nu * 2 - 1, a = u * Math.PI * 1.06 + 0.35, back = (0.5 + 0.5 * Math.cos(u * Math.PI)) ** 1.2, r = 0.07 + 0.36 * v ** 1.5 * mix(0.8, 1.15, back) + 0.13 * v ** 7 + (u < 0 ? 0.02 : 0), h = v * 0.72 + 0.62 * v ** 2.2 * back - 0.13 * v ** 9; p.setXYZ(m, Math.sin(a) * r, h + 0.16 * v ** 14 * Math.exp(-u * u * 40), -Math.cos(a) * r - 0.12 * v ** 8 * back); uv.setXY(m, i / nu, v); }
  g.computeVertexNormals(); k.add('main', g, { y: 1.05, z: 0.1, rx: 0.38 }).add('pollen', new THREE.CapsuleGeometry(0.055, 0.62, 6, 12), { y: 1.62, z: 0.36, rx: 0.3 });
}
function fern(k) { const c = new THREE.CatmullRomCurve3([V(0, 0, -0.05), V(0.05, 0.7, 0.08), V(-0.02, 1.4, 0.12), V(0.22, 2.1, 0)]); k.add('stem', new THREE.TubeGeometry(c, 22, 0.017, 5)); const n = 19; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t = 0.1 + i / n * 0.88, p = c.getPointAt(t), L = 0.74 * Math.sin(Math.PI * (0.24 + 0.74 * t)) ** 1.25 * (1 - 0.35 * t) + 0.06; k.add('main', petal({ L, W: 0.062 + L * 0.03, nu: 4, nv: 10, shape: (v) => Math.pow(Math.sin(Math.PI * (v * 0.9 + 0.07)), 0.6) * (1 + 0.14 * Math.sin(v * 40)), bend: (v) => mix(0.35, -0.4, v), cup: 0.8, side: s * 0.12 }), { x: p.x, y: p.y, z: p.z, rz: -s * mix(1.35, 0.62, t) }); } }
function olive(k) { const c = new THREE.CatmullRomCurve3([V(0, 0, -0.05), V(-0.08, 0.7, 0.05), V(0.06, 1.4, 0.08), V(-0.06, 2.05, 0.05)]); k.add('stem', new THREE.TubeGeometry(c, 20, 0.018, 5)); for (let i = 0; i < 17; i++) { const t = 0.1 + i / 17 * 0.9, p = c.getPointAt(Math.min(1, t)), s = i % 2 ? 1 : -1; k.add('main', petal({ L: mix(0.68, 0.46, t) * R(0.9, 1.08), W: 0.085, nu: 8, nv: 14, shape: lance, bend: (v) => mix(0.45, -0.25, v), cup: 0.8, side: s * 0.06 }), { x: p.x, y: p.y, z: p.z + R(0, 0.04), rz: i === 16 ? 0.05 : -s * mix(1.05, 0.55, t) }); } for (const [t, s] of [[0.3, 1], [0.44, -1], [0.62, 1], [0.76, -1]]) { const p = c.getPointAt(t), x = p.x + s * 0.2, y = p.y - 0.05; k.add('stem', pipe([V(p.x, p.y, p.z), V(p.x + s * 0.13, p.y + 0.06, 0.14), V(x, y + 0.08, 0.16)], 0.009, 0.008, 6, 4)).add('g0', ball(0.082, 14, 10), { x, y, z: 0.17, s: [1, 1.36, 1], rz: s * 0.2 }); } }
function monstera(k) {
  k.add('stem', pipe([V(0, 0, -0.06), V(0.03, 0.35, 0), V(0, 0.75, 0.04)], 0.034, 0.024, 8, 6)); const nu = 220, nv = 12, y0 = 0.92, cuts = [0.52, 0.86, 1.2, 1.56, 1.94], g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const m = (nv - j) * (nu + 1) + i, v = j / nv, a = -(i / nu * 2 - 1) * Math.PI, b = Math.abs(a); let r = 0.84 + 0.2 * Math.exp(-((b / 0.3) ** 2)) - 0.1 * Math.exp(-(((b - 1.45) / 0.5) ** 2)), rib = 0; cuts.forEach((c, n) => { const d = b - c - (a > 0 ? 0.05 : 0); r *= 1 - (0.56 - n * 0.02) * Math.exp(-((d / 0.05) ** 4)); rib = Math.max(rib, Math.exp(-(((d - 0.17) / 0.03) ** 2))); }); r *= 1 - 0.72 * Math.exp(-(((b - Math.PI) / 0.3) ** 2)); const q = v * r, x = Math.sin(a) * q; p.setXYZ(m, x, y0 + Math.cos(a) * q * 1.08, 0.16 - 0.26 * q * q + 0.1 * Math.abs(x) - 0.022 * rib * Math.sin(v * 3.1) + 0.02 * Math.sin(b * 9) * v); uv.setXY(m, i / nu * 6 % 1, 0.35 + v * 0.6); }
  g.computeVertexNormals(); k.add('main', g).add('g1', pipe([V(0, y0 - 0.2, 0.17), V(0, y0 + 0.4, 0.14), V(0, y0 + 1.0, -0.1)], 0.02, 0.006, 12, 5)); for (const s of [-1, 1]) for (const c of [0.69, 1.03, 1.38, 1.75, 2.2]) k.add('g1', pipe([0.02, 0.35, 0.68].map((q) => V(s * Math.sin(c) * q, y0 + Math.cos(c) * q * 1.08, 0.17 - 0.26 * q * q + 0.1 * Math.sin(c) * q)), 0.009, 0.004, 6, 4));
}
function ginkgo(k) { k.add('stem', pipe([V(0, 0, -0.06), V(0.07, 0.6, 0.03), V(-0.03, 1.2, 0.05), V(0.04, 1.6, 0.05)], 0.03, 0.014, 14, 5)); for (const [x, y, rz, s] of [[0.04, 1.58, -0.05, 0.62], [0.03, 1.12, -1.05, 0.58], [0, 0.98, 1.0, 0.6], [0.07, 0.56, -1.2, 0.5], [0.06, 0.42, 1.15, 0.48]]) { const nu = 34, nv = 12, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv, ph = R(0, 6); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const m = (nv - j) * (nu + 1) + i, v = j / nv, u = i / nu * 2 - 1, a = u * 1.08, r = v * (1 - 0.34 * Math.exp(-u * u * 160) - 0.1 * u ** 4 + 0.018 * Math.sin(u * 19 + ph)), c = Math.cos(a), q = Math.sin(a); p.setXYZ(m, q * r, 0.34 + c * r, 0.1 * Math.sin(v * 2.4) + 0.05 * Math.sin(u * 5 + ph) * v * v + 0.012 * Math.sin(u * 40) * v); uv.setXY(m, i / nu, v); } g.computeVertexNormals(); k.add('main', g, { x, y, z: 0.07, rz, s }).add('stem', pipe([V(0, 0, 0), V(0.01, 0.2, 0.02), V(0, 0.36, 0.02)], 0.02, 0.018, 5, 5), { x, y, z: 0.05, rz, s }); } }
function dragonfly(k) { for (const s of [-1, 1]) for (const [y, a, L] of [[0.24, 1.33, 1.16], [0.08, 1.8, 1.06]]) k.add('main', petal({ L, W: 0.165, nu: 10, nv: 20, shape: (v) => mix(0.3, 1, ss(0, 0.55, v)) * Math.sqrt(cl(1 - (cl(v - 0.72) / 0.29) ** 2.4)), bend: (v) => mix(0.26, -0.05, v), cup: 0.12, side: s * 0.05 }), { x: s * 0.05, y, z: 0.1, rz: -s * a }); k.add('gold', ball(0.125, 16, 12), { y: 0.18, z: 0.1, s: [0.9, 1.7, 0.9] }).add('gold', ball(0.11, 14, 10), { y: 0.48, z: 0.12, s: [1.15, 0.85, 0.9] }); for (const s of [-1, 1]) k.add('black', ball(0.062, 12, 8), { x: s * 0.085, y: 0.52, z: 0.16 }); for (let i = 0; i < 9; i++) k.add('gold', ball(0.066 - i * 0.0036, 10, 8), { x: 0.012 * i * Math.sin(i * 0.3), y: -0.08 - i * 0.115, z: 0.09, s: [0.85, 1.05, 0.85] }); }
function bow(k) {
  for (const s of [-1, 1]) { const nu = 10, nv = 34, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const m = (nv - j) * (nu + 1) + i, t = j / nv, u = i / nu * 2 - 1, q = Math.sin(Math.PI * t), w = 0.4 * Math.sin(Math.PI * (0.05 + 0.8 * Math.pow(q, 0.8))); p.setXYZ(m, s * 0.95 * Math.pow(q, 0.8), u * w + 0.2 * q + (t > 0.5 ? 0.05 * q : 0), 0.12 + 0.3 * Math.cos(Math.PI * t) * Math.pow(q, 0.5) + 0.028 * Math.sin(u * 7 + s) * (1 - q * 0.75) * 2); uv.setXY(m, i / nu, t); } g.computeVertexNormals(); k.add('main', g);
    k.add('main', petal({ L: 1.15, W: 0.2, nu: 14, nv: 22, shape: (v) => mix(0.32, 1, ss(0, 0.6, v)), bend: (v) => 0.35 * Math.sin(v * 7 + s), cup: 0.2, side: s * 0.12, tip: (u) => 0.16 * Math.abs(u) - 0.14, z: (u, v) => 0.02 * Math.sin(u * 6) * (1 - v) }), { rz: Math.PI + s * 0.42, z: 0.02 }); }
  k.add('main', ball(0.15, 18, 12), { z: 0.2, y: 0.02, s: [0.9, 1.1, 0.8] });
}
const MAKE = { blossom, blossom5: (k) => blossom(k, 5), rose, dahlia, poppy, daisy: (k) => daisy(k, 'main', 8, 0.33), cosmos: (k) => daisy(k, 'main', 6, 0.33), corn, orchid, lily, sunflower, hydrangea, leaf, blade: (k) => blade(k, 'main', 0), blade2: (k) => blade(k, 'main', 1), sprig, spike, bud, eucalyptus, berries, butterfly, ladybird, heart, pearls, garden, ranunculus, iris, plumeria, tulip, calla, fern, olive, monstera, ginkgo, dragonfly, bow };
const made = new Map();
/** Сетки вида: [{ slot, geo }], строятся при первом обращении. q < 1 — облегчённая сетка. */
export function parts(kind, q = 1) { const id = kind + (q < 1 ? q : ''); if (!made.has(id)) { seed = 11 + kind.length * 97 + kind.charCodeAt(0) * 31; fine = q; const k = new Kit(); try { MAKE[kind](k); } finally { fine = 1; } made.set(id, k.done()); } return made.get(id); }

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
