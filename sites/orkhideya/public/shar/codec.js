// «Цветы под стеклом»: из чего собирается шар и как он едет в ссылке. Порядок списков не менять, новое — в конец: на нём держатся старые ссылки.
export const INSIDE = ['rose', 'orchid', 'vase', 'tulips', 'meadow', 'bear', 'spruce', 'house', 'sakura', 'heart', 'cake', 'yurt', 'arch', 'basket'];
export const GLASS = ['globe', 'dome'];
export const BASES = ['walnut', 'marble', 'gold', 'black'];
export const AIR = ['snow', 'petals', 'gold'];
export const SCENES = ['evening', 'morning', 'winter', 'garden'];
export const TONES = ['red', 'blush', 'white', 'lilac', 'sunny'];
export const TUNES = ['elise', 'silent', 'jingle', 'birthday', 'none', 'spring', 'canon'];
export const LIMIT = { name: 24, from: 30, text: 240 };
const LISTS = [['inside', INSIDE], ['glass', GLASS], ['base', BASES], ['air', AIR], ['scene', SCENES], ['tone', TONES], ['tune', TUNES]];
const VERSION = 1, cut = (s, n) => [...String(s || '').replace(/\u0000/g, '')].slice(0, n).join('');
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** По байту на каждый список, дальше имя, от кого и текст через ноль. */
export function encode(st) {
  const text = ['name', 'from', 'text'].map((k) => cut(st[k], LIMIT[k])).join('\u0000');
  return b64([VERSION, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), ...new TextEncoder().encode(text)]);
}
export function decode(k) {
  try {
    const a = unb64(k), n = LISTS.length + 1; if (a[0] !== VERSION || a.length < n) return null;
    const out = {}; for (const [i, [key, list]] of LISTS.entries()) { if (!list[a[i + 1]]) return null; out[key] = list[a[i + 1]]; }
    const [name = '', from = '', text = ''] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n)).split('\u0000');
    return { ...out, name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text) };
  } catch { return null; }
}
