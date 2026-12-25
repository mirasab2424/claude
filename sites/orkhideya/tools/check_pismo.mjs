// Проверка ссылок «Письма в бутылке»: node tools/check_pismo.mjs
import assert from 'node:assert/strict';
import { LISTS, LIMIT, encode, decode } from '../public/pismo/codec.js';
let n = 0;
for (const place of LISTS.place) for (const herbs of LISTS.herbs) { const s = { place, herbs, name: 'Нұргүл', from: 'Дана', text: 'Первая строка.\nЕкінші жол ❤️' }; assert.deepEqual(decode(encode(s)), s); n++; }
const long = decode(encode({ place: 'night', herbs: 'rose', name: 'я'.repeat(50), from: '', text: '🌹'.repeat(900) })); assert.equal([...long.name].length, LIMIT.name); assert.equal([...long.text].length, LIMIT.text); assert.equal(long.from, ''); n++;
for (const bad of ['', 'x', '%%%', 'AgAA', encode({ place: 'night', herbs: 'rose', name: '', text: 'а' }), encode({ place: 'night', herbs: 'rose', name: 'Ая', text: '' })]) { assert.equal(decode(bad), null); n++; }
assert.deepEqual(LISTS, { place: ['sunset', 'night', 'morning'], herbs: ['rose', 'meadow', 'lavender'] }); // порядок закреплён: новое только в конец
assert.equal(decode('AQAA0JDRjwAA0KLRiyDRgNGP0LTQvtC8').name, 'Ая'); console.log('ok', n + 2);
