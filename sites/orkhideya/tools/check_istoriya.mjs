// Проверка ссылок «Нашей истории»
import assert from 'node:assert/strict'; import { STYLES, encode, decode, toNum, toIso, clean, daysFrom, MAX } from '../public/istoriya/codec.js'; import { LOOK, branch } from '../public/istoriya/branch.js';
assert.deepEqual(STYLES.slice(0, 4), ['wine', 'powder', 'emerald', 'sky']);
for (const d of ['1900-01-01', '2024-02-29', '2026-12-25', '2079-06-06']) assert.equal(toIso(toNum(d)), d); for (const d of ['2023-02-29', '1899-12-31', '2100-01-01', '', 'x']) assert.equal(toNum(d), -1);
const st = { style: 'sky', name: 'Әсел мен Нұрлан', from: 'Дана', text: 'Рақмет', list: [{ date: '2020-05-01', line: 'Б' }, { date: '2015-05-16', line: 'А' }, { date: '2021-01-01', line: 'В' }] };
for (const style of STYLES) { assert.deepEqual(decode(encode({ ...st, style })), { ...st, style, list: clean(st.list) }); assert.equal(LOOK[style].heads.length, MAX); } assert.equal(decode(encode(st)).list[0].line, 'А');
for (const k of ['', 'AA', '%%%', encode(st).slice(0, 6), encode({ ...st, name: '' }), encode({ ...st, list: st.list.slice(0, 2) }), null]) assert.equal(decode(k), null);
assert.equal(daysFrom('2026-12-24', new Date(2026, 11, 25, 0, 5)), 1); assert.equal(daysFrom('2026-03-01', new Date(2026, 2, 31, 23, 59)), 30); assert.equal(branch({ x0: 0, amp: 9, y0: 10, step: 90, n: 8, end: 700 }).flowers.length, 8);
console.log('ok');
