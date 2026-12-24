// Подарочные коробки: бумага с рисунком, атласная лента, бант, бирка с номером. Низ — y = 0, лицо по +Z.
import { THREE, geometry, petalMaterial, rng } from '../assets/blooms.js?v=4';
const { sin, cos, PI, min, max, sqrt, abs } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Бумага: [цвет, рисунок, цвет рисунка, лента]. */
export const WRAP = {
  wine: [['#6a0f2a', 'sprig', '#d8a657', '#e3b765'], ['#f3e6d6', 'stripe', '#e0c9b0', '#8c1533'], ['#d98a9a', 'dot', '#f6dcd8', '#6a0f2a'], ['#3f0a1e', 'plain', '#000', '#e9c9a0'], ['#c9a063', 'plain', '#000', '#6a0f2a']],
  emerald: [['#0f4a38', 'sprig', '#d8b468', '#e3c078'], ['#f1ead9', 'stripe', '#d9d2b8', '#14543f'], ['#86ab92', 'dot', '#e4efdf', '#f4ead2'], ['#0a2e24', 'plain', '#000', '#d8b468'], ['#cdaa62', 'plain', '#000', '#0f4a38']],
  winter: [['#16295e', 'snow', '#dbe6fa', '#dfe5f0'], ['#eef2f9', 'stripe', '#d3def0', '#1c3576'], ['#9db7dc', 'dot', '#f4f8ff', '#f6f8fc'], ['#a5122a', 'snow', '#f6dcd8', '#f3ead8'], ['#0c1838', 'plain', '#000', '#c9d2e2']],
  spring: [['#f3c9d3', 'sprig', '#c96a8a', '#c85a80'], ['#fbf1d0', 'stripe', '#f0dc9c', '#e6a93c'], ['#cdbbe4', 'dot', '#f3ecfb', '#7a56a8'], ['#cfe3c6', 'sprig', '#6f9a62', '#fdf7ee'], ['#fde3d0', 'plain', '#000', '#e58a6c']],
  kraft: [['#b98d5e', 'plain', '#000', '#8f1a2e'], ['#c9a077', 'sprig', '#6d4a2a', '#f3eadb'], ['#a87c4f', 'stripe', '#97693f', '#20513c'], ['#d6b48c', 'dot', '#8d623a', '#7b1f36'], ['#b98d5e', 'plain', '#000', '#e6d3b4']],
};
function paper([base, kind, ink], seed) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(seed + 5), S = 512; c.width = c.height = S; g.fillStyle = base; g.fillRect(0, 0, S, S); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.035})`; g.fillRect(R() * S, R() * S, 1 + R() * 26, 1); } g.fillStyle = g.strokeStyle = ink; g.lineCap = 'round';
  const tile = (x, y, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
  if (kind === 'stripe') for (let x = 0; x < S; x += 64) { g.fillRect(x, 0, 30, S); g.globalAlpha = 0.6; g.fillRect(x + 44, 0, 4, S); g.globalAlpha = 1; }
  if (kind === 'dot') for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 64 + (j % 2 ? 48 : 16), j * 64 + 32, 9, 0, TAU); g.fill(); }
  if (kind === 'sprig') for (const [x, y, a] of [[90, 100, 0.5], [340, 60, 2.6], [220, 240, -0.7], [440, 280, 1.2], [80, 390, 3.6], [320, 430, 0.1]]) tile(x, y, () => { g.rotate(a); g.lineWidth = 4; g.beginPath(); g.moveTo(-50, 14); g.quadraticCurveTo(0, -16, 54, -6); g.stroke(); for (let i = 0; i < 6; i++) { const t = i / 5, X = -40 + t * 84, Y = 8 - sin(t * 2.4) * 16, s = i % 2 ? 1 : -1; g.save(); g.translate(X, Y); g.rotate(s * 0.9); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, -9, 27, 0); g.quadraticCurveTo(12, 9, 0, 0); g.fill(); g.restore(); } g.translate(58, -8); for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * TAU); g.beginPath(); g.ellipse(10, 0, 9, 7, 0, 0, TAU); g.fill(); g.restore(); } });
  if (kind === 'snow') for (const [x, y, r] of [[80, 80, 34], [290, 50, 22], [430, 150, 38], [190, 210, 26], [330, 300, 34], [70, 340, 28], [460, 400, 24], [220, 440, 36]]) tile(x, y, () => { g.lineWidth = r * 0.11; for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * TAU); g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); for (const q of [0.45, 0.72]) { g.moveTo(r * q, 0); g.lineTo(r * (q + 0.2), r * 0.2); g.moveTo(r * q, 0); g.lineTo(r * (q + 0.2), -r * 0.2); } g.stroke(); g.restore(); } });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Бокс с маленькой фаской и развёрткой в единицах длины. */
function block(w, h, d, y) {
  const b = 0.028, s = new THREE.Shape(), a = w / 2 - b, e = d / 2 - b, r = 0.03; s.moveTo(-a + r, -e); s.lineTo(a - r, -e); s.quadraticCurveTo(a, -e, a, -e + r); s.lineTo(a, e - r); s.quadraticCurveTo(a, e, a - r, e); s.lineTo(-a + r, e); s.quadraticCurveTo(-a, e, -a, e - r); s.lineTo(-a, -e + r); s.quadraticCurveTo(-a, -e, -a + r, -e);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 4 }).translate(0, 0, b).rotateX(-PI / 2).translate(0, y, 0), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = abs(n.getX(i)), ay = abs(n.getY(i)), az = abs(n.getZ(i)); if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / 1.5, p.getZ(i) / 1.5); else if (ax > az) uv.setXY(i, p.getZ(i) / 1.5, p.getY(i) / 1.5); else uv.setXY(i, p.getX(i) / 1.5, p.getY(i) / 1.5); } return g;
}
/** Лента вдоль кривой: f(t) → { p, side } , w(t) — полуширина. */
function strip(f, w, n = 60, m = 6) {
  const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, { p, side } = f(t), q = w(t); for (let j = 0; j <= m; j++) { const s = (j / m) * 2 - 1, dip = (1 - s * s) * 0.012; pos.push(p.x + side.x * s * q, p.y + side.y * s * q + dip, p.z + side.z * s * q); uv.push(j / m, t); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function tag(n, ribbon, state) { // бирка: номер, а когда открыта — сердечко
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 360; g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 256, 360); g.strokeStyle = '#c99a4a'; g.lineWidth = 5; g.strokeRect(16, 16, 224, 328); g.fillStyle = '#4a0d3a'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (state === 'done') { g.save(); g.translate(128, 196); g.scale(4.4, 4.4); g.beginPath(); g.moveTo(0, 16); g.bezierCurveTo(-26, -2, -14, -20, 0, -8); g.bezierCurveTo(14, -20, 26, -2, 0, 16); g.fillStyle = '#a8125f'; g.fill(); g.restore(); } else { g.font = '190px Yeseva, Georgia, serif'; g.fillText(String(n), 128, 206); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; void ribbon; return t;
}

/** Одна коробка. look — строка из WRAP, size — [ширина, высота, глубина]. */
export function buildBox(look, size, number, state, easy) {
  const [w, h, d] = size, g = new THREE.Group(), own = [], lid = new THREE.Group(), R = rng(number * 31), lh = 0.36, bw = 0.15, tex = paper(look, number); own.push(tex);
  const soft = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,.55+.45*(1.-exp(-(outgoingLight-.55)/.5)),step(.55,outgoingLight));\n#include <opaque_fragment>'); };
  const mat = (C, o) => { const m = new C(o); m.onBeforeCompile = soft; m.customProgramCacheKey = () => 'soft'; own.push(m); return m; }, make = (geo, m, to = g) => { own.push(geo); const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; to.add(x); return x; };
  const wrap = mat(THREE.MeshPhysicalMaterial, { map: tex, roughness: 0.62, specularIntensity: 0.45, clearcoat: 0.1, clearcoatRoughness: 0.4, envMapIntensity: 0.42 }), satin = mat(THREE.MeshPhysicalMaterial, { color: look[3], roughness: 0.36, sheen: 0.4, sheenRoughness: 0.4, sheenColor: new THREE.Color(look[3]), envMapIntensity: 0.6, side: THREE.DoubleSide }), dark = mat(THREE.MeshStandardMaterial, { color: new THREE.Color(look[0]).multiplyScalar(0.35), roughness: 1, side: THREE.DoubleSide });
  // корпус: четыре стенки и дно, чтобы открытая коробка была полой
  const t = 0.05, H = h - 0.06; for (const [ww, dd, x, z] of [[w, t, 0, d / 2 - t / 2], [w, t, 0, -d / 2 + t / 2], [t, d - t * 2 + 0.02, w / 2 - t / 2, 0], [t, d - t * 2 + 0.02, -w / 2 + t / 2, 0]]) { const b = make(new THREE.BoxGeometry(ww, H, dd).translate(x, H / 2, z), wrap), p = b.geometry.attributes.position, n = b.geometry.attributes.normal, uv = b.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 1.5, p.getY(i) / 1.5); } make(new THREE.PlaneGeometry(w - 0.06, d - 0.06).rotateX(-PI / 2).translate(0, H * 0.45, 0), dark);
  for (const [a, x, z] of [[0, 0, d / 2 + 0.004], [PI, 0, -d / 2 - 0.004], [PI / 2, w / 2 + 0.004, 0], [-PI / 2, -w / 2 - 0.004, 0]]) make(new THREE.PlaneGeometry(bw * 2, H, 1, 1).rotateY(a).translate(x, H / 2, z), satin);
  // крышка
  g.add(lid); lid.position.y = h - lh + 0.02; const lw = w + 0.09, ld = d + 0.09; make(block(lw, lh, ld, 0), wrap, lid); for (const [a, x, z] of [[0, 0, ld / 2 + 0.006], [PI, 0, -ld / 2 - 0.006], [PI / 2, lw / 2 + 0.006, 0], [-PI / 2, -lw / 2 - 0.006, 0]]) make(new THREE.PlaneGeometry(bw * 2, lh).rotateY(a).translate(x, lh / 2, z), satin, lid);
  make(new THREE.PlaneGeometry(bw * 2, ld).rotateX(-PI / 2).translate(0, lh + 0.006, 0), satin, lid); make(new THREE.PlaneGeometry(lw, bw * 2).rotateX(-PI / 2).translate(0, lh + 0.009, 0), satin, lid);
  // бант: петли, узел, хвосты
  const s = min(w, d) * 0.5, loop = (a, L, up, wide) => { const dir = V(cos(a), 0, sin(a)), side = V(-sin(a), 0, cos(a)); return strip((q) => { const b = q * TAU, r = L * (0.5 - 0.5 * cos(b)), y = up * sin(b) * (0.75 + 0.25 * cos(b)) + r * 0.34; return { p: dir.clone().multiplyScalar(r).setY(max(0.012, y + 0.05)), side: side.clone().addScaledVector(V(0, 1, 0), 0.22 * sin(b)).normalize() }; }, (q) => wide * (0.42 + 0.58 * sin(q * PI) ** 0.7), easy ? 36 : 60); };
  const bow = new THREE.Group(); bow.position.y = lh + 0.012; bow.rotation.y = 0.3 + R() * 0.4; lid.add(bow); for (const [n, L, up, wd, off] of [[2, 1.0, 0.3, 0.17, 0], [2, 0.82, 0.3, 0.155, PI / 2 - 0.35], [2, 0.6, 0.27, 0.13, PI / 4]]) for (let i = 0; i < n; i++) make(loop(off + (i / n) * TAU, L * s, up * s * 1.15, wd), satin, bow);
  for (const a of [0.75, 0.75 + PI * 0.86]) make(strip((q) => { const r = q * s * 1.15; return { p: V(cos(a + q * 0.25) * r, 0.05 + 0.1 * sin(q * 9) * (1 - q) * q * 2.4 + 0.02, sin(a + q * 0.25) * r), side: V(-sin(a), 0.12 * sin(q * 7), cos(a)) }; }, (q) => 0.12 * (0.6 + 0.4 * q), 40), satin, bow);
  make(new THREE.SphereGeometry(0.1, 24, 18).scale(1.15, 0.8, 1.15).translate(0, 0.085, 0), satin, bow);
  // бирка на передней стенке
  const tx = tag(number, look[3], state), tm = mat(THREE.MeshStandardMaterial, { map: tx, roughness: 0.8, side: THREE.DoubleSide }); own.push(tx); const tg = make(new THREE.BoxGeometry(0.4, 0.56, 0.012), tm); tg.position.set(-w * 0.3, h * 0.5 - 0.06, d / 2 + 0.05); tg.rotation.set(-0.05, 0, 0.09);
  make(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-w * 0.3 - 0.02, h * 0.5 + 0.2, d / 2 + 0.05), V(-w * 0.18, h * 0.5 + 0.3, d / 2 + 0.03), V(-0.02, h * 0.5 + 0.28, d / 2 + 0.012)]), 20, 0.007, 6), satin);
  // цветы внутри видны, когда крышка снята
  const bed = new THREE.Group(); g.add(bed); const kinds = [['rose', 'pink'], ['peony', 'blush'], ['ranunculus', 'pink'], ['rose', 'red'], ['sprayrose', 'cream']], nx = 3, nz = 3; for (let i = 0; i < nx * nz; i++) { const [k, c] = kinds[(i * 2 + number) % kinds.length], m = new THREE.Mesh(geometry(k, c, i % 3, true), petalMaterial), q = min(w, d) * 0.3; m.position.set((i % nx - 1) * w * 0.27 + (R() - 0.5) * 0.06, h * 0.72 + R() * 0.08, (Math.floor(i / nx) - 1) * d * 0.27 + (R() - 0.5) * 0.06); m.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7); m.scale.setScalar(q * (0.85 + R() * 0.3)); m.castShadow = m.receiveShadow = true; bed.add(m); }
  void sqrt; g.userData = { h, w, d, lid, bed, dispose: () => own.forEach((x) => x.dispose?.()),
    /** 0 — закрыта, 1 — крышка снята и стоит рядом, прислонившись к стенке. */
    pose(o, side) { const e = (x) => x * x * (3 - 2 * x), up = e(min(1, o / 0.45)), over = e(max(0, min(1, (o - 0.3) / 0.7))); bed.visible = o > 0.01; const y0 = h - lh + 0.02; lid.position.set(side * over * (w * 0.5 + 0.34), y0 + up * 0.95 * (1 - over) + over * (0.16 + lw * 0.42 - y0), over * 0.12); lid.rotation.set(0, 0, -side * over * 1.2); } };
  return g;
}
