// Лист благодарности на холсте: экран, печать А4 и картинка для сторис рисуются одним кодом. Это личное спасибо: без гербов, номеров и печатей.
import { COLORS, pic } from '../toi/card.js?v=3';
export { COLORS };
export const A4 = { tall: [2480, 3508], wide: [3508, 2480] };
const M = { ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], kz: ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'] };
export const day = (d, lang) => { const [y, m, n] = (d || '').split('-').map(Number); return n ? (lang === 'kz' ? `${y} жылғы ${n} ${M.kz[m - 1]}` : `${n} ${M.ru[m - 1]} ${y}`) : ''; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
/** Перенос по словам; слово шире строки режется по буквам. */
function wrap(g, text, w) {
  const o = []; let q = ''; const wide = (s) => g.measureText(s).width > w;
  for (let x of text.split(/ +/)) { if (q && wide(`${q} ${x}`)) { o.push(q); q = ''; } while (!q && wide(x)) { let n = [...x].length - 1; while (n > 1 && wide([...x].slice(0, n).join(''))) n--; o.push([...x].slice(0, n).join('')); x = [...x].slice(n).join(''); } q = q ? `${q} ${x}` : x; }
  if (q) o.push(q); return o;
}
/** Ровные строки: сужаем колонку, пока число строк прежнее; короткие предлоги не остаются в конце. */
function even(g, text, w, glue) { const t = !glue ? text : text.replace(/(^|\s)(\S{1,2}) (?=\S)/g, '$1$2\u00a0'), o = wrap(g, t, w); let a = Math.max(w * 0.5, ...t.split(/ +/).map((x) => Math.min(w, g.measureText(x).width + 1))), b = w; if (o.length < 2) return o; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (wrap(g, t, m).length > o.length) a = m; else b = m; } return wrap(g, t, b); }
export async function draw(W, st, lang) {
  const tall = st.side === 'tall', H = W * (tall ? 3508 / 2480 : 2480 / 3508), c = canvas(W, H), g = c.getContext('2d'), u = Math.min(W, H) / 100, [paper, ink, gold] = COLORS[st.style], hello = lang === 'kz' ? 'Рақмет,' : 'Спасибо,', all = hello + st.name + st.from + st.text + 'Аә0';
  const [top, bot] = await Promise.all([pic(`t-${st.style}`), pic(`b-${st.style}`), document.fonts.load('italic 500 90px Corm', all), document.fonts.load('60px Yeseva', all), document.fonts.load('400 30px Golos', all + day('2026-12-25', lang))]);
  g.fillStyle = paper; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W * 0.45, H * 0.42, 0, W / 2, H / 2, Math.hypot(W, H) * 0.56); l.addColorStop(0, 'rgba(255,255,255,.10)'); l.addColorStop(1, 'rgba(0,0,0,.07)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  g.strokeStyle = gold; for (const [m, w] of [[4.2, 0.34], [5.4, 0.12]]) { g.lineWidth = u * w; g.strokeRect(u * m, u * m, W - u * m * 2, H - u * m * 2); }
  const half = (im, w, bottom) => { const s = im.width / 2, h = w * im.height / s, y = bottom ? H - h : 0; g.drawImage(im, 0, 0, s, im.height, 0, y, w, h); g.drawImage(im, s, 0, s, im.height, W - w, y, w, h); }; half(top, W * (tall ? 0.43 : 0.29)); half(bot, W * (tall ? 0.41 : 0.27), true);
  const cw = W * (tall ? 0.72 : 0.58), room = H * (tall ? 0.7 : 0.74), foot = [st.from, day(st.date, lang)].filter(Boolean); let rows, sum;
  for (let k = 1; k > 0.4; k -= 0.04) { // длинные слова уменьшаются целиком, пока лист не вместит всё
    rows = []; const add = (text, font, size, color, lh, gap, w = cw) => { g.font = font(size); even(g, text, w, w === cw && text === st.text).forEach((s, i) => rows.push({ s, f: font(size), color, h: size * lh, gap: i ? 0 : gap })); };
    const it = (s) => `italic 500 ${s}px Corm,Georgia,serif`, ye = (s) => `400 ${s}px Yeseva,Georgia,serif`, go = (s) => `400 ${s}px Golos,sans-serif`; let n = u * (tall ? 10.5 : 10); const nw = W * (tall ? 0.74 : 0.6); g.font = ye(n); const longest = Math.max(...st.name.split(' ').map((x) => g.measureText(x).width)); n = Math.max(u * 5, n * Math.min(1, nw / longest));
    add(hello, it, u * 8.5 * k, gold, 1.1, 0); add(st.name, ye, n * k, ink, 1.12, u * 0.6 * k, nw); add(st.text, it, u * (tall ? 6 : 5.6) * k, ink, 1.28, u * 5.5 * k); foot.forEach((s, i) => add(s, go, u * 3.2 * k, i || foot.length < 2 && s !== st.from ? gold : ink, 1.4, i ? u * 0.6 * k : u * 5.5 * k));
    sum = rows.reduce((a, r) => a + r.h + r.gap, 0); c.px = u * 6 * k; if (sum <= room) break;
  }
  let y = H * (tall ? 0.51 : 0.5) - sum / 2; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const r of rows) { y += r.gap; g.font = r.f; g.fillStyle = r.color; g.fillText(r.s, W / 2, y + r.h / 2); y += r.h; }
  return c;
}
/** Фон под лист: сторис, карточки на сайте. */
export const BACK = { ivory: ['#efe7d6', '#c9b592'], powder: ['#f6e0da', '#d6a7a9'], wine: ['#7a2b51', '#2c0719'], emerald: ['#397661', '#0b261e'], sky: ['#dbe6f3', '#96b1d2'] };
export function back(g, W, H, style) { const q = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.hypot(W, H) * 0.6), [a, b] = BACK[style]; q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); }
export function lay(g, im, x, y, w, rot = 0) { const h = w * im.height / im.width; g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = 'rgba(30,5,18,.42)'; g.shadowBlur = w * 0.07; g.shadowOffsetY = w * 0.035; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
export async function story(st, lang) {
  const c = canvas(1080, 1920), g = c.getContext('2d'), s = await draw(1400, st, lang), light = !['wine', 'emerald'].includes(st.style), logo = new Image(); back(g, 1080, 1920, st.style); lay(g, s, 540, st.side === 'tall' ? 880 : 860, st.side === 'tall' ? 960 : 1010);
  logo.src = new URL(`../img/logo${light ? '' : '-white'}.svg?v=3`, import.meta.url).href; try { await logo.decode(); g.drawImage(logo, 440, 1690, 200, 200 * (logo.height / logo.width || 0.5)); } catch { /* без логотипа тоже хорошо */ } return c;
}
