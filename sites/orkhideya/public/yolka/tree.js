// Ёлка: ветки из отдельных иголок, шары с именами, цветы, лента, верхушка, кадка и коробки под ёлкой. Всё строится кодом.
import { THREE, geometry, petalMaterial, rng } from '../assets/blooms.js?v=5';
const { sin, cos, min, max, PI, sqrt, asin, atan2, hypot } = Math, TAU = PI * 2, GOLD = PI * (3 - sqrt(5)), mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => min(b, max(a, x)), V = (x, y, z) => new THREE.Vector3(x, y, z);
export const LOW = 1.02, HIGH = 6.95;
/** Радиус кроны на высоте y. */
export const spread = (y) => { const t = cl((y - LOW) / (HIGH - LOW)); return 2.3 * (1 - t) ** 0.95 + 0.06; };

const NEEDLE = { green: ['#0f2a1b', '#2f6b3f', '#5d9a55'], snow: ['#12291f', '#3d6a50', '#7ba184'], silver: ['#26433f', '#6f9691', '#b4ccc6'] };
/** Шары: у имён, два цвета мелких; лента; цвета цветов; кадка. */
export const PALETTE = {
  ruby: { name: '#a80f24', small: ['#8d0c1e', '#d9a441', '#c9283a'], ribbon: '#d8a94c', pot: '#5d1230', gift: ['#8d1230', '#f2e4cf', '#c99a4a'], text: '#ffe2a6', roses: 'red', peonies: 'white' },
  gold: { name: '#c08a35', small: ['#dcae55', '#f2e6d2', '#a8742c'], ribbon: '#f4e6cb', pot: '#efe6d8', gift: ['#e9d5ae', '#fbf5ea', '#b88a3f'], text: '#fffaf0', roses: 'white', peonies: 'white' },
  ice: { name: '#5f86b4', small: ['#c9d6e4', '#8fb1d3', '#f4f7fb'], ribbon: '#dfe8f2', pot: '#dde6ee', gift: ['#a9c3dd', '#f6f8fb', '#8794a8'], text: '#ffffff', roses: 'white', peonies: 'white' },
  blush: { name: '#c9687f', small: ['#e7a3ae', '#e3b08c', '#f6dcd8'], ribbon: '#f3d3cd', pot: '#f1dcd6', gift: ['#eab5bd', '#fbf0ec', '#c98a78'], text: '#fff6ee', roses: 'pink', peonies: 'pink' },
  emerald: { name: '#0d5a41', small: ['#0f6b4a', '#d6a748', '#f1e4c8'], ribbon: '#d8ae58', pot: '#123c2e', gift: ['#155c43', '#f3e8d2', '#c99a4a'], text: '#ffe6ae', roses: 'white', peonies: 'pink' },
  royal: { name: '#1c3787', small: ['#1f3f9c', '#d9ab4e', '#c9d3ea'], ribbon: '#e0b65e', pot: '#16245a', gift: ['#22408f', '#f3ecdc', '#c99a4a'], text: '#ffe7b0', roses: 'white', peonies: 'white' },
};
export const BULB = { warm: ['#ffb04a', '#ffc46a'], white: ['#fff0d8', '#e6efff'], color: ['#ff4a3c', '#ffc23a', '#35d06a', '#4a8dff', '#ff5fb0'] };
const SLOT = { 1: [[0, 2.9]], 2: [[-0.62, 2.3], [0.5, 3.6]], 3: [[-0.85, 2.05], [0.78, 2.75], [-0.2, 4.1]], 4: [[-0.95, 1.95], [0.85, 2.25], [-0.48, 3.4], [0.36, 4.55]], 5: [[-1, 1.85], [0.92, 2.05], [-0.62, 3.15], [0.66, 3.5], [-0.12, 4.7]], 6: [[-1.28, 1.75], [0.05, 2.1], [1.3, 1.85], [-0.75, 3.15], [0.68, 3.35], [-0.1, 4.5]], 7: [[-1.3, 1.72], [0.05, 2.05], [1.32, 1.8], [-0.78, 3.05], [0.68, 3.25], [-0.36, 4.2], [0.26, 5.15]] };

