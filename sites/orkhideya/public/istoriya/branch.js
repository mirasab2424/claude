// Ветвь: одна и та же геометрия для страницы (SVG) и для картинки (холст).
export const LOOK = {
  wine: { bg: ['#6b1d4f', '#430b33', '#2a0621'], ink: '#fff', soft: '#f3cfe2', stem: '#9aa77a', leaf: ['#a9b88a', '#6d7f56'], heads: [41, 42, 26, 109, 43, 27, 108, 45] },
  powder: { bg: ['#fff8f6', '#f9e3e8', '#eec5d5'], ink: '#4a0d3a', soft: '#7d3a62', stem: '#6d7a4d', leaf: ['#8f9f6c', '#5f7046'], heads: [41, 37, 109, 38, 40, 36, 108, 42] },
  emerald: { bg: ['#2f5f4a', '#18392c', '#0b2018'], ink: '#fff', soft: '#d5e6d6', stem: '#a9b98c', leaf: ['#b7c79a', '#74906a'], heads: [26, 47, 87, 27, 44, 86, 24, 45] },
  sky: { bg: ['#f8fbff', '#dde8f7', '#bccfea'], ink: '#1f2f5c', soft: '#42548a', stem: '#5f7a5c', leaf: ['#83a07e', '#56735a'], heads: [62, 73, 64, 63, 72, 60, 65, 61] },
};
export const CELL = 144, COLS = 12, ROWS = 10, LEAF = 'M0 0C6 -9 20 -13 40 -3C26 9 10 10 0 0Z', VEIN = 'M0 0Q20 -4 36 -3';
/** x0 — ось, amp — размах, y0 — высота первого цветка, step — шаг, n — цветов, k — масштаб листьев. */
export function branch({ x0, amp, y0, step, n, end, k = 1 }) {
  const x = (y) => x0 + amp * Math.cos((Math.PI * (y - y0)) / step), flowers = Array.from({ length: n }, (_, i) => ({ x: x(y0 + i * step), y: y0 + i * step }));
  let d = ''; for (let y = 0; y <= end; y += 8) d += `${y ? 'L' : 'M'}${x(y).toFixed(1)} ${y}`;
  const leaves = []; let s = 1; for (let y = 26 * k, i = 0; y < end - 10; y += (38 + (i * 37 % 17)) * k, i++) { if (flowers.some((f) => Math.abs(f.y - y) < 34 * k)) continue; s = -s; const tilt = (24 + (i * 53 % 30)); leaves.push({ x: x(y), y, a: s > 0 ? tilt : 180 - tilt, flip: s, s: k * (0.72 + (i * 29 % 10) / 22) }); }
  return { d, leaves, flowers };
}
let atlas; const here = (u) => new URL(u, import.meta.url).href;
const wrap = (g, t, w) => { const out = []; let l = ''; for (const q of t.split(' ')) { const z = l ? l + ' ' + q : q; if (l && g.measureText(z).width > w) { out.push(l); l = q; } else l = z; } return l ? [...out, l] : out; };
const fitFont = (g, t, w, size, font) => { do { g.font = `${size}px ${font}`; size -= 2; } while (size > 20 && g.measureText(t).width > w); };
/** Картинка 1080×1920. w — готовые подписи: title, sub, days, text, from, items [{date, line}]. */
export async function picture(style, w) {
  if (!atlas) { const i = new Image(); i.src = here('../portret/img/heads.webp?v=1'); await i.decode(); atlas = i; }
  const all = JSON.stringify(w); await Promise.all(['60px Yeseva', '30px Golos', 'italic 500 40px Corm'].map((f) => document.fonts.load(f, all)));
  const logo = new Image(), L = LOOK[style], dark = L.ink === '#fff'; logo.src = here(dark ? '../img/logo-white.svg?v=3' : '../img/logo.svg?v=3'); await logo.decode().catch(() => {});
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), g = c.getContext('2d'), bg = g.createRadialGradient(540, 760, 0, 540, 760, 1250); L.bg.forEach((q, i) => bg.addColorStop([0, 0.55, 1][i], q)); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
  g.textAlign = 'center'; g.fillStyle = L.ink; fitFont(g, w.title, 920, 92, 'Yeseva, Georgia, serif'); g.fillText(w.title, 540, 200); g.fillStyle = L.soft; g.font = '32px Golos, sans-serif'; g.fillText(w.sub, 540, 262);
  const n = w.items.length, y0 = 70, top = 310, room = 1080, step = Math.min(230, (room - 120) / (n - 1)), end = Math.round(y0 + step * (n - 1) + 60), off = top + (room - end) / 2, b = branch({ x0: 540, amp: 46, y0, step, n, end, k: 1.5 });
  g.save(); g.translate(0, off); g.strokeStyle = L.stem; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(b.d));
  for (const l of b.leaves) { g.save(); g.translate(l.x, l.y); g.rotate(l.a * Math.PI / 180); g.scale(l.s, l.s * l.flip); const q = g.createLinearGradient(0, 0, 40, 0); q.addColorStop(0, L.leaf[1]); q.addColorStop(1, L.leaf[0]); g.fillStyle = q; g.fill(new Path2D(LEAF)); g.strokeStyle = '#0002'; g.lineWidth = 1; g.stroke(new Path2D(VEIN)); g.restore(); }
  const size = Math.min(168, step * 1.05); b.flowers.forEach((f, i) => {
    const h = L.heads[i]; g.save(); g.shadowColor = '#0005'; g.shadowBlur = 22; g.shadowOffsetY = 8; g.drawImage(atlas, (h % COLS) * CELL, Math.floor(h / COLS) * CELL, CELL, CELL, f.x - size / 2, f.y - size / 2, size, size); g.restore();
    const r = i % 2 ? -1 : 1, X = f.x + r * (size / 2 + 26), W = r > 0 ? 1080 - 56 - X : X - 56; g.textAlign = r > 0 ? 'left' : 'right'; g.font = '34px Golos, sans-serif'; const ls = wrap(g, w.items[i].line, W), y = f.y - (ls.length * 42 + 6) / 2 + 12;
    g.fillStyle = L.soft; g.font = '27px Golos, sans-serif'; g.fillText(w.items[i].date, X, y); g.fillStyle = L.ink; g.font = '34px Golos, sans-serif'; ls.forEach((t, j) => g.fillText(t, X, y + 44 + j * 42));
  }); g.restore();
  g.textAlign = 'center'; g.fillStyle = L.ink; let y = 1490; if (w.days) { fitFont(g, w.days, 940, 66, 'Yeseva, Georgia, serif'); g.fillText(w.days, 540, y); } y += 66; g.font = 'italic 500 42px Corm, Georgia, serif'; for (const t of wrap(g, w.text, 860).slice(0, 5)) { g.fillText(t, 540, y); y += 50; } g.fillStyle = L.soft; g.font = '28px Golos, sans-serif'; if (w.from) g.fillText(w.from, 540, y + 6);
  if (logo.naturalWidth) { const h = 76, q = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, 540 - q / 2, 1822, q, h); } return c;
}
/** Ветвь с цветами поперёк картинки любого размера: для карточки в букет. */
export async function wreath(style, n, w, h) {
  if (!atlas) { const i = new Image(); i.src = here('../portret/img/heads.webp?v=1'); await i.decode(); atlas = i; }
  const L = LOOK[style], c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), bg = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.8); L.bg.forEach((q, i) => bg.addColorStop([0, 0.55, 1][i], q)); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const step = w * 0.64 / (n - 1), size = Math.min(w * 0.25, step * 1.25), k = w / 620, b = branch({ x0: h / 2, amp: h * 0.13, y0: w * 0.18, step, n, end: w, k }), at = (p) => [p.y, h - p.x];
  g.strokeStyle = L.stem; g.lineWidth = w * 0.0075; g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(0, h); g.rotate(-Math.PI / 2); g.stroke(new Path2D(b.d)); for (const l of b.leaves) { g.save(); g.translate(l.x, l.y); g.rotate(l.a * Math.PI / 180); g.scale(l.s, l.s * l.flip); g.fillStyle = L.leaf[0]; g.fill(new Path2D(LEAF)); g.strokeStyle = '#0002'; g.lineWidth = 1; g.stroke(new Path2D(VEIN)); g.restore(); } g.restore();
  b.flowers.forEach((f, i) => { const q = L.heads[i], [x, y] = at(f); g.save(); g.shadowColor = '#0005'; g.shadowBlur = w * 0.02; g.shadowOffsetY = w * 0.008; g.drawImage(atlas, (q % COLS) * CELL, Math.floor(q / COLS) * CELL, CELL, CELL, x - size / 2, y - size / 2, size, size); g.restore(); }); return c;
}
