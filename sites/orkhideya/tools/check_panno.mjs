// Проверка панно: ссылки, буквы и раскладка. node tools/check_panno.mjs
import assert from 'node:assert'; import fs from 'node:fs';
import { encode, decode, STYLES, FONTS, LIMIT, KINDS, COLOR, INK, FORMAT, TEMPLATES } from '../public/panno/codec.js';
import { compose, letters, clean, FORMATS, RADIUS, areaOf } from '../public/panno/layout.js';
const F = JSON.parse(fs.readFileSync(new URL('../public/panno/fonts.json', import.meta.url)));
assert.deepEqual(STYLES, { paper: ['night', 'emerald', 'powder', 'sage', 'mist', 'wine'], lush: ['poppy', 'berry', 'sunny', 'dusk', 'snow', 'frost'] }, 'порядок палитр держит старые ссылки');
assert.equal(KINDS.join(), 'blossom,blossom5,rose,dahlia,poppy,daisy,cosmos,corn,orchid,lily,sunflower,hydrangea,leaf,blade,blade2,sprig,spike,bud,eucalyptus,berries,butterfly,ladybird,heart,pearls,garden,ranunculus,iris,plumeria,tulip,calla,fern,olive,monstera,ginkgo,dragonfly,bow', 'порядок цветов держит ссылки, новое — в конец');
assert.equal(COLOR.join(), 'cream,white,blush,pink,fuchsia,red,wine,coral,peach,orange,yellow,gold,sky,blue,violet,lilac,green,leaf,pine,emerald,jade,sage,moss,amber,honey,clay,rust,steel'); assert.equal(INK.join(), 'auto,white,cream,gold,red,wine,blue,green,black'); assert.deepEqual(FORMAT, Object.keys(FORMATS));
assert.equal(TEMPLATES.map((t) => t.id).join(), 'garland,wreath,heart,orchids,arch,sunflowers,moon,bouquet,meadow,lilies,frame,tender,hydrangeas,sunset,golden,forest,roses,tropic,iris,olive', 'порядок шаблонов держит ссылки');
const craft = fs.readFileSync(new URL('../public/panno/craft.js', import.meta.url), 'utf8'), names = (from, to) => [...craft.slice(craft.indexOf(from), craft.indexOf(to)).matchAll(/(\w+): \['#/g)].map((m) => m[1]); assert.deepEqual(names('export const COLORS', 'export const COLOR ='), COLOR, 'цвета в codec.js и craft.js совпадают');
for (const t of TEMPLATES) { assert(STYLES[t.style].includes(t.theme) && FONTS.includes(t.font), t.id); for (const k of [...(t.mix || []), ...Object.keys(t.map || {})]) assert(KINDS.includes(k), k); for (const c of Object.values(t.map || {})) assert(COLOR.includes(c), c); for (const k of Object.values(t.swap || {})) assert(KINDS.includes(k), k); assert(fs.existsSync(new URL(`../public/panno/img/t-${t.id}.webp`, import.meta.url)), 'карточка ' + t.id); } assert.deepEqual(FONTS, ['italic', 'script', 'serif']); assert.deepEqual(Object.keys(F), FONTS);
const st = { style: 'lush', theme: 'sunny', font: 'serif', seed: 200, name: 'Нұрғүл', from: 'Әже мен ата', text: 'Туған күніңізбен! 🌷' };
assert.deepEqual(decode(encode(st)), st); assert.equal(decode('AAABAAzQnNCw0YDQuNGPAAAAAA')?.name ?? null, null);
assert.deepEqual(decode('AAABAArQnNCw0YDQuNGPAAAAAA'), { style: 'paper', theme: 'night', font: 'italic', seed: 1, name: 'Мария', from: '', text: '' }, 'старая ссылка');
for (const bad of ['', '!!', 'AAAA', encode(st) + 'AWM', encode({ ...st, tpl: 3 }).slice(0, -2) + 'fw', encode(st).slice(0, -3), encode(st) + 'AA', encode({ ...st, name: '  ' })]) assert.equal(decode(bad), null, bad);
assert.equal(decode(encode({ ...st, tpl: 7 })).tpl, 7);
{ const items = Array.from({ length: LIMIT.items }, (_, i) => ({ k: KINDS[i % KINDS.length], c: COLOR[i % COLOR.length], x: (i % 11) - 5, y: (i % 7) - 3, s: 0.2 + i / 80, r: i / 20, z: i / 90 - 0.2, flip: i % 2 === 1 })), own = { format: 'wide', tx: 1, ty: -2, size: 130, ink: 'gold', items }, k = encode({ ...st, own }), d = decode(k).own;
  assert.equal(d.items.length, items.length); d.items.forEach((o, i) => { const q = items[i]; assert(o.k === q.k && o.c === q.c && o.flip === q.flip); for (const [f, e] of [['x', 0.03], ['y', 0.03], ['s', 0.01], ['r', 0.02], ['z', 0.01]]) assert(Math.abs(o[f] - q[f]) < e, f); }); assert(d.size === 130 && d.ink === 'gold' && d.format === 'wide' && Math.abs(d.tx - 1) < 0.03);
  assert.equal(encode({ ...decode(k) }), encode(decode(encode(decode(k)))), 'ссылка не портится при пересылке'); assert(k.length < 1500); assert.equal(decode(k.slice(0, -4)), null); assert.equal(decode(encode({ ...st, own: { ...own, items: [] } })).own.items.length, 0); }
assert.equal([...decode(encode({ ...st, name: 'я'.repeat(99) })).name].length, LIMIT.name);
for (const f of FONTS) for (const c of 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘәҒғҚқҢңӨөҰұҮүҺһІіAZaz09.,!?-«»') assert(F[f].glyphs[c]?.[1], `${f}: нет буквы ${c}`);
assert.equal(clean(F.italic, ' Ма🌷рия  7 '), 'Мария 7'); assert.equal(clean(F.italic, '🌷 漢'), '');
let n = 0; for (const style of Object.keys(STYLES)) for (const f of Object.keys(FORMATS)) for (const font of FONTS) for (const name of ['Я', 'Әсел', 'Екатерина', 'Нұрсұлтан Қарлығаш', 'Щщщщщщщщщщщщщщщщщщщщщщщщ', 'а б в г д е ж з и к л м']) for (let seed = 1; seed < 8; seed++) {
  const [W, H] = FORMATS[f], b = letters(F[font], clean(F[font], name), [W, H]), o = compose(style, seed, f, b); n++;
  assert(b.w <= W * 0.85 && b.h <= H * 0.31 && b.items.length === clean(F[font], name).replace(/ /g, '').length, 'буквы влезают'); assert.deepEqual(o, compose(style, seed, f, b), 'раскладка повторяется');
  const big = o.filter((x) => RADIUS[x.kind] && !x.back); assert(big.length >= 5, `${style} ${f} ${name}: цветов ${big.length}`); for (const x of o) assert([x.x, x.y, x.z, x.s, x.rot].every(Number.isFinite));
  for (const x of big) { const dx = Math.max(0, Math.abs(x.x) - b.w / 2), dy = Math.max(0, Math.abs(x.y) - b.h / 2); assert(Math.hypot(dx, dy) > RADIUS[x.kind] * x.s * 0.8, `${style} ${name}: цветок на буквах`); assert(Math.abs(x.x) < W / 2 && Math.abs(x.y) < H / 2); }
}
for (const T of TEMPLATES) if (T.form !== 'auto') for (const f of FORMAT) for (const name of ['Я', 'Аружан', 'Нұрсұлтан Қарлығаш']) for (let seed = 1; seed < 6; seed++) {
  const [W, H] = FORMATS[f], b = letters(F[T.font], name, [W, H], areaOf(T.form, f)), o = compose(T.style, seed, f, b, T.form, T.mix), big = o.filter((x) => RADIUS[x.kind] && !x.back); n++; assert(o.length <= LIMIT.items - 20 && big.length >= 4, `${T.id} ${f}: ${big.length} из ${o.length}`); assert(o.every((x) => KINDS.includes(x.kind)));
  assert(Math.abs(b.x) + b.w / 2 < W / 2 && Math.abs(b.y) + b.h / 2 < H / 2, `${T.id} ${f}: имя за краем`); for (const x of big) { const dx = Math.max(0, Math.abs(x.x - b.x) - b.w / 2), dy = Math.max(0, Math.abs(x.y - b.y) - b.h / 2); assert(Math.hypot(dx, dy) > RADIUS[x.kind] * x.s * 0.8, `${T.id} ${name}: цветок на буквах`); assert(Math.abs(x.x) < W / 2 && Math.abs(x.y) < H / 2); }
}
console.log('ok', n, 'раскладок');
