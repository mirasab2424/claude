// Ссылка на «Нашу историю»: ?k=… . Порядок в STYLES не менять, новое — только в конец: иначе старые истории откроются другими.
export const STYLES = ['wine', 'powder', 'emerald', 'sky'], MIN = 3, MAX = 8, LIMIT = { name: 36, from: 30, text: 180, line: 48 };
const DAY = 864e5, ZERO = Date.UTC(1900, 0, 1), TOP = 65535;
export const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\n/g, ' ')].slice(0, n).join('').trim();
/** 'гггг-мм-дд' ↔ число дней от 1900 года; неверная дата → -1. */
export const toNum = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return -1; const t = Date.UTC(+m[1], m[2] - 1, +m[3]), n = Math.round((t - ZERO) / DAY); return new Date(t).toISOString().slice(0, 10) === iso && n >= 0 && n <= TOP ? n : -1; };
export const toIso = (n) => new Date(ZERO + n * DAY).toISOString().slice(0, 10);
/** Заполненные события по порядку дат. */
export const clean = (list) => (list || []).map((x) => ({ date: x.date, line: cut(x.line, LIMIT.line) })).filter((x) => x.line && toNum(x.date) >= 0).sort((a, b) => toNum(a.date) - toNum(b.date)).slice(0, MAX);
/** Сколько календарных дней от первой даты до today (Date, по часам человека). */
export const daysFrom = (iso, today = new Date()) => Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - ZERO) / DAY) - toNum(iso);
/** Байты: версия, оформление, число дат, даты по два байта, затем через 0: имена, от кого, слова, подписи. */
export function encode(st) {
  const l = clean(st.list), a = [1, Math.max(0, STYLES.indexOf(st.style)), l.length, ...l.flatMap((x) => { const n = toNum(x.date); return [n >> 8, n & 255]; }), ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), cut(st.text, LIMIT.text), ...l.map((x) => x.line)].join('\0'))];
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = a[2]; if (a[0] !== 1 || !STYLES[a[1]] || n < MIN || n > MAX) return null;
    const [name, from, text, ...lines] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(3 + n * 2)).split('\0');
    const list = clean(lines.slice(0, n).map((line, i) => ({ line, date: toIso(a[3 + i * 2] * 256 + a[4 + i * 2]) }))); return cut(name, LIMIT.name) && list.length >= MIN ? { style: STYLES[a[1]], name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text), list } : null;
  } catch { return null; }
}
