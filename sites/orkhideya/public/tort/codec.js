// Ссылка на торт: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые торты откроются не такими.
export const TIERS = ['two', 'one', 'three'];
export const FINISH = ['smooth', 'drip', 'ribs', 'vintage', 'naked', 'ombre'];
export const CREAMS = ['ivory', 'blush', 'lilac', 'mint', 'sky', 'cocoa'];
export const DECOR = ['flowers', 'berries', 'orchids'];
export const TONES = ['blush', 'red', 'white', 'lilac', 'sunny'];
export const CANDLES = ['n5', 'n3', 'n7', 'n9', 'n12'];
export const FONTS = ['script', 'italic', 'serif'];
export const SCENES = ['evening', 'garden', 'night', 'morning'];
export const TUNES = ['birthday', 'elise', 'silent', 'jingle', 'none', 'spring', 'canon'];
export const LIMIT = { name: 24, from: 30, text: 240 };
export const LISTS = [['tiers', TIERS], ['finish', FINISH], ['cream', CREAMS], ['decor', DECOR], ['tone', TONES], ['candles', CANDLES], ['font', FONTS], ['scene', SCENES], ['tune', TUNES]];

/** Возраст цифрами на торте: 0 — без цифр, самое большее 120. */
export const years = (x) => Math.max(0, Math.min(120, Math.floor(+x) || 0));
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Байты: версия, списки, возраст, затем имя, от кого и текст через 0. */
export function encode(st) {
  const s = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim();
  return b64([1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), years(st.age), ...new TextEncoder().encode([s(st.name, LIMIT.name), s(st.from, LIMIT.from), s(st.text, LIMIT.text)].join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 3) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i]; if (!(a[i + 1] < l.length)) return null; st[key] = l[a[i + 1]]; }
    st.age = years(a[n + 1]); const [name = '', from = '', text = ''] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 2)).split('\0'); if (!name) return null;
    return { ...st, name: [...name].slice(0, LIMIT.name).join(''), from: [...from].slice(0, LIMIT.from).join(''), text: [...text].slice(0, LIMIT.text).join('') };
  } catch { return null; }
}
