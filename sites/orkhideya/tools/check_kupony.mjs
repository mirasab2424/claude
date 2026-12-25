// Книжка обещаний: ссылка туда и обратно, старая ссылка, мусор.
import assert from 'node:assert/strict';
import { encode, decode, split, LISTS, MAX, MIN, LIMIT } from '../public/kupony/codec.js';
let n = 0; const ok = (a, b) => { assert.deepEqual(a, b); n++; };
for (const style of LISTS.style) { const st = { style, name: 'Нұргүл', from: 'Дана', lines: ['Завтрак в постель', 'Таңғы ас төсекке', 'Вечер без телефонов'] }; ok(decode(encode(st)), st); }
ok(LISTS.style.slice(0, 5), ['wine', 'powder', 'ivory', 'emerald', 'sky']);
ok(decode('AQDQkNGPANCc0LDQvNCwAGEAYgBj'), { style: 'wine', name: 'Ая', from: 'Мама', lines: ['a', 'b', 'c'] });
ok(split('а\n\n б \n' + 'в\n'.repeat(20)).length, MAX); ok([...split('ы'.repeat(200))[0]].length, LIMIT.line);
ok(decode(encode({ style: 'sky', name: 'А', from: '', lines: ['1', '2'] })), null); ok(MIN, 3);
for (const x of ['', 'x', '!!!', 'AgA', null]) ok(decode(x), null);
console.log('ok', n);
