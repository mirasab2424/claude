// Календарь на холсте: лист на год (А4 или А3) и обои на телефон с одним месяцем.
import { COLORS, HORN, pic } from '../toi/card.js?v=3';
import { weeks, HOLIDAYS, real } from './codec.js?v=1';
export const MONTHS = { ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'], kz: ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'] };
const OF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], WEEK = { ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], kz: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'] };
export const dayName = (x, lang) => (lang === 'kz' ? `${x.d} ${MONTHS.kz[x.m - 1].toLowerCase()}` : `${x.d} ${OF[x.m - 1]}`);
const fonts = (t) => Promise.all([document.fonts.load('italic 500 90px Corm', t + 'Аә'), document.fonts.load('60px Yeseva', t + 'Аә0'), document.fonts.load('400 30px Golos', t + 'Аә0'), document.fonts.load('600 30px Golos', 'Аә0')]);
const logos = {}; async function mark(dark) { return (logos[dark] ??= (async () => { const i = new Image(); i.src = new URL(`../img/logo${dark ? '-white' : ''}.svg?v=3`, import.meta.url).href; await i.decode(); return i; })()); }
/** Строка по центру, ужатая до ширины. */
function line(g, text, x, y, wide) { const w = g.measureText(text).width, f = w > wide ? wide / w : 1; g.save(); g.translate(x, y); g.scale(f, f); g.fillText(text, 0, 0); g.restore(); }
/** Букеты по углам листа: доля ширины у верхних и нижних. */
async function corners(g, W, H, style, [tl, tr, br, bl]) {
  const [t, b] = await Promise.all([pic(`t-${style}`), pic(`b-${style}`)]), put = (im, side, w, x, bottom) => { if (!w) return; const sw = im.width / 2, h = w * im.height / sw; g.drawImage(im, side * sw, 0, sw, im.height, x, bottom ? H - h : 0, w, h); };
  put(t, 0, tl * W, 0, false); put(t, 1, tr * W, W - tr * W, false); put(b, 1, br * W, W - br * W, true); put(b, 0, bl * W, 0, true);
}
/** Сетка месяца: x, y — левый верх, w — ширина, row — высота строки. Возвращает низ. */
function grid(g, { year, month, x, y, w, row, size, marks, lang, C, head = true }) {
  const [paper, ink, gold] = C, col = w / 7, at = (i) => x + col * (i + 0.5), fest = new Set(HOLIDAYS), mine = new Map(marks.filter((q) => q.m === month).map((q) => [q.d, q])); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (head) { g.font = `400 ${size * 0.78}px Golos`; WEEK[lang].forEach((d, i) => { g.globalAlpha = 0.66; g.fillStyle = i > 4 ? gold : ink; g.fillText(d, at(i), y + row / 2); }); g.globalAlpha = 1; y += row; }
  weeks(year, month).forEach((ds, r) => ds.forEach((d, i) => { if (!d) return; const cx = at(i), cy = y + row * (r + 0.5), m = mine.has(d), f = fest.has(`${month}-${d}`), R = Math.min(col, row) * 0.5; if (m) { g.fillStyle = gold; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = paper; g.font = `600 ${size}px Golos`; } else { g.fillStyle = f || i > 4 ? gold : ink; g.font = `${f ? 600 : 400} ${size}px Golos`; } g.fillText(String(d), cx, cy + size * 0.06); if (f && !m) { g.fillStyle = gold; g.fillRect(cx - size * 0.45, cy + size * 0.62, size * 0.9, Math.max(1, size * 0.07)); } }));
  return y + row * weeks(year, month).length;
}
const sheet = (W, H) => Object.assign(document.createElement('canvas'), { width: W, height: H });
const horn = (g, x, y, s, color) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = color; g.lineWidth = 0.05; g.lineCap = 'round'; g.stroke(new Path2D(HORN)); g.restore(); };

