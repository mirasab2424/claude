// Ссылка на книжку обещаний: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые книжки откроются другими.
export const LISTS = { style: ['wine', 'powder', 'ivory', 'emerald', 'sky'] };
export const KEYS = Object.keys(LISTS), MIN = 3, MAX = 8, LIMIT = { name: 18, from: 30, line: 70 };
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\n/g, ' ')].slice(0, n).join('').trim();
/** Строки поля → обещания: пустые пропускаем, лишние отбрасываем. */
export const split = (t) => String(t || '').split('\n').map((x) => cut(x, LIMIT.line)).filter(Boolean).slice(0, MAX);
/** Байты: версия, оформление, затем через 0: имя, от кого, обещания. */
export const encode = (st) => b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), ...st.lines.map((x) => cut(x, LIMIT.line)).filter(Boolean).slice(0, MAX)].join('\0'))]);
export function decode(k) {
  try { const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); if (a[0] !== 1) return null; const st = {}; if (!KEYS.every((q, i) => (st[q] = LISTS[q][a[i + 1]]))) return null; const [name, from, ...lines] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(1 + KEYS.length)).split('\0'), l = lines.map((x) => cut(x, LIMIT.line)).filter(Boolean).slice(0, MAX); return name && l.length >= MIN ? { ...st, name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), lines: l } : null; } catch { return null; }
}
