// Проверка поля и ссылок: node tools/check_pole.mjs
import assert from 'node:assert/strict';
import { encode, decode, simplify, along, lines, HEART, LIMIT, BRUSHES, TIMES } from '../public/pole/codec.js';
const heart = simplify(HEART.map(([x, z]) => [Math.round(x * 20) / 10 || 0, Math.round(z * 20) / 10 || 0]));
const s = { word: 'Люблю тебя', from: 'Мирас', brush: 'pink', time: 'night', strokes: [{ brush: 'red', points: heart }] };
assert.deepEqual(decode(encode(s)), s); assert.match(encode(s), /^[\w-]+$/);
assert.deepEqual(decode(encode({ ...s, word: '❤️ Әсел', strokes: [] })).word, '❤️ Әсел');
assert.equal(decode(encode({ ...s, word: ' ', strokes: [] })), null);
const long = Array.from({ length: 900 }, (_, i) => [Math.sin(i) * 12, Math.cos(i * 1.3) * 12]), big = encode({ ...s, strokes: [{ brush: 'sun', points: long }, { brush: 'red', points: long }, { brush: 'red', points: long }] });
assert.ok(big.length < 1400, 'длинно ' + big.length); assert.equal(decode(big).strokes.reduce((a, x) => a + x.points.length, 0), LIMIT.points);
for (const bad of ['', '!!', 'AA', 'zzzz', 'AAD_', 'AAAAAAAB', '____']) assert.equal(decode(bad), null, bad);
const p = [[0, 0], [1, 0], [2, 1], [4, 1], [4, 3]], full = along(p, 'field', 3); for (let n = 1; n < p.length; n++) assert.deepEqual(along(p.slice(0, n), 'field', 3), full.slice(0, along(p.slice(0, n), 'field', 3).length));
assert.deepEqual(lines('С днём рождения мама'), ['С днём', 'рождения', 'мама']); assert.deepEqual(lines('Я тебя люблю'), ['Я тебя', 'люблю']); assert.deepEqual(lines('Люблю тебя'), ['Люблю', 'тебя']); assert.deepEqual(lines('  '), []);
assert.deepEqual(Object.keys(BRUSHES), ['field', 'pink', 'red', 'white', 'sun', 'orchid']); assert.deepEqual(TIMES, ['dawn', 'day', 'night']);
console.log('ok');
