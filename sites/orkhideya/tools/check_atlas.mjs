// Проверка «Атласа цветов»: все виды и оттенки на месте, тексты на двух языках, ссылка, увядание.
import assert from 'node:assert'; import fs from 'node:fs'; import * as a from '../public/atlas/facts.js';
const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8'), blooms = read('assets/blooms.js'), block = blooms.match(/export const FLOWERS = \{([\s\S]*?)\n\};/)[1];
const real = Object.fromEntries([...block.matchAll(/^ {2}(\w+): \{ make: \w+, r: [\d.]+, colors: \{(.*)\} \},$/gm)].map(([, n, c]) => [n, [...c.matchAll(/(\w+): \[/g)].map((x) => x[1])]));
assert.deepEqual(Object.keys(real).sort(), [...a.NAMES].sort());
for (const n of a.NAMES) {
  const f = a.FACTS[n]; assert(real[n].includes(f.color), n); assert(['ok', 'no', 'deadly', ''].includes(f.cat), n); assert(f.water >= 0 && f.water <= 3); for (const l of ['ru', 'kz']) assert(f[l].length === 3 && f[l].every((t) => t.length > 2 && !/undefined/.test(t)), n);
  assert(!f.months.length || (f.months[0] >= 1 && f.months[0] <= f.months[1] && f.months[1] <= 12), n); if (f.days) { assert(f.days[0] < f.days[1]); assert.equal(a.wilt(f, 1), 0); assert.equal(a.wilt(f, a.lastDay(f)), 1); assert(a.wilt(f, f.days[0]) < 0.35, n); } assert(fs.existsSync(new URL(`../public/pics/${n}.webp`, import.meta.url)));
}
for (const k in a.FILTERS) assert(a.NAMES.some((n) => a.FILTERS[k](a.FACTS[n])), k); assert.equal(a.FACTS.lily.cat, 'deadly');
const colors = (t) => real[t], q = (s) => a.pick(new URLSearchParams(s), colors); assert.deepEqual(q('f=rose&c=pink'), { type: 'rose', color: 'pink' }); assert.deepEqual(q('f=rose&c=zzz'), { type: 'rose', color: 'red' }); assert.deepEqual(q('f=__proto__'), { type: 'peony', color: 'pink' });
const kz = read('atlas/atlas.js').match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of read('atlas/index.html').matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', a.NAMES.length);
