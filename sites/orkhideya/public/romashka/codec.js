// Ссылка на ромашку: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые ромашки откроются другими.
export const LISTS = { tone: ['white', 'blush', 'violet', 'sunny', 'wine'], scene: ['morning', 'evening', 'garden'] };
export const KEYS = Object.keys(LISTS), MIN = 3, MAX = 12, LIMIT = { name: 18, from: 30, text: 160, line: 60 };
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\n/g, ' ')].slice(0, n).join('').trim();
/** Строки поля → причины: пустые пропускаем, лишние отбрасываем. */
export const split = (t) => String(t || '').split('\n').map((x) => cut(x, LIMIT.line)).filter(Boolean).slice(0, MAX);
/** Байты: версия, цвет, место, затем через 0: имя, от кого, последние слова, причины. */
export const encode = (st) => b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), cut(st.text, LIMIT.text), ...st.lines.map((x) => cut(x, LIMIT.line)).filter(Boolean).slice(0, MAX)].join('\0'))]);
export function decode(k) {
  try { const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); if (a[0] !== 1) return null; const st = {}; if (!KEYS.every((q, i) => (st[q] = LISTS[q][a[i + 1]]))) return null; const [name, from, text, ...lines] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(3)).split('\0'), l = lines.map((x) => cut(x, LIMIT.line)).filter(Boolean).slice(0, MAX); return name && l.length >= MIN ? { ...st, name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text), lines: l } : null; } catch { return null; }
}
