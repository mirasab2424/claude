// Приглашение картинкой (сторис, открытка А5 с QR-кодом) и видео. Рисуется на обычном холсте.
import { qr } from '../assets/qr.js?v=1';
export const COLORS = { powder: ['#fbeee9', '#5b2238', '#a8405e'], ivory: ['#f8f4ec', '#3d3322', '#8a6021'], emerald: ['#12382d', '#f4efe2', '#dcb877'], wine: ['#3d0d24', '#fbeee6', '#e2b878'], sky: ['#e9f0f8', '#1d3357', '#2f5288'] };
const pics = {}; export const pic = (n) => (pics[n] ??= (async () => { const i = new Image(); i.src = new URL(`img/${n}.webp?v=1`, import.meta.url).href; await i.decode(); return i; })());
/** Имена по строкам: «Тимур и Асель» → Тимур / и / Асель. */
export function lines(name) { const m = String(name).trim().match(/^(.+?)\s+(и|мен|пен|бен|және|&|\+)\s+(.+)$/i); return m ? [m[1], m[2], m[3]] : [String(name).trim()]; }
/** Рога архара: разделитель между частями, единичный размер. */
export const HORN = 'M0 .42V-.05M0 .02C.02-.4.55-.46.56-.1C.56.12.27.14.26-.06M0 .02C-.02-.4-.55-.46-.56-.1C-.56.12-.27.14-.26-.06M0 .4C.1.18.34.2.34.36C.33.46.2.45.2.36M0 .4C-.1.18-.34.2-.34.36C-.33.46-.2.45-.2.36M.8 0H1.5M-.8 0H-1.5';
function wrap(g, text, wide) { const out = []; for (const para of text.split('\n')) { let row = ''; for (const w of para.split(/\s+/)) { const q = row ? `${row} ${w}` : w; if (row && g.measureText(q).width > wide) { out.push(row); row = w; } else row = q; } out.push(row); } return out; }
/** o: { style, kind, name, day, place, text, url, scan }; url — нарисовать QR. */
async function compose(W, H, o) {
  const g = document.createElement('canvas').getContext('2d'), [paper, ink, gold] = COLORS[o.style], u = W / 1080, [top, bot] = await Promise.all([pic(`t-${o.style}`), pic(`b-${o.style}`), document.fonts.load('italic 500 90px Corm', o.name + 'Аә'), document.fonts.load('60px Yeseva', 'Аә0'), document.fonts.load('400 30px Golos', 'Аә0')]); const K = o.url ? 1 : 1.16, wide = W * 0.8, rows = []; const add = (text, font, color, lh, gap = 0) => rows.push({ text, font, color, lh, gap });
  const L = lines(o.name); let px = (o.url ? 150 : 170) * u; g.font = `italic 500 ${px}px Corm`; const longest = Math.max(...L.filter((x, i) => L.length === 1 || i !== 1).map((x) => g.measureText(x).width)); if (longest > wide) px *= wide / longest;
  g.font = `400 ${36 * u}px Golos`; for (const r of wrap(g, o.kind, W * (o.url ? 0.36 : 0.62))) add(r, g.font, ink, 50 * u); rows.at(-1).gap = 26 * u; L.forEach((x, i) => (L.length === 3 && i === 1 ? add(x, `italic 500 ${px * 0.44}px Corm`, ink, px * 0.56) : add(x, `italic 500 ${px}px Corm`, gold, px * 0.95))); rows.at(-1).gap = 34 * u;
  add(o.day, `400 ${48 * u}px Yeseva`, ink, 66 * u, 8 * u); g.font = `400 ${34 * u}px Golos`; if (o.place) for (const r of wrap(g, o.place, W * 0.72)) add(r, g.font, ink, 48 * u);
  if (o.text && !o.url) { rows.at(-1).gap = 40 * u; g.font = `400 ${33 * u}px Golos`; for (const r of wrap(g, o.text, W * 0.76)) add(r, g.font, ink, 47 * u); }
  const code = o.url ? qr(o.url) : null, quiet = 4, unit = code ? Math.max(3, Math.floor(430 * u / (code.size + 8))) : 0, box = code ? unit * (code.size + quiet * 2) : 0, tall = rows.reduce((a, r) => a + r.lh + r.gap, 0) + (code ? box + 90 * u : 0); const y0 = Math.max(H * 0.125, (H - tall) / 2 + H * 0.005);
  /** f — насколько вышли цветы (0…1), show(i) — насколько проявилась строка i. */
  return (g, f = 1, show = () => 1) => {
  g.fillStyle = paper; g.fillRect(0, 0, W, H); const w = W * K * (1.14 - 0.14 * f), side = -(w - W) / 2, bh = w * bot.height / bot.width; g.globalAlpha = Math.min(1, f * 1.6); g.drawImage(top, side, -(1 - f) * W * 0.12, w, w * top.height / top.width); g.drawImage(bot, side, H - bh + (1 - f) * W * 0.12, w, bh); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let y = y0;
  for (const [i, r] of rows.entries()) { const s = show(i); if (s <= 0) { y += r.lh + r.gap; continue; } g.globalAlpha = s; g.font = r.font; g.fillStyle = r.color; let f = 1; const m = g.measureText(r.text).width; if (m > W * 0.86) { f = W * 0.86 / m; } g.save(); g.translate(W / 2, y + r.lh * 0.76 + (1 - s) * 26 * u); g.scale(f, f); g.fillText(r.text, 0, 0); g.restore(); y += r.lh + r.gap; }
  g.globalAlpha = 1; if (code) { y += 34 * u; const x0 = Math.round((W - box) / 2), top = Math.round(y); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0, top, box, box, 14 * u); g.fill(); g.fillStyle = '#1c0716'; for (let j = 0; j < code.size; j++) for (let i = 0; i < code.size; i++) if (code.dark(i, j)) g.fillRect(x0 + (i + quiet) * unit, top + (j + quiet) * unit, unit, unit); g.fillStyle = ink; g.font = `400 ${28 * u}px Golos`; g.fillText(o.scan, W / 2, top + box + 44 * u); }
  g.globalAlpha = 1; };
}
/** Фон карточки на стол: цветы в двух углах, W×W/2. Имя печатается поверх обычным текстом. */
export async function place(W, style) {
  const [top, bot] = await Promise.all([pic(`t-${style}`), pic(`b-${style}`)]), c = sheet(W, W / 2), g = c.getContext('2d'), [paper, , gold] = COLORS[style], a = W * 0.27, b = W * 0.25, th = a * top.height / (top.width / 2), bh = b * bot.height / (bot.width / 2);
  g.fillStyle = paper; g.fillRect(0, 0, W, W / 2); g.strokeStyle = gold; g.globalAlpha = 0.55; g.lineWidth = W / 500; g.strokeRect(W * 0.03, W * 0.03, W * 0.94, W * 0.44); g.globalAlpha = 1;
  g.drawImage(top, 0, 0, top.width / 2, top.height, 0, 0, a, th); g.drawImage(bot, bot.width / 2, 0, bot.width / 2, bot.height, W - b, W / 2 - bh, b, bh); return c;
}
const sheet = (W, H) => Object.assign(document.createElement('canvas'), { width: W, height: H });
export async function draw(W, H, o) { const c = sheet(W, H); (await compose(W, H, o))(c.getContext('2d')); return c; }

