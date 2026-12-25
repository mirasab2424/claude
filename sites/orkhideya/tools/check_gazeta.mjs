// Газета: ссылка туда и обратно, старая ссылка, порядок списков, готовые заметки, мусор.
import assert from 'node:assert/strict';
import { encode, decode, LISTS, LIMIT, MAX, toDay, fromDay } from '../public/gazeta/codec.js';
import { NOTES, TITLES, issue } from '../public/gazeta/texts.js';
let n = 0; const ok = (a, b) => { assert.deepEqual(a, b); n++; }, B = { style: 'cream', topic: 'birthday', title: 'today', pic: 'blush', date: '2026-12-25', name: 'Нұргүл', from: 'Дана', notes: [null, { h: 'Своё', b: 'Өз сөзім' }, null] };
ok(decode(encode(B)), B); for (const k of Object.keys(LISTS)) for (const v of LISTS[k]) ok(decode(encode({ ...B, [k]: v }))[k], v);
ok(LISTS.style.slice(0, 5), ['cream', 'rose', 'mint', 'sky', 'wine']); ok(LISTS.topic.slice(0, 5), ['birthday', 'wedding', 'love', 'mother', 'success']); ok(LISTS.title.slice(0, 3), ['today', 'main', 'hello']); ok(LISTS.pic.slice(0, 8), ['blush', 'white', 'red', 'sun', 'spring', 'sky', 'wine', 'orchid']);
ok(decode('AQAAAAAmggMH0JDRjwDQnNCw0LzQsA'), { ...B, date: fromDay(0x2682), name: 'Ая', from: 'Мама', notes: [null, null, null] });
for (const l of ['ru', 'kz']) for (const t of LISTS.topic) { ok(NOTES[l][t].length, MAX); for (const [h, b] of NOTES[l][t]) { assert(h.length <= LIMIT.h && b.length <= LIMIT.b, h); } assert(!issue({ ...B, topic: t, notes: [null, null, null, null] }, l).notes.flat().join('').includes('{')); ok(Object.keys(TITLES[l]), LISTS.title); }
ok(toDay('2026-02-30'), -1); ok(toDay('1999-12-31'), -1); ok(fromDay(toDay('2028-02-29')), '2028-02-29'); ok(decode(encode({ ...B, notes: [null] })), null); ok(decode(encode({ ...B, name: ' ' })), null);
for (const x of ['', 'x', '!!!', 'AgA', 'AQ', encode(B).slice(0, 12), null]) ok(decode(x), null);
console.log('ok', n);
