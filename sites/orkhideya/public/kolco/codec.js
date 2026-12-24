// Ссылка на предложение: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые ссылки откроются не такими.
export const JEWELS = ['solitaire', 'halo', 'pave', 'trinity', 'flower', 'earrings'];
export const METALS = ['gold', 'rose', 'white'];
export const STONES = ['diamond', 'sapphire', 'emerald', 'ruby', 'pink'];
export const CUTS = ['round', 'oval', 'cushion', 'emerald'];
export const SHAPES = ['square', 'round', 'octagon'];
export const VELVETS = ['wine', 'navy', 'emerald', 'black', 'blush', 'cream'];
export const TONES = ['red', 'blush', 'white', 'lilac', 'peach'];
export const FONTS = ['script', 'italic', 'serif'];
export const SCENES = ['evening', 'garden', 'night', 'morning'];
export const TUNES = ['canon', 'elise', 'spring', 'silent', 'none'];
export const LIMIT = { name: 24, from: 30, ask: 60, text: 240, phone: 15 };
export const LISTS = [['jewel', JEWELS], ['metal', METALS], ['stone', STONES], ['cut', CUTS], ['shape', SHAPES], ['velvet', VELVETS], ['tone', TONES], ['font', FONTS], ['scene', SCENES], ['tune', TUNES]];
export const WORDS = ['name', 'from', 'ask', 'text', 'phone'];

/** Номер для ответа: казахстанский 8… превращается в 7…; непохожее на номер — пусто. */
export function digits(x) { const d = String(x || '').replace(/\D/g, ''), n = d.length === 11 && d[0] === '8' ? '7' + d.slice(1) : d.length === 10 && d[0] === '7' ? '7' + d : d; return n.length >= 10 && n.length <= 15 ? n : ''; }
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Байты: версия, списки, затем слова через 0. */
export function encode(st) {
  const s = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim();
  return b64([1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), ...new TextEncoder().encode(WORDS.map((k) => s(k === 'phone' ? digits(st.phone) : st[k], LIMIT[k])).join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 2) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i]; if (!(a[i + 1] < l.length)) return null; st[key] = l[a[i + 1]]; }
    const p = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 1)).split('\0'); if (!p[0]) return null; WORDS.forEach((w, i) => { st[w] = [...(p[i] || '')].slice(0, LIMIT[w]).join(''); }); st.phone = digits(st.phone); return st;
  } catch { return null; }
}
