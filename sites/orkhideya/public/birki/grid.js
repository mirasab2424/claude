// Раскладка листа А4 в миллиметрах и разбор списка имён. Без браузера: проверяет tools/check_birki.mjs.
export const TYPES = ['tag', 'sticker', 'place'], STYLES = ['powder', 'ivory', 'emerald', 'wine', 'sky'], MAX = 60, LONG = 60, LINE = 60;
export const PAGE = [210, 297];
/** Ширина и высота одной детали, число столбцов и рядов, зазор между деталями. Карточка рассадки складывается пополам. */
export const GRID = { tag: { w: 60, h: 90, cols: 3, rows: 3, gap: 0 }, sticker: { w: 58, h: 58, cols: 3, rows: 4, gap: 5 }, place: { w: 90, h: 90, cols: 2, rows: 3, gap: 0 } };
export const per = (type) => GRID[type].cols * GRID[type].rows;
/** Места деталей на листе: [x, y] левого верхнего угла, мм. */
export function cells(type) {
  const { w, h, cols, rows, gap } = GRID[type], x0 = (PAGE[0] - cols * w - (cols - 1) * gap) / 2, y0 = (PAGE[1] - rows * h - (rows - 1) * gap) / 2;
  return Array.from({ length: cols * rows }, (_, i) => [x0 + (i % cols) * (w + gap), y0 + Math.floor(i / cols) * (h + gap)]);
}
export const cut = (s, n) => [...String(s)].slice(0, n).join('').trim();
/** Имена по одному на строку; после «;» — подпись под именем. all — сколько строк было всего. */
export function parse(text) {
  const rows = String(text).split(/\r?\n/).map((r) => r.replace(/\s+/g, ' ').trim()).filter((r) => r.replace(/;/g, '').trim());
  return { all: rows.length, items: rows.slice(0, MAX).map((r) => { const at = r.indexOf(';'); return { name: cut(at < 0 ? r : r.slice(0, at), LONG), sub: at < 0 ? '' : cut(r.slice(at + 1), LONG) }; }) };
}
/** Листы: массив массивов деталей. Без имён — один лист пустых, чтобы подписать от руки; fill повторяет список до края последнего листа. */
export function sheets(type, items, fill) {
  const n = per(type); if (!items.length) return [Array(n).fill(null)];
  const total = fill ? Math.ceil(items.length / n) * n : items.length, list = Array.from({ length: total }, (_, i) => items[i % items.length]);
  return Array.from({ length: Math.ceil(total / n) }, (_, i) => list.slice(i * n, (i + 1) * n));
}
