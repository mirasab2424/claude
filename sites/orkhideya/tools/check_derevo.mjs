// Проверка ссылок и раскладки «Семейного дерева»
import assert from 'node:assert/strict'; import { STYLES, GENS, MAX, encode, decode, names, clean, count } from '../public/derevo/codec.js'; import { LOOK, layout } from '../public/derevo/tree.js';
assert.deepEqual(STYLES.slice(0, 4), ['cream', 'powder', 'emerald', 'wine']); assert.deepEqual(GENS, ['elders', 'parents', 'kids', 'grand']);
const st = { style: 'wine', shift: 5, title: 'Әулет', from: 'Дана', text: 'Рақмет', gens: [['Роза', 'Серік'], [], ['Әлия'], ['Ұлан 😀']] }; for (const style of STYLES) { assert.deepEqual(decode(encode({ ...st, style })), { ...st, style }); assert.equal(new Set(LOOK[style].heads).size, 16); }
assert.deepEqual(names(' Роза , ,Серик;Айша\nТимур'), ['Роза', 'Серик', 'Айша', 'Тимур']); assert.equal(count(clean([Array(12).fill('А'), Array(12).fill('Б'), [], []])), MAX);
for (const k of ['', 'AA', '%%%', null, encode(st).slice(0, 8), encode({ ...st, title: '' }), encode({ ...st, gens: [['А'], [], [], []] })]) assert.equal(decode(k), null);
// имена не наезжают друг на друга и не выходят за поле при любом составе семьи
let n = 0; for (let a = 0; a <= 16; a++) for (let b = 0; a + b <= 16; b++) for (let c = 0; a + b + c <= 16; c++) for (let d = 0; a + b + c + d <= 16; d++) { if (a + b + c + d < 2) continue; const l = layout([a, b, c, d].map((q) => Array(q).fill('Имя'))); assert.equal(l.nodes.length, a + b + c + d); for (const p of l.nodes) { assert.ok(p.x - l.cell / 2 >= 20 && p.x + l.cell / 2 <= 980 && p.y - l.size / 2 >= 0 && p.y < 990, `${a} ${b} ${c} ${d}: ${p.x} ${p.y}`); for (const q of l.nodes) if (q.i > p.i) assert.ok(Math.abs(p.x - q.x) >= l.size || Math.abs(p.y - q.y) >= l.size * 0.98, `${a} ${b} ${c} ${d}`); } n++; }
console.log('ok', n);
