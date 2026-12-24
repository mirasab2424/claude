// «Поле с посланием»: что растёт на поле и как это помещается в ссылку. Без DOM, проверяется в node (tools/check_pole.mjs).
// Порядок BRUSHES и TIMES менять нельзя: в старых ссылках лежат номера. Новое — в конец.
export const BRUSHES = {
  field: { dot: '#4f7fe0', mix: [['daisy', '#ffffff'], ['poppy', '#e8372c'], ['corn', '#4f7fe0'], ['daisy', '#ffffff']] },
  pink: { dot: '#f58db4', mix: [['rose', '#f58db4'], ['daisy', '#ffc4d8'], ['rose', '#ffb0cb'], ['poppy', '#f0689a']] },
  red: { dot: '#d81f33', mix: [['poppy', '#e02a2a'], ['rose', '#c9182f'], ['poppy', '#f0483a']] },
  white: { dot: '#ffffff', mix: [['daisy', '#ffffff'], ['tulip', '#fff6ea'], ['rose', '#fffaf0']] },
  sun: { dot: '#ffc21f', mix: [['tulip', '#ffd12e'], ['daisy', '#ffb21c'], ['poppy', '#ff8a1e']] },
  orchid: { dot: '#c93f9c', mix: [['orchid', '#d64aa8'], ['corn', '#9a5be0'], ['orchid', '#f090cf']] },
};
export const TIMES = ['dawn', 'day', 'night'];
export const LIMIT = { word: 24, from: 30, points: 420, flowers: 1300 };
const B = Object.keys(BRUSHES), Q = 10; // координаты: 0,1 м в байте, поле ±12,7 м
const cut = (s, n) => [...String(s || '').replace(/[\u0000-\u001f]/g, ' ')].slice(0, n).join('');
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * Q) + 128)), coord = (b) => (b - 128) / Q;

/** strokes: [{ brush, points: [[x, z], …] }] */
export function encode({ word, from, brush, time, strokes }) {
  const text = (s) => { const u = new TextEncoder().encode(s); return [u.length, ...u]; };
  const out = [Math.max(0, TIMES.indexOf(time)), Math.max(0, B.indexOf(brush)), ...text(cut(word, LIMIT.word)), ...text(cut(from, LIMIT.from))];
  let left = LIMIT.points;
  for (const s of strokes) { const p = s.points.slice(0, Math.min(255, left)); if (!p.length) continue; left -= p.length; out.push(Math.max(0, B.indexOf(s.brush)), p.length, ...p.flatMap(([x, z]) => [byte(x), byte(z)])); }
  return b64(out);
}
export function decode(k) {
  try {
    const a = unb64(k); let i = 0; const next = () => { if (i >= a.length) throw 0; return a[i++]; };
    const time = TIMES[next()], brush = B[next()]; if (!time || !brush) return null;
    const text = () => { const n = next(); if (i + n > a.length) throw 0; i += n; return new TextDecoder('utf-8', { fatal: true }).decode(a.slice(i - n, i)); };
    const word = cut(text(), LIMIT.word), from = cut(text(), LIMIT.from), strokes = []; let left = LIMIT.points;
    while (i < a.length) { const b = B[next()], n = next(); if (!b || !n || n > left) return null; left -= n; strokes.push({ brush: b, points: Array.from({ length: n }, () => [coord(next()), coord(next())]) }); }
    return word.trim() || strokes.length ? { word, from, brush, time, strokes } : null;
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
  const mix = BRUSHES[brush].mix, r = (k) => rnd(seed * 7919 + i, k), [type, color] = mix[Math.floor(r(1) * mix.length)];
  return { type, color, x, z, size: size * (0.85 + r(2) * 0.35), rot: r(3) * 6.283, tilt: r(4), phase: r(5) * 6.283, tall: 0.34 + r(6) * 0.2 };
}
/** Цветы вдоль линии: шаг постоянный, поэтому при рисовании уже выросшие не сдвигаются. */
export function along(points, brush, seed) {
  const out = [], step = 0.27; let left = 0, i = 0;
  const put = (x, z) => { const a = rnd(seed * 31 + i, 11) - 0.5, b = rnd(seed * 31 + i, 12) - 0.5; out.push(flower(brush, seed, i++, x + a * 0.22, z + b * 0.22, 0.33)); };
  if (points.length) put(...points[0]);
  for (let k = 1; k < points.length; k++) { const [ax, az] = points[k - 1], [bx, bz] = points[k], L = Math.hypot(bx - ax, bz - az); let d = step - left; for (; d <= L; d += step) put(ax + ((bx - ax) * d) / L, az + ((bz - az) * d) / L); left = L - (d - step); }
  return out;
}
/** Перенос по словам, чтобы послание читалось и на телефоне. */
export function lines(word) {
  const out = []; for (const w of word.trim().split(/\s+/).filter(Boolean)) { const last = out.at(-1); if (last !== undefined && [...last].length + [...w].length < 8) out[out.length - 1] = `${last} ${w}`; else out.push(w); }
  return out;
}
export const HEART = Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [16 * Math.sin(t) ** 3 / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; });
