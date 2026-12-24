// Ссылка на небо: ?k=… . Порядок списков не менять, новое — только в конец: иначе старые ссылки покажут не то.
export const STYLES = ['night', 'wine', 'emerald', 'ink', 'cream'];
export const WREATHS = ['orchid', 'rose', 'peony', 'field', 'olive', 'none'];
export const EVENTS = ['birth', 'wedding', 'met', 'engaged', 'baby', 'other'];
export const LISTS = [['style', STYLES], ['wreath', WREATHS], ['event', EVENTS]];
/** Что показать на карте: линии созвездий, их названия, Млечный Путь. */
export const FLAGS = ['lines', 'names', 'milky'];
export const LIMIT = { name: 32, from: 30, text: 140 };
/** Готовое пожелание едет одним знаком, а текст берётся на языке получателя. */
export const READY = '\u0001';
export const MIN = Date.UTC(1900, 0, 1) / 6e4, MAX = Date.UTC(2050, 11, 31, 23, 59) / 6e4;
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), cut = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim();
/** local — минуты с 1970 года по местным часам, offset — сдвиг пояса в минутах (хранится, чтобы у получателя было то же небо). */
export function encode(st) {
  const t = Math.round(st.local - MIN), o = Math.round(st.offset / 15) + 64;
  return b64([1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), st.city, FLAGS.reduce((a, k, i) => a | (st[k] ? 1 << i : 0), 0), (t >>> 24) & 255, (t >>> 16) & 255, (t >>> 8) & 255, t & 255, o, ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), st.text === READY ? READY : cut(st.text, LIMIT.text)].join('\0'))]);
}
export function decode(k, cities = 24) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 9) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i], v = l[a[1 + i]]; if (v === undefined) return null; st[key] = v; }
    st.city = a[n + 1]; if (st.city >= cities) return null; FLAGS.forEach((f, i) => { st[f] = Boolean(a[n + 2] & (1 << i)); }); st.local = MIN + a[n + 3] * 16777216 + (a[n + 4] << 16) + (a[n + 5] << 8) + a[n + 6]; if (st.local > MAX) return null; st.offset = (a[n + 7] - 64) * 15;
    const p = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 8)).split('\0'); if (p.length !== 3 || !p[0]) return null;
    return { ...st, name: [...p[0]].slice(0, LIMIT.name).join(''), from: [...p[1]].slice(0, LIMIT.from).join(''), text: [...p[2]].slice(0, LIMIT.text).join('') };
  } catch { return null; }
}