/** Лист на год, пропорции А4. st: { style, year, name, from, marks }. */
export async function yearPage(W, st, lang) {
  const H = Math.round(W * 1.41421), c = sheet(W, H), g = c.getContext('2d'), C = COLORS[st.style], [paper, ink, gold] = C, u = W / 1000, dark = ['emerald', 'wine'].includes(st.style), marks = st.marks.map((x) => real(st.year, x)); await fonts(st.name + st.marks.map((x) => x.label).join(''));
  g.fillStyle = paper; g.fillRect(0, 0, W, H); await corners(g, W, H, st.style, [0.4, 0.33, 0.27, 0.23]);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.font = `400 ${118 * u}px Yeseva`; g.fillText(String(st.year), W / 2, 176 * u); if (st.name) { g.fillStyle = gold; g.font = `italic 500 ${62 * u}px Corm`; line(g, st.name, W / 2, 246 * u, 470 * u); } else horn(g, W / 2, 226 * u, 30 * u, gold);
  const X = 92 * u, gap = 52 * u, w = (W - X * 2 - gap * 2) / 3, rows = marks.length ? Math.ceil(marks.length / 2) : 0, top = 330 * u, step = (rows > 4 ? 214 : 222) * u, row = (rows > 4 ? 23 : 24) * u;
  for (let i = 0; i < 12; i++) { const x = X + (i % 3) * (w + gap), y = top + Math.floor(i / 3) * step; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.font = `400 ${27 * u}px Yeseva`; g.fillText(MONTHS[lang][i], x + w / 2, y + 16 * u); grid(g, { year: st.year, month: i + 1, x, y: y + 28 * u, w, row, size: 15.5 * u, marks, lang, C }); }
  const list = [...marks].sort((a, b) => a.m - b.m || a.d - b.d), y0 = top + step * 4 + 6 * u, half = Math.ceil(list.length / 2), one = list.length < 4; g.textBaseline = 'middle';
  list.forEach((x, i) => { const left = one ? 330 * u : i < half ? 236 * u : 512 * u, y = y0 + (one ? i : i % half) * 26 * u; g.textAlign = 'left'; g.font = `600 ${17 * u}px Golos`; g.fillStyle = gold; const day = dayName(x, lang); g.fillText(day, left, y); const dw = g.measureText(day).width + 10 * u; g.fillStyle = ink; g.font = `400 ${17 * u}px Golos`; const room = (one ? 340 : 262) * u - dw, tw = g.measureText(x.label).width; g.save(); g.translate(left + dw, y); if (tw > room) g.scale(room / tw, room / tw); g.fillText(x.label, 0, 0); g.restore(); });
  const im = await mark(dark); g.drawImage(im, W / 2 - 42 * u, H - 62 * u, 84 * u, 43 * u); return c;
}
/** Обои на телефон: место под часы сверху, месяц посередине, даты месяца под ним. */
export async function phonePage(W, H, st, month, lang) {
  const c = sheet(W, H), g = c.getContext('2d'), C = COLORS[st.style], [paper, ink, gold] = C, u = W / 1080, marks = st.marks.map((x) => real(st.year, x)), now = marks.filter((x) => x.m === month).sort((a, b) => a.d - b.d).slice(0, 4); await fonts(st.name + marks.map((x) => x.label).join(''));
  g.fillStyle = paper; g.fillRect(0, 0, W, H); await corners(g, W, H, st.style, [0, 0, 0.74, 0.5]); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const y = H * 0.37;
  g.fillStyle = ink; g.font = `400 ${104 * u}px Yeseva`; line(g, MONTHS[lang][month - 1], W / 2, y, W * 0.8); g.fillStyle = gold; g.font = `italic 500 ${58 * u}px Corm`; line(g, st.name ? `${st.name}, ${st.year}` : String(st.year), W / 2, y + 82 * u, W * 0.8);
  let b = grid(g, { year: st.year, month, x: 96 * u, y: y + 124 * u, w: W - 192 * u, row: 92 * u, size: 44 * u, marks, lang, C }) + 58 * u; g.textBaseline = 'middle'; g.textAlign = 'center';
  for (const x of now) { g.font = `400 ${36 * u}px Golos`; g.fillStyle = ink; line(g, `${dayName(x, lang)}: ${x.label}`, W / 2, b, W * 0.72); b += 54 * u; } return c;
}
