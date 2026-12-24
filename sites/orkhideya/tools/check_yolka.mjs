// Проверка «Ёлки с именами»: ссылка туда и обратно, старая ссылка, дни до праздника, подписи на двух языках, картинки, палитры в модели.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/yolka/codec.js';
const url = (f) => new URL(`../public/yolka/${f}`, import.meta.url), read = (f) => fs.readFileSync(url(f), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, from: 'Әсел 🎄', text: 'С Новым годом!\nЖаңа жылыңызбен!', balls: Array.from({ length: 1 + (n % c.MAX) }, (_, i) => ({ name: `Имя ${i}`, wish: i % 2 ? '' : 'Здоровья' })) }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
const st0 = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), from: '', text: '', balls: [{ name: '', wish: 'x' }, ...Array.from({ length: 9 }, () => ({ name: 'Длинное-длинное имя', wish: 'я'.repeat(300) }))] }, d0 = c.decode(c.encode(st0)); assert.equal(d0.balls.length, c.MAX); assert.equal(d0.balls[0].name.length, c.LIMIT.name); assert.equal(d0.balls[0].wish.length, c.LIMIT.wish); assert.equal(c.decode(c.encode({ ...st0, balls: [] })), null);
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQECAQEBAQEBAADQkNGPAA'), {tree: 'snow', color: 'ice', flower: 'orchids', light: 'white', top: 'orchid', font: 'italic', scene: 'forest', tune: 'silent', from: '', text: '', balls: [{name: 'Ая', wish: ''}]});
for (const bad of ['', 'x', 'AQ', '%%%', 'AgAAAAAAAAAAAAA']) assert.equal(c.decode(bad), null, bad);
assert.deepEqual(['2026-12-25', '2026-12-31', '2027-01-01', '2027-01-14', '2027-01-15', '2026-11-30'].map((d) => c.days(new Date(`${d}T21:00:00`))), [7, 1, 0, 0, null, null]);
const src = read('yolka.js'), block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).slice(0, 2);
for (const [k, l] of c.LISTS) assert(block(k).length === 2 && block(k).every((b) => l.every((v) => b.includes(`${v}: '`))), k);
for (const m of src.matchAll(/wishes: \[([^\]]*)\]/g)) assert.equal(m[1].split("', '").length, c.MAX);
const tree = read('tree.js'), scene = read('scene.js'); for (const v of c.COLORS) { assert(tree.includes(`\n  ${v}: { name:`), v); assert(fs.existsSync(url(`img/${v}.webp`)), v); } for (const v of c.TREES) assert(tree.includes(`${v}: ['#`), v); for (const v of c.LIGHTS) assert(tree.includes(`${v}: ['#`) && scene.includes(`${v}: '#`), v); for (const v of c.SCENES) assert(scene.includes(`\n  ${v}: { sky:`), v); for (const v of c.FLOWERS.slice(0, -1)) assert(tree.includes(`${v}: ['`), v);
const html = read('index.html'), kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of html.matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
