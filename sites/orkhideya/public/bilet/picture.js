// Билет на холсте: картинка для сторис, превью ссылки и картинки сайта.
import { COLORS, HORN, pic } from '../toi/card.js?v=3';
export const BACK = { wine: ['#74284c', '#2c0719', '#fff'], powder: ['#f3dad4', '#d3a2a4', '#4a1b2e'], ivory: ['#e8dfcc', '#bfac87', '#3d3322'], emerald: ['#35705c', '#0b261e', '#fff'], sky: ['#d5e2f0', '#92aed0', '#1d3357'] };
/** Бумага билета светлая и на тёмном фоне, чтобы билет не сливался со сценой. */
export const PAPER = { ...COLORS, wine: ['#fbf1ec', '#3d0d24', '#8f2f55'], emerald: ['#f6f3e8', '#12382d', '#2d6e58'] }, FLOWERS = { wine: 'powder', emerald: 'ivory' };
const wrap = (g, t, w) => { const o = []; let q = ''; for (const x of t.split(' ')) { const z = q ? `${q} ${x}` : x; if (q && g.measureText(z).width > w) { o.push(q); q = x; } else q = z; } o.push(q); return o; };
/** r — где билет: { cx, cy, w } и наклон a; torn — корешок оторван; t — готовые строки от words(). */
export async function picture(W, H, style, t, { cx = W / 2, cy = H / 2, w = W * 0.8, a = 0, torn = false, foot = '' } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), [paper, ink, gold] = PAPER[style], [b1, b2, on] = BACK[style], all = Object.values(t).flat(2).join('') + foot;
  const [top] = await Promise.all([pic(`t-${FLOWERS[style] || style}`), document.fonts.load('italic 500 90px Corm', all), document.fonts.load('60px Yeseva', all), document.fonts.load('400 36px Golos', all), document.fonts.load('500 36px Golos', all)]);
  const bg = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.7); bg.addColorStop(0, b1); bg.addColorStop(1, b2); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const h = w * 1.52, cutY = h * 0.8, n = w * 0.045, r = w * 0.035, u = w / 100; g.translate(cx, cy); g.rotate(a); g.translate(-w / 2, -h / 2); g.textAlign = 'center';
  const body = new Path2D(), stub = new Path2D(); body.moveTo(r, 0); body.arcTo(w, 0, w, cutY, r); body.lineTo(w, cutY - n); body.arc(w, cutY, n, -Math.PI / 2, Math.PI, true); body.lineTo(n, cutY); body.arc(0, cutY, n, 0, -Math.PI / 2, true); body.arcTo(0, 0, r, 0, r); body.closePath();
  stub.moveTo(n, 0); stub.lineTo(w - n, 0); stub.arc(w, 0, n, Math.PI, Math.PI / 2, true); stub.arcTo(w, h - cutY, 0, h - cutY, r); stub.arcTo(0, h - cutY, 0, 0, r); stub.lineTo(0, n); stub.arc(0, 0, n, Math.PI / 2, 0, true); stub.closePath();
  const shape = (p) => { g.save(); g.shadowColor = '#0006'; g.shadowBlur = 6 * u; g.shadowOffsetY = 2.5 * u; g.fillStyle = paper; g.fill(p); g.restore(); }, fit = (s, y, max) => { const m = g.measureText(s).width, f = Math.min(1, max / m); g.save(); g.translate(w / 2, y); g.scale(f, f); g.fillText(s, 0, 0); g.restore(); };
  const low = () => { g.translate(torn ? 3 * u : 0, cutY + (torn ? 6.5 * u : 0)); if (torn) g.rotate(0.05); }; g.save(); low(); shape(stub); g.restore(); shape(body); if (!torn) { g.fillStyle = paper; g.save(); low(); g.fill(stub); g.restore(); }
  g.save(); low(); g.fillStyle = gold; g.font = `500 ${3.9 * u}px Golos`; fit(t.stub[0], 11.5 * u, w * 0.8); g.fillStyle = ink; g.font = `400 ${6.4 * u}px Yeseva`; fit(t.stub[1], 20 * u, w * 0.84); g.restore();
  g.save(); g.clip(body); const fw = w * 1.04; g.drawImage(top, -(fw - w) / 2, 0, fw, fw * top.height / top.width); g.restore();
  g.strokeStyle = gold; g.globalAlpha = 0.7; g.lineWidth = 0.45 * u; if (!torn) { g.setLineDash([1.6 * u, 1.5 * u]); g.beginPath(); g.moveTo(n * 1.4, cutY); g.lineTo(w - n * 1.4, cutY); g.stroke(); g.setLineDash([]); } g.globalAlpha = 1;
  g.fillStyle = gold; g.font = `500 ${4 * u}px Golos`; fit(t.head, 37 * u, w * 0.5); g.fillStyle = ink; let px = 14 * u, rows; for (; px > 8 * u; px -= u) { g.font = `italic 500 ${px}px Corm`; rows = wrap(g, t.title, w * 0.84); if (rows.length < 2 || (px < 11.5 * u && rows.length < 3)) break; }
  let y = (rows.length > 1 ? 47 : 51) * u; for (const x of rows) { fit(x, y, w * 0.86); y += px * 0.98; } g.save(); g.translate(w / 2, y - px * 0.98 + 7 * u); g.scale(3.4 * u, 3.4 * u); g.strokeStyle = gold; g.lineWidth = 0.08; g.lineCap = 'round'; g.stroke(new Path2D(HORN)); g.restore(); y += 14.5 * u - px * 0.98 + 4 * u;
  g.font = `400 ${7.2 * u}px Yeseva`; fit(t.when, y, w * 0.86); y += 7 * u; const left = cutY - y - 5 * u, list = [[t.day, 0]]; g.font = `400 ${4.2 * u}px Golos`;
  for (const [k, v] of t.rows) list.push([k, 1], ...wrap(g, v, w * 0.8).map((x) => [x, 0])); if (t.text) list.push(...wrap(g, t.text, w * 0.8).map((x, i) => [x, i ? 2 : 3])); const tall = list.reduce((q, [, f]) => q + (f === 1 ? 5.4 : f === 3 ? 7.5 : 5.3), 0) * u, f = Math.min(1, left / tall); y += Math.max(0, left - tall) * 0.3;
  for (const [s, k] of list) { y += (k === 1 ? 5.4 : k === 3 ? 7.5 : 5.3) * u * f; g.font = k > 1 ? `italic 500 ${5 * u * f}px Corm` : `${k ? 500 : 400} ${(k ? 3.5 : 4.2) * u * f}px Golos`; g.fillStyle = k === 1 ? gold : ink; fit(s, y, w * 0.86); }
  g.setTransform(1, 0, 0, 1, 0, 0); if (foot) { g.fillStyle = on; g.textAlign = 'center'; g.font = `400 ${W * 0.034}px Golos`; g.fillText(foot, W / 2, H - W * 0.09); } return c;
}
