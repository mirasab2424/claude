// Торт: ярусы, крем, глазурь, лепка, ягоды, живые цветы, свечи и имя. Верх подставки — y = 0, лицо по +Z.
import { THREE, geometry, petalMaterial, greenMaterial, rng } from '../assets/blooms.js?v=4';
import { clean, letters } from '../panno/layout.js?v=3';
import { glyph } from '../panno/craft.js?v=5';
const TAU = Math.PI * 2, GOLD = Math.PI * (3 - Math.sqrt(5)), { sin, cos, sqrt, PI, min, max, abs } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Крем: основа, глазурь, цвет имени, бисквит, свечи. */
export const CREAM = {
  ivory: { base: '#fbeacb', glaze: '#3a1c10', ink: '#7a1838', sponge: '#cf9a58', wax: ['#fdf6e8', '#e2b866'], deep: '#dd8f78' },
  blush: { base: '#f3cdd0', glaze: '#8e1f41', ink: '#8a1c42', sponge: '#cf9a58', wax: ['#fff6f4', '#e58ba0'], deep: '#bf4a6e' },
  lilac: { base: '#d6c8ea', glaze: '#f7f1fb', ink: '#4f2f7c', sponge: '#cf9a58', wax: ['#fbf7ff', '#9a7cc8'], deep: '#7f59b4' },
  mint: { base: '#c6dcc8', glaze: '#3a1c10', ink: '#23513a', sponge: '#cf9a58', wax: ['#fbfff8', '#7fb08c'], deep: '#4f8f70' },
  sky: { base: '#c5d6ea', glaze: '#f5f8fc', ink: '#24427a', sponge: '#cf9a58', wax: ['#f9fcff', '#7f9fce'], deep: '#4d77b3' },
  cocoa: { base: '#4a2818', glaze: '#dba869', ink: '#f7dfb4', sponge: '#4a2616', wax: ['#fdf0d8', '#d9a648'], deep: '#c08a52' },
};
const HUE = {
  blush: { rose: 'pink', peony: 'blush', ranunculus: 'pink', sprayrose: 'pink', orchid: 'blush', eustoma: 'pink' }, red: { rose: 'red', peony: 'crimson', ranunculus: 'burgundy', sprayrose: 'red', orchid: 'magenta', eustoma: 'pink' },
  white: { rose: 'white', peony: 'white', ranunculus: 'white', sprayrose: 'cream', orchid: 'white', eustoma: 'white' }, lilac: { rose: 'mauve', peony: 'pink', ranunculus: 'white', sprayrose: 'cream', orchid: 'magenta', eustoma: 'violet' }, sunny: { rose: 'yellow', peony: 'coral', ranunculus: 'peach', sprayrose: 'peach', orchid: 'lemon', eustoma: 'white' },
};
const SIZE = { one: [[2.05, 1.95]], two: [[2.15, 1.7], [1.38, 1.3]], three: [[2.35, 1.6], [1.66, 1.2], [1.04, 1.05]] };

