// «Панно с именем»: стили, цвета, шаблоны и ссылка. Порядок в списках не менять, новое — в конец: на номерах держатся старые ссылки.
export const STYLES = { paper: ['night', 'emerald', 'powder', 'sage', 'mist', 'wine'], lush: ['poppy', 'berry', 'sunny', 'dusk', 'snow', 'frost'] }, STYLE = Object.keys(STYLES);
export const FONTS = ['italic', 'script', 'serif'];
export const KINDS = ['blossom', 'blossom5', 'rose', 'dahlia', 'poppy', 'daisy', 'cosmos', 'corn', 'orchid', 'lily', 'sunflower', 'hydrangea', 'leaf', 'blade', 'blade2', 'sprig', 'spike', 'bud', 'eucalyptus', 'berries', 'butterfly', 'ladybird', 'heart', 'pearls', 'garden', 'ranunculus', 'iris', 'plumeria', 'tulip', 'calla', 'fern', 'olive', 'monstera', 'ginkgo', 'dragonfly', 'bow'];
/** Номера цветов в ссылке; сами цвета — COLORS в craft.js, порядок одинаковый. */
export const COLOR = ['cream', 'white', 'blush', 'pink', 'fuchsia', 'red', 'wine', 'coral', 'peach', 'orange', 'yellow', 'gold', 'sky', 'blue', 'violet', 'lilac', 'green', 'leaf', 'pine', 'emerald', 'jade', 'sage', 'moss', 'amber', 'honey', 'clay', 'rust', 'steel'];
export const INK = ['auto', 'white', 'cream', 'gold', 'red', 'wine', 'blue', 'green', 'black'], FORMAT = ['tall', 'square', 'wide'];
/** Готовые шаблоны: стиль, палитра, форма композиции, из каких цветов, шрифт; swap — чем заменить обычную зелень. Нулевой — раскладка первой версии. */
export const TEMPLATES = [
  { id: 'garland', style: 'paper', theme: 'night', form: 'auto', font: 'italic' },
  { id: 'wreath', style: 'lush', theme: 'poppy', form: 'auto', font: 'italic' },
  { id: 'heart', style: 'lush', theme: 'poppy', form: 'heart', mix: ['rose', 'rose', 'rose', 'dahlia'], map: { dahlia: 'wine' }, font: 'italic' },
  { id: 'orchids', style: 'lush', theme: 'dusk', form: 'corner', mix: ['orchid', 'orchid', 'orchid', 'hydrangea'], font: 'italic' },
  { id: 'arch', style: 'paper', theme: 'sage', form: 'arch', mix: ['blossom', 'rose', 'lily', 'blossom5'], font: 'serif' },
  { id: 'sunflowers', style: 'lush', theme: 'sunny', form: 'garden', mix: ['sunflower', 'corn', 'sunflower', 'daisy'], map: { daisy: 'white' }, font: 'script' },
  { id: 'moon', style: 'paper', theme: 'mist', form: 'moon', mix: ['blossom', 'hydrangea', 'rose', 'blossom5'], font: 'italic' },
  { id: 'bouquet', style: 'paper', theme: 'wine', form: 'bouquet', mix: ['rose', 'blossom', 'dahlia', 'blossom5'], font: 'italic' },
  { id: 'meadow', style: 'lush', theme: 'sunny', form: 'ring', mix: ['corn', 'daisy', 'cosmos', 'poppy'], map: { daisy: 'white', cosmos: 'yellow', poppy: 'red', spike: 'violet' }, font: 'script' },
  { id: 'lilies', style: 'lush', theme: 'snow', form: 'corner', mix: ['lily', 'rose', 'lily', 'daisy'], font: 'italic' },
  { id: 'frame', style: 'paper', theme: 'emerald', form: 'frame', mix: ['blossom', 'rose', 'dahlia', 'blossom5'], font: 'serif' },
  { id: 'tender', style: 'paper', theme: 'powder', form: 'heart', mix: ['rose', 'blossom', 'rose', 'blossom5'], font: 'script' },
  { id: 'hydrangeas', style: 'lush', theme: 'frost', form: 'arch', mix: ['hydrangea', 'rose', 'hydrangea', 'daisy'], font: 'italic' },
  { id: 'sunset', style: 'lush', theme: 'berry', form: 'bouquet', mix: ['poppy', 'rose', 'dahlia', 'cosmos'], font: 'script' },
  { id: 'golden', style: 'paper', theme: 'night', form: 'ring', mix: ['dahlia', 'blossom', 'sunflower', 'blossom5'], font: 'serif' },
  { id: 'forest', style: 'paper', theme: 'emerald', form: 'garden', mix: ['lily', 'blossom', 'rose', 'blossom5'], font: 'italic' },
  { id: 'roses', style: 'lush', theme: 'snow', form: 'arch', mix: ['garden', 'ranunculus', 'garden', 'blossom5'], map: { garden: 'blush', ranunculus: 'cream', spike: 'sage', blossom5: 'white' }, swap: { blade: 'fern', blade2: 'olive', ladybird: 'dragonfly' }, font: 'italic' },
  { id: 'tropic', style: 'lush', theme: 'sunny', form: 'corner', mix: ['plumeria', 'orchid', 'plumeria', 'plumeria'], map: { plumeria: 'white', orchid: 'fuchsia', monstera: 'leaf', spike: 'fuchsia' }, swap: { blade: 'monstera', blade2: 'fern' }, font: 'script' },
  { id: 'iris', style: 'lush', theme: 'frost', form: 'garden', mix: ['iris', 'ranunculus', 'iris', 'blossom'], map: { iris: 'violet', ranunculus: 'yellow', blossom: 'white' }, swap: { ladybird: 'dragonfly' }, font: 'italic' },
  { id: 'olive', style: 'paper', theme: 'sage', form: 'ring', mix: ['garden', 'ranunculus', 'blossom', 'garden'], map: { garden: 'cream', ranunculus: 'blush', ginkgo: 'gold', olive: 'jade' }, swap: { leaf: 'olive', sprig: 'ginkgo' }, font: 'serif' },
];
export const LIMIT = { name: 24, from: 30, text: 160, items: 120 }, RANGE = { x: 6, s: [0.15, 2.4], z: [-1.2, 1.8], size: [40, 200] };
const cut = (s, n) => [...String(s || '').replace(/[\u0000-\u001f]/g, ' ')].slice(0, n).join('');
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const byte = (v, a, b) => Math.max(0, Math.min(255, Math.round((v - a) / (b - a) * 255))), real = (n, a, b) => a + n / 255 * (b - a), TAU = Math.PI * 2;

