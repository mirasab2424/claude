// Нотный лист: одна геометрия для страницы (SVG и кнопки) и для картинки (холст).
import { notesOf } from './codec.js?v=1';
export const LOOK = {
  cream: { bg: ['#fffdf8', '#fbf1e4', '#efdcc6'], ink: '#4a0d3a', soft: '#7a4a5c', line: '#b89a84', stem: '#66794f', heads: [41, 109, 37, 42, 38, 108, 40, 36] },
  wine: { bg: ['#6b1d4f', '#430b33', '#2a0621'], ink: '#fff', soft: '#f3cfe2', line: '#b98aa4', stem: '#a3b286', heads: [41, 42, 26, 109, 43, 27, 108, 45] },
  sky: { bg: ['#f8fbff', '#dde8f7', '#bccfea'], ink: '#1f2f5c', soft: '#42548a', line: '#8c9fc6', stem: '#56735a', heads: [62, 73, 64, 63, 72, 60, 65, 61] },
  sage: { bg: ['#2f5f4a', '#18392c', '#0b2018'], ink: '#fff', soft: '#d5e6d6', line: '#7fa08a', stem: '#a9b98c', heads: [26, 47, 87, 27, 44, 86, 24, 45] },
};
export const CELL = 144, COLS = 12, ROWS = 10, LEAF = 'M0 0C5 -10 16 -13 30 -7C22 6 9 9 0 0Z';
const DEG = [0, 1, 2, 4, 5, 7, 8, 9]; // место ступени на стане: до первой октавы — 0
// скрипичный ключ: осевая линия и ширина пера, единица — расстояние между линейками, ноль — линейка «соль»
const AXIS = [[0.02, 0.52, 0.1], [-0.5, 0.2, 0.16], [-0.42, -0.52, 0.2], [0.22, -0.9, 0.26], [0.95, -0.5, 0.36], [1.06, 0.35, 0.36], [0.42, 1, 0.24], [-0.55, 0.92, 0.26], [-1.3, 0.2, 0.42], [-1.28, -0.95, 0.46], [-0.6, -2.05, 0.38], [0.25, -3.05, 0.34], [0.72, -4.15, 0.36], [0.68, -5.1, 0.28], [0.36, -5.55, 0.12], [-0.02, -5.05, 0.16], [-0.16, -4.05, 0.17], [0.02, -2.4, 0.17], [0.32, -0.3, 0.17], [0.6, 1.6, 0.17], [0.62, 2.5, 0.18], [0.2, 3.02, 0.18], [-0.36, 2.86, 0.2]];
function ribbon() {
  const P = [], q = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < AXIS.length - 1; i++) for (let j = 0; j < 8; j++) { const [a, b, c, d] = [AXIS[Math.max(0, i - 1)], AXIS[i], AXIS[i + 1], AXIS[Math.min(AXIS.length - 1, i + 2)]]; P.push([0, 1, 2].map((k) => q(a[k], b[k], c[k], d[k], j / 8))); } P.push(AXIS.at(-1));
  const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, w = p[2] / 2; L.push([p[0] - y / l * w, p[1] + x / l * w]); R.unshift([p[0] + y / l * w, p[1] - x / l * w]); });
  const dot = 'M-0.68 2.58a0.34 0.34 0 1 0 0.68 0a0.34 0.34 0 1 0 -0.68 0Z'; return 'M' + [...L, ...R].map((p) => p.map((v) => v.toFixed(3)).join(' ')).join('L') + 'Z' + dot;
}
export const CLEF = ribbon();
/** Раскладка имени по строкам нотного стана в поле w×h. s — расстояние между линейками. */
export function layout(name, w, h, max = 26) {
  const all = notesOf(name), n = all.length; let best = null;
  for (let r = 1; r <= Math.min(4, n); r++) { const cols = Math.ceil(n / r), s = Math.min(max, w / (5.4 + cols * 3.5), h / (13.4 * r)); if (!best || s > best.s * 1.06) best = { r, cols, s }; }
  const { r, cols, s } = best, wide = Math.min(w, Math.max(s * (5.4 + cols * 3.5), Math.min(w, s * 26))), x0 = (w - wide) / 2, top = (h - r * 13.4 * s) / 2, rows = [], notes = [];
  for (let k = 0; k < r; k++) {
    const base = top + (k * 13.4 + 8.1) * s, step = (wide - 5.4 * s) / cols; rows.push({ x: x0, w: wide, y: base, last: k === r - 1 });
    all.slice(k * cols, (k + 1) * cols).forEach((q, j) => { if (!q) return; const d = DEG[q.step], x = x0 + 4.7 * s + step * (j + 0.5), y = base - (d - 2) * s / 2, up = d < 6; notes.push({ ...q, i: k * cols + j, x, y, up, tip: y + (up ? -3.5 : 3.5) * s, size: s * (q.long ? 3.3 : 2.5), ledger: d === 0 ? base + s : null, label: base + 4.5 * s }); });
  }
  return { s, rows, notes };
}
/** Линейки, ключи, стебли — разметка SVG. */
export function marks(g, L) {
  const s = g.s, f = (v) => v.toFixed(1); let o = '';
  for (const q of g.rows) { for (let i = 0; i < 5; i++) o += `<path d="M${f(q.x)} ${f(q.y - i * s)}h${f(q.w)}" stroke="${L.line}" stroke-width="${Math.max(1, s / 18).toFixed(2)}"/>`; o += `<path d="M${f(q.x + q.w)} ${f(q.y)}v${f(-4 * s)}" stroke="${L.line}" stroke-width="${(s / (q.last ? 5 : 14)).toFixed(2)}"/><path transform="translate(${f(q.x + 2.2 * s)} ${f(q.y - s)}) scale(${s.toFixed(3)})" d="${CLEF}" fill="${L.ink}"/>`; }
  for (const n of g.notes) { if (n.ledger) o += `<path d="M${f(n.x - 2 * s)} ${f(n.ledger)}h${f(4 * s)}" stroke="${L.line}" stroke-width="${Math.max(1, s / 18).toFixed(2)}"/>`; const k = s / 20 * (n.up ? 1 : -1); o += `<g class="stem" data-i="${n.i}"><path d="M${f(n.x)} ${f(n.y)}V${f(n.tip)}" stroke="${L.stem}" stroke-width="${(s / 6).toFixed(2)}" stroke-linecap="round"/><path transform="translate(${f(n.x)} ${f(n.tip + (n.up ? 0.5 : -0.5) * s)}) scale(${Math.abs(k).toFixed(3)} ${k.toFixed(3)})" d="${LEAF}" fill="${L.stem}"/>${n.long ? '' : `<path transform="translate(${f(n.x)} ${f(n.tip + (n.up ? 1.3 : -1.3) * s)}) scale(${(-Math.abs(k) * 0.8).toFixed(3)} ${(k * 0.8).toFixed(3)})" d="${LEAF}" fill="${L.stem}"/>`}</g>`; }
  return o;
}
let atlas; const here = (u) => new URL(u, import.meta.url).href;
const wrap = (g, t, w) => { const out = []; let l = ''; for (const q of t.split(' ')) { const z = l ? l + ' ' + q : q; if (l && g.measureText(z).width > w) { out.push(l); l = q; } else l = z; } return l ? [...out, l] : out; };
/** Картинка любого размера: сторис, лист А4, карточка. w — готовые подписи: name, sub, text, from. */
export async function picture(style, W, H, w) {
  if (!atlas) { const i = new Image(); i.src = here('../portret/img/heads.webp?v=1'); await i.decode(); atlas = i; }
  const all = JSON.stringify(w); await Promise.all(['60px Yeseva', '30px Golos', 'italic 500 40px Corm'].map((f) => document.fonts.load(f, all)));
  const L = LOOK[style], dark = L.ink === '#fff', logo = new Image(); logo.src = here(dark ? '../img/logo-white.svg?v=3' : '../img/logo.svg?v=3'); await logo.decode().catch(() => {});
  const k = Math.min(W / 1080, H / 1000), VW = W / k, VH = H / k, m = VW / 2, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'); g.scale(k, k);
  const bg = g.createRadialGradient(m, VH * 0.42, 0, m, VH * 0.42, Math.hypot(VW, VH) * 0.62); L.bg.forEach((q, i) => bg.addColorStop([0, 0.55, 1][i], q)); g.fillStyle = bg; g.fillRect(0, 0, VW, VH); g.textAlign = 'center';
  const tall = VH > 1300, bare = !w.sub && !w.text; let y = tall ? VH * 0.12 : 150, z = tall ? 130 : 118; do { g.font = `${z}px Yeseva, Georgia, serif`; z -= 3; } while (z > 30 && g.measureText(w.name).width > VW - 140); g.fillStyle = L.ink; g.fillText(w.name, m, y); if (w.sub) { g.fillStyle = L.soft; g.font = '32px Golos, sans-serif'; g.fillText(w.sub, m, y += 62); }
  g.font = 'italic 500 46px Corm, Georgia, serif'; const lines = w.text ? wrap(g, w.text, Math.min(VW - 160, 900)).slice(0, 6) : [], foot = VH - (bare ? 50 : 150), ty = foot - (w.from ? 60 : 0) - lines.length * 56, a = { x: 60, y: y + 40, w: VW - 120, h: (lines.length || w.from ? ty - 50 : foot) - y - 40 }, geo = layout(w.name, a.w, a.h, 60);
  const svg = new Image(); svg.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(a.w * k)}" height="${Math.round(a.h * k)}" viewBox="0 0 ${a.w} ${a.h}" fill="none">${marks(geo, L)}</svg>`); await svg.decode(); g.drawImage(svg, a.x, a.y, a.w, a.h);
  for (const n of geo.notes) { const h = L.heads[n.step]; g.save(); g.shadowColor = '#0004'; g.shadowBlur = 16 * k; g.shadowOffsetY = 6 * k; g.drawImage(atlas, (h % COLS) * CELL, Math.floor(h / COLS) * CELL, CELL, CELL, a.x + n.x - n.size / 2, a.y + n.y - n.size / 2, n.size, n.size); g.restore(); g.fillStyle = L.ink; g.font = `${(geo.s * 1.7).toFixed(1)}px Yeseva, Georgia, serif`; g.fillText(n.ch, a.x + n.x, a.y + n.label); }
  g.fillStyle = L.ink; g.font = 'italic 500 46px Corm, Georgia, serif'; lines.forEach((t, i) => g.fillText(t, m, ty + 30 + i * 56)); g.fillStyle = L.soft; g.font = '30px Golos, sans-serif'; if (w.from) g.fillText(w.from, m, foot + 6);
  if (!bare && logo.naturalWidth) { const h = 78, q = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, m - q / 2, VH - 116, q, h); } return c;
}
