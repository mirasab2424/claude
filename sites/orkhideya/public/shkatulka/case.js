// Шкатулка: корпус, крышка на петлях, бархат, механизм с валиком и гребёнкой, платформа с фигуркой, ключ. Низ корпуса — y = 0, лицо по +Z.
import { THREE, geometry, petalMaterial, greenMaterial, rng } from '../assets/blooms.js?v=4';
import { build } from '../shar/inside.js?v=5';
import { notes } from '../shar/music.js?v=5';
import { clean, letters } from '../panno/layout.js?v=3';
import { glyph } from '../panno/craft.js?v=5';
import { ornament } from './ornament.js?v=1';
import { dancer } from './dancer.js?v=1';
const TAU = Math.PI * 2, { sin, cos, PI, min, max, sqrt } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

export const SIZE = { W: 5.2, D: 3.6, H: 1.95, tray: 1.5, lid: 0.62, open: 1.84, rise: 1.36 };
export const BODY = { walnut: ['#5b2f19', 'wood', 'Орех'], black: ['#060608', ''], ivory: ['#f1e6d2', ''], wine: ['#5a0a1e', ''], emerald: ['#0c3b2c', ''], blush: ['#dfa3a9', ''], navy: ['#12204a', ''] };
export const VELVET = { wine: '#6d0c26', emerald: '#0e4a35', navy: '#182a63', blush: '#d58c9b', cream: '#e6d5bb' };
const HUE = { red: ['rose:red', 'ranunculus:burgundy', 'sprayrose:red'], blush: ['peony:blush', 'rose:pink', 'ranunculus:pink'], white: ['rose:white', 'peony:white', 'sprayrose:cream'], lilac: ['rose:mauve', 'eustoma:violet', 'ranunculus:white'], sunny: ['rose:yellow', 'ranunculus:peach', 'sprayrose:peach'] };

/** Мягкий предел яркости: белый лак и золото не выгорают. */
const soft = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,.55+.45*(1.-exp(-(outgoingLight-.55)/.5)),step(.55,outgoingLight));\n#include <opaque_fragment>'); };

