// «Поле с посланием»: что растёт на поле и как это помещается в ссылку. Без DOM, проверяется в node (tools/check_pole.mjs).
// Порядок BRUSHES, TIMES, FLOWERS и цветов внутри FLOWERS менять нельзя: в старых ссылках лежат номера. Новое — в конец.
import { DECOR, PSIZES } from './decor.js?v=2';
import { TOOLS, RADII } from './land.js?v=1';
import { PLACE } from './places.js?v=1';
export const BRUSHES = {
  field: { dot: '#4f7fe0', mix: [['daisy', '#ffffff'], ['poppy', '#e8372c'], ['corn', '#4f7fe0'], ['daisy', '#ffffff']] },
  pink: { dot: '#f58db4', mix: [['rose', '#f58db4'], ['daisy', '#ffc4d8'], ['rose', '#ffb0cb'], ['poppy', '#f0689a']] },
  red: { dot: '#d81f33', mix: [['poppy', '#e02a2a'], ['rose', '#c9182f'], ['poppy', '#f0483a']] },
  white: { dot: '#ffffff', mix: [['daisy', '#ffffff'], ['tulip', '#fff6ea'], ['rose', '#fffaf0']] },
  sun: { dot: '#ffc21f', mix: [['tulip', '#ffd12e'], ['daisy', '#ffb21c'], ['poppy', '#ff8a1e']] },
  orchid: { dot: '#c93f9c', mix: [['orchid', '#d64aa8'], ['corn', '#9a5be0'], ['orchid', '#f090cf']] },
};
// Продвинутый режим: вид, оттенки, которые у него бывают на самом деле (без крашеных), и размер.
// scale — насколько крупнее обычного, room — сколько места занимает. Кисть записывается строкой «rose:2:3» (вид : оттенок : размер).
export const FLOWERS = {
  rose: { scale: 1, room: 1, colors: [['red', '#c4122c'], ['wine', '#7a1230'], ['hot', '#e0357c'], ['pink', '#f58db4'], ['blush', '#fbd0d8'], ['white', '#fffaf0'], ['cream', '#fbe6b8'], ['yellow', '#fbd03a'], ['coral', '#f9764f'], ['lilac', '#c3a0d6']] },
  tulip: { scale: 1.45, room: 1, colors: [['red', '#dc1f2c'], ['yellow', '#ffd12e'], ['white', '#fff6ea'], ['pink', '#f78fb3'], ['orange', '#ff8a2a'], ['violet', '#8a45ad'], ['dark', '#4a1c3c']] },
  peony: { scale: 1.12, room: 1.1, colors: [['pink', '#f59abb'], ['blush', '#fcd6de'], ['white', '#fffaf2'], ['hot', '#d9306f'], ['wine', '#8a1638'], ['coral', '#fb7d6a'], ['yellow', '#fbe58a']] },
  lily: { scale: 1.12, room: 1.1, colors: [['white', '#fffdf6'], ['pink', '#f27fa9'], ['orange', '#ff8324'], ['yellow', '#ffd23a'], ['wine', '#8f1a3a']] },
  gerbera: { scale: 1, room: 1, colors: [['red', '#dd2029'], ['orange', '#ff7a1c'], ['yellow', '#ffc922'], ['pink', '#fa9cba'], ['hot', '#e52f78'], ['white', '#fffaf2'], ['wine', '#861730']] },
  chrys: { scale: 1, room: 1, colors: [['white', '#fffdf5'], ['yellow', '#ffcf2b'], ['pink', '#f2a0c0'], ['lilac', '#bf86c9'], ['bronze', '#c86a26'], ['wine', '#8c1c36'], ['green', '#c4dc6a']] },
  orchid: { scale: 1, room: 1, colors: [['white', '#fffbfb'], ['blush', '#f9c9de'], ['pink', '#f090cf'], ['hot', '#d64aa8'], ['violet', '#9a3f9e'], ['yellow', '#f6dc5c'], ['green', '#cfdf86']] },
  daisy: { scale: 1, room: 1, colors: [['white', '#ffffff'], ['blush', '#ffc4d8'], ['hot', '#d63a78']] },
  poppy: { scale: 1, room: 1, colors: [['red', '#e8372c'], ['orange', '#ff8a1e'], ['yellow', '#ffd23c'], ['pink', '#f58aa8'], ['white', '#fff8f0']] },
  corn: { scale: 1, room: 1, colors: [['blue', '#4f7fe0'], ['sky', '#8fbdf2'], ['violet', '#7a4fc4'], ['pink', '#ee8fb8'], ['white', '#f8f8ff'], ['dark', '#4a1838']] },
  sunflower: { scale: 1.45, room: 1.45, colors: [['yellow', '#ffc31a'], ['lemon', '#ffe45a'], ['orange', '#f58a14'], ['bronze', '#a63d18']] },
  lavender: { scale: 1.2, room: 0.95, colors: [['violet', '#8a68d2'], ['blue', '#6470d2'], ['pink', '#dd9cc4'], ['white', '#f4f0fa']] },
  hydrangea: { scale: 1.4, room: 1.35, colors: [['blue', '#7d9ee0'], ['pink', '#ec93b6'], ['white', '#fbfaf0'], ['lilac', '#a98ad2'], ['green', '#c3d880'], ['hot', '#d6407f']] },
  iris: { scale: 1.2, room: 1, colors: [['blue', '#4c56c4'], ['violet', '#7a3fae'], ['lilac', '#b9a2e4'], ['white', '#faf8ff'], ['yellow', '#ffd23a'], ['dark', '#3a1748']] },
  anemone: { scale: 1, room: 1, colors: [['white', '#fffdfb'], ['blue', '#5257c8'], ['red', '#d8182a'], ['pink', '#f07fa8'], ['wine', '#7d1540'], ['lilac', '#b48fd8']] },
  delphinium: { scale: 1.35, room: 0.95, colors: [['blue', '#3f57cc'], ['sky', '#86aef0'], ['violet', '#7245bd'], ['pink', '#f0a0c2'], ['white', '#f8f8ff']] },
  allium: { scale: 1.2, room: 1.1, colors: [['violet', '#9a5cc6'], ['pink', '#d98ac8'], ['white', '#f6f4fb'], ['dark', '#5c2470']] },
  cosmos: { scale: 1, room: 1, colors: [['pink', '#f08cb8'], ['white', '#fffafc'], ['hot', '#cf2a74'], ['wine', '#741538'], ['yellow', '#ffc531']] },
  narcissus: { scale: 1, room: 1, colors: [['yellow', '#ffdc45'], ['white', '#fffdf2'], ['cream', '#fff0b0']] },
  echinacea: { scale: 1.1, room: 1.05, colors: [['pink', '#e07ab4'], ['hot', '#c63a86'], ['white', '#faf8ee'], ['orange', '#f4813a'], ['yellow', '#fbc63a']] },
};
export const SIZES = [0.55, 0.78, 1, 1.45, 2.1];
// Шрифты слова: порядок не менять, в ссылке лежит номер. px — кегль, gap — разрядка, fat — утолщение, чтобы тонкие штрихи не терялись, fine — цветы мельче, чтобы буквы не слипались
export const FONTS = {
  plain: { css: '700 100px Golos, sans-serif', gap: 9, lh: 116, fat: 0, pad: 10 }, round: { css: '700 100px PComfortaa, Golos, sans-serif', gap: 10, lh: 118, fat: 0, pad: 30 }, lobster: { css: '400 116px PLobster, Golos, sans-serif', gap: 10, lh: 124, fat: 0, fine: 0.88, pad: 40 },
  brush: { css: '400 98px PPacifico, Golos, sans-serif', gap: 7, lh: 140, fat: 0, fine: 0.7, pad: 50 }, hand: { css: '700 136px PCaveat, Golos, sans-serif', gap: 11, lh: 124, fat: 1, fine: 0.72, pad: 40 }, serif: { css: '400 108px Yeseva, Golos, serif', gap: 9, lh: 122, fat: 2, fine: 0.85, pad: 20 },
};
/** Как стоит слово: шрифт, размер в процентах, поворот, точка. left — точка это начало первой строки, иначе середина надписи. */
export const TEXT = { font: 'plain', size: 100, rot: 0, x: 0, z: 0, left: false }, TSIZE = [30, 220];
export const TIMES = ['dawn', 'day', 'night'];
export const LIMIT = { word: 24, from: 30, points: 420, flowers: 1300, props: 70, dabs: 760 };
const B = Object.keys(BRUSHES), F = Object.keys(FLOWERS), D = Object.keys(DECOR), Q = 10; // координаты: 0,1 м в байте, поле ±12,7 м
const cut = (s, n) => [...String(s || '').replace(/[\u0000-\u001f]/g, ' ')].slice(0, n).join('');
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * Q) + 128)), coord = (b) => (b - 128) / Q;

