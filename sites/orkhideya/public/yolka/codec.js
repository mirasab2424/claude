// Ссылка на ёлку: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые ёлки откроются не такими.
export const TREES = ['green', 'snow', 'silver'];
export const COLORS = ['ruby', 'gold', 'ice', 'blush', 'emerald', 'royal'];
export const FLOWERS = ['roses', 'orchids', 'peonies', 'cotton', 'none'];
export const LIGHTS = ['warm', 'white', 'color'];
export const TOPS = ['star', 'orchid', 'bow'];
export const FONTS = ['script', 'italic', 'serif'];
export const SCENES = ['evening', 'forest', 'emerald', 'morning'];
export const TUNES = ['jingle', 'silent', 'elise', 'spring', 'canon', 'none'];
export const LISTS = [['tree', TREES], ['color', COLORS], ['flower', FLOWERS], ['light', LIGHTS], ['top', TOPS], ['font', FONTS], ['scene', SCENES], ['tune', TUNES]];
export const MAX = 7, LIMIT = { name: 14, wish: 120, from: 30, text: 240 };

const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim();
/** Байты: версия, списки, затем через 0: от кого, общее письмо и по два слова на шар — имя и пожелание. */
export function encode(st) {
  const balls = st.balls.filter((b) => cut(b.name, LIMIT.name)).slice(0, MAX);
  return b64([1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), ...new TextEncoder().encode([cut(st.from, LIMIT.from), cut(st.text, LIMIT.text), ...balls.flatMap((b) => [cut(b.name, LIMIT.name), cut(b.wish, LIMIT.wish)])].join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 4) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i]; if (!(a[i + 1] < l.length)) return null; st[key] = l[a[i + 1]]; }
    const [from, text, ...rest] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 1)).split('\0'), balls = [];
    for (let i = 0; i + 1 < rest.length && balls.length < MAX; i += 2) if (cut(rest[i], LIMIT.name)) balls.push({ name: cut(rest[i], LIMIT.name), wish: cut(rest[i + 1], LIMIT.wish) });
    return balls.length ? { ...st, from: cut(from, LIMIT.from), text: cut(text, LIMIT.text), balls } : null;
  } catch { return null; }
}
/** Сколько дней до Нового года по часам этого устройства. 0 — праздник уже идёт (1–14 января), иначе число дней; далеко от праздника — null. */
export function days(now = new Date()) {
  const m = now.getMonth(), d = now.getDate(); if (m === 0 && d <= 14) return 0; if (m !== 11) return null; return Math.round((new Date(now.getFullYear() + 1, 0, 1) - new Date(now.getFullYear(), m, d)) / 864e5);
}
