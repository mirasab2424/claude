// Проверка «Календаря с датами»: ссылка туда и обратно, старая ссылка, сетка месяцев, 29 февраля, подписи на двух языках.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/kalendar/codec.js';
const read = (f) => fs.readFileSync(new URL(`../public/kalendar/${f}`, import.meta.url), 'utf8'); let n = 0;
for (const style of c.STYLES) for (const k of [0, 1, 12]) { const st = { style, year: 2027 + k, name: 'Семья Нұрлановых', from: k ? 'Дана 🌷' : '', marks: Array.from({ length: k }, (_, i) => ({ m: i + 1, d: c.LONG[i], label: `Дата ${i}` })) }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
assert.deepEqual(c.decode('AQIHAQUD0JDRjwAA0JzQsNC80LA'), { style: 'emerald', year: 2027, name: 'Ая', from: '', marks: [{ m: 5, d: 3, label: 'Мама' }] }); // старая ссылка: порядок не менялся
for (const bad of ['', 'x', 'AQ', '%%%', 'AQkHAQUD0JDRjwAA0JzQsNC80LA', 'AQIHAQ0D0JDRjwAA0JzQsNC80LA', 'AQIHAgUD0JDRjwAA0JzQsNC80LA']) assert.equal(c.decode(bad), null, bad);
assert.equal(c.decode(c.encode({ style: 'sky', year: 2027, name: '', from: '', marks: [{ m: 2, d: 30, label: 'нет такого дня' }, { m: 2, d: 3, label: ' ' }] })).marks.length, 0);
for (const y of [2024, 2027, 2028]) for (let m = 1; m <= 12; m++) { const w = c.weeks(y, m), days = w.flat().filter(Boolean); assert.equal(days.length, new Date(y, m, 0).getDate()); w.forEach((r) => r.forEach((d, i) => { if (d) assert.equal((new Date(y, m - 1, d).getDay() + 6) % 7, i); })); }
assert.equal(c.real(2027, { m: 2, d: 29 }).d, 28); assert.equal(c.real(2028, { m: 2, d: 29 }).d, 29); assert.deepEqual([c.nearYear(new Date(2026, 11, 25)), c.nearYear(new Date(2027, 2, 1))], [2027, 2027]);
const src = read('kalendar.js'), kz = src.match(/const KZ = \{(.*)\};/)[1], keys = (l) => [...src.match(new RegExp(`^  ${l}: \\{([\\s\\S]*?)\\n  (?:kz: \\{|\\};)|^  ${l}: \\{([\\s\\S]*?)\\n\\};`, 'm'))[0].matchAll(/\b(\w+): (?:['{[(]|\()/g)].map((x) => x[1]).filter((k) => !['ru', 'kz', 'title'].includes(k));
assert.deepEqual([...new Set(keys('ru'))].sort(), [...new Set(keys('kz'))].sort()); for (const [, k] of read('index.html').matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
