// Картинка пазла: стена из цветов, в середине овал с именем и словами. Рисуется на обычном холсте, 4:5. Головки цветов общие с «Портретом из цветов».
import { rng } from './codec.js?v=1';
export const TONE = {
  blush: { base: '#7c3550', paper: '#fdf3f1', ink: '#5a2140', gold: '#b0466a', set: [36, 38, 40, 41, 42, 43, 44, 45, 46, 86, 87, 26] },
  wine: { base: '#2a0711', paper: '#fbf1e9', ink: '#4a0a1f', gold: '#9c1c3c', set: [28, 29, 30, 31, 32, 33, 34, 35, 31, 41, 42] },
  sky: { base: '#23375f', paper: '#f4f8fd', ink: '#1f315c', gold: '#3f63ad', set: [60, 61, 62, 63, 64, 65, 44, 46, 47, 72, 73] },
  violet: { base: '#2c1547', paper: '#f8f3fc', ink: '#38195a', gold: '#7843a4', set: [67, 68, 69, 70, 71, 72, 73, 45, 43, 71] },
  sun: { base: '#7a4710', paper: '#fffaf0', ink: '#5b3410', gold: '#b45a12', set: [78, 79, 80, 81, 82, 84, 85, 86, 87, 77, 24, 27] },
  ivory: { base: '#3c4a37', paper: '#fdfbf5', ink: '#33402f', gold: '#6f7f4f', set: [24, 25, 26, 27, 44, 45, 46, 47, 87, 95, 96, 97] },
};
const here = (p) => new URL(p, import.meta.url).href; let atlas = null, cell = 144, cols = 12;
export async function ready(text = '') { if (!atlas) { const [h, i] = await Promise.all([fetch(here('../portret/heads.json?v=1')).then((r) => r.json()), (async () => { const i = new Image(); i.src = here('../portret/img/heads.webp?v=1'); await i.decode(); return i; })()]); cell = h.cell; cols = h.cols; atlas = i; } await Promise.all([document.fonts.load('60px Yeseva', text + 'Аә'), document.fonts.load('italic 500 40px Corm', text + 'Аә'), document.fonts.load('500 20px Golos', text + 'Аә')]); }
const stamp = (g, i, x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(atlas, (i % cols) * cell, Math.floor(i / cols) * cell, cell, cell, -r, -r, r * 2, r * 2); g.restore(); };
export const flower = (g, tone, n, x, y, r, a) => { const s = TONE[tone].set; stamp(g, s[n % s.length], x, y, r, a); };
/** Где стоят цветы, в долях ширины. Чем ближе к овалу, тем мельче: рамка выглядит собранной, а не обрезанной. */
const RX = 0.365, RY = 0.43;
function wall(tone, seed) {
  const R = rng(seed + 77), set = TONE[tone].set, L = []; const inside = (x, y) => Math.hypot((x - 0.5) / RX, (y - 0.625) / RY);
  const step = 0.128; let row = 0; for (let y = -0.02; y < 1.29; y += step * 0.86, row++) for (let x = (row % 2) * step * 0.5 - 0.03; x < 1.06; x += step) { const X = x + (R() - 0.5) * step * 0.4, Y = y + (R() - 0.5) * step * 0.4, q = inside(X, Y); if (q > 0.99) L.push({ x: X, y: Y, r: step * (0.66 + R() * 0.3), a: R() * 6.3, i: set[Math.floor(R() * set.length)], z: R() }); }
  for (let k = 0; k < 46; k++) { const a = (k / 46) * Math.PI * 2 + R() * 0.08, q = 1.0 + R() * 0.07; L.push({ x: 0.5 + Math.cos(a) * RX * q, y: 0.625 + Math.sin(a) * RY * q, r: 0.028 + R() * 0.026, a: R() * 6.3, i: set[Math.floor(R() * set.length)], z: 1 + R() }); }
  return L.sort((a, b) => a.z - b.z);
}
function wrap(g, text, wide) { const out = []; let row = ''; for (const w of text.split(/\s+/).filter(Boolean)) { const t = row ? `${row} ${w}` : w; if (g.measureText(t).width <= wide || !row) row = t; else { out.push(row); row = w; } } if (row) out.push(row); return out; }
/** st: { tone, name, text, from, seed }; signed — подпись «от кого». blank — без слов, для бледной подсказки. */
export function picture(W, st, { blank = false, by = (x) => x } = {}) {
  const H = Math.round(W * 1.25), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), T = TONE[st.tone]; g.fillStyle = T.base; g.fillRect(0, 0, W, H); g.fillStyle = T.paper; g.beginPath(); g.ellipse(W / 2, H / 2, RX * W * 1.03, RY * W * 1.03, 0, 0, 7); g.fill();
  g.shadowColor = 'rgba(20,0,12,.42)'; g.shadowBlur = W * 0.014; g.shadowOffsetY = W * 0.006; for (const f of wall(st.tone, st.seed)) stamp(g, f.i, f.x * W, f.y * W, f.r * W, f.a); g.shadowColor = 'transparent'; if (blank) return c;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let size = 0.135 * W; g.font = `400 ${size}px Yeseva`; const wide = 0.57 * W, nw = g.measureText(st.name).width; if (nw > wide) size *= wide / nw;
  let ts = 0.056 * W, rows; for (;;) { g.font = `italic 500 ${ts}px Corm`; rows = wrap(g, st.text, wide); if (rows.length * ts * 1.16 < 0.36 * W && rows.every((r) => g.measureText(r).width <= wide)) break; ts *= 0.94; }
  const from = st.from ? by(st.from) : '', tall = size * 0.78 + (rows.length ? 0.045 * W + rows.length * ts * 1.16 : 0) + (from ? 0.075 * W : 0); let y = H / 2 - tall / 2 + size * 0.74; g.fillStyle = T.gold; g.font = `400 ${size}px Yeseva`; g.fillText(st.name, W / 2, y); y += 0.045 * W; g.fillStyle = T.ink; g.font = `italic 500 ${ts}px Corm`; for (const r of rows) { y += ts * 1.16; g.fillText(r, W / 2, y - ts * 0.2); }
  if (from) { y += 0.062 * W; let fs = 0.029 * W; g.font = `500 ${fs}px Golos`; const w = g.measureText(from).width; if (w > wide * 0.9) { fs *= (wide * 0.9) / w; g.font = `500 ${fs}px Golos`; } g.fillStyle = T.gold; g.fillText(from, W / 2, y); } return c;
}
/** Контур детали: четыре стороны с замочками. x, y, w, h — её клетка. */
export function outline(p, E, col, row, cols, rows, x, y, w, h) {
  const side = (x0, y0, x1, y1, e, dir) => { if (!e) return p.lineTo(x1, y1); const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), s = e.s * dir, nx = (-dy / L) * s, ny = (dx / L) * s, a = dir > 0 ? e.a : 1 - e.a, m = Math.min(w, h), k = m / L, b = e.b * m, q = (t, n) => [x0 + dx * t + nx * n, y0 + dy * t + ny * n], cv = (t1, n1, t2, n2, t3, n3) => p.bezierCurveTo(...q(t1, n1), ...q(t2, n2), ...q(t3, n3)); cv(a * 0.5, e.c * m, a - 0.02 * k, b * 0.18 + e.c * m * 0.2, a - 0.075 * k, b * 0.28); cv(a - 0.17 * k, b * 0.55, a - 0.13 * k, b * 1.08, a, b * 1.08); cv(a + 0.13 * k, b * 1.08, a + 0.17 * k, b * 0.55, a + 0.075 * k, b * 0.28); cv(a + 0.02 * k, b * 0.18 + e.c * m * 0.2, a + (1 - a) * 0.5, e.c * m, 1, 0); };
  p.moveTo(x, y); side(x, y, x + w, y, row ? E.h[row - 1][col] : null, 1); side(x + w, y, x + w, y + h, col < cols - 1 ? E.v[row][col] : null, 1); side(x + w, y + h, x, y + h, row < rows - 1 ? E.h[row][col] : null, -1); side(x, y + h, x, y, col ? E.v[row][col - 1] : null, -1); p.closePath(); return p;
}
