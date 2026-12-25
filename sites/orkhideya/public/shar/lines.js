// Подпись на картинке и видео: пишет текст строками, а длинный — мельче, чтобы поместился целиком.
/** room — высота от первой строки до последней, width — ширина. */
export function lines(g, text, x, y, { width = 860, room = 184 } = {}) {
  const wrap = () => { const out = []; for (const par of text.trim().split('\n')) { let l = ''; for (let w of par.split(' ')) { if (l && g.measureText(`${l} ${w}`).width <= width) { l = `${l} ${w}`; continue; } if (l) out.push(l); while (g.measureText(w).width > width) { const c = [...w]; let n = c.length; while (n > 1 && g.measureText(c.slice(0, n).join('')).width > width) n--; out.push(c.slice(0, n).join('')); w = c.slice(n).join(''); if (!w) break; } l = w; } if (l) out.push(l); } return out; };
  let s = 44, list; for (;;) { g.font = `500 ${s}px Golos`; list = wrap(); if ((list.length - 1) * s * 1.36 <= room || s <= 24) break; s -= 2; }
  const max = Math.floor(room / (s * 1.36)) + 1; if (list.length > max) { list = list.slice(0, max); list[max - 1] = list[max - 1].replace(/[\s.,]*$/, '…'); }
  list.forEach((l, i) => g.fillText(l, x, y + i * s * 1.36));
}
