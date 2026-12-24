// Проверка «Торта со свечами»: ссылка туда и обратно, старая ссылка, подписи на двух языках, картинки, цвета в модели.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/tort/codec.js';
const url = (f) => new URL(`../public/tort/${f}`, import.meta.url), read = (f) => fs.readFileSync(url(f), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, age: (n * 7) % 121, name: 'Әсел 🎂', from: 'Мирас', text: 'С днём рождения!\nТуған күніңізбен!' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQABAQAAAAAAABnQkNGPAAA'), { tiers: 'two', finish: 'drip', cream: 'blush', decor: 'flowers', tone: 'blush', candles: 'n5', font: 'script', scene: 'evening', tune: 'birthday', age: 25, name: 'Ая', from: '', text: '' });
for (const bad of ['', 'x', 'AQ', 'AQkBAQAAAAAAABnQkNGPAAA', 'AgABAQAAAAAAABnQkNGPAAA', '%%%']) assert.equal(c.decode(bad), null, bad);
assert.deepEqual([c.years('abc'), c.years(-4), c.years(500), c.years('7')], [0, 0, 120, 7]);
const src = read('tort.js'), block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).slice(0, 2);
for (const [k, l] of [...c.LISTS, ['wish', c.SCENES]]) assert(block(k).length === 2 && block(k).every((b) => l.every((v) => b.includes(`${v}: '`))), k);
const cake = read('cake.js'), scene = read('scene.js'); for (const v of c.CREAMS) assert(cake.includes(`\n  ${v}: { base:`), v); for (const v of c.TONES) assert(new RegExp(`\\b${v}: \\{ rose:`).test(cake) && scene.includes(`${v}: ['#`), v); for (const v of c.SCENES) assert(scene.includes(`\n  ${v}: { sky:`), v);
for (const v of c.FINISH) { assert(fs.existsSync(url(`img/${v}.webp`)), v); assert(new RegExp(`low = \\{[^}]*\\b${v}:`).test(cake), v); }
const html = read('index.html'), kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of html.matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
