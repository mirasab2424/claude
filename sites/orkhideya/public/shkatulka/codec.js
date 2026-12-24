// Ссылка на шкатулку: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые шкатулки откроются не такими.
export const BODIES = ['walnut', 'black', 'ivory', 'wine', 'emerald', 'blush', 'navy'];
export const ORNAMENTS = ['vine', 'frame', 'horns'];
export const LININGS = ['wine', 'emerald', 'navy', 'blush', 'cream'];
export const FIGURES = ['rose', 'dancer', 'heart', 'orchid', 'sakura', 'tulips', 'basket', 'arch', 'bear', 'spruce', 'yurt'];
export const TONES = ['red', 'blush', 'white', 'lilac', 'sunny'];
export const FONTS = ['script', 'italic', 'serif'];
export const SCENES = ['evening', 'garden', 'night', 'morning'];
export const TUNES = ['elise', 'canon', 'spring', 'silent', 'birthday', 'jingle'];
export const LIMIT = { name: 24, from: 30, text: 240 };
export const LISTS = [['body', BODIES], ['ornament', ORNAMENTS], ['lining', LININGS], ['figure', FIGURES], ['tone', TONES], ['font', FONTS], ['scene', SCENES], ['tune', TUNES]];

const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Байты: версия, списки, затем имя, от кого и текст через 0. */
export function encode(st) {
  const s = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim();
  return b64([1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), ...new TextEncoder().encode([s(st.name, LIMIT.name), s(st.from, LIMIT.from), s(st.text, LIMIT.text)].join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 2) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i]; if (!(a[i + 1] < l.length)) return null; st[key] = l[a[i + 1]]; }
    const [name = '', from = '', text = ''] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 1)).split('\0'); if (!name) return null;
    return { ...st, name: [...name].slice(0, LIMIT.name).join(''), from: [...from].slice(0, LIMIT.from).join(''), text: [...text].slice(0, LIMIT.text).join('') };
  } catch { return null; }
}
