// Проверка «Пазла с посланием»: ссылка туда и обратно, старая ссылка, стыки деталей, тексты на двух языках.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/pazl/codec.js';
const read = (f) => fs.readFileSync(new URL(`../public/pazl/${f}`, import.meta.url), 'utf8'); let n = 0;
for (const tone of c.LISTS.tone) for (const size of c.LISTS.size) { const st = { tone, size, seed: (n * 37) % 256, name: 'Нұргүл', from: n % 2 ? 'Дана 🌷' : '', text: n % 3 ? 'Пусть всё сложится!' : '' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
assert.deepEqual(c.decode('AQEAB9CQ0Y8AANCc0LDQvNCw'), { tone: 'wine', size: 'easy', seed: 7, name: 'Ая', from: '', text: 'Мама' }); // старая ссылка: порядок не менялся
for (const bad of ['', 'AQ', '%%', 'AgEAB9CQ0Y8AANCc0LDQvNCw', 'AQkAB9CQ0Y8AANCc0LDQvNCw', 'AQEJB9CQ0Y8AANCc0LDQvNCw']) assert.equal(c.decode(bad), null, bad);
assert(c.encode({ tone: 'sun', size: 'hard', seed: 255, name: 'Ә'.repeat(18), from: 'Ә'.repeat(30), text: 'Ә'.repeat(120) }).length < 700); // помещается в «Коробки с сюрпризами»
for (const k of c.LISTS.size) { const [cols, rows] = c.GRID[k], a = c.edges(cols, rows, 5); assert.deepEqual(a, c.edges(cols, rows, 5)); assert.equal(a.h.length, rows - 1); assert.equal(a.v[0].length, cols - 1); for (const e of [...a.h.flat(), ...a.v.flat()]) assert(Math.abs(e.s) === 1 && e.a > 0.4 && e.a < 0.6); }
const pic = read('picture.js'), src = read('pazl.js'), kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const t of c.LISTS.tone) { assert(pic.includes(`\n  ${t}: { base:`)); assert.equal([...src.matchAll(new RegExp(`\\b${t}: '`, 'g'))].length, 2, t); }
for (const [, k] of read('index.html').matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