/** Ветка вдоль +z: стебель, боковые побеги, на них иголки по одному треугольнику. snow — доля снега сверху. */
function branch(L, kind, R, k) {
  const pos = [], nor = [], col = [], C = NEEDLE[kind].map((c) => new THREE.Color(c)), snow = kind === 'snow' ? 0.85 : 0, white = new THREE.Color('#f3f7fb'), wood = new THREE.Color('#4b3524'), c = new THREE.Color();
  const tri = (a, b, d, n, ca, cb) => { for (const [p, q] of [[a, ca], [b, ca], [d, cb]]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(q.r, q.g, q.b); } };
  const twig = (p0, dir, len, lift) => {
    const side = V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side).normalize(), at = (v) => p0.clone().addScaledVector(dir, len * v).addScaledVector(V(0, 1, 0), lift * v * v * len), n = Math.round(len * 150 * k), e = at(1); // стебель
    tri(p0.clone().addScaledVector(side, 0.016), p0.clone().addScaledVector(side, -0.016), e, up, wood, wood);
    for (let i = 0; i < n; i++) { const v = (i + R()) / n, a = i * GOLD + R() * 0.6, out = side.clone().multiplyScalar(cos(a)).addScaledVector(up, sin(a) * 0.8 + 0.12).normalize(), d = dir.clone().multiplyScalar(mix(0.75, 1.5, v)).add(out).normalize(), h = (0.13 + 0.05 * R()) * mix(1, 0.72, v), b = at(v), w = d.clone().cross(out).normalize().multiplyScalar(0.0085 / sqrt(k)), t = b.clone().addScaledVector(d, h), nn = out.clone().lerp(V(0, 1, 0), 0.35).normalize(), s = R() < snow * cl(out.y * 1.5 + 0.35) ? 1 : 0, g = R();
      c.copy(C[1]).lerp(C[2], g * 0.75 + 0.25 * v); if (s) c.lerp(white, 0.75 + 0.25 * R()); tri(b.clone().add(w), b.clone().sub(w), t, nn, s ? c.clone().lerp(C[1], 0.25) : C[0], c.clone()); }
  };
  const main = V(0, 0, 1); twig(V(0, 0, 0), main, L, 0.12);
  const m = max(3, Math.round(L * 5)); for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const v = 0.14 + 0.72 * (i + (s > 0 ? 0.4 : 0)) / m, a = s * (0.72 + 0.2 * R()); twig(V(0, 0.12 * v * v * L, L * v), V(sin(a), 0.06 - 0.1 * R(), cos(a)).normalize(), L * (0.46 - 0.3 * v) * (0.85 + 0.3 * R()), 0.1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/** Лента по точкам: at(q) → {p, side}. */
function strip(at, width, n) { const pos = [], uv = [], id = []; for (let i = 0; i <= n; i++) { const q = i / n, { p, side } = at(q), w = width(q) / 2; for (const s of [-1, 1]) { pos.push(p.x + side.x * w * s, p.y + side.y * w * s, p.z + side.z * w * s); uv.push(q, (s + 1) / 2); } if (i < n) { const a = i * 2; id.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g; }
/** Бант в начале координат, лицом вверх (+y): петли и два хвоста. */
function bow(s, w) {
  const G = []; for (const [n, L, up, off] of [[2, 1, 0.42, 0], [2, 0.78, 0.5, 0.75], [2, 0.6, 0.62, 1.5]]) for (let i = 0; i < n; i++) { const a = off + i * PI, d = V(cos(a), 0, sin(a)), f = V(-sin(a), 0, cos(a)); G.push(strip((q) => { const t = q * TAU, r = (0.5 - 0.5 * cos(t)) * L * s; return { p: d.clone().multiplyScalar(r).setY(sin(t) * -0.34 * up * s + r * up * 0.5 + 0.02 * s), side: f }; }, (q) => w * (0.35 + 0.65 * sin(q * PI)), 30)); }
  for (const a of [0.9, 2.3]) G.push(strip((q) => ({ p: V(cos(a) * q * s * 1.25, 0.05 * s * sin(q * 8) * (1 - q) + 0.02, sin(a) * q * s * 1.25), side: V(-sin(a), 0.1 * sin(q * 6), cos(a)) }), (q) => w * (0.5 + 0.35 * q), 20)); return G;
}
/** Имя контурами шрифта: возвращает рисовальщик и ширину. */
export function writer(font, text) { const items = []; let x = 0, prev = ''; for (const c of [...text]) { const G = font.glyphs[c]; if (!G) { if (c === ' ') x += 240; prev = ''; continue; } x += font.kern?.[prev + c] || 0; items.push([G[1], x]); x += G[0]; prev = c; } return { width: x, draw(g, cx, y, k) { for (const [d, at] of items) { g.save(); g.translate(cx + (at - x / 2) * k, y); g.scale(k, -k); g.fill(new Path2D(d)); g.restore(); } } }; }

export function buildTree(st, fonts, easy = false) {
  const root = new THREE.Group(), own = [], P = PALETTE[st.color], R = rng(21), k = easy ? 0.6 : 0.82; const keep = (x) => { own.push(x); return x; }, std = (o) => keep(new THREE.MeshStandardMaterial(o)), add = (g, m, to = root, cast = true) => { const x = new THREE.Mesh(keep(g), m); x.castShadow = cast; x.receiveShadow = true; to.add(x); return x; }, O = new THREE.Object3D();
  const gold = std({ color: '#e0ae52', metalness: 1, roughness: 0.24 }), satin = std({ color: P.ribbon, metalness: 0.35, roughness: 0.38, side: THREE.DoubleSide });

  /* ---------- крона ---------- */
  const needle = std({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.55 }); needle.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; needle.customProgramCacheKey = () => 'needle';
  const sizes = [1.55, 1.05, 0.62], lists = sizes.map(() => []), N = easy ? 300 : 350;
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, t = 1 - sqrt(1 - u) * 0.99, y = mix(LOW - 0.08, HIGH - 0.25, t), a = i * GOLD, r = spread(y), inner = i % 4 === 3, L = max(0.3, r * (inner ? 0.62 : mix(0.72, 1.02, R()))), s = L > 1.25 ? 0 : L > 0.8 ? 1 : 2; lists[s].push([y, a, max(0, r * (inner ? 0.86 : 1.03) - L), L / sizes[s], mix(-0.3, 0.62, t ** 1.3) + (R() - 0.5) * 0.34, (R() - 0.5) * 1.7]); }
  for (let i = 0; i < 9; i++) lists[2].push([HIGH - 0.45 + 0.03 * i, i * GOLD, 0, 0.55, 1.05, 0]);
  sizes.forEach((L, s) => { const l = lists[s], m = new THREE.InstancedMesh(keep(branch(L, st.tree, rng(5 + s), k)), needle, l.length); l.forEach(([y, a, r, q, e, roll], i) => { O.position.set(sin(a) * r, y, cos(a) * r); O.rotation.set(-e, a, roll, 'YXZ'); O.scale.setScalar(q); O.updateMatrix(); m.setMatrixAt(i, O.matrix); const d = 0.82 + 0.3 * R(); m.setColorAt(i, new THREE.Color(d, d, d * 0.98)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); });
  add(new THREE.ConeGeometry(1.42, 4.7, 28, 1).translate(0, 3.45, 0), std({ color: st.tree === 'silver' ? '#1d3330' : '#0c2015', roughness: 1, envMapIntensity: 0.25 })); add(new THREE.CylinderGeometry(0.15, 0.2, 1.4, 14).translate(0, 0.75, 0), std({ color: '#4a3323', roughness: 0.9 }));

  /* ---------- шары с именами ---------- */
  const names = st.balls, n = names.length, rb = n <= 3 ? 0.56 : n <= 5 ? 0.5 : 0.45, balls = [], sphere = keep(new THREE.SphereGeometry(1, 48, 32)), bead = keep(new THREE.SphereGeometry(1, 24, 16)), glass = std({ color: P.name, metalness: 0.72, roughness: 0.17, envMapIntensity: 1.25 }), F = fonts[st.font];
  const cap = (r, to) => { add(new THREE.CylinderGeometry(r * 0.2, r * 0.23, r * 0.2, 20).translate(0, r * 1.05, 0), gold, to); add(new THREE.TorusGeometry(r * 0.1, r * 0.028, 8, 20).translate(0, r * 1.22, 0), gold, to, false); };
  names.forEach(({ name }, i) => {
    const [x, y] = SLOT[n][i], rr = spread(y) + rb * 0.38, a = asin(cl(x / rr, -0.95, 0.95)), g = new THREE.Group(); g.position.set(sin(a) * rr, y, cos(a) * rr); g.rotation.y = a * 0.3; const b = new THREE.Mesh(sphere, glass); b.scale.setScalar(rb); b.castShadow = true; g.add(b); cap(rb, g);
    const c = document.createElement('canvas'), q = c.getContext('2d'), W = 1024, H = 512, w = writer(F, name), f = min(0.3, 770 / max(1, w.width)); c.width = W; c.height = H; q.fillStyle = q.strokeStyle = P.text; w.draw(q, W / 2, H / 2 + 235 * f, f); q.lineWidth = 4; for (const s of [-1, 1]) { q.beginPath(); for (let j = 0; j <= 60; j++) q.lineTo(W * (0.12 + 0.76 * j / 60), H / 2 + s * (196 + 10 * cos((j / 60) * TAU * 3))); q.stroke(); q.save(); q.translate(W / 2, H / 2 + s * 232); q.beginPath(); for (let j = 0; j < 10; j++) { const z = j % 2 ? 6 : 15; q.lineTo(sin(j * PI / 5) * z, -cos(j * PI / 5) * z); } q.fill(); q.restore(); }
    const tx = keep(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const D = 1.12; add(new THREE.SphereGeometry(rb * 1.006, 40, 24, PI / 2 - D, D * 2, PI / 2 - D / 2, D), std({ map: tx, transparent: true, roughness: 0.35, metalness: 0.25, emissive: P.text, emissiveMap: tx, emissiveIntensity: 0.25 }), g, false); root.add(g); balls.push({ g, p: g.position.clone(), a: a * 0.3, r: rb });
  });
  const clear = (p, d) => balls.every((b) => b.p.distanceTo(p) > b.r + d);

  /* ---------- цветы и мелкие шары ---------- */
  const blossoms = { roses: ['rose', P.roses, 0.3], orchids: ['orchid', 'white', 0.36], peonies: ['peony', P.peonies, 0.36], cotton: ['cotton', 'white', 0.26] }[st.flower], spots = [];
  if (blossoms) { const [type, color, size] = blossoms, geo = geometry(type, color, 0, true); geo.computeBoundingSphere(); const s0 = size / geo.boundingSphere.radius, M = 34; for (let i = 0; i < M * 3 && spots.length < M; i++) { const y = mix(1.25, 6.2, 1 - sqrt(1 - (i + 0.5) / (M * 3))), a = i * GOLD * 1.7 + 0.4, r = spread(y) + 0.03, p = V(sin(a) * r, y, cos(a) * r); if (!clear(p, size * 0.75) || spots.some((q) => q.distanceTo(p) < size * 2.1)) continue; spots.push(p); }
    const m = new THREE.InstancedMesh(geo, petalMaterial, spots.length); spots.forEach((p, i) => { O.position.copy(p); O.rotation.set(0, 0, 0); O.up.set(0, 1, 0); O.lookAt(p.x * 2.4, p.y + 0.55, p.z * 2.4); O.rotateX(PI / 2); O.rotateY(type === 'orchid' ? 0 : i); O.scale.setScalar(s0 * mix(0.85, 1.1, R()) * mix(1.05, 0.75, p.y / HIGH)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }
  const small = P.small.map((c, i) => ({ m: std({ color: c, metalness: i === 1 ? 0.95 : 0.7, roughness: i === 2 ? 0.42 : 0.16, envMapIntensity: 1.2 }), l: [] })), put = []; for (let i = 0; i < 260 && put.length < 58; i++) { const y = mix(1.1, 6.5, 1 - sqrt(1 - (i + 0.5) / 260)), a = i * GOLD * 0.77 + 2, r0 = mix(0.19, 0.1, y / HIGH) * mix(0.8, 1.15, R()), r = spread(y) + r0 * 0.2, p = V(sin(a) * r, y - 0.08, cos(a) * r); if (!clear(p, r0 + 0.06) || spots.some((q) => q.distanceTo(p) < 0.4) || put.some((q) => q.distanceTo(p) < 0.45)) continue; put.push(p); small[put.length % 3].l.push([p, r0]); }
  for (const { m, l } of small) { const x = new THREE.InstancedMesh(bead, m, l.length); l.forEach(([p, r], i) => { O.position.copy(p); O.rotation.set(0, 0, 0); O.scale.setScalar(r); O.updateMatrix(); x.setMatrixAt(i, O.matrix); }); x.castShadow = true; x.frustumCulled = false; root.add(x); }

  /* ---------- лента и верхушка ---------- */
  const turns = 4.2, path = (q, off) => { const y = mix(1.35, 6.45, q ** 0.86), a = q * turns * TAU + off, r = spread(y) + 0.11 + 0.035 * sin(a * 7); return V(sin(a) * r, y + 0.07 * sin(a * 3.5), cos(a) * r); };
  add(strip((q) => ({ p: path(q, 0.9), side: V(0, 0.94, 0).add(path(q, 0.9).setY(0).normalize().multiplyScalar(-0.34 + 0.4 * sin(q * 90))) }), (q) => mix(0.2, 0.11, q) * min(1, q * 30, (1 - q) * 14), 620), satin);
  const tip = V(0, HIGH + 0.42, 0), crown = new THREE.Group(); crown.position.copy(tip); root.add(crown);
  if (st.top === 'star') { const pos = [], A = 8, rad = (i) => (i % 2 ? 0.17 : i % 4 ? 0.36 : 0.56), pt = (i) => { const a = (i / (A * 2)) * TAU * 1; return [sin(a) * rad(i), cos(a) * rad(i), 0]; }; for (let i = 0; i < A * 2; i++) for (const s of [1, -1]) { const a = pt(i), b = pt(i + 1); pos.push(0, 0, 0.15 * s, ...(s > 0 ? b : a), ...(s > 0 ? a : b)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = std({ color: '#f0bd5c', metalness: 0.95, roughness: 0.2, emissive: '#ffb648', emissiveIntensity: 0.35 }); add(g, m, crown); add(new THREE.CylinderGeometry(0.035, 0.09, 0.42, 14).translate(0, -0.42, 0), gold, crown); }
  else if (st.top === 'orchid') { const g = geometry('orchid', 'white', 0, false); g.computeBoundingSphere(); for (const [a, y, s] of [[0, 0.12, 0.42], [2.3, -0.12, 0.34], [-2.3, -0.12, 0.34], [0.5, -0.38, 0.32]]) { const x = new THREE.Mesh(g, petalMaterial); x.castShadow = true; x.scale.setScalar(s / g.boundingSphere.radius); x.position.set(sin(a) * 0.2, y, cos(a) * 0.2); x.lookAt(tip.clone().add(V(sin(a) * 3, y + 0.6, cos(a) * 3))); x.rotateX(PI / 2); crown.add(x); } }
  else { const b = new THREE.Group(); b.rotation.x = PI / 2; b.position.set(0, -0.12, 0.16); for (const g of bow(0.62, 0.26)) add(g, satin, b); add(new THREE.SphereGeometry(0.1, 20, 14).scale(1.2, 0.8, 1.1).translate(0, 0.08, 0), satin, b); crown.add(b); for (const s of [-1, 1]) add(strip((q) => ({ p: V(s * (0.08 + 0.42 * q + 0.05 * sin(q * 8)), -0.15 - 1.35 * q, 0.22 + 0.62 * q), side: V(1, 0.1 * sin(q * 7), 0) }), (q) => 0.17 + 0.06 * q, 24), satin, crown); }

  /* ---------- кадка и подарки ---------- */
  const potM = std({ color: P.pot, roughness: 0.42, metalness: 0.05 }); add(new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.66, 0.04], [0.82, 0.62], [0.88, 0.72], [0.88, 0.8], [0.8, 0.82], [0.76, 0.74], [0, 0.72]].map((p) => new THREE.Vector2(...p)), 56), potM); for (const [r, y] of [[0.885, 0.76], [0.735, 0.3]]) add(new THREE.TorusGeometry(r, 0.016, 10, 72).rotateX(PI / 2).translate(0, y, 0), gold);
  const gm = P.gift.map((c) => std({ color: c, roughness: 0.55 })), rm = [satin, gold, std({ color: P.name, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide })];
  for (const [x, z, w, h, d, a, c] of [[-1.45, 0.75, 0.95, 0.62, 0.8, 0.35, 0], [-0.62, 1.5, 0.66, 0.42, 0.62, -0.2, 1], [1.35, 0.95, 0.85, 0.8, 0.8, -0.45, 1], [0.55, 1.62, 0.8, 0.34, 0.56, 0.18, 0], [1.95, 0.1, 0.6, 0.46, 0.6, 0.6, 2]]) { const g = new THREE.Group(), lace = c === 1 ? rm[2] : c === 2 ? rm[2] : rm[0]; g.position.set(x, 0, z); g.rotation.y = a; root.add(g); add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), gm[c], g); add(new THREE.BoxGeometry(w + 0.012, h + 0.012, 0.11).translate(0, h / 2, 0), lace, g); add(new THREE.BoxGeometry(0.11, h + 0.012, d + 0.012).translate(0, h / 2, 0), lace, g); const b = new THREE.Group(); b.position.y = h + 0.01; b.rotation.y = 0.5; g.add(b); for (const q of bow(0.3, 0.12)) add(q, lace, b); }

  /* ---------- огоньки ---------- */
  const lights = [], B = BULB[st.light], NL = easy ? 190 : 260; for (let i = 0; i < NL; i++) { const q = i / (NL - 1), y = mix(1.12, 6.75, 1 - sqrt(1 - q * 0.985)), a = i * GOLD + 0.3, r = spread(y) + 0.05, p = V(sin(a) * r, y + (R() - 0.5) * 0.12, cos(a) * r); if (clear(p, 0.03)) lights.push([p, B[i % B.length], R()]); }
  root.userData = { balls, lights, tip, star: st.top === 'star' ? 1 : 0.35, top: HIGH + 1, radius: 2.45, dispose() { for (const x of own) x.dispose(); root.traverse((x) => { if (x.isInstancedMesh) x.dispose(); }); } }; void atan2; void hypot; return root;
}
