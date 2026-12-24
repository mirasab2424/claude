// Коробочка для кольца: бархат снаружи, валики внутри, атласная крышка с именем и лампочкой; вокруг лежат розы. Низ — y = 0, лицо по +Z.
import { THREE, geometry, petalMaterial, greenMaterial, rng } from '../assets/blooms.js?v=4';
import { clean, letters } from '../panno/layout.js?v=3';
import { glyph } from '../panno/craft.js?v=5';
import { jewel } from './jewel.js?v=1';
const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2;
export const SIZE = { W: 2.5, H: 1.08, lid: 0.86, open: 1.72 };
export const VELVET = { wine: '#6d0c26', navy: '#152457', emerald: '#0d4633', black: '#17141b', blush: '#d3909c', cream: '#efd9bf' };
const SATIN = { wine: '#bfaca1', navy: '#b6b3c0', emerald: '#bdb4a0', black: '#b8ada4', blush: '#c6b1ab', cream: '#c5b8a3' }; // с запасом темнее: лампочка в крышке высветляет атлас
const HUE = { red: ['rose:red', 'rose:red', 'ranunculus:burgundy'], blush: ['rose:pink', 'peony:blush', 'ranunculus:pink'], white: ['rose:white', 'peony:white', 'sprayrose:cream'], lilac: ['rose:mauve', 'eustoma:violet', 'rose:white'], peach: ['rose:peach', 'ranunculus:peach', 'sprayrose:cream'] };
export const PETAL = { red: ['#b01228', '#8a0c20'], blush: ['#eda3b8', '#e288a4'], white: ['#fbf3ea', '#f3e3da'], lilac: ['#b998d6', '#9d7cc2'], peach: ['#f8bd97', '#f3a67c'] };
let pile = null; function nap() { if (pile) return pile; const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(3); c.width = c.height = 256; for (let i = 0; i < 65536; i++) { const k = 110 + R() * 90; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(i % 256, i >> 8, 1, 1); } pile = new THREE.CanvasTexture(c); pile.wrapS = pile.wrapT = THREE.RepeatWrapping; pile.repeat.set(2.4, 2.4); return pile; }
/** Контур коробочки: точки против часовой стрелки, полуразмер 1. */
const FORM = {
  square: (n = 96) => { const q = []; for (const [x, y, a] of [[1, -1, -PI / 2], [1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI]]) for (let i = 0; i <= 14; i++) { const t = a + (i / 14) * PI / 2; q.push([x * 0.72 + cos(t) * 0.28, y * 0.72 + sin(t) * 0.28]); } return q; },
  round: () => Array.from({ length: 96 }, (_, i) => [cos((i / 96) * TAU) * 1.04, sin((i / 96) * TAU) * 1.04]),
  octagon: () => { const q = []; for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, r = 1.09; for (let i = -3; i <= 3; i++) { const t = a + (i / 3) * PI / 8; q.push([cos(a) * (r - 0.12) + cos(t) * 0.12, sin(a) * (r - 0.12) + sin(t) * 0.12]); } } return q; },
};
const shape = (P, k, cls = THREE.Shape) => { const s = new cls(); P.forEach(([x, y], i) => (i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k))); s.closePath(); return s; };
const half = (P, k, side, gap) => { const cut = (p) => side * p[1] * k - gap, out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = cut(p), b = cut(q); if (a >= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return shape(out, k); };
const slab = (s, t, y, b = 0.03, seg = 4) => new THREE.ExtrudeGeometry(s, { depth: max(0.001, t - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 14 }).translate(0, 0, b).rotateX(-PI / 2).translate(0, y, 0);

export function buildBox(st, fonts, easy = false) {
  const { W, H, lid: LH } = SIZE, w = W / 2, g = new THREE.Group(), own = [], P = FORM[st.shape](), R = rng(23), top = H + LH;
  const std = (o, C = THREE.MeshStandardMaterial) => { const m = new C({ roughness: 0.6, envMapIntensity: 0.8, ...o }); own.push(m); return m; };
  const make = (geo, mat, to = g, cast = true) => { own.push(geo); const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
  const velvet = (color, k = 0.22) => std({ color, roughness: 1, sheen: 0.6, sheenRoughness: 0.35, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), k), specularIntensity: 0.15, bumpMap: nap(), bumpScale: 5, envMapIntensity: 0.22 }, THREE.MeshPhysicalMaterial), skin = velvet(VELVET[st.velvet]), pad = velvet(['black', 'navy'].includes(st.velvet) ? '#aaa39e' : ['cream', 'blush'].includes(st.velvet) ? '#c9bdb1' : VELVET[st.velvet], 0.3);
  const gold = std({ color: '#d9a54a', metalness: 1, roughness: 0.22, envMapIntensity: 1.2 }), satin = std({ color: SATIN[st.velvet], roughness: 0.38, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color('#fff'), envMapIntensity: 0.55 }, THREE.MeshPhysicalMaterial);
  const wall = (k1, k2) => { const s = shape(P, k1); s.holes.push(shape([...P].reverse(), k2, THREE.Path)); return s; };
  /* корпус: стенка, дно, золотой шов */
  make(slab(wall(w, w - 0.13), H, 0, 0.035), skin); make(slab(shape(P, w - 0.02), 0.1, 0, 0.03), skin); make(slab(wall(w + 0.014, w - 0.045), 0.045, H - 0.032, 0.012), gold);
  /* валики: между ними щель для кольца */
  for (const s of [-1, 1]) make(slab(half(P, w - 0.12, s, 0.028), 0.52, H - 0.56, 0.15, 10), pad); make(slab(shape(P, w - 0.13), 0.06, H - 0.6, 0), pad);
  /* украшение */
  const J = jewel(st.jewel, st.metal, st.stone, st.cut), hold = new THREE.Group(), rest = { y: H + 0.12, tilt: 0.2, card: null }; if (st.jewel === 'earrings') { rest.y = H + 0.62; rest.tilt = -0.5; const card = rest.card = new THREE.Group(); card.position.set(0, H - 0.2, -0.42); card.rotation.x = -0.5; g.add(card); const s = new THREE.Shape(); const a = 0.86, h = 1.26, r = 0.2; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, h - r); s.absarc(a - r, h - r, r, 0, PI / 2); s.lineTo(-a + r, h); s.absarc(-a + r, h - r, r, PI / 2, PI); s.lineTo(-a, 0); make(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 6, curveSegments: 16 }), pad, card); }
  hold.add(J); g.add(hold);
  /* крышка */
  const lid = new THREE.Group(), L = new THREE.Group(); lid.position.set(0, H + 0.012, -w * (st.shape === 'round' ? 0.98 : 1)); L.position.z = -lid.position.z; lid.add(L); g.add(lid);
  make(slab(wall(w, w - 0.13), LH - 0.2, 0, 0.035), skin, L); make(slab(shape(P, w), 0.32, LH - 0.32, 0.15, 10), skin, L); make(slab(wall(w + 0.014, w - 0.045), 0.045, -0.01, 0.012), gold, L);
  const inner = LH - 0.36; make(slab(shape(P, w - 0.12), 0.1, inner, 0.045, 8), satin, L); // атлас с мягким краем
  for (const x of [-0.42, 0.42]) make(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 16).rotateZ(PI / 2).translate(x, H + 0.01, lid.position.z - 0.02), gold);
  { const s = make(new THREE.SphereGeometry(0.055, 20, 14).scale(1, 1, 0.7).translate(0, -0.005, w + 0.02), gold, L); s.renderOrder = 1; }
  const bulb = std({ color: '#fff6e2', emissive: '#ffdf9e', emissiveIntensity: 0 }); make(new THREE.SphereGeometry(0.035, 14, 10).scale(1, 0.5, 1).translate(0, inner + 0.0, w - 0.36), bulb, L, false); make(new THREE.TorusGeometry(0.045, 0.012, 8, 28).rotateX(PI / 2).translate(0, inner, w - 0.36), gold, L, false);
  /* имя золотом на атласе */
  const font = fonts[st.font], text = clean(font, st.name); if (text) { const area = { w: W - 0.78, h: 0.62, x: 0, y: 0 }, Q = letters(font, text, [6, 6], area), q = min(Q.k, 0.00085), f = q / Q.k, ink = std({ color: '#b9822f', metalness: 1, roughness: 0.32, emissive: '#5a3305', emissiveIntensity: 0.2 }); for (const it of Q.items) { const e = glyph(font.glyphs[it.c][1], q, 'paper'), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + it.x * f, y = p.getY(i) + it.y * f, z = p.getZ(i) * 0.5; p.setXYZ(i, x, inner - z - 0.004, y + 0.3); } e.computeVertexNormals(); make(e, ink, L); } }

  /* розы вокруг: впереди ниже и реже, чтобы коробочка была видна */
  const spots = [], add = (x, z, s, y = 0) => spots.push([x, y, z, s]); const N = 16; for (let i = 0; i < 9; i++) { const a = 0.22 + (i / 8) * (PI - 0.44); add(cos(a) * 1.74, max(sin(a) * 1.72, 0.9), 0.62 + R() * 0.1, -0.12); } for (let i = 0; i < N; i++) { const a = -PI / 2 + ((i + 0.5) / N) * TAU, front = max(0, sin(a)), r = 2.18 + 0.12 * R() + front * 0.12; add(cos(a) * r * 1.04, sin(a) * r, 1.12 - front * 0.22 + R() * 0.12, front * -0.06); } for (let i = 0; i < 17; i++) { const a = -PI / 2 + (i / 17) * TAU, front = max(0, sin(a)), r = 2.95 + 0.2 * R(); if (front > 0.86) continue; add(cos(a) * r * 1.05, sin(a) * r, 0.84 - front * 0.16 + R() * 0.16, -0.1); }
  for (let i = 0; i < 9; i++) { const a = PI + 0.25 + (i / 8) * (PI - 0.5); add(cos(a) * 2.12, sin(a) * 1.98 - 0.12, 0.85 + R() * 0.12, 0.46); }
  const lots = new Map(), O = new THREE.Object3D(), put = (key, x, y, z, s, rx, ry, rz) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(s); O.updateMatrix(); if (!lots.has(key)) lots.set(key, []); lots.get(key).push(O.matrix.clone()); };
  spots.forEach(([x, y, z, s], i) => { const h = HUE[st.tone][(i * 2 + (i % 5 === 3)) % 3], a = Math.atan2(z, x), lean = 0.34 + R() * 0.16; put(`${h}:${i % 2}`, x, y + 0.02, z, s * (h.startsWith('spray') ? 1.0 : 0.95), sin(a) * lean, R() * 6, -cos(a) * lean); });
  for (let i = 0; i < 22; i++) { const a = -PI / 2 + ((i + 0.3) / 22) * TAU, front = max(0, sin(a)), r = 2.55 + R() * 0.5; put(i % 3 ? 'eucalyptus::0' : 'ruscus::0', cos(a) * r, -0.12, sin(a) * r, 0.5 - front * 0.12, sin(a) * 1.1, R() * 2, -cos(a) * 1.1); }
  for (const [key, list] of lots) { const [type, color, v] = key.split(':'), green = type === 'eucalyptus' || type === 'ruscus', im = new THREE.InstancedMesh(geometry(type, color, +v, easy || green), green ? greenMaterial : petalMaterial, list.length); own.push(im); list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); }

  const e = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
  g.userData = { jewel: J, bulb: new THREE.Vector3(0, H + 1.25, -0.35),
    /** open 0…1 — крышка, up 0…1 — украшение поднялось над коробочкой, turn — его поворот. */
    pose({ open, up, turn }) { lid.rotation.x = -SIZE.open * e(open); const k = e(up), down = -0.62 * (1 - e(open * 1.5 - 0.45)); /* под закрытой крышкой украшение опущено */ if (rest.card) rest.card.position.y = H - 0.2 + down; hold.position.set(0, rest.y + down + k * 0.98, k * 0.55 + (st.jewel === 'earrings' ? -0.12 : 0)); hold.scale.setScalar(1 + k * 0.55); hold.rotation.set(rest.tilt * (1 - k) + k * 0.28, turn * k, 0); bulb.emissiveIntensity = 2.4 * e(open * 1.4 - 0.4); },
    dispose() { J.userData.dispose(); own.forEach((x) => x.dispose?.()); } };
  return g;
}
export const shapes = Object.keys(FORM);
