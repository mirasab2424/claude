// «Панно с именем»: стили, цвета и ссылка. Порядок в списках не менять, новое — в конец: на номерах держатся старые ссылки.
export const STYLES = { paper: ['night', 'emerald', 'powder'], lush: ['poppy', 'berry', 'sunny'] }, STYLE = Object.keys(STYLES);
export const FONTS = ['italic', 'script', 'serif'];
export const LIMIT = { name: 24, from: 30, text: 160 };
const cut = (s, n) => [...String(s || '').replace(/[\u0000-\u001f]/g, ' ')].slice(0, n).join('');
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Байты: стиль и цвета, шрифт, раскладка, затем имя, от кого, слова (длина и текст). */
export function encode({ name, from, text, style, theme, font, seed }) {
  const out = [STYLE.indexOf(style) * 16 + STYLES[style].indexOf(theme), FONTS.indexOf(font), seed & 255];
  for (const [s, n] of [[name, LIMIT.name], [from, LIMIT.from], [text, LIMIT.text]]) { const b = new TextEncoder().encode(cut(s, n).trim()); out.push(b.length >> 8, b.length & 255, ...b); }
  return b64(out);
}
export function decode(k) {
  try {
    const a = unb64(k), style = STYLE[a[0] >> 4], theme = STYLES[style]?.[a[0] & 15], font = FONTS[a[1]]; let i = 3; if (!theme || !font || a.length < 9) return null;
    const read = (n) => { const len = a[i] * 256 + a[i + 1]; i += 2; if (!(i + len <= a.length)) throw 0; i += len; return cut(new TextDecoder('utf-8', { fatal: true }).decode(a.slice(i - len, i)), n); };
    const name = read(LIMIT.name), from = read(LIMIT.from), text = read(LIMIT.text); return name.trim() && i === a.length ? { style, theme, font, seed: a[2], name, from, text } : null;
  } catch { return null; }
}