let marks; /** Следы лопатки на креме. */
function strokes() {
  if (marks) return marks; const c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(9); c.width = 1024; c.height = 512; g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 1500; i++) { const x = R() * 1024, y = R() * 512, l = 60 + R() * 260, k = R() < 0.5; g.strokeStyle = `rgba(${k ? '255,255,255' : '0,0,0'},${0.015 + R() * 0.05})`; g.lineWidth = 1 + R() * 9; for (const d of [-1024, 0, 1024]) { g.beginPath(); g.moveTo(x + d, y); g.quadraticCurveTo(x + d + l / 2, y + (R() - 0.5) * 8, x + d + l, y + (R() - 0.5) * 5); g.stroke(); } }
  marks = new THREE.CanvasTexture(c); marks.wrapS = marks.wrapT = THREE.RepeatWrapping; marks.anisotropy = 4; return marks;
}
const grid = (nu, nv, f, color) => { const p = [], c = [], q = [], uv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = f(i / nu, j / nv); p.push(r[0], r[1], r[2]); uv.push(i / nu, j / nv); if (color) c.push(...color(i / nu, j / nv, r)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; q.push(a, d, a + 1, a + 1, d, d + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(q); g.computeVertexNormals(); return g; };
/** Шов у тел вращения: нормали первого и последнего столбца одинаковые. */
const sew = (g, nu, nv) => { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = sqrt(x * x + y * y + z * z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g; };

/** Мягкий предел яркости: белый крем на свету не превращается в плоское пятно. */
const soft = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,.55+.45*(1.-exp(-(outgoingLight-.55)/.5)),step(.55,outgoingLight));\n#include <opaque_fragment>'); };

/** easy — упрощённые цветы для телефона. */
export function buildCake(st, fonts, easy = false) {
  const g = new THREE.Group(), own = [], P = CREAM[st.cream], H = HUE[st.tone], R = rng(41), T = SIZE[st.tiers], col = (h) => new THREE.Color(h);
  const std = (o, C = THREE.MeshStandardMaterial) => { const m = new C({ roughness: 0.6, envMapIntensity: 0.75, ...o }); m.onBeforeCompile = soft; m.customProgramCacheKey = () => 'soft'; own.push(m); return m; }, phys = (o) => std(o, THREE.MeshPhysicalMaterial);
  const mesh = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; to.add(m); return m; }, make = (geo, mat, to) => { own.push(geo); return mesh(geo, mat, to); };
  const many = (geo, mat, list, tint) => { own.push(geo); const im = new THREE.InstancedMesh(geo, mat, list.length); own.push(im); list.forEach((o, i) => { im.setMatrixAt(i, o); if (tint) im.setColorAt(i, tint(i)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  const O = new THREE.Object3D(), put = (p, face, s, turn = 0) => { O.position.copy(p); O.quaternion.setFromUnitVectors(UP, face.clone().normalize()); O.rotateY(turn); if (s.isVector3) O.scale.copy(s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix.clone(); };
  const at = (a, r, y) => V(sin(a) * r, y, cos(a) * r), out = (a, up = 0) => V(sin(a), up, cos(a));
  const warm = { emissive: st.cream === 'cocoa' ? '#1c0a04' : P.base, emissiveIntensity: st.cream === 'cocoa' ? 0.25 : 0.07 };
  const cream = std({ color: P.base, roughness: 0.52, bumpMap: strokes(), bumpScale: 1.1, ...warm }), piping = std({ color: P.base, roughness: 0.46, ...warm }), gold = std({ color: '#dba84a', metalness: 1, roughness: 0.24, envMapIntensity: 1.15 }), glaze = phys({ color: P.glaze, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide, envMapIntensity: 0.9 });

  /* ---------- подставка ---------- */
  const foot = T[0][0] + 0.38, china = phys({ color: '#fbf7f2', roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  make(new THREE.LatheGeometry([[1.15, -1.2], [1.12, -1.15], [0.62, -1.03], [0.3, -0.86], [0.22, -0.66], [0.27, -0.5], [0.22, -0.4], [0.34, -0.24], [0.9, -0.15], [foot - 0.16, -0.12], [foot, -0.02], [foot + 0.02, 0.03], [foot - 0.03, 0.045], [foot - 0.14, 0], [0.001, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 144), china);
  make(new THREE.TorusGeometry(foot + 0.012, 0.018, 8, 160).rotateX(PI / 2).translate(0, 0.035, 0), gold); make(new THREE.TorusGeometry(0.265, 0.02, 8, 64).rotateX(PI / 2).translate(0, -0.5, 0), gold);

  /* ---------- ярусы ---------- */
  let y0 = 0; const tiers = T.map(([r, h]) => { const t = { r, h, y: y0, top: y0 + h }; y0 += h; return t; }), roof = tiers.at(-1);
  const spongeMap = () => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 2048; c.height = 256; const base = col(P.sponge); q.fillStyle = P.sponge; q.fillRect(0, 0, 2048, 256);
    for (let i = 0; i < 15000; i++) { const d = R() < 0.35 ? 0.45 + R() * 0.3 : 0.85 + R() * 0.45; q.fillStyle = `#${base.clone().multiplyScalar(d).getHexString()}`; q.globalAlpha = 0.35 + R() * 0.4; q.beginPath(); q.ellipse(R() * 2048, R() * 256, 0.8 + R() * 2.6, 0.7 + R() * 2, R() * 3, 0, TAU); q.fill(); }
    q.globalAlpha = 1; const white = st.cream === 'cocoa' ? '#e9cda2' : P.base; for (const y of [86, 170]) { q.fillStyle = white; q.beginPath(); q.moveTo(0, y - 9); for (let x = 0; x <= 2048; x += 16) q.lineTo(x, y - 9 + (x % 2048 ? R() * 5 : 0)); for (let x = 2048; x >= 0; x -= 16) q.lineTo(x, y + 9 - (x % 2048 ? R() * 5 : 0)); q.fill(); }
    q.fillStyle = white; for (let i = 0; i < 150; i++) { const x = R() * 2048, y = R() * 256, w = 26 + R() * 90, hh = 8 + R() * 26, al = 0.05 + R() * 0.1; for (const d of [-2048, 0, 2048]) for (let j = 0; j < 7; j++) { q.globalAlpha = al; q.beginPath(); q.ellipse(x + d + sin(j * 2.3 + i) * w * 0.5, y + cos(j * 1.7 + i) * hh * 0.5, w * (0.4 + 0.08 * j), hh * (0.35 + 0.07 * j), 0, 0, TAU); q.fill(); } } q.globalAlpha = 0.9; q.fillRect(0, 0, 2048, 10); q.fillRect(0, 248, 2048, 8);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; own.push(t); return t; };
  const crumb = st.finish === 'naked' && spongeMap(), naked = crumb && std({ map: crumb, roughness: 0.9, bumpMap: crumb, bumpScale: 2.4 }), lid = st.finish === 'naked' ? std({ color: st.cream === 'cocoa' ? '#e9cda2' : P.base, roughness: 0.52, bumpMap: strokes(), bumpScale: 1.4 }) : cream;
  const full = T.reduce((s, x) => s + x[1], 0), pale = col(P.base), deep = col(P.deep), shade = st.finish === 'ombre' && std({ vertexColors: true, roughness: 0.55, bumpMap: strokes(), bumpScale: 3 });
  /** Омбре: цвет сгущается книзу, граница неровная, как от лопатки. */
  const melt = (y) => (u, v, p) => { const a = u * TAU, t = clamp(1 - (p[1] + 0.09 * sin(a * 5 + p[1] * 3) + 0.05 * sin(a * 17) + 0.04 * sin(p[1] * 21 + a * 2)) / (full * 0.92)), c = pale.clone().lerp(deep, t ** 1.05); return [c.r, c.g, c.b]; };
  const wob = (a, y) => 0.008 * sin(a * 3 + y * 2) + 0.006 * sin(a * 7 - y * 3.1) + 0.004 * sin(a * 13 + y * 5);
  for (const { r, h, y, top } of tiers) {
    const nv = st.finish === 'ribs' ? 150 : shade ? 60 : 26, nu = 160, b = 0.075, comb = (v) => (st.finish === 'ribs' ? 0.026 * (sqrt(abs(sin(v * h * 15.5))) - 0.7) : 0);
    make(sew(grid(nu, nv, (u, v) => { const a = PI - u * TAU, yy = v * (h - b), k = r + wob(a, yy) + comb(v) * smooth(0, 0.04, v) * smooth(1, 0.96, v); return [sin(a) * k, y + yy, cos(a) * k]; }, shade && melt(y)), nu, nv), shade || naked || cream);
    make(sew(grid(nu, 16, (u, v) => { const a = PI - u * TAU, e = min(1, v * 2) * PI / 2, k = v < 0.5 ? r - b + cos(e) * b + wob(a, h - b) * (1 - v * 2) : (r - b) * (1 - (v * 2 - 1)); return [sin(a) * k, top - b + sin(e) * b + (v >= 0.5 ? 0.006 * sin(k * 9 + a) : 0), cos(a) * k]; }, shade && melt(top)), nu, 16), shade || lid);
  }

  /* ---------- отделка ---------- */
  const pearl = (r, y, s, mat) => { const n = Math.round((TAU * r) / (s * 2.02)); many(new THREE.SphereGeometry(s, 12, 8), mat, Array.from({ length: n }, (_, i) => put(at((i / n) * TAU, r, y), UP, 1))); };
  /** Кремовая ракушка: рифлёная капля, лежит вдоль борта. */
  const shell = () => grid(easy ? 14 : 22, easy ? 8 : 12, (u, v) => { const a = u * TAU, w = sin(PI * v ** 0.62) ** 0.8 * (1 - v * 0.45) * (1 + 0.15 * cos(a * 7)); return [cos(a) * w * 0.52, v * 1.7 - 0.5, sin(a) * w * 0.52]; }), star = () => grid(easy ? 30 : 48, easy ? 9 : 14, (u, v) => { const a = u * TAU, w = (1 - v) ** 0.75 * (1 + 0.2 * cos(a * 6 + v * 5)) * smooth(-0.12, 0.1, v); return [cos(a) * w * 0.6, v * 0.95, sin(a) * w * 0.6]; });
  const along = (pts, s) => { const L = []; for (let i = 0; i < pts.length - 1; i++) L.push(put(pts[i], pts[i + 1].clone().sub(pts[i]), s)); return L; }, ring = (r, y, step) => { const n = Math.round((TAU * r) / step); return Array.from({ length: n + 1 }, (_, i) => at((i / n) * TAU, r, y)); };
  if (st.finish === 'smooth' || shade) for (const t of tiers) pearl(t.r + 0.03, t.y + 0.055, 0.052, gold);
  if (st.finish === 'ribs' || st.finish === 'naked') for (const t of tiers) many(shell(), st.finish === 'naked' ? lid : piping, along(ring(t.r + 0.03, t.y + 0.07, 0.17), 0.14));
  if (st.finish === 'drip') for (const t of tiers) {
    const n = Math.round(t.r * 11), F = Array.from({ length: n }, (_, i) => ({ a: ((i + 0.5 + (R() - 0.5) * 0.5) / n) * TAU, L: (0.13 + R() ** 1.3 * 0.22) * t.h, w: (0.075 + R() * 0.045) / t.r })), nu = easy ? 560 : 900, nv = 26, th = 0.045;
    const len = (a) => { let L = 0.075 + 0.02 * sin(a * 9); for (const f of F) { let d = abs(a - f.a); d = min(d, TAU - d); if (d < f.w * 2.2) L = max(L, f.L * (d < f.w ? sqrt(1 - (d / f.w) ** 2) ** 0.35 : 0), 0.075 + (f.L * 0.35) * (1 - smooth(f.w * 0.9, f.w * 2.2, d))); } return L; }, tip = (a) => { let k = 0; for (const f of F) { let d = abs(a - f.a); d = min(d, TAU - d); if (d < f.w) k = max(k, sqrt(1 - (d / f.w) ** 2)); } return k; };
    make(sew(grid(nu, nv, (u, v) => { const a = u * TAU, A = PI - a, L = len(a), k = tip(a), b = 0.075; if (v < 0.25) return [sin(A) * (t.r - b) * v * 4, t.top + th * 0.55, cos(A) * (t.r - b) * v * 4]; if (v < 0.45) { const e = ((v - 0.25) / 0.2) * PI / 2, q = b + th * 0.6; return [sin(A) * (t.r - b + sin(e) * q), t.top - b + cos(e) * q, cos(A) * (t.r - b + sin(e) * q)]; } const s = (v - 0.45) / 0.55, bulge = th * (0.5 + 0.5 * k * smooth(0.4, 0.9, s)) * sqrt(max(0, 1 - s ** 6)) - 0.02 * (s > 0.99), rr = t.r + bulge; return [sin(A) * rr, t.top - b - s * L, cos(A) * rr]; }), nu, nv), glaze); pearl(t.r + 0.02, t.y + 0.05, 0.05, piping); }
  if (st.finish === 'vintage') for (const t of tiers) {
    many(shell(), piping, along(ring(t.r + 0.04, t.y + 0.09, 0.2), 0.17)); many(shell(), piping, along(ring(t.r - 0.04, t.top + 0.02, 0.17), 0.14)); const n = Math.round(t.r * 4.2), sw = [], st2 = [], drop = t.h * 0.19;
    for (let i = 0; i < n; i++) { const a0 = ((i - 0.5) / n) * TAU, a1 = ((i + 0.5) / n) * TAU; for (const [d, k] of [[drop, 0.1], [drop * 0.62, 0.075]]) { const m = Math.round(((a1 - a0) * t.r) / (k * 1.05)), pts = Array.from({ length: m + 1 }, (_, j) => { const u = j / m; return at(mix(a0, a1, u), t.r + 0.025, t.top - 0.17 - d * 4 * u * (1 - u)); }); sw.push(...along(pts, k)); } st2.push(put(at(a0, t.r, t.top - 0.16), out(a0), 0.15, i)); } many(shell(), piping, sw); many(star(), piping, st2); many(new THREE.SphereGeometry(0.028, 12, 10), gold, st2.map((_, i) => put(at(((i - 0.5) / n) * TAU, t.r + 0.145, t.top - 0.16), UP, 1))); }

  /* ---------- имя кремом по нижнему ярусу ---------- */
  const font = fonts[st.font], text = clean(font, st.name), t0 = tiers[0];
  if (text) {
    const low = { ombre: 0.13, smooth: 0.13, drip: 0.12, ribs: 0.18, vintage: 0.22, naked: 0.18 }[st.finish], high = { ombre: 0.92, smooth: 0.92, drip: 0.62, ribs: 0.9, vintage: 0.62, naked: 0.9 }[st.finish], area = { w: t0.r * 2.05, h: t0.h * (high - low) * 0.86, x: 0, y: 0 }, L = letters(font, text, [6, 6], area), k = min(L.k, 0.0012), q = k / L.k, cy = t0.y + t0.h * (low + high) / 2;
    const ink = st.cream === 'cocoa' && !shade ? std({ color: '#e8bd6a', metalness: 1, roughness: 0.3 }) : phys({ color: shade && st.cream !== 'ivory' ? '#fff8f0' : P.ink, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2 }), R0 = t0.r + (st.finish === 'ribs' ? 0.012 : 0.004);
    for (const it of L.items) { const e = glyph(font.glyphs[it.c][1], k, 'paper'), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + it.x * q, a = x / R0, r = R0 + 0.02 + p.getZ(i) * 0.62; p.setXYZ(i, sin(a) * r, p.getY(i) + it.y * q + cy, cos(a) * r); } e.computeVertexNormals(); make(e, ink); }
  }

  /* ---------- свечи ---------- */
  const flames = [], twist = () => sew(grid(24, 60, (u, v) => { const a = u * TAU, w = 0.036 * (1 + 0.13 * cos(a * 3 - v * 26)) * (v > 0.985 ? 0.75 : 1); return [cos(a) * w, v, sin(a) * w]; }), 24, 60), wick = [], digits = String(st.age || ''), wax = (c, o) => phys({ color: c, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25, ...o });
  let wide = 0; if (digits) {
    const f = fonts.serif, k = digits.length > 2 ? 0.00115 : 0.00145, D = [...digits].map((c) => f.glyphs[c]), gap = 70, W = (D.reduce((s, d) => s + d[0], 0) + gap * (D.length - 1)) * k, m = wax(P.wax[1]), edge = std({ color: '#e6bb62', metalness: 1, roughness: 0.25 }); let x = -W / 2; wide = W;
    D.forEach((d) => { const e = glyph(d[1], k, 'lush'); e.computeBoundingBox(); const b = e.boundingBox, z0 = roof.r * 0.34 - 0.05, y1 = roof.top + 0.12 - b.min.y; e.translate(x, y1, z0); own.push(e); mesh(e, [m, edge]); let tx = 0, n = 0; const p = e.attributes.position, hi = b.max.y; for (let i = 0; i < p.count; i++) if (p.getY(i) > hi - 0.012) { tx += p.getX(i); n++; } tx /= n || 1; const zc = z0 + (b.min.z + b.max.z) / 2; for (const s of [0.3, 0.7]) make(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8).translate(x + d[0] * k * s, roof.top + 0.02, zc), edge); wick.push([V(tx, hi, zc), 1.15]); x += (d[0] + gap) * k; });
  }
  const n = +st.candles.slice(1), spots = []; if (digits) for (let i = 0; i < n; i++) { const a = PI + ((i + 0.5) / n - 0.5) * PI * 1.25; spots.push([sin(a) * roof.r * 0.5, cos(a) * roof.r * 0.42 - 0.02]); } else if (n <= 7) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (n % 2 ? 0 : PI / n), r = n < 4 ? 0.3 : 0.46; spots.push([sin(a) * roof.r * r, cos(a) * roof.r * r]); } else for (let i = 0; i < n; i++) { const inner = n > 9 ? 4 : 2, k = i < inner, m = k ? inner : n - inner, a = ((k ? i : i - inner) / m) * TAU + (k ? 0.8 : 0); spots.push([sin(a) * roof.r * (k ? 0.18 : 0.52), cos(a) * roof.r * (k ? 0.18 : 0.52)]); }
  const tall = digits ? 0.95 : 0.82, two = [[], []]; spots.forEach(([x, z], i) => { const h = tall * (0.94 + R() * 0.12), p = V(x, roof.top - 0.04, z); two[i % 2].push(put(p, V((R() - 0.5) * 0.05, 1, (R() - 0.5) * 0.05), V(1, h, 1), R() * 6)); wick.push([V(x, p.y + h, z), 1]); }); two.forEach((l, i) => l.length && many(twist(), wax(P.wax[i]), l));
  many(new THREE.CylinderGeometry(0.0075, 0.009, 0.1, 6).translate(0, 0.04, 0), std({ color: '#2a1a14', roughness: 1 }), wick.map(([p]) => put(p, UP, 1))); for (const [p, s] of wick) flames.push({ p: V(p.x, p.y + 0.055, p.z), s });

  /* ---------- цветы и ягоды ---------- */
  let bn = 0; const head = (type, p, face, s, turn = R() * 6, light = false) => { const m = mesh(geometry(type, H[type], bn++ % 3, light || easy), petalMaterial); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, face.clone().normalize()); m.rotateY(turn); m.scale.setScalar(s); return m; };
  const sprig = (type, p, face, s, turn = 0) => { const m = mesh(geometry(type, '', bn++ % 2, true), greenMaterial); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, face.clone().normalize()); m.rotateY(turn); m.scale.setScalar(s); };
  const B = berries(st, { std, phys, own });
  /** Дуга из цветов по борту: from…to, y — высота, up — насколько смотрят вверх. */
  const garland = (r, y, from, to, big, up, seq) => { let a = from, i = 0; while (a < to) { const e = sin(((a - from) / (to - from)) * PI) * 0.45 + 0.6, [type, k] = seq[i % seq.length], s = big * k * e, w = s * 0.56; a += w / r; if (a + w / r * 0.4 > to && i) break; const p = at(a, r + (i % 2 ? 0.05 : -0.03), y + (i % 2 ? 0.05 : 0.0)), c = cos(a), look = out(a, up + R() * 0.25); if (c < 0.25) look.set(sin(a) * 0.75, up + 0.15 + R() * 0.2, mix(0.75, c, smooth(-0.6, 0.25, c))); if (B[type]) B[type](p.setY(y + s * 0.2), out(a, up), s * 0.62, put, R); else head(type, p, look, s, R() * 6, s < 0.42); if (!B[type] && i % 2 === 0 && e > 0.75) { const f = i % 4 ? 'sprayrose' : 'ranunculus', k2 = big * 0.42, a2 = a + w / r * 0.95; head(f, at(a2, r + (up < 0.3 ? 0 : 0.2) + 0.02, y + (up < 0.3 ? -0.28 : 0.02)), out(a2, up * 0.6 + 0.1), k2, R() * 6, true); } if (i % 2 === 0) sprig('eucalyptus', at(a, r - 0.02, y + 0.02), V(sin(a + 0.8) , 0.35 + R() * 0.5, cos(a + 0.8)), 0.42 * e + 0.08, R() * 6); if (i % 3 === 1) sprig(st.decor === 'berries' ? 'ruscus' : 'gypsophila', at(a, r - 0.08, y + 0.08), out(a - 0.3, 0.9), 0.36 * e + 0.08, R() * 6); a += (w * 0.95) / r; i++; } };
  const SEQ = st.decor === 'orchids' ? [['orchid', 0.86], ['ranunculus', 0.7], ['orchid', 0.95], ['eustoma', 0.7]] : st.decor === 'berries' ? [['straw', 0.9], ['blue', 0.62], ['rose', 0.72], ['rasp', 0.66], ['blue', 0.6], ['straw', 0.8], ['rasp', 0.7]] : [['peony', 0.92], ['ranunculus', 0.78], ['rose', 0.96], ['sprayrose', 0.6], ['ranunculus', 0.7], ['rose', 0.85]];
  garland(roof.r - 0.24, roof.top + 0.05, PI * 0.62, PI * 1.62, st.tiers === 'one' ? 0.92 : 0.78, 0.75, SEQ);
  if (tiers.length > 1) { const [a, b] = tiers; garland(b.r + 0.24, a.top + 0.05, 0.2, 1.85, 0.78, 0.55, [...SEQ.slice(1), SEQ[0]]); garland(a.r + 0.05, a.top - 0.2, 0.98, 1.66, 0.66, 0.12, SEQ.slice(2)); }
  if (tiers.length > 2) garland(tiers[2].r + 0.22, tiers[1].top + 0.05, -1.95, -0.5, 0.68, 0.55, SEQ);
  garland(t0.r + 0.2, 0.08, -1.8, -0.92, 0.7, 0.5, SEQ.slice(1)); if (tiers.length === 1) garland(t0.r + 0.2, 0.08, 0.94, 1.7, 0.66, 0.5, SEQ);
  B.done(many);

  g.userData = { flames, top: max(...flames.map((f) => f.p.y)) + 0.42, bottom: -1.22, radius: foot + 0.05, levels: tiers.map((t) => [t.top, t.r]), glow: V(0, roof.top + 1.15, 0.1), dispose: () => own.forEach((x) => x.dispose?.()) };
  return g;
}

/** Ягоды копятся списками и рисуются разом: клубника, голубика, малина. */
function berries(st, { std, phys, own }) {
  if (st.decor !== 'berries') return { done() {} }; const L = { straw: [], blue: [], rasp: [] }, red = new THREE.Color('#b3081a'), deep = new THREE.Color('#7d0212'), pale = new THREE.Color('#e8b27a'), seed = new THREE.Color('#f0cf6a');
  const straw = () => sew(grid(84, 64, (u, v) => { const a = u * TAU, w = sin(PI * clamp(v, 0.004, 0.996)) ** 0.62 * mix(0.3, 0.62, v ** 0.8), row = v * 13, s = a / TAU * 14 + (Math.floor(row) % 2) * 0.5, d = Math.hypot((s - Math.floor(s) - 0.5) * 1.1, row - Math.floor(row) - 0.5), k = 1 - 0.05 * smooth(0.42, 0.16, d) * smooth(0.02, 0.12, v) * smooth(0.98, 0.88, v); return [sin(a) * w * k, 1.25 * (1 - v) - 0.35, cos(a) * w * k]; }, (u, v) => { const row = v * 13, s = u * 14 + (Math.floor(row) % 2) * 0.5, d = Math.hypot((s - Math.floor(s) - 0.5) * 1.7, row - Math.floor(row) - 0.5), c = red.clone().lerp(deep, smooth(0.9, 0.1, v) * 0.5).lerp(pale, smooth(0.94, 1, v) * 0.7).lerp(seed, d < 0.2 && v > 0.06 && v < 0.92 ? 0.85 : 0); return [c.r, c.g, c.b]; }), 84, 64);
  const rasp = () => { const p = [], idx = [], nn = [], s = new THREE.IcosahedronGeometry(1, 1); const q = s.attributes.position, N = 62; for (let i = 0; i < N; i++) { const v = (i + 0.5) / N, y = 1 - 1.75 * v, w = sqrt(max(0, 1 - y * y)), a = i * GOLD, c = [cos(a) * w * 0.5, y * 0.58 + 0.15, sin(a) * w * 0.5]; for (let j = 0; j < q.count; j++) { p.push(c[0] + q.getX(j) * 0.125, c[1] + q.getY(j) * 0.125, c[2] + q.getZ(j) * 0.125); nn.push(q.getX(j), q.getY(j), q.getZ(j)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); s.dispose(); return g; };
  const blue = () => { const a = new THREE.Color('#2b3566'), b = new THREE.Color('#10142e'); return sew(grid(40, 30, (u, v) => { const t = u * TAU, e = v * PI, crown = smooth(0.17, 0.12, v), y = cos(e) * 0.88 - crown * 0.16 + (v > 0.1 && v < 0.17 ? 0.07 * max(0, cos(t * 5)) : 0); return [sin(e) * sin(t), y, sin(e) * cos(t)]; }, (u, v) => { const c = a.clone().lerp(b, smooth(0.2, 0.1, v) * 0.9 + 0.12 * sin(u * 25 + v * 9)); return [c.r, c.g, c.b]; }), 40, 30); };
  const leaf = () => { const p = [], idx = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, n = p.length / 3; for (const [r, y, w] of [[0.05, 0.02, 0.05], [0.3, 0.07, 0.11], [0.6, 0.02, 0.005]]) for (const s of [-1, 1]) p.push(cos(a) * r - sin(a) * s * w, y + 0.89 - 0.35 + 0.35, sin(a) * r + cos(a) * s * w); idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4, n + 3, n + 5, n + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return {
    straw(p, face, s, put, R) { const f = face.clone(); f.y = 0.15; f.x += (R() - 0.5) * 0.7; L.straw.push(put(p.clone().add(V(0, s * 0.18, 0)), f.multiplyScalar(-1).setY(0.35 + R() * 0.7), s, R() * 6)); },
    blue(p, face, s, put, R) { for (const [x, y, z] of [[0, 0, 0], [0.55, -0.06, 0.2], [-0.35, -0.04, 0.5], [0.15, 0.52, 0.2], [-0.5, 0.02, -0.25]]) { const k = s * 0.46 * (0.85 + R() * 0.3); L.blue.push(put(p.clone().add(V(x, y, z).multiplyScalar(s * 1.45)), V(face.x + R() - 0.5, face.y + 0.4 + R() * 0.5, face.z + R() - 0.5), k, R() * 6)); } },
    rasp(p, face, s, put, R) { for (const [x, z] of [[0, 0], [0.75, 0.35], [-0.3, 0.75]]) L.rasp.push(put(p.clone().add(V(x, 0, z).multiplyScalar(s)), V(face.x + R() - 0.5, 0.5 + R(), face.z + R() - 0.5), s * 0.85, R() * 6)); },
    done(many) { const juicy = phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 }), m = phys({ color: '#b40f38', roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.2, emissive: '#3a0010', emissiveIntensity: 0.5 }), dusty = std({ vertexColors: true, roughness: 0.55 }), green = std({ color: '#3f7a2c', roughness: 0.55, side: THREE.DoubleSide }); if (L.straw.length) { many(straw(), juicy, L.straw); many(leaf(), green, L.straw); } if (L.blue.length) many(blue(), dusty, L.blue); if (L.rasp.length) many(rasp(), m, L.rasp); },
  };
}
