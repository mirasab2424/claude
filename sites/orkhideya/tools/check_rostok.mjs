// Проверка «Цветка, который растёт»: ссылка туда и обратно, старая ссылка, счёт дней, подписи на двух языках, картинки, цвета в модели.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/rostok/codec.js';
const url = (f) => new URL(`../public/rostok/${f}`, import.meta.url), read = (f) => fs.readFileSync(url(f), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, day: 20812, name: 'Әсел 🎂', from: 'Мирас' }; st.notes = Array.from({ length: st.days }, (_, i) => (i % 2 ? c.READY : `День ${i}\nСізге!`)); assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
const OLD = 'AQECBAMAAFFM0JDRjwAAAQDQlNCwAAE'; assert.deepEqual(c.decode(OLD), { plant: 'orchid', tone: 'white', pot: 'wine', scene: 'snow', days: 3, day: 20812, name: 'Ая', from: '', notes: [c.READY, 'Да', c.READY] });
for (const bad of ['', 'x', 'AQ', OLD.slice(0, 14), 'AQkCBAMA' + OLD.slice(8), '%%%']) assert.equal(c.decode(bad), null, bad);
// дни: за сутки до начала — 0, в первый — 1, в день цветения и позже — все
const st = { days: 5, day: 1000 }; assert.deepEqual([995, 996, 997, 1000, 1200].map((t) => c.stage(st, t)), [0, 1, 2, 5, 5]); for (const d of [new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1, 0, 1), new Date(2028, 1, 29, 12)]) { const x = c.dateOf(c.dayOf(d)); assert.deepEqual([x.getFullYear(), x.getMonth(), x.getDate()], [d.getFullYear(), d.getMonth(), d.getDate()]); } assert.equal(c.dayOf(new Date(2027, 0, 1)) - c.dayOf(new Date(2026, 11, 31)), 1);
const src = read('rostok.js'), plant = read('plant.js'), pot = read('pot.js'), scene = read('scene.js'), block = (k) => [...src.matchAll(new RegExp(`\\b${k}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).slice(0, 2);
for (const [k, l] of [['plant', c.PLANTS], ['tone', c.TONES], ['pot', c.POTS], ['scene', c.SCENES]]) assert(block(k).length === 2 && block(k).every((b) => l.every((v) => b.includes(`${v}: '`))), k);
assert.equal([...src.matchAll(/wish: \[((?:'[^']*'(?:, )?)+)\]/g)].filter((m) => m[1].split("', '").length === 7).length, 2, 'по семь записок');
for (const v of c.PLANTS) { assert(fs.existsSync(url(`img/${v}.webp`)), v); assert(plant.includes(`if (kind === '${v}')`), v); } for (const v of c.TONES) assert(plant.includes(`\n  ${v}: { rose:`), v); for (const v of c.POTS) assert(new RegExp(`\\b${v}: \\['#`).test(pot), v); for (const v of c.SCENES) assert(scene.includes(`\n  ${v}: { sky:`), v);
const kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of read('index.html').matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
