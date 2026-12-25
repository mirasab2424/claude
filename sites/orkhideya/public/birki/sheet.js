// Рисование листа А4. Всё в миллиметрах, холст масштабируется под нужную чёткость: 2480 точек в ширину — 300 dpi.
import { COLORS, HORN, pic } from '../toi/card.js?v=3';
import { GRID, PAGE, cells } from './grid.js?v=1';
const NAME = 'Yeseva, Georgia, serif', HAND = 'Corm, Georgia, serif', TEXT = 'Golos, sans-serif';
function wrap(g, t, w) {
  const o = []; let q = '';
  for (const word of t.split(/ +/)) for (const [i, x] of pieces(g, word, w).entries()) { const z = q ? (i ? q + x : `${q} ${x}`) : x; if (q && g.measureText(z).width > w) { o.push(q); q = x; } else q = z; }
  if (q) o.push(q); return o;
}
/** Слово без пробелов, которое шире строки, режем по буквам. */
function pieces(g, word, w) { if (g.measureText(word).width <= w) return [word]; const at = word.lastIndexOf('-', word.length - 2) + 1; if (at > 1 && g.measureText(word.slice(0, at)).width <= w) return [word.slice(0, at), ...pieces(g, word.slice(at), w)]; const o = []; let q = ''; for (const c of word) { if (q && g.measureText(q + c).width > w) { o.push(q); q = c; } else q += c; } o.push(q); return o; }
/** Текст по центру, размер подбирается от big до small, чтобы уместиться в w×h. Возвращает высоту. font — функция от размера. */
function block(g, t, cx, cy, w, h, big, small, font, lead = 1.12) {
  let px = big, rows = [];
  for (;; px -= big * 0.05) {
    g.font = font(px); const words = t.split(/ +/), whole = words.every((x) => g.measureText(x).width <= w); rows = wrap(g, t, w);
    if ((whole && rows.length * px * lead <= h) || px <= small) break;
  }
  while (rows.length * px * lead > h && rows.length > 1) { px *= 0.94; g.font = font(px); rows = wrap(g, t, w); }
  for (let q = w; rows.length > 1 && q > w * 0.5;) { q -= w * 0.03; const z = wrap(g, t, q); if (z.length > rows.length || t.split(/ +/).some((x) => g.measureText(x).width > q)) break; rows = z; } // строки примерно равной длины
  const top = cy - (rows.length * px * lead) / 2 + px * 0.79; rows.forEach((r, i) => g.fillText(r, cx, top + i * px * lead)); return rows.length * px * lead;
}
const horn = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = c; g.lineWidth = 0.075; g.lineCap = 'round'; g.stroke(new Path2D(HORN)); g.restore(); };
/** Рисунок toi/img/b-* — это два угловых букета. Рисуем их отдельно: k — ширина каждого. */
function corners(g, im, x, y, w, k) { const q = im.width * 0.36, h = (k * im.height) / q; g.drawImage(im, 0, 0, q, im.height, x, y - h, k, h); g.drawImage(im, im.width - q, 0, q, im.height, x + w - k, y - h, k, h); }
const blank = (g, cx, y, w, c) => { g.strokeStyle = c; g.lineWidth = 0.2; g.beginPath(); g.moveTo(cx - w / 2, y); g.lineTo(cx + w / 2, y); g.stroke(); };
const PART = {
  tag(g, o, st, [paper, ink, gold], im) {
    const { w, h } = GRID.tag; g.fillStyle = paper; g.fillRect(0, 0, w, h); corners(g, im, -1, h + 0.5, w + 2, 33);
    g.strokeStyle = gold; g.lineWidth = 0.25; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, 9, 2.5, 0, 7); g.fill(); g.strokeStyle = '#8a8a8a'; g.lineWidth = 0.2; g.stroke();
    g.fillStyle = gold; if (st.line) block(g, st.line, w / 2, 21, w - 14, 11, 5.6, 3.4, (p) => `italic 500 ${p}px ${HAND}`); else horn(g, w / 2, 21, 4, gold);
    g.fillStyle = ink; if (o) block(g, o.name, w / 2, o.sub ? 36 : 39, w - 13, 17, 8.4, 3.4, (p) => `400 ${p}px ${NAME}`); else blank(g, w / 2, 41, w - 18, gold);
    g.fillStyle = ink; if (o?.sub) block(g, o.sub, w / 2, 49, w - 16, 7, 3.6, 2.6, (p) => `500 ${p}px ${TEXT}`); g.fillStyle = gold; if (st.from) block(g, st.from, w / 2, 56, w - 16, 6, 3.5, 2.5, (p) => `500 ${p}px ${TEXT}`);
  },
  sticker(g, o, st, [paper, ink, gold], im) {
    const { w } = GRID.sticker, r = w / 2; g.beginPath(); g.arc(r, r, r, 0, 7); g.clip(); g.fillStyle = paper; g.fillRect(0, 0, w, w); { const q = im.width * 0.36, k = 36, h = (k * im.height) / q; g.save(); g.translate(r, r + r * 1.415); g.rotate(Math.PI / 4); g.drawImage(im, im.width - q, 0, q, im.height, -k, -h, k, h); g.restore(); } // угол букета смотрит вниз, его прямые края остаются за кругом
    g.strokeStyle = gold; g.lineWidth = 0.25; g.beginPath(); g.arc(r, r, r - 2.6, 0, 7); g.stroke();
    g.fillStyle = gold; if (st.line) block(g, st.line, r, 13.5, 32, 9, 4.6, 2.8, (p) => `italic 500 ${p}px ${HAND}`); else horn(g, r, 12, 3.6, gold);
    g.fillStyle = ink; if (o) block(g, o.name, r, o.sub ? 24 : 25.5, 45, 13, 7.4, 3, (p) => `400 ${p}px ${NAME}`); else blank(g, r, 28, 38, gold);
    const low = [o?.sub, st.from].filter(Boolean).join('\u00a0· '); g.fillStyle = gold; if (low) block(g, low, r, 34.5, 42, 6, 3.1, 2.2, (p) => `500 ${p}px ${TEXT}`);
  },
  // Складывается пополам «домиком»: имя читается с обеих сторон, верхняя половина напечатана вверх ногами.
  place(g, o, st, [paper, ink, gold], im) {
    const { w, h } = GRID.place, half = h / 2; g.fillStyle = paper; g.fillRect(0, 0, w, h);
    for (const back of [true, false]) {
      g.save(); if (back) { g.translate(w, half); g.rotate(Math.PI); } else g.translate(0, half); g.beginPath(); g.rect(0, 0, w, half); g.clip();
      corners(g, im, -1, half + 0.5, w + 2, 29);
      g.strokeStyle = gold; g.lineWidth = 0.25; g.strokeRect(2.8, 2.8, w - 5.6, half - 5.6);
      g.fillStyle = gold; if (st.line) block(g, st.line, w / 2, 9.5, w - 16, 6, 4.4, 2.8, (p) => `italic 500 ${p}px ${HAND}`); else horn(g, w / 2, 9.5, 3.6, gold);
      g.fillStyle = ink; if (o) block(g, o.name, w / 2, 20.5, w - 26, 14, 9.4, 3.6, (p) => `400 ${p}px ${NAME}`); else blank(g, w / 2, 25, w - 26, gold);
      const low = [o?.sub, st.from].filter(Boolean).join('\u00a0· '); g.fillStyle = gold; if (low) block(g, low, w / 2, 34, w * 0.44, 8, 3.8, 2.4, (p) => `500 ${p}px ${TEXT}`); g.restore();
    }
  },
};
/** st: { type, style, line, from }, list — детали одного листа (null — пустая). W — ширина холста в точках. */
export async function sheet(W, st, list, note = '') {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: Math.round((W * PAGE[1]) / PAGE[0]) }), g = c.getContext('2d'), k = W / PAGE[0], { w, h } = GRID[st.type], at = cells(st.type), all = `${st.line}${st.from}${note}${list.map((o) => (o ? o.name + o.sub : '')).join('')}А`;
  const [im] = await Promise.all([pic(`b-${st.style}`), ...[`400 40px Yeseva`, `italic 500 40px Corm`, `500 40px Golos`].map((f) => document.fonts.load(f, all))]);
  g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, ...PAGE); g.textAlign = 'center'; g.imageSmoothingQuality = 'high';
  list.forEach((o, i) => { g.save(); g.translate(...at[i]); if (st.type !== 'sticker') { g.beginPath(); g.rect(0, 0, w, h); g.clip(); } PART[st.type](g, o, st, COLORS[st.style], im); g.restore(); });
  g.lineWidth = 0.15; g.strokeStyle = '#8a8a8a';
  list.forEach((_, i) => {
    const [x, y] = at[i]; g.setLineDash([1.4, 1]);
    if (st.type === 'sticker') { g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2, 0, 7); g.stroke(); return; }
    g.strokeRect(x, y, w, h); if (st.type === 'place') { g.setLineDash([0.4, 1.2]); g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); }
  });
  g.setLineDash([]); if (note) { g.fillStyle = '#6b6b6b'; g.font = `400 3px ${TEXT}`; g.fillText(note, PAGE[0] / 2, PAGE[1] - 6); } return c;
}
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
/** PNG с пометкой 300 dpi (кусок pHYs сразу после IHDR), чтобы программы открывали лист в размере А4. */
export async function png(c) {
  const a = new Uint8Array(await (await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'))).arrayBuffer()), p = new Uint8Array(21), v = new DataView(p.buffer);
  v.setUint32(0, 9); p.set([112, 72, 89, 115], 4); v.setUint32(8, 11811); v.setUint32(12, 11811); p[16] = 1; let r = 0xffffffff; for (const b of p.subarray(4, 17)) r = CRC[(r ^ b) & 255] ^ (r >>> 8); v.setUint32(17, (r ^ 0xffffffff) >>> 0);
  return new Blob([a.subarray(0, 33), p, a.subarray(33)], { type: 'image/png' });
}
