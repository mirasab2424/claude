// Открытка А6 к живому букету: цветы, имя, слова, подпись. Обычный холст, 105×148 мм.
import { COLORS, HORN, pic } from '../toi/card.js?v=3';
export { COLORS };
function wrap(g, text, wide) { const out = []; for (const para of text.split('\n')) { let row = ''; for (const w of para.split(/\s+/)) { const q = row ? `${row} ${w}` : w; if (row && g.measureText(q).width > wide) { out.push(row); row = w; } else row = q; } out.push(row); } return out; }
/** st: { style, name, text, from }. Кегль слов подбирается так, чтобы всё поместилось между цветами. */
export async function leaf(W, st) {
  const H = Math.round(W * 148 / 105), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), [paper, ink, gold] = COLORS[st.style], u = W / 1000;
  const [top, bot] = await Promise.all([pic(`t-${st.style}`), pic(`b-${st.style}`), document.fonts.load('italic 500 90px Corm', st.name + st.text + st.from + 'Аә'), document.fonts.load('60px Yeseva', st.name + 'Аә')]);
  g.fillStyle = paper; g.fillRect(0, 0, W, H); const w = W * 1.02, th = w * top.height / top.width; g.drawImage(top, -(w - W) / 2, 0, w, th); const half = bot.width / 2, bw = W * 0.36, bh = bw * bot.height / half; g.drawImage(bot, half, 0, half, bot.height, W - bw, H - bh, bw, bh); g.drawImage(bot, 0, 0, half, bot.height, 0, H - bh * 0.72, bw * 0.72, bh * 0.72);
  const y0 = th * 0.66, y1 = H - bh * 0.62, wide = W * 0.76, name = st.name.trim(), from = st.from.trim(); let px = 78, rows, tall; const nameH = name ? 118 * u : 0, fromH = from ? 96 * u : 0;
  for (; px > 26; px -= 2) { g.font = `italic 500 ${px * u}px Corm`; rows = wrap(g, st.text.trim(), wide); tall = nameH + rows.length * px * 1.2 * u + fromH + 70 * u; if (tall <= y1 - y0 && rows.every((r) => g.measureText(r).width <= wide)) break; }
  let y = y0 + (y1 - y0 - tall) / 2; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const line = (t, x, yy, max) => { const m = g.measureText(t).width, f = m > max ? max / m : 1; g.save(); g.translate(x, yy); g.scale(f, f); g.fillText(t, 0, 0); g.restore(); };
  if (name) { g.fillStyle = gold; g.font = `400 ${74 * u}px Yeseva`; line(name, W / 2, y + 76 * u, wide); y += nameH; } g.fillStyle = ink; g.font = `italic 500 ${px * u}px Corm`; for (const r of rows) { line(r, W / 2, y + px * 0.86 * u, wide); y += px * 1.2 * u; }
  g.save(); g.translate(W / 2, y + 42 * u); g.scale(26 * u, 26 * u); g.strokeStyle = gold; g.lineWidth = 0.055; g.lineCap = 'round'; g.stroke(new Path2D(HORN)); g.restore(); y += 70 * u; if (from) { g.fillStyle = ink; g.font = `italic 500 ${52 * u}px Corm`; line(from, W / 2, y + 56 * u, W * 0.56); } return c;
}
