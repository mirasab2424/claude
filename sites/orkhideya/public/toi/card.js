// Приглашение картинкой: сторис и открытка А5 с QR-кодом. Рисуется на обычном холсте.
import { qr } from '../assets/qr.js?v=1';
export const COLORS = { powder: ['#fbeee9', '#5b2238', '#a8405e'], ivory: ['#f8f4ec', '#3d3322', '#8a6021'], emerald: ['#12382d', '#f4efe2', '#dcb877'], wine: ['#3d0d24', '#fbeee6', '#e2b878'], sky: ['#e9f0f8', '#1d3357', '#2f5288'] };
const pics = {}; export const pic = (n) => (pics[n] ??= (async () => { const i = new Image(); i.src = new URL(`img/${n}.webp?v=1`, import.meta.url).href; await i.decode(); return i; })());
/** Имена по строкам: «Тимур и Асель» → Тимур / и / Асель. */
export function lines(name) { const m = String(name).trim().match(/^(.+?)\s+(и|мен|пен|бен|және|&|\+)\s+(.+)$/i); return m ? [m[1], m[2], m[3]] : [String(name).trim()]; }
/** Рога архара: разделитель между частями, единичный размер. */
export const HORN = 'M0 .42V-.05M0 .02C.02-.4.55-.46.56-.1C.56.12.27.14.26-.06M0 .02C-.02-.4-.55-.46-.56-.1C-.56.12-.27.14-.26-.06M0 .4C.1.18.34.2.34.36C.33.46.2.45.2.36M0 .4C-.1.18-.34.2-.34.36C-.33.46-.2.45-.2.36M.8 0H1.5M-.8 0H-1.5';
function wrap(g, text, wide) { const out = []; for (const para of text.split('\n')) { let row = ''; for (const w of para.split(/\s+/)) { const q = row ? `${row} ${w}` : w; if (row && g.measureText(q).width > wide) { out.push(row); row = w; } else row = q; } out.push(row); } return out; }
/** o: { style, kind, name, day, place, text, url, scan }; url — нарисовать QR. */
export async function draw(W, H, o) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), [paper, ink, gold] = COLORS[o.style], u = W / 1080, [top, bot] = await Promise.all([pic(`t-${o.style}`), pic(`b-${o.style}`), document.fonts.load('italic 500 90px Corm', o.name + 'Аә'), document.fonts.load('60px Yeseva', 'Аә0'), document.fonts.load('400 30px Golos', 'Аә0')]); c.width = W; c.height = H;
  g.fillStyle = paper; g.fillRect(0, 0, W, H); const K = o.url ? 1 : 1.16, w = W * K; g.drawImage(top, -W * (K - 1) / 2, 0, w, w * top.height / top.width); const bh = w * bot.height / bot.width; g.drawImage(bot, -W * (K - 1) / 2, H - bh, w, bh);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const wide = W * 0.8, rows = []; const add = (text, font, color, lh, gap = 0) => rows.push({ text, font, color, lh, gap });
  const L = lines(o.name); let px = (o.url ? 150 : 170) * u; g.font = `italic 500 ${px}px Corm`; const longest = Math.max(...L.filter((x, i) => L.length === 1 || i !== 1).map((x) => g.measureText(x).width)); if (longest > wide) px *= wide / longest;
  g.font = `400 ${36 * u}px Golos`; for (const r of wrap(g, o.kind, W * (o.url ? 0.36 : 0.62))) add(r, g.font, ink, 50 * u); rows.at(-1).gap = 26 * u; L.forEach((x, i) => (L.length === 3 && i === 1 ? add(x, `italic 500 ${px * 0.44}px Corm`, ink, px * 0.56) : add(x, `italic 500 ${px}px Corm`, gold, px * 0.95))); rows.at(-1).gap = 34 * u;
  add(o.day, `400 ${48 * u}px Yeseva`, ink, 66 * u, 8 * u); g.font = `400 ${34 * u}px Golos`; if (o.place) for (const r of wrap(g, o.place, W * 0.72)) add(r, g.font, ink, 48 * u);
  if (o.text && !o.url) { rows.at(-1).gap = 40 * u; g.font = `400 ${33 * u}px Golos`; for (const r of wrap(g, o.text, W * 0.76)) add(r, g.font, ink, 47 * u); }
  const code = o.url ? qr(o.url) : null, quiet = 4, unit = code ? Math.max(3, Math.floor(430 * u / (code.size + 8))) : 0, box = code ? unit * (code.size + quiet * 2) : 0, tall = rows.reduce((a, r) => a + r.lh + r.gap, 0) + (code ? box + 90 * u : 0); let y = Math.max(H * 0.125, (H - tall) / 2 + H * 0.005);
  for (const r of rows) { g.font = r.font; g.fillStyle = r.color; let f = 1; const m = g.measureText(r.text).width; if (m > W * 0.86) { f = W * 0.86 / m; } g.save(); g.translate(W / 2, y + r.lh * 0.76); g.scale(f, f); g.fillText(r.text, 0, 0); g.restore(); y += r.lh + r.gap; }
  if (code) { y += 34 * u; const x0 = Math.round((W - box) / 2), y0 = Math.round(y); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0, y0, box, box, 14 * u); g.fill(); g.fillStyle = '#1c0716'; for (let j = 0; j < code.size; j++) for (let i = 0; i < code.size; i++) if (code.dark(i, j)) g.fillRect(x0 + (i + quiet) * unit, y0 + (j + quiet) * unit, unit, unit); g.fillStyle = ink; g.font = `400 ${28 * u}px Golos`; g.fillText(o.scan, W / 2, y0 + box + 44 * u); }
  return c;
}