/** Что значит кисть: из чего мешать, во сколько раз крупнее и сколько места под цветок. */
export function brushOf(b) { if (BRUSHES[b]) return { mix: BRUSHES[b].mix, scale: 1, room: 1, size: 1 }; const [k, c, z] = b.split(':'), v = FLOWERS[k]; return { mix: [[k, v.colors[c][1]]], scale: v.scale, room: v.room, size: SIZES[z] }; }
const wr = (b) => { if (B.includes(b)) return [B.indexOf(b)]; const [k, c, z] = b.split(':'); return [128 + F.indexOf(k), +c + (+z << 4)]; };
const rd = (next) => { const n = next(); if (n < 128) return B[n]; const k = F[n - 128], q = next(); return k && FLOWERS[k].colors[q & 15] && SIZES[q >> 4] ? `${k}:${q & 15}:${q >> 4}` : null; };

/** strokes: [{ brush, points: [[x, z], …] }] */
export function encode({ word, from, brush, time, strokes, props = [], land = [], text: tx = TEXT, place = PLACE[0] }) {
  const text = (s) => { const u = new TextEncoder().encode(s); return [u.length, ...u]; };
  const out = [Math.max(0, TIMES.indexOf(time)), ...wr(brush), ...text(cut(word, LIMIT.word)), ...text(cut(from, LIMIT.from))];
  let left = LIMIT.points;
  // длина линии — один байт: длиннее 255 точек делим на части, стык повторяется, чтобы не было разрыва
  for (const s of strokes) for (let i = 0; i < s.points.length && left > 0; i += 254) { if (i && i === s.points.length - 1) break; const p = s.points.slice(i, i + Math.min(255, left)); left -= p.length; out.push(...wr(s.brush), p.length, ...p.flatMap(([x, z]) => [byte(x), byte(z)])); }
  // 64 — предметы, 65 — рельеф; номеров кистей таких нет, поэтому старые ссылки читаются как раньше
  const ps = props.slice(0, LIMIT.props); if (ps.length) { out.push(64, ps.length); for (const o of ps) out.push(D.indexOf(o.kind), byte(o.x), byte(o.z), Math.round(((((o.rot / 6.28318531) % 1) + 1) % 1) * 256) % 256, o.size | (o.brush ? 8 : 0), ...(o.brush ? wr(o.brush) : [])); }
  let dabs = LIMIT.dabs; for (const s of land) for (let i = 0; i < s.points.length && dabs > 0; i += 255) { const p = s.points.slice(i, i + Math.min(255, dabs)); dabs -= p.length; out.push(65, TOOLS.indexOf(s.tool) | (s.size << 4), p.length, ...p.flatMap(([x, z]) => [byte(x), byte(z)])); }
  // 66 — шрифт, размер, поворот и место слова
  if (word.trim() && Object.keys(TEXT).some((k) => tx[k] !== TEXT[k])) out.push(66, Object.keys(FONTS).indexOf(tx.font) | (tx.left ? 128 : 0), Math.round(tx.size / 5), Math.round(((((tx.rot / 360) % 1) + 1) % 1) * 72) % 72, byte(tx.x), byte(tx.z));
  if (PLACE.indexOf(place) > 0) out.push(67, PLACE.indexOf(place)); // 67 — место
  return b64(out);
}
export function decode(k) {
  try {
    const a = unb64(k); let i = 0; const next = () => { if (i >= a.length) throw 0; return a[i++]; };
    const time = TIMES[next()], brush = rd(next); if (!time || !brush) return null;
    const text = () => { const n = next(); if (i + n > a.length) throw 0; i += n; return new TextDecoder('utf-8', { fatal: true }).decode(a.slice(i - n, i)); };
    const word = cut(text(), LIMIT.word), from = cut(text(), LIMIT.from), strokes = [], props = [], land = []; let left = LIMIT.points, dabs = LIMIT.dabs, placed = null, place = null;
    while (i < a.length) {
      if (a[i] === 64) { i++; const n = next(); if (props.length + n > LIMIT.props) return null; for (let j = 0; j < n; j++) { const kind = D[next()], x = coord(next()), z = coord(next()), rot = (next() / 256) * 6.28318531, f = next(), size = f & 7; if (!kind || !PSIZES[size]) return null; const o = { kind, x, z, rot, size }; if (f & 8) { o.brush = rd(next); if (!o.brush) return null; } props.push(o); } continue; }
      if (a[i] === 65) { i++; const t = next(), tool = TOOLS[t & 15], size = t >> 4, n = next(); dabs -= n; if (!tool || !(size < RADII.length) || !n || dabs < 0) return null; land.push({ tool, size, points: Array.from({ length: n }, () => [coord(next()), coord(next())]) }); continue; }
      if (a[i] === 66) { i++; const f = next(), font = Object.keys(FONTS)[f & 127], size = next() * 5, rot = next() * 5, x = coord(next()), z = coord(next()); if (!font || size < TSIZE[0] || size > TSIZE[1] || rot >= 360) return null; placed = { font, size, rot, x, z, left: f > 127 }; continue; }
      if (a[i] === 67) { i++; place = PLACE[next()]; if (!place) return null; continue; }
      const b = rd(next), n = next(); if (!b || !n || n > left) return null; left -= n; strokes.push({ brush: b, points: Array.from({ length: n }, () => [coord(next()), coord(next())]) }); }
    return word.trim() || strokes.length || props.length || land.length ? { word, from, brush, time, strokes, ...(props.length && { props }), ...(land.length && { land }), ...(placed && { text: placed }), ...(place && { place }) } : null;
  } catch { return null; }
}

