// Азбука цветов: буква → цветок и нота; имя → букет; письмо ↔ короткая строка для ссылки. Без DOM, проверяется в node (tools/check_letters.mjs).
const GROUPS = {
  rose: 'РАЖҰЫRAV', orchid: 'ОӨЯУӘOYU', tulip: 'ТҚИШЭTIQZ', peony: 'ПЕДЮPED', gerbera: 'ГҒНФЦGNFJ', chrys: 'ХҺСЙБЬХЪЩHSBCX', lily: 'ЛМІКЗВЧҢҮLMKW',
};
// Вторая азбука: 18 цветов, где можно — на ту же букву (Р — роза, И — ирис). Первая остаётся для писем, отправленных раньше.
const GROUPS2 = {
  rose: 'РR', peony: 'ПЫPY', tulip: 'ТЦTQ', chrys: 'ХҺЖШHJ', gerbera: 'ГҒЩG', lily: 'ЛLW', orchid: 'ОӨЮФOF', anemone: 'АA', alstroemeria: 'ЯӘ', eustoma: 'ЕЭE', calla: 'КҚKC', iris: 'ИІЙIX', ranunculus: 'НҢЗNZ', camomile: 'МЧЪЬM', sunflower: 'СS', hydrangea: 'ДD', carnation: 'ВV', sprayrose: 'БУҮҰBU',
};
export const ABC = 2, TYPES = Object.keys(GROUPS2);
const mapOf = (g) => { const m = {}; for (const t in g) for (const c of g[t]) m[c] ??= t; return m; }, MAPS = [null, mapOf(GROUPS), mapOf(GROUPS2)];
export const MAX_LETTERS = 16;

/** Оттенки подобраны вместе: любое имя выглядит цельным букетом. */
export const PALETTES = {
  soft: { dot: '#ef94b3', colors: { rose: 'pink', orchid: 'white', tulip: 'white', peony: 'pink', gerbera: 'pink', chrys: 'white', lily: 'pink', sprayrose: 'cream', eustoma: 'white', ranunculus: 'peach', hydrangea: 'pink', carnation: 'pink', alstroemeria: 'pink', anemone: 'white', calla: 'white', sunflower: 'lemon', iris: 'white', camomile: 'white' }, greens: ['eucalyptus'], wrap: 'lilac' },
  berry: { dot: '#a8164f', colors: { rose: 'red', orchid: 'magenta', tulip: 'purple', peony: 'crimson', gerbera: 'pink', chrys: 'lilac', lily: 'pink', sprayrose: 'red', eustoma: 'violet', ranunculus: 'burgundy', hydrangea: 'lilac', carnation: 'red', alstroemeria: 'violet', anemone: 'burgundy', calla: 'plum', sunflower: 'yellow', iris: 'violet', camomile: 'white' }, greens: ['eucalyptus'], wrap: 'black' },
  sunny: { dot: '#f36a1d', colors: { rose: 'peach', orchid: 'lemon', tulip: 'yellow', peony: 'white', gerbera: 'orange', chrys: 'yellow', lily: 'white', sprayrose: 'peach', eustoma: 'white', ranunculus: 'yellow', hydrangea: 'green', carnation: 'white', alstroemeria: 'orange', anemone: 'white', calla: 'yellow', sunflower: 'yellow', iris: 'blue', camomile: 'white' }, greens: ['fern'], wrap: 'kraft' },
  white: { dot: '#fffdf6', colors: { rose: 'white', orchid: 'white', tulip: 'white', peony: 'white', gerbera: 'yellow', chrys: 'white', lily: 'white', sprayrose: 'cream', eustoma: 'white', ranunculus: 'white', hydrangea: 'white', carnation: 'white', alstroemeria: 'white', anemone: 'white', calla: 'white', sunflower: 'lemon', iris: 'white', camomile: 'white' }, greens: ['eucalyptus', 'gypsophila'], wrap: 'green' },
  // порядок не менять: номер палитры лежит в ссылке, новые — только в конец (места хватит на 16)
  sky: { dot: '#6f8fd6', colors: { rose: 'white', orchid: 'white', tulip: 'purple', peony: 'white', gerbera: 'white', chrys: 'lilac', lily: 'white', sprayrose: 'cream', eustoma: 'violet', ranunculus: 'white', hydrangea: 'blue', carnation: 'moon', alstroemeria: 'violet', anemone: 'blue', calla: 'white', sunflower: 'lemon', iris: 'blue', camomile: 'white' }, greens: ['eucalyptus'], wrap: 'sky' },
  coral: { dot: '#f27a66', colors: { rose: 'coral', orchid: 'peach', tulip: 'orange', peony: 'coral', gerbera: 'peach', chrys: 'bronze', lily: 'orange', sprayrose: 'peach', eustoma: 'pink', ranunculus: 'peach', hydrangea: 'pink', carnation: 'pink', alstroemeria: 'orange', anemone: 'red', calla: 'pink', sunflower: 'lemon', iris: 'yellow', camomile: 'white' }, greens: ['olive'], wrap: 'white' },
  wine: { dot: '#6b0c28', colors: { rose: 'burgundy', orchid: 'blush', tulip: 'red', peony: 'crimson', gerbera: 'red', chrys: 'bronze', lily: 'white', sprayrose: 'red', eustoma: 'edge', ranunculus: 'burgundy', hydrangea: 'green', carnation: 'red', alstroemeria: 'pink', anemone: 'burgundy', calla: 'plum', sunflower: 'yellow', iris: 'white', camomile: 'white' }, greens: ['olive', 'pampas'], wrap: 'wine' },
};
export const SCENES = ['evening', 'morning', 'winter', 'garden'];

