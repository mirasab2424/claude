// Проверка «Объёмной открытки»: ссылка туда и обратно, старая ссылка, подписи на двух языках, картинки, слои складываются.
import assert from 'node:assert'; import fs from 'node:fs';
import * as c from '../public/otkrytka/codec.js';
const read = (f) => fs.readFileSync(new URL(`../public/otkrytka/${f}`, import.meta.url), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, name: 'Әсел 🌷', from: 'Мирас', text: 'С Новым годом!\nҚалайсың?' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQICAAEC0JDRjwAA'), { view: 'winter', paper: 'night', font: 'italic', light: 'evening', tune: 'jingle', name: 'Ая', from: '', text: '' });
for (const bad of ['', 'x', 'AQ', 'AWMAAAAA', 'AgAAAAAA', '%%%']) assert.equal(c.decode(bad), null, bad);
assert.equal([...c.decode(c.encode({ ...c.decode('AQICAAEC0JDRjwAA'), name: 'я'.repeat(99) })).name].length, c.LIMIT.name);
const src = read('otkrytka.js'), block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).slice(0, 2);
for (const [k, l] of [...c.LISTS, ['wish', c.VIEWS]]) assert(block(k).length === 2 && block(k).every((b) => l.every((v) => b.includes(`${v}: '`))), k);
const fit = src.match(/const FIT = \{(.*)\}, LAMP/)[1]; for (const v of c.VIEWS) { const m = fit.match(new RegExp(`${v}: \\{ paper: '(\\w+)', tune: '(\\w+)' \\}`)); assert(m && c.PAPERS.includes(m[1]) && c.TUNES.includes(m[2]), v); assert(fs.existsSync(new URL(`../public/otkrytka/img/${v}.webp`, import.meta.url)), v); }
// цвет стола на странице и в 3D один и тот же
const scene = read('scene.js'), desk = src.match(/const DESK = \{(.*)\};/)[1]; for (const p of c.PAPERS) { const [, bg, dim] = scene.match(new RegExp(`${p}: \\{ bg: '(#\\w+)', dim: '(#\\w+)'`)); assert(desk.includes(`${p}: ['${bg}', '${dim}'`), p); }
// все слои помещаются в закрытую открытку
const views = read('views.js'); for (const v of c.VIEWS) assert(views.includes(`\n  ${v}(c) {`), v); for (const m of views.matchAll(/c\.at\(([\d.]+)\)/g)) assert(+m[1] > 0 && +m[1] < 4.6, m[1]);
console.log('ok', n);
