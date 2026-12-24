// Ссылка на календарь: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые календари откроются не такими.
export const STYLES = ['powder', 'ivory', 'emerald', 'wine', 'sky'];
export const VIEWS = ['year', 'phone'];
export const Y0 = 2020, Y1 = 2060, MAX = 12, LIMIT = { name: 32, from: 30, label: 24 };
export const LONG = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r\n]/g, ' ')].slice(0, n).join('').trim();
const good = (m, d) => m >= 1 && m <= 12 && d >= 1 && d <= LONG[m - 1];
/** Байты: версия, оформление, год − 2020, сколько дат, по два байта на дату (месяц, день), затем через 0: название, от кого, подписи дат. */
export function encode(st) {
  const marks = st.marks.filter((x) => good(x.m, x.d) && cut(x.label, LIMIT.label)).slice(0, MAX);
  return b64([1, Math.max(0, STYLES.indexOf(st.style)), Math.min(Y1, Math.max(Y0, st.year)) - Y0, marks.length, ...marks.flatMap((x) => [x.m, x.d]), ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), ...marks.map((x) => cut(x.label, LIMIT.label))].join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = a[3]; if (a[0] !== 1 || !STYLES[a[1]] || a[2] > Y1 - Y0 || !(n <= MAX) || a.length < 5 + n * 2) return null;
    const [name, from, ...labels] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(4 + n * 2)).split('\0'); if (from === undefined || labels.length !== n) return null;
    const marks = labels.map((label, i) => ({ m: a[4 + i * 2], d: a[5 + i * 2], label: cut(label, LIMIT.label) })); if (!marks.every((x) => good(x.m, x.d) && x.label)) return null;
    return { style: STYLES[a[1]], year: a[2] + Y0, name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), marks };
  } catch { return null; }
}
/** Какой год предложить: с октября уже следующий. */
export const nearYear = (now = new Date()) => Math.min(Y1, Math.max(Y0, now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0)));
/** Недели месяца с понедельника; 0 — пустая клетка. */
export function weeks(year, month) { const first = (new Date(year, month - 1, 1).getDay() + 6) % 7, n = new Date(year, month, 0).getDate(), out = []; for (let i = 0; i < first + n; i += 7) out.push(Array.from({ length: 7 }, (_, j) => { const d = i + j - first + 1; return d >= 1 && d <= n ? d : 0; })); return out; }
/** Праздники Казахстана с постоянной датой: «месяц-день». */
export const HOLIDAYS = ['1-1', '1-2', '1-7', '3-8', '3-21', '3-22', '3-23', '5-1', '5-7', '5-9', '7-6', '8-30', '10-25', '12-16'];
/** 29 февраля в обычный год отмечаем 28-го. */
export const real = (year, x) => ({ ...x, d: Math.min(x.d, new Date(year, x.m, 0).getDate()) });