const up = (c) => (c === 'ё' || c === 'Ё' ? 'Е' : c.toLocaleUpperCase('ru')).normalize('NFC')[0];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; // мажорная пентатоника: любые буквы звучат в лад
const noteOf = (c, i) => SCALE[(c.codePointAt(0) * 7 + i * 3) % SCALE.length];

/** Имя → цветы по буквам. Если букв чётное число, в конце добавляется орхидея от магазина. */
export function flowersOf(name, palette = 'soft', abc = ABC) {
  const p = PALETTES[palette] || PALETTES.soft, out = [];
  for (const raw of name.normalize('NFC')) { const c = up(raw), type = MAPS[abc][c]; if (type && out.length < MAX_LETTERS) out.push({ letter: c, type, color: p.colors[type], note: noteOf(c, out.length) }); }
  if (out.length && out.length % 2 === 0) out.push({ letter: '', gift: true, type: 'orchid', color: p.colors.orchid, note: 12 });
  return out;
}
/** То же в виде, который понимает buildBouquet и конструктор. */
export function specOf(flowers, palette) {
  const p = PALETTES[palette] || PALETTES.soft, n = new Map();
  for (const f of flowers) n.set(f.type, (n.get(f.type) || 0) + 1);
  return { flowers: [...n].map(([type, count]) => ({ type, color: p.colors[type], count })), greens: p.greens, wrap: p.wrap };
}
export const alphabet = (kz) => Object.fromEntries(TYPES.map((t) => [t, [...new Set(GROUPS2[t])].filter((c) => (kz ? /[А-ЯӘҒҚҢӨҰҮҺІ]/ : /[А-Я]/).test(c))]));

/* ---------- письмо в ссылке ----------
   Хостинг при первом заходе перезагружает страницу и теряет всё после «#», поэтому письмо едет в ?k=…
   Кириллица кодируется одним байтом на знак, со смайликами — обычным UTF-8. */
const TABLE = '\u0000\n !"%&\'()*+,-./0123456789:;=?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz«»—–…№АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘҒҚҢӨҰҮҺІәғқңөұүһі';
const INDEX = new Map([...TABLE].map((c, i) => [c, i]));
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const LIMIT = { name: 24, from: 30, text: 240 };
const cut = (s, n) => [...String(s || '').replace(/\u0000/g, '')].slice(0, n).join('');

export function encode({ name, from, text, palette, scene, abc = ABC }) {
  const body = [cut(name, LIMIT.name), cut(from, LIMIT.from), cut(text, LIMIT.text)].join('\u0000');
  const look = Math.max(0, Object.keys(PALETTES).indexOf(palette)) * 8 + Math.max(0, SCENES.indexOf(scene)) + (abc === 2 ? 4 : 0); // сцен не больше четырёх: бит 4 — вторая азбука
  const short = [...body].every((c) => INDEX.has(c));
  return b64([look + (short ? 0 : 128), ...(short ? [...body].map((c) => INDEX.get(c)) : new TextEncoder().encode(body))]);
}
export function decode(k) {
  try {
    const [head, ...rest] = unb64(k); if (head === undefined) return null;
    const body = head & 128 ? new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(rest)) : rest.map((i) => { if (i >= TABLE.length) throw 0; return TABLE[i]; }).join('');
    const [name = '', from = '', text = ''] = body.split('\u0000'), look = head & 127;
    const palette = Object.keys(PALETTES)[look >> 3], scene = SCENES[look & 3], abc = look & 4 ? 2 : 1;
    if (!palette || !scene || !flowersOf(name, palette, abc).length) return null;
    return { name: cut(name, LIMIT.name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text), palette, scene, abc };
  } catch { return null; }
}
