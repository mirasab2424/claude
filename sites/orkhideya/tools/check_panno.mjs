// Проверка панно: ссылки, буквы и раскладка. node tools/check_panno.mjs
import assert from 'node:assert'; import fs from 'node:fs';
import { encode, decode, STYLES, FONTS, LIMIT } from '../public/panno/codec.js';
import { compose, letters, clean, FORMATS, RADIUS } from '../public/panno/layout.js';
const F = JSON.parse(fs.readFileSync(new URL('../public/panno/fonts.json', import.meta.url)));
assert.deepEqual(STYLES, { paper: ['night', 'emerald', 'powder'], lush: ['poppy', 'berry', 'sunny'] }, 'порядок палитр держит старые ссылки'); assert.deepEqual(FONTS, ['italic', 'script', 'serif']); assert.deepEqual(Object.keys(F), FONTS);
const st = { style: 'lush', theme: 'sunny', font: 'serif', seed: 200, name: 'Нұрғүл', from: 'Әже мен ата', text: 'Туған күніңізбен! 🌷' };
assert.deepEqual(decode(encode(st)), st); assert.equal(decode('AAABAAzQnNCw0YDQuNGPAAAAAA')?.name ?? null, null);
assert.deepEqual(decode('AAABAArQnNCw0YDQuNGPAAAAAA'), { style: 'paper', theme: 'night', font: 'italic', seed: 1, name: 'Мария', from: '', text: '' }, 'старая ссылка');
for (const bad of ['', '!!', 'AAAA', encode(st).slice(0, -3), encode(st) + 'AA', encode({ ...st, name: '  ' })]) assert.equal(decode(bad), null, bad);
assert.equal([...decode(encode({ ...st, name: 'я'.repeat(99) })).name].length, LIMIT.name);
for (const f of FONTS) for (const c of 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘәҒғҚқҢңӨөҰұҮүҺһІіAZaz09.,!?-«»') assert(F[f].glyphs[c]?.[1], `${f}: нет буквы ${c}`);
assert.equal(clean(F.italic, ' Ма🌷рия  7 '), 'Мария 7'); assert.equal(clean(F.italic, '🌷 漢'), '');
let n = 0; for (const style of Object.keys(STYLES)) for (const f of Object.keys(FORMATS)) for (const font of FONTS) for (const name of ['Я', 'Әсел', 'Екатерина', 'Нұрсұлтан Қарлығаш', 'Щщщщщщщщщщщщщщщщщщщщщщщщ', 'а б в г д е ж з и к л м']) for (let seed = 1; seed < 8; seed++) {
  const [W, H] = FORMATS[f], b = letters(F[font], clean(F[font], name), [W, H]), o = compose(style, seed, f, b); n++;
  assert(b.w <= W * 0.85 && b.h <= H * 0.31 && b.items.length === clean(F[font], name).replace(/ /g, '').length, 'буквы влезают'); assert.deepEqual(o, compose(style, seed, f, b), 'раскладка повторяется');
  const big = o.filter((x) => RADIUS[x.kind] && !x.back); assert(big.length >= 5, `${style} ${f} ${name}: цветов ${big.length}`); for (const x of o) assert([x.x, x.y, x.z, x.s, x.rot].every(Number.isFinite));
  for (const x of big) { const dx = Math.max(0, Math.abs(x.x) - b.w / 2), dy = Math.max(0, Math.abs(x.y) - b.h / 2); assert(Math.hypot(dx, dy) > RADIUS[x.kind] * x.s * 0.8, `${style} ${name}: цветок на буквах`); assert(Math.abs(x.x) < W / 2 && Math.abs(x.y) < H / 2); }
}
console.log('ok', n, 'раскладок');
