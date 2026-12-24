// Проверка «Цветов под стеклом»: ссылка туда и обратно, старые ссылки, мелодии, полнота подписей.
import assert from 'node:assert'; import fs from 'node:fs';
import * as c from '../public/shar/codec.js'; import { notes } from '../public/shar/music.js';
const L = { inside: c.INSIDE, glass: c.GLASS, base: c.BASES, air: c.AIR, scene: c.SCENES, tone: c.TONES, tune: c.TUNES }; let n = 0;
for (const [k, l] of Object.entries(L)) for (const v of l) { const st = { ...Object.fromEntries(Object.entries(L).map(([a, b]) => [a, b[0]])), [k]: v, name: 'Әсел 🌷', from: 'Мирас', text: 'С Новым годом!\nҚалайсың?' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQYAAAACAALQkNGPAAA'), { inside: 'spruce', glass: 'globe', base: 'walnut', air: 'snow', scene: 'winter', tone: 'red', tune: 'jingle', name: 'Ая', from: '', text: '' });
for (const bad of ['', 'x', 'AQ', 'AWMAAAACAAI', 'AgYAAAACAAI', '%%%']) assert.equal(c.decode(bad), null, bad);
assert.equal([...c.decode(c.encode({ ...c.decode('AQYAAAACAALQkNGPAAA'), name: 'я'.repeat(99) })).name].length, c.LIMIT.name);
for (const t of c.TUNES) { const a = notes(t); assert(t === 'none' ? !a.length : a.length > 20 && a.every(([m, d]) => (m === null || Number.isInteger(m)) && d > 0), t); }
const src = fs.readFileSync(new URL('../public/shar/shar.js', import.meta.url), 'utf8'); for (const [k, l] of Object.entries(L)) { const m = [...src.matchAll(new RegExp(`\\b${k}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).filter((x) => x.includes(`${l[1]}: '`)); assert(m.length >= 2 && l.every((v) => m.slice(0, 2).every((x) => x.includes(`${v}: '`))), k); }
const block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{(.*)\\},?\\n`, 'g'))].map((x) => x[1]), ready = src.match(/const READY = \{(.*)\};/)[1], keys = [...ready.matchAll(/(\w+): \[/g)].map((x) => x[1]); // готовые подарки: части существуют, подписи есть на обоих языках
assert(keys.length === 10 && [...ready.matchAll(/\['(\w+)', '(\w+)', '(\w+)', '(\w+)'\]/g)].every(([, a, b, d, e]) => c.INSIDE.includes(a) && c.GLASS.includes(b) && c.BASES.includes(d) && c.TUNES.includes(e))); assert(block('ready').length === 2 && block('ready').every((b) => keys.every((k) => b.includes(`${k}: ['`))));
for (const v of c.INSIDE) assert(fs.existsSync(new URL(`../public/shar/img/in-${v}.webp`, import.meta.url)), v);
console.log('ok', n);