/** Байты: стиль и цвета, шрифт, раскладка, имя, от кого, слова (длина и текст). Дальше разделы: 1 — шаблон, 2 — своя композиция. */
export function encode({ name, from, text, style, theme, font, seed, tpl = 0, own = null }) {
  const out = [STYLE.indexOf(style) * 16 + STYLES[style].indexOf(theme), FONTS.indexOf(font), seed & 255];
  for (const [s, n] of [[name, LIMIT.name], [from, LIMIT.from], [text, LIMIT.text]]) { const b = new TextEncoder().encode(cut(s, n).trim()); out.push(b.length >> 8, b.length & 255, ...b); }
  if (own) {
    const l = own.items.slice(0, LIMIT.items); out.push(2, FORMAT.indexOf(own.format), byte(own.tx, -6, 6), byte(own.ty, -6, 6), Math.round(own.size), INK.indexOf(own.ink), l.length);
    for (const o of l) out.push(KINDS.indexOf(o.k) | (o.flip ? 128 : 0), COLOR.indexOf(o.c), byte(o.x, -6, 6), byte(o.y, -6, 6), byte(o.s, ...RANGE.s), Math.round((((o.r / TAU) % 1) + 1) % 1 * 256) & 255, byte(o.z, ...RANGE.z));
  } else if (tpl) out.push(1, tpl);
  return b64(out);
}
export function decode(k) {
  try {
    const a = unb64(k), style = STYLE[a[0] >> 4], theme = STYLES[style]?.[a[0] & 15], font = FONTS[a[1]]; let i = 3; if (!theme || !font || a.length < 9) return null;
    const next = () => { if (i >= a.length) throw 0; return a[i++]; }, read = (n) => { const len = next() * 256 + next(); if (i + len > a.length) throw 0; i += len; return cut(new TextDecoder('utf-8', { fatal: true }).decode(a.slice(i - len, i)), n); };
    const name = read(LIMIT.name), from = read(LIMIT.from), text = read(LIMIT.text), out = { style, theme, font, seed: a[2], name, from, text }; if (!name.trim()) return null;
    if (i < a.length) {
      const tag = next(); if (tag === 1) { out.tpl = next(); if (!TEMPLATES[out.tpl]) return null; }
      else if (tag === 2) {
        const own = { format: FORMAT[next()], tx: real(next(), -6, 6), ty: real(next(), -6, 6), size: next(), ink: INK[next()], items: [] }; let n = next(); if (!own.format || !own.ink || n > LIMIT.items || own.size < RANGE.size[0] || own.size > RANGE.size[1]) return null;
        while (n--) { const q = next(), o = { k: KINDS[q & 127], c: COLOR[next()], x: real(next(), -6, 6), y: real(next(), -6, 6), s: real(next(), ...RANGE.s), r: next() / 256 * TAU, z: real(next(), ...RANGE.z), flip: q > 127 }; if (!o.k || !o.c) return null; own.items.push(o); }
        out.own = own;
      } else return null;
    }
    return i === a.length ? out : null;
  } catch { return null; }
}
