// Билет на свидание: ссылка туда и обратно, старая ссылка, мусор, файл календаря.
import assert from 'node:assert/strict';
import { encode, decode, real, LISTS, LIMIT } from '../public/bilet/codec.js';
import { ics } from '../public/bilet/ics.js';
let n = 0; const ok = (a, b) => { assert.deepEqual(a, b); n++; };
const base = { style: 'wine', kind: 'dinner', date: '2027-02-28', time: '19:30', name: 'Нұргүл', from: 'Дана', title: '', place: 'У фонтана, у входа', wear: 'Нарядное', text: 'Жду' };
for (const style of LISTS.style) ok(decode(encode({ ...base, style })), { ...base, style }); for (const kind of LISTS.kind) ok(decode(encode({ ...base, kind, title: 'Сюрприз' })), { ...base, kind, title: 'Сюрприз' });
ok(LISTS.style.slice(0, 5), ['wine', 'powder', 'ivory', 'emerald', 'sky']); ok(LISTS.kind.slice(0, 6), ['dinner', 'cinema', 'walk', 'theatre', 'trip', 'own']);
ok(decode('AQAAHgMIEwDQkNGPANCU0LDQvdCwAAAAAA'), { style: 'wine', kind: 'dinner', date: '2030-03-08', time: '19:00', name: 'Ая', from: 'Дана', title: '', place: '', wear: '', text: '' });
for (const [d, t, r] of [['2027-02-29', '10:00', false], ['2028-02-29', '10:00', true], ['2027-13-01', '10:00', false], ['2027-01-01', '24:00', false], ['', '', false]]) ok(real(d, t), r);
ok([...decode(encode({ ...base, name: '🌷'.repeat(30) })).name].length, LIMIT.name); ok(decode(encode({ ...base, name: ' ' })), null); ok(decode(encode({ ...base, kind: 'own' })), null);
for (const x of ['', 'x', '!!!', 'AgA', null, encode(base).slice(0, 9)]) ok(decode(x), null);
const f = ics({ date: '2027-12-31', time: '23:15', title: 'Ужин, вдвоём', place: 'Дом; кухня', text: 'а\nб', uid: 'x' });
assert.match(f, /DTSTART:20271231T231500\r\n/); assert.match(f, /DTEND:20280101T011500\r\n/); assert.match(f, /DTSTAMP:\d{8}T\d{6}Z\r\n/); assert.match(f, /SUMMARY:Ужин\\, вдвоём/); assert.match(f, /LOCATION:Дом\\; кухня/); assert.match(f, /DESCRIPTION:а\\nб/); assert.ok(f.split('\r\n').every((x) => Buffer.byteLength(x) <= 75)); n += 7;
console.log('ok', n);