/** Убирает лишние точки линии (Рамер — Дуглас — Пекер), чтобы ссылка была короткой. */
export function simplify(p, eps = 0.07) {
  if (p.length < 3) return p.slice();
  const [ax, az] = p[0], [bx, bz] = p.at(-1), dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = len < 1e-6 ? Math.hypot(p[i][0] - ax, p[i][1] - az) : Math.abs((p[i][0] - ax) * dz - (p[i][1] - az) * dx) / len; if (d > far) { far = d; at = i; } }
  return far <= eps ? [p[0], p.at(-1)] : [...simplify(p.slice(0, at + 1), eps).slice(0, -1), ...simplify(p.slice(at), eps)];
}
const rnd = (a, b) => { let t = Math.imul(a * 374761393 + b * 668265263 + 1274126177, 1103515245) >>> 0; t = Math.imul(t ^ (t >>> 15), 2246822519); t ^= t >>> 13; t = Math.imul(t, 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
export function flower(brush, seed, i, x, z, size) {
  const mix = brushOf(brush).mix, r = (k) => rnd(seed * 7919 + i, k), [type, color] = mix[Math.floor(r(1) * mix.length)];
  return { type, color, x, z, size: size * (0.85 + r(2) * 0.35), rot: r(3) * 6.283, tilt: r(4), phase: r(5) * 6.283, tall: 0.34 + r(6) * 0.2 };
}
/** Цветы вдоль линии: шаг постоянный, поэтому при рисовании уже выросшие не сдвигаются. */
export function along(points, brush, seed) {
  const { scale, room, size } = brushOf(brush), m = size * room, out = [], step = 0.27 * m; let left = 0, i = 0;
  const put = (x, z) => { const a = rnd(seed * 31 + i, 11) - 0.5, b = rnd(seed * 31 + i, 12) - 0.5; out.push(flower(brush, seed, i++, x + a * 0.22 * m, z + b * 0.22 * m, 0.33 * size * scale)); };
  if (points.length) put(...points[0]);
  for (let k = 1; k < points.length; k++) { const [ax, az] = points[k - 1], [bx, bz] = points[k], L = Math.hypot(bx - ax, bz - az); let d = step - left; for (; d <= L; d += step) put(ax + ((bx - ax) * d) / L, az + ((bz - az) * d) / L); left = L - (d - step); }
  return out;
}
/** Живые цветы, вставленные в предмет: корзину, горшок, арку, куст. */
export function dress(o, born) {
  const d = DECOR[o.kind]; if (!d.slots) return []; const b = o.brush || d.brush, { scale, room } = brushOf(b), s = PSIZES[o.size], c = Math.cos(o.rot), q = Math.sin(o.rot);
  return d.slots.map(([x, y, z, size], i) => ({ ...flower(b, Math.round(o.x * 10) * 31 + Math.round(o.z * 10) + 500, i, o.x + (x * c + z * q) * s, o.z + (z * c - x * q) * s, (size * s * Math.min(1.3, scale)) / Math.min(1.15, room)), host: o, lift: (y - 0.06) * s, tall: 0.02, born }));
}
/** Перенос по словам, чтобы послание читалось и на телефоне. */
export function lines(word) {
  const out = []; for (const w of word.trim().split(/\s+/).filter(Boolean)) { const last = out.at(-1); if (last !== undefined && [...last].length + [...w].length < 8) out[out.length - 1] = `${last} ${w}`; else out.push(w); }
  return out;
}
export const HEART = Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [16 * Math.sin(t) ** 3 / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; });
