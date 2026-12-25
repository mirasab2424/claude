// Благодарность в рамке: ссылка туда и обратно, старая ссылка, даты, мусор, полнота текстов.
import assert from 'node:assert/strict';
import { encode, decode, toNum, toDate, LISTS, LIMIT } from '../public/gramota/codec.js';
import { WHO, WORDS } from '../public/gramota/words.js';
let n = 0; const ok = (a, b) => { assert.deepEqual(a, b); n++; };
for (const style of LISTS.style) for (const side of LISTS.side) { const st = { style, side, date: '2026-12-25', name: 'Айгүл Серікқызы', from: '9 «Б»', text: 'За терпение. Рақмет!' }; ok(decode(encode(st)), st); }
ok(LISTS, { style: ['ivory', 'powder', 'wine', 'emerald', 'sky'], side: ['tall', 'wide'] });
ok(decode('AQIBJoDQkNGPANCU0LDQvdCwANCX0LAg0LLRgdGR'), { style: 'wine', side: 'wide', date: toDate(0x2680), name: 'Ая', from: 'Дана', text: 'За всё' });
for (const d of ['2024-02-29', '2000-01-02', '2099-12-31']) ok(toDate(toNum(d)), d); for (const d of ['', '2023-02-29', '1999-01-01', 'x', null]) ok(toNum(d), 0);
ok(decode(encode({ style: 'sky', side: 'tall', name: '', from: '', text: 'а' })), null); ok([...decode(encode({ style: 'sky', side: 'tall', name: '🌸'.repeat(99), from: '', text: 'ы'.repeat(999) })).name].length, LIMIT.name);
for (const x of ['', 'x', '!!!', 'AgA', 'AQAAAAA', null]) ok(decode(x), null);
for (const l of ['ru', 'kz']) for (const w of WHO) { ok(WORDS[l][w].length, 3); for (const t of WORDS[l][w]) assert.ok([...t].length <= 160, t); }
console.log('ok', n);
