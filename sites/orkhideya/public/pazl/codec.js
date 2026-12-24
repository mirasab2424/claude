// Ссылка на пазл: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые пазлы откроются другими.
export const LISTS = { tone: ['blush', 'wine', 'sky', 'violet', 'sun', 'ivory'], size: ['easy', 'medium', 'hard'] };
export const GRID = { easy: [3, 4], medium: [4, 5], hard: [5, 6] }, KEYS = Object.keys(LISTS), LIMIT = { name: 18, from: 30, text: 120 };
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\n/g, ' ')].slice(0, n).join('').trim();
/** Байты: версия, цвет, размер, узор вырубки, затем через 0: имя, от кого, слова. */
export const encode = (st) => b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), (st.seed || 0) & 255, ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), cut(st.text, LIMIT.text)].join('\0'))]);
export function decode(k) {
  try { const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); if (a[0] !== 1 || a.length < 6) return null; const st = { seed: a[3] }; if (!KEYS.every((q, i) => (st[q] = LISTS[q][a[i + 1]]))) return null; const [name, from, text] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(4)).split('\0'); return name && text !== undefined ? { ...st, name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text) } : null; } catch { return null; }
}
export function rng(seed) { let s = (seed + 1) * 2654435761 >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Стыки деталей: для каждой внутренней стороны знак выступа и его неровность. h — под деталью [ряд, столбец], v — справа от неё. */
export function edges(cols, rows, seed) { const R = rng(seed + cols * 31), one = () => ({ s: R() < 0.5 ? -1 : 1, a: 0.5 + (R() - 0.5) * 0.12, b: 0.21 + R() * 0.035, c: (R() - 0.5) * 0.05 }); return { h: Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, one)), v: Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, one)) }; }
