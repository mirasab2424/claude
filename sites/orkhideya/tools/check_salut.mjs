// Проверка «Салюта с именем»: ссылка туда и обратно, старая ссылка, подписи на двух языках, картинки, места и цвета есть в сцене.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/salut/codec.js';
const read = (f) => fs.readFileSync(new URL(`../public/salut/${f}`, import.meta.url), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, name: 'Әсел 🌷', from: 'Мирас', text: 'С Новым годом!\nҚалайсың?' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQIAAAAC0JDRjwAA'), { place: 'snow', colors: 'gold', shots: 'classic', font: 'italic', tune: 'silent', name: 'Ая', from: '', text: '' });
for (const bad of ['', 'x', 'AQ', 'AWMAAAAA', 'AgAAAAAA', '%%%']) assert.equal(c.decode(bad), null, bad);
const src = read('salut.js'), block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).slice(0, 2);
for (const [k, l] of [...c.LISTS, ['wish', c.PLACES]]) assert(block(k).length === 2 && block(k).every((b) => l.every((v) => b.includes(`${v}: '`))), k);
for (const v of c.PLACES) { const m = src.match(new RegExp(`${v}: \\{ colors: '(\\w+)', shots: '(\\w+)', tune: '(\\w+)' \\}`)); assert(m && c.COLORS.includes(m[1]) && c.SHOTS.includes(m[2]) && c.TUNES.includes(m[3]), v); assert(fs.existsSync(new URL(`../public/salut/img/${v}.webp`, import.meta.url)), v); assert(read('places.js').includes(`\n  ${v}: { water:`), v); }
for (const v of c.COLORS) assert(read('scene.js').includes(`\n  ${v}: { name:`), v); for (const v of c.SHOTS) assert(read('scene.js').includes(`${v}: ['`), v);
const html = read('index.html'), keys = [...html.matchAll(/data-t="(\w+)"/g)].map((m) => m[1]), kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const k of keys) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
