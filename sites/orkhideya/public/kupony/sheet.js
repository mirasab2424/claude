// Печатный лист А4 (300 dpi): до восьми купонов 95×68 мм, резать по пунктиру.
import { COLORS, HORN, pic } from '../toi/card.js?v=3';
const wrap = (g, t, w) => { const o = []; let q = ''; for (const x of t.split(/\s+/)) { const z = q ? `${q} ${x}` : x; if (q && g.measureText(z).width > w) { o.push(q); q = x; } else q = z; } o.push(q); return o; };
export async function sheet(st, t) {
  const W = 2480, H = 3508, mm = W / 210, cw = 95 * mm, ch = 68 * mm, x0 = 10 * mm, y0 = 12.5 * mm, [paper, ink, gold] = COLORS[st.style], c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), all = st.lines.join('') + st.name + st.from + t.good + t.coupon;
  const [bot] = await Promise.all([pic(`b-${st.style}`), document.fonts.load('italic 500 90px Corm', all), document.fonts.load('60px Yeseva', all), document.fonts.load('500 36px Golos', all)]);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textAlign = 'center';
  st.lines.forEach((v, i) => {
    const x = x0 + (i % 2) * cw, y = y0 + (i >> 1) * ch, cx = x + cw / 2, half = bot.width / 2, bw = cw * 0.3, bh = bw * bot.height / half; g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.fillStyle = paper; g.fillRect(x, y, cw, ch);
    g.drawImage(bot, half, 0, half, bot.height, x + cw - bw, y + ch - bh, bw, bh); g.save(); g.translate(x + bw, y + bh); g.rotate(Math.PI); g.drawImage(bot, half, 0, half, bot.height, 0, 0, bw, bh); g.restore();
    g.strokeStyle = gold; g.lineWidth = 3; g.strokeRect(x + 2.6 * mm, y + 2.6 * mm, cw - 5.2 * mm, ch - 5.2 * mm); const fit = (s, yy, max) => { const m = g.measureText(s).width, f = Math.min(1, max / m); g.save(); g.translate(cx, yy); g.scale(f, f); g.fillText(s, 0, 0); g.restore(); };
    g.fillStyle = gold; g.font = '500 36px Golos'; fit(`${t.coupon} ${t.no(i + 1, st.lines.length)}`, y + ch * 0.17, cw * 0.36); g.fillStyle = ink; let px = 104, rows; for (; px > 50; px -= 4) { g.font = `italic 500 ${px}px Corm`; rows = wrap(g, v, cw * 0.72); if (rows.length * px * 1.08 < ch * 0.36 && rows.every((r) => g.measureText(r).width <= cw * 0.74)) break; } const top = y + ch * 0.45 - rows.length * px * 1.08 / 2 + px * 0.8; rows.forEach((r, j) => fit(r, top + j * px * 1.08, cw * 0.78));
    g.save(); g.translate(cx, y + ch * 0.7); g.scale(30, 30); g.strokeStyle = gold; g.lineWidth = 0.07; g.lineCap = 'round'; g.stroke(new Path2D(HORN)); g.restore(); g.font = '400 46px Yeseva'; fit(st.name.trim(), y + ch * 0.81, cw * 0.38); g.font = '500 31px Golos'; g.fillStyle = gold; fit(st.from.trim() ? t.by(st.from.trim()) : t.good, y + ch * 0.885, cw * 0.4); g.restore();
  });
  g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; g.setLineDash([16, 12]); st.lines.forEach((_, i) => g.strokeRect(x0 + (i % 2) * cw, y0 + (i >> 1) * ch, cw, ch)); return c;
}