/* ---------- видео: конверт открывается, карточка поднимается, приглашение проявляется по строкам ---------- */
const ENV = { powder: ['#edcbc8', '#e2b7b6', '#f4ddd8'], ivory: ['#ece2cf', '#ddd0b8', '#eee7d9'], emerald: ['#235646', '#1b4638', '#0b261e'], wine: ['#6a1b3f', '#571433', '#290617'], sky: ['#c9d8ea', '#b3c7df', '#d8e4f1'] };
const ease = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export async function film(W, H, o) {
  const paint = await compose(W, H, o), seal = await pic(`s-${o.style}`), c = sheet(W, H), g = c.getContext('2d'), [ev, dark, back] = ENV[o.style], [paper, ink, gold] = COLORS[o.style], w = W * 0.8, h = w * 0.7, x = (W - w) / 2, L = lines(o.name), cross = new Path2D(HORN.split('M.8')[0]);
  const mix = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k)).join()})`, shape = (P, color, line = true) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = color; g.fill(); if (line) { g.strokeStyle = '#00000026'; g.lineWidth = W / 700; g.stroke(); } };
  let fs = h * 0.26; g.font = `italic 500 ${fs}px Corm`; const m = Math.max(...L.filter((_, i) => L.length < 3 || i !== 1).map((q) => g.measureText(q).width)); if (m > w * 0.72) fs *= w * 0.72 / m;
  return (t) => {
    const flap = ease(1.5, 2.5, t), rise = ease(2.4, 3.6, t), out = ease(3.7, 4.6, t); if (out < 1) {
      const y = H * 0.4 + ease(1.4, 2.6, t) * H * 0.09 + out * H * 0.12; g.fillStyle = back; g.fillRect(0, 0, W, H); if (o.to) { g.globalAlpha = 1 - ease(1, 1.6, t); g.fillStyle = ink; g.textAlign = 'center'; let px = W * 0.062; g.font = `${px}px Yeseva`; const rows = wrap(g, o.to, W * 0.8); rows.forEach((r, i) => g.fillText(r, W / 2, y - W * 0.13 - (rows.length - 1 - i) * px * 1.25)); g.globalAlpha = 1; }
      g.save(); g.shadowColor = '#00000040'; g.shadowBlur = W * 0.05; g.shadowOffsetY = W * 0.03; g.fillStyle = dark; g.beginPath(); g.roundRect(x, y, w, h, W * 0.012); g.fill(); g.restore();
      /* клапан: сжимается к верхней кромке и раскрывается вверх */
      const turn = Math.cos(flap * Math.PI), tip = y + h * 0.62 * turn; const opened = () => { shape([[x, y], [x + w, y], [x + w / 2, tip]], dark); g.save(); g.beginPath(); g.moveTo(x + w * 0.05, y); g.lineTo(x + w * 0.95, y); g.lineTo(x + w / 2, tip + h * 0.045 * -turn); g.closePath(); g.fillStyle = gold; g.fill(); g.clip(); g.globalAlpha = 0.6; g.strokeStyle = paper; for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) { g.save(); g.translate(x + w / 2 + (i + (j % 2) / 2) * w * 0.127, y + turn * h * (0.08 + j * 0.13)); g.scale(w * 0.052, w * 0.052 * -turn); g.lineWidth = 0.06; g.stroke(cross); g.restore(); } g.restore(); };
      if (turn < 0) opened();
      const cy = y + h * 0.05 - rise * h * 0.47, cw = w * 0.9, ch = h * 0.88, cx = x + w * 0.05; g.fillStyle = paper; g.fillRect(cx, cy, cw, ch); g.strokeStyle = gold; g.globalAlpha = 0.6; g.lineWidth = W / 600; g.strokeRect(cx, cy, cw, ch); g.strokeRect(cx + W * 0.012, cy + W * 0.012, cw - W * 0.024, ch - W * 0.024); g.globalAlpha = 1; g.textAlign = 'center'; const lh = fs * 0.98, tall = L.length === 3 ? lh * 2.5 : lh; let ty = cy + (ch - tall) / 2; L.forEach((q, i) => { const and = L.length === 3 && i === 1, k = and ? 0.5 : 1; g.font = `italic 500 ${fs * (and ? 0.46 : 1)}px Corm`; g.fillStyle = gold; g.fillText(q, W / 2, ty + lh * k * 0.76); ty += lh * k; });
      shape([[x, y], [x + w / 2, y + h * 0.56], [x + w, y], [x + w, y + h], [x, y + h]], ev); shape([[x, y + h], [x + w / 2, y + h * 0.47], [x + w, y + h]], mix(ev, 0.1)); if (turn >= 0) shape([[x, y], [x + w, y], [x + w / 2, tip]], mix(ev, 0.17));
      const gone = ease(1.1, 1.5, t); if (gone < 1) { const s = w * 0.25 * (1 + gone * 0.25); g.save(); g.globalAlpha = 1 - gone; g.shadowColor = '#0000004d'; g.shadowBlur = W * 0.012; g.shadowOffsetY = W * 0.008; g.drawImage(seal, W / 2 - s / 2, y + h * 0.6 - s / 2, s, s); g.restore(); }
    }
    if (out > 0) { const p = film.page ??= sheet(W, H); if (p.width !== W) { p.width = W; p.height = H; } paint(p.getContext('2d'), ease(3.8, 5.8, t), (i) => ease(4.7 + i * 0.32, 5.6 + i * 0.32, t)); g.globalAlpha = out; g.drawImage(p, 0, 0); g.globalAlpha = 1; } return c;
  };
}
