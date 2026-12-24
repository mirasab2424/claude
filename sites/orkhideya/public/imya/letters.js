// Азбука цветов: буква → цветок и нота; имя → букет; письмо ↔ короткая строка для ссылки. Без DOM, проверяется в node (tools/check_letters.mjs).
const GROUPS = {
  rose: 'РАЖҰЫRAV', orchid: 'ОӨЯУӘOYU', tulip: 'ТҚИШЭTIQZ', peony: 'ПЕДЮPED', gerbera: 'ГҒНФЦGNFJ', chrys: 'ХҺСЙБЬХЪЩHSBCX', lily: 'ЛМІКЗВЧҢҮLMKW',
};
export const TYPES = Object.keys(GROUPS);
const MAP = {}; for (const t of TYPES) for (const c of GROUPS[t]) MAP[c] ??= t;
export const MAX_LETTERS = 16;

/** Оттенки подобраны вместе: любое имя выглядит цельным букетом. */
export const PALETTES = {
  soft: { dot: '#ef94b3', colors: { rose: 'pink', orchid: 'white', tulip: 'white', peony: 'pink', gerbera: 'pink', chrys: 'white', lily: 'pink' }, greens: ['eucalyptus'], wrap: 'lilac' },
  berry: { dot: '#a8164f', colors: { rose: 'red', orchid: 'magenta', tulip: 'purple', peony: 'crimson', gerbera: 'pink', chrys: 'lilac', lily: 'pink' }, greens: ['eucalyptus'], wrap: 'black' },
  sunny: { dot: '#f36a1d', colors: { rose: 'peach', orchid: 'lemon', tulip: 'yellow', peony: 'white', gerbera: 'orange', chrys: 'yellow', lily: 'white' }, greens: ['fern'], wrap: 'kraft' },
  white: { dot: '#fffdf6', colors: { rose: 'white', orchid: 'white', tulip: 'white', peony: 'white', gerbera: 'yellow', chrys: 'white', lily: 'white' }, greens: ['eucalyptus', 'gypsophila'], wrap: 'green' },
};
export const SCENES = ['evening', 'morning', 'winter'];

const up = (c) => (c === 'ё' || c === 'Ё' ? 'Е' : c.toLocaleUpperCase('ru')).normalize('NFC')[0];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; // мажорная пентатоника: любые буквы звучат в лад
const noteOf = (c, i) => SCALE[(c.codePointAt(0) * 7 + i * 3) % SCALE.length];

/** Имя → цветы по буквам. Если букв чётное число, в конце добавляется орхидея от магазина. */
export function flowersOf(name, palette = 'soft') {
  const p = PALETTES[palette] || PALETTES.soft, out = [];
  for (const raw of name.normalize('NFC')) { const c = up(raw), type = MAP[c]; if (type && out.length < MAX_LETTERS) out.push({ letter: c, type, color: p.colors[type], note: noteOf(c, out.length) }); }
  if (out.length && out.length % 2 === 0) out.push({ letter: '', gift: true, type: 'orchid', color: p.colors.orchid, note: 12 });
  return out;
}
/** То же в виде, который понимает buildBouquet и конструктор. */
export function specOf(flowers, palette) {
  const p = PALETTES[palette] || PALETTES.soft, n = new Map();
  for (const f of flowers) n.set(f.type, (n.get(f.type) || 0) + 1);
  return { flowers: [...n].map(([type, count]) => ({ type, color: p.colors[type], count })), greens: p.greens, wrap: p.wrap };
}
export const alphabet = (kz) => Object.fromEntries(TYPES.map((t) => [t, [...new Set(GROUPS[t])].filter((c) => (kz ? /[А-ЯӘҒҚҢӨҰҮҺІ]/ : /[А-Я]/).test(c))]));

/* ---------- письмо в ссылке ----------
   Хостинг при первом заходе перезагружает страницу и теряет всё после «#», поэтому письмо едет в ?k=…
   Кириллица кодируется одним байтом на знак, со смайликами — обычным UTF-8. */
const TABLE = '\u0000\n !"%&\'()*+,-./0123456789:;=?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz«»—–…№АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘҒҚҢӨҰҮҺІәғқңөұүһі';
const INDEX = new Map([...TABLE].map((c, i) => [c, i]));
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const LIMIT = { name: 24, from: 30, text: 240 };
const cut = (s, n) => [...String(s || '').replace(/\u0000/g, '')].slice(0, n).join('');

export function encode({ name, from, text, palette, scene }) {
  const body = [cut(name, LIMIT.name), cut(from, LIMIT.from), cut(text, LIMIT.text)].join('\u0000');
  const look = Math.max(0, Object.keys(PALETTES).indexOf(palette)) * 8 + Math.max(0, SCENES.indexOf(scene));
  const short = [...body].every((c) => INDEX.has(c));
  return b64([look + (short ? 0 : 128), ...(short ? [...body].map((c) => INDEX.get(c)) : new TextEncoder().encode(body))]);
}
export function decode(k) {
  try {
    const [head, ...rest] = unb64(k); if (head === undefined) return null;
    const body = head & 128 ? new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(rest)) : rest.map((i) => { if (i >= TABLE.length) throw 0; return TABLE[i]; }).join('');
    const [name = '', from = '', text = ''] = body.split('\u0000'), look = head & 127;
    const palette = Object.keys(PALETTES)[look >> 3], scene = SCENES[look & 7];
    if (!palette || !scene || !flowersOf(name).length) return null;
    return { name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text), palette, scene };
  } catch { return null; }
}