let grain = null; /** Волокна дерева: вытянутый шум с годичными слоями. */
function wood() {
  if (grain) return grain; const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(12), W = 1024, H = 512; c.width = W; c.height = H; g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { const y = R() * H, a = 6 + R() * 16, p = R() * 6, dark = R() < 0.62; for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(${dark ? '20,20,20' : '255,255,255'},${0.05 + R() * 0.09})`; g.lineWidth = 1 + R() * 5; for (const d of [-H, 0, H]) { g.beginPath(); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + d + k * 5 + a * sin((x / W) * TAU + p) + a * 0.4 * sin((x / W) * TAU * 2 + p * 3)); g.stroke(); } } }
  for (let i = 0; i < 5200; i++) { const x = R() * W, y = R() * H, l = 8 + R() * 46; g.fillStyle = `rgba(${R() < 0.75 ? '10,10,10' : '255,255,255'},${0.05 + R() * 0.16})`; g.fillRect(x, y, l, 1); g.fillRect(x - W, y, l, 1); }
  grain = new THREE.CanvasTexture(c); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(0.21, 0.4); grain.anisotropy = 8; grain.colorSpace = THREE.SRGBColorSpace; return grain;
}
let pile = null; /** Ворс бархата. */
function nap() { if (pile) return pile; const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(3); c.width = c.height = 256; for (let i = 0; i < 65536; i++) { const k = 110 + R() * 90; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(i % 256, i >> 8, 1, 1); } pile = new THREE.CanvasTexture(c); pile.wrapS = pile.wrapT = THREE.RepeatWrapping; pile.repeat.set(1.4, 1.4); return pile; }

/** Прямоугольник со скруглёнными углами, центр в (x, y). */
function rr(w, h, r, x = 0, y = 0, S = THREE.Shape) { const s = new S(), a = x - w / 2, b = y - h / 2, c = x + w / 2, d = y + h / 2; s.moveTo(a + r, b); s.lineTo(c - r, b); s.absarc(c - r, b + r, r, -PI / 2, 0); s.lineTo(c, d - r); s.absarc(c - r, d - r, r, 0, PI / 2); s.lineTo(a + r, d); s.absarc(a + r, d - r, r, PI / 2, PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, PI, PI * 1.5); return s; }
const hole = (s, ...h) => { s.holes.push(...h); return s; };
/** Плита вверх от y: толщина t вместе с фаской b. */
const slab = (shape, t, y, b = 0.03, seg = 4) => new THREE.ExtrudeGeometry(shape, { depth: max(0.001, t - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 14 }).translate(0, 0, b).rotateX(-PI / 2).translate(0, y, 0);

export function buildCase(st, fonts, easy = false) {
  const { W, D, H, tray, lid: LH } = SIZE, g = new THREE.Group(), own = [], [paint, kind] = BODY[st.body], R = rng(17);
  const std = (o, C = THREE.MeshStandardMaterial) => { const m = new C({ roughness: 0.6, envMapIntensity: 0.8, ...o }); m.onBeforeCompile = soft; m.customProgramCacheKey = () => 'soft'; own.push(m); return m; }, phys = (o) => std(o, THREE.MeshPhysicalMaterial);
  const make = (geo, mat, to = g, cast = true) => { own.push(geo); const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
  const many = (geo, mat, list, to = g) => { own.push(geo); const im = new THREE.InstancedMesh(geo, mat, list.length); own.push(im); list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; to.add(im); return im; };
  const light = ['ivory', 'blush'].includes(st.body), lacquer = phys({ color: paint, map: kind ? wood() : null, roughness: 0.55, specularIntensity: 0.4, clearcoat: light ? 0.8 : 0.55, clearcoatRoughness: kind ? 0.12 : 0.04, envMapIntensity: light ? 0.75 : 0.62 }); if (kind) lacquer.color.multiplyScalar(1.5);
  const gold = std({ color: '#d9a54a', metalness: 1, roughness: 0.22, envMapIntensity: 1.2 }), brass = std({ color: '#c9964a', metalness: 1, roughness: 0.34, envMapIntensity: 1.1 }), steel = std({ color: '#d9dce2', metalness: 1, roughness: 0.26, envMapIntensity: 1.1 });
  const velvet = phys({ color: VELVET[st.lining], roughness: 1, sheen: 0.75, sheenRoughness: 0.3, sheenColor: new THREE.Color(VELVET[st.lining]).lerp(new THREE.Color('#fff'), 0.22), specularIntensity: 0.15, bumpMap: nap(), bumpScale: 1.6, envMapIntensity: 0.3, side: THREE.DoubleSide });
  const inlay = (w, h, px, face) => { const { color, bump } = ornament(st.ornament, w, h, px, face, rng); own.push(color, bump); return std({ color: '#e0ad52', metalness: 1, roughness: 0.27, envMapIntensity: 1.25, alphaMap: color, bumpMap: bump, bumpScale: 1.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); };

  /* ---------- корпус ---------- */
  const t = 0.18, iw = W - t * 2, id = D - t * 2; make(slab(hole(rr(W, D, 0.26), rr(iw, id, 0.12, 0, 0, THREE.Path)), H, 0, 0.035), lacquer);
  make(slab(rr(W + 0.26, D + 0.26, 0.34), 0.17, -0.03, 0.06, 6), lacquer); make(slab(rr(W + 0.07, D + 0.07, 0.29), 0.07, 0.12, 0.03), gold); make(slab(hole(rr(W + 0.035, D + 0.035, 0.27), rr(iw + 0.02, id + 0.02, 0.13, 0, 0, THREE.Path)), 0.05, H - 0.045, 0.012), gold);
  const paw = new THREE.LatheGeometry([[0.001, -0.3], [0.13, -0.3], [0.19, -0.25], [0.2, -0.18], [0.14, -0.1], [0.12, -0.05], [0.22, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 32); many(paw, gold, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => new THREE.Matrix4().makeTranslation(x * (W / 2 - 0.26), 0, z * (D / 2 - 0.26))));
  const px = easy ? 200 : 300, front = make(new THREE.PlaneGeometry(W - 0.5, H - 0.42).translate(0, H / 2 + 0.05, D / 2 + 0.004), inlay(W - 0.5, H - 0.42, px, 'front'), g, false); front.renderOrder = 1;
  for (const s of [-1, 1]) { const m = make(new THREE.PlaneGeometry(D - 0.5, H - 0.42).rotateY((s * PI) / 2).translate(s * (W / 2 + 0.004), H / 2 + 0.05, 0), inlay(D - 0.5, H - 0.42, px * 0.8, 'side'), g, false); m.renderOrder = 1; }
  // замочная скважина на щитке
  { const s = new THREE.Shape(); s.absellipse(0, 0, 0.13, 0.19, 0, TAU); const k = new THREE.Path(); k.absarc(0, 0.045, 0.036, -PI * 0.32, PI * 1.32); k.lineTo(-0.034, -0.1); k.lineTo(0.034, -0.1); s.holes.push(k); make(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 24 }).translate(0, H - 0.3, D / 2 + 0.008), gold); make(new THREE.PlaneGeometry(0.16, 0.2).translate(0, H - 0.31, D / 2 + 0.006), std({ color: '#050304', roughness: 1 })); }

  /* ---------- бархатное ложе ---------- */
  const well = 1.08, cw = 0.98, cd = 2.62, cx = iw / 2 - cw / 2 - 0.14, disc = new THREE.Path(); disc.absarc(0, 0, well, 0, TAU);
  make(slab(hole(rr(iw - 0.01, id - 0.01, 0.12), disc, rr(cw, cd, 0.12, -cx, 0, THREE.Path), rr(cw, cd, 0.12, cx, 0, THREE.Path)), 0.16, tray - 0.16, 0.05, 6), velvet);
  make(new THREE.CylinderGeometry(well + 0.03, well + 0.03, tray - 0.15, 64, 1, true).translate(0, tray / 2, 0), velvet, g, false); make(new THREE.PlaneGeometry(iw, id).rotateX(-PI / 2).translate(0, 0.07, 0), velvet);
  for (const s of [-1, 1]) { make(new THREE.PlaneGeometry(cw + 0.1, cd + 0.1).rotateX(-PI / 2).translate(s * cx, tray - 0.62, 0), velvet); }
  make(new THREE.TorusGeometry(well - 0.015, 0.022, 10, 120).rotateX(PI / 2).translate(0, tray + 0.004, 0), gold);

  /* ---------- слева живые цветы ---------- */
  { let i = 0; for (const [x, z, s] of [[-0.02, -0.92, 0.5], [0.05, -0.3, 0.56], [-0.05, 0.34, 0.52], [0.03, 0.95, 0.5], [-0.33, -0.6, 0.3], [0.33, 0.02, 0.29], [-0.33, 0.02, 0.28], [0.32, 0.66, 0.3], [-0.32, 0.66, 0.29], [0.33, -0.62, 0.28]]) { const [type, color] = HUE[st.tone][i % 3].split(':'), m = new THREE.Mesh(geometry(type, color, i % 3, easy || s < 0.4), petalMaterial); m.position.set(-cx + x, tray - 0.2 + (s < 0.4 ? 0.02 : 0), z); m.rotation.set((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); i++; }
    for (const [x, z, a] of [[-0.36, -1.12, 0.6], [0.34, 1.12, 3.6], [0.36, -1.05, -0.4], [-0.36, 1.1, 2.6]]) { const m = new THREE.Mesh(geometry('ruscus', '', 0, true), greenMaterial); m.position.set(-cx + x, tray - 0.42, z); m.rotation.set(sin(a) * 0.5, a, cos(a) * 0.5); m.scale.setScalar(0.34); g.add(m); } }

  /* ---------- справа механизм: штифты стоят по нотам мелодии ---------- */
  const song = notes(st.tune), total = song.reduce((s, [, d]) => s + d, 0), pitch = song.filter(([n]) => n !== null).map(([n]) => n), lo = min(...pitch), hi = max(...pitch), len = 1.86, rad = 0.29, axisY = tray - 0.24, mech = new THREE.Group(), drum = new THREE.Group(); mech.position.set(cx + 0.12, axisY, 0); g.add(mech); mech.add(drum);
  make(new THREE.CylinderGeometry(rad, rad, len, 72).rotateX(PI / 2), brass, drum); for (const s of [-1, 1]) { make(new THREE.CylinderGeometry(rad + 0.03, rad + 0.03, 0.035, 72).rotateX(PI / 2).translate(0, 0, s * (len / 2)), gold, drum); make(new THREE.BoxGeometry(0.2, 0.5, 0.05).translate(0, -0.1, s * (len / 2 + 0.07)), brass, mech); make(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 20).rotateX(PI / 2).translate(0, 0, s * (len / 2 + 0.09)), steel, mech); }
  { const list = [], O = new THREE.Object3D(); let at = 0; for (const [n, d] of song) { if (n !== null) { const a = PI - (at / total) * TAU, z = ((n - lo) / max(1, hi - lo) - 0.5) * (len - 0.3); O.position.set(cos(a) * (rad + 0.018), sin(a) * (rad + 0.018), z); O.rotation.set(0, 0, a - PI / 2); O.updateMatrix(); list.push(O.matrix.clone()); } at += d; } many(new THREE.CylinderGeometry(0.009, 0.013, 0.05, 8), steel, list, drum); }
  { const n = hi - lo + 1, list = [], O = new THREE.Object3D(); for (let i = 0; i < n; i++) { const L = 0.36 - (i / n) * 0.12; O.position.set(-rad - 0.055 - L / 2, 0.012, ((n < 2 ? 0.5 : i / (n - 1)) - 0.5) * (len - 0.3)); O.scale.set(L, 1, ((len - 0.3) / n) * 0.78); O.updateMatrix(); list.push(O.matrix.clone()); } many(new THREE.BoxGeometry(1, 0.022, 1), steel, list, mech); make(new THREE.BoxGeometry(0.17, 0.09, len - 0.14).translate(-rad - 0.36, -0.02, 0), steel, mech); for (const z of [-0.6, 0, 0.6]) make(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 24).translate(-rad - 0.36, 0.035, z), brass, mech); }
  make(slab(hole(rr(cw + 0.05, cd + 0.05, 0.13, cx, 0), rr(cw - 0.03, cd - 0.03, 0.1, cx, 0, THREE.Path)), 0.03, tray - 0.012, 0.012), gold);

  /* ---------- платформа и фигурка ---------- */
  const stage = new THREE.Group(), spin = new THREE.Group(); g.add(stage); stage.add(spin); make(new THREE.CylinderGeometry(well - 0.06, well - 0.06, 0.05, 96), gold, spin); make(new THREE.CylinderGeometry(well - 0.13, well - 0.13, 0.03, 96).translate(0, 0.026, 0), velvet, spin); make(new THREE.CylinderGeometry(0.16, 0.16, 1.3, 40).translate(0, -0.66, 0), gold, stage);
  const thing = st.figure === 'dancer' ? dancer(st.tone, { make, std, phys, gold }) : build(st.figure, st.tone, st.figure === 'spruce');
  { const b = new THREE.Box3().setFromObject(thing), r = max(-b.min.x, b.max.x, -b.min.z, b.max.z); thing.scale.setScalar(min((H + LH - 0.5) / b.max.y, (well - 0.09) / r)); } // под закрытой крышкой фигурка помещается целиком
  thing.position.y = 0.045; spin.add(thing);

  /* ---------- крышка ---------- */
  const lid = new THREE.Group(); lid.position.set(0, H + 0.012, -D / 2); g.add(lid); const L = new THREE.Group(); L.position.z = D / 2; lid.add(L);
  make(slab(hole(rr(W, D, 0.26), rr(iw, id, 0.12, 0, 0, THREE.Path)), LH - 0.16, 0, 0.035), lacquer, L); make(slab(rr(W + 0.1, D + 0.1, 0.3), 0.1, LH - 0.2, 0.04), lacquer, L); make(slab(rr(W - 0.16, D - 0.16, 0.22), 0.14, LH - 0.13, 0.07, 8), lacquer, L); make(slab(rr(W + 0.02, D + 0.02, 0.28), 0.03, LH - 0.1, 0.012), gold, L);
  const top = make(new THREE.PlaneGeometry(W - 0.6, D - 0.6).rotateX(-PI / 2).translate(0, LH + 0.013, 0), inlay(W - 0.6, D - 0.6, px, 'top'), L, false); top.renderOrder = 1;
  const inner = LH - 0.24; make(slab(rr(iw, id, 0.12), 0.04, inner, 0.0), velvet, L); make(slab(hole(rr(iw - 0.24, id - 0.24, 0.16), rr(iw - 0.3, id - 0.3, 0.14, 0, 0, THREE.Path)), 0.03, inner - 0.02, 0.01), gold, L);
  for (const x of [-1.5, 1.5]) { make(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 20).rotateZ(PI / 2).translate(x, H + 0.01, -D / 2 - 0.045), gold); }
  // имя золотом на бархате крышки: верхняя половина, ниже стоит фигурка
  const font = fonts[st.font], text = clean(font, st.name);
  if (text) { const area = { w: iw - 0.75, h: 1.12, x: 0, y: 0 }, Q = letters(font, text, [6, 6], area), q = min(Q.k, 0.0013), f = q / Q.k, ink = ['cream', 'blush'].includes(st.lining) ? std({ color: '#6a0f2c', roughness: 0.7, envMapIntensity: 0.4 }) : std({ color: '#cd9038', metalness: 1, roughness: 0.3, emissive: '#6b3d08', emissiveIntensity: 0.18 }); for (const it of Q.items) { const e = glyph(font.glyphs[it.c][1], q, 'paper'), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + it.x * f, y = p.getY(i) + it.y * f, z = p.getZ(i) * 0.7; p.setXYZ(i, x, inner - z - 0.004, y + 0.78); } e.computeVertexNormals(); make(e, ink, L); } }
  const chain = [-1, 1].map((s) => { const m = make(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), gold, g, false); m.userData.a = V(s * (iw / 2 - 0.03), H - 0.04, 0.35); m.userData.b = V(s * (iw / 2 - 0.03), 0.05, 2.35); return m; });

  /* ---------- ключ ---------- */
  const key = new THREE.Group(); key.position.set(W / 2 + 0.02, 0.86, 0); g.add(key); make(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 36).rotateZ(-PI / 2), gold, key); make(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 24).rotateZ(PI / 2).translate(0.23, 0, 0), gold, key);
  { const s = new THREE.Shape(); s.moveTo(-0.07, 0); s.bezierCurveTo(-0.07, 0.16, -0.02, 0.4, 0.17, 0.4); s.bezierCurveTo(0.36, 0.4, 0.4, 0.17, 0.24, 0.06); s.bezierCurveTo(0.2, 0.03, 0.2, -0.03, 0.24, -0.06); s.bezierCurveTo(0.4, -0.17, 0.36, -0.4, 0.17, -0.4); s.bezierCurveTo(-0.02, -0.4, -0.07, -0.16, -0.07, 0); for (const y of [0.235, -0.235]) { const h = new THREE.Path(); h.absellipse(0.165, y, 0.085, 0.1, 0, TAU); s.holes.push(h); } make(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.028, bevelSegments: 5, curveSegments: 24 }).translate(0.44, 0, -0.02), gold, key); }

  const A = V(0, 0, 0), B = V(0, 0, 0);
  g.userData = { total, song, key: V(W / 2 + 0.62, 0.86, 0),
    /** Поза: open 0…1 — крышка и подъём платформы, pos — место в мелодии (секунды), wind — угол ключа, turn — поворот фигурки. */
    pose({ open, pos, wind, turn }) {
      const e = (x) => x * x * (3 - 2 * x), up = e(max(0, min(1, (open - 0.35) / 0.65))); lid.rotation.x = -SIZE.open * e(open); stage.position.y = 0.17 + SIZE.rise * up; spin.rotation.y = turn; drum.rotation.z = (pos / total) * TAU; key.rotation.x = wind; lid.updateMatrixWorld();
      for (const m of chain) { A.copy(m.userData.a); B.copy(m.userData.b).applyMatrix4(lid.matrix); const d = B.clone().sub(A), l = d.length(); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.y = l; m.visible = open > 0.12; }
    },
    dispose() { thing.userData.dispose?.(); own.forEach((x) => x.dispose?.()); } };
  return g;
}
