// Проверка «Слов к букету»: у каждого повода пять разных текстов на двух языках, все помещаются в поле, переводы на месте.
import assert from 'node:assert'; import fs from 'node:fs'; import { WHY, WORDS, STYLE_OF } from '../public/slova/words.js';
const read = (f) => fs.readFileSync(new URL(`../public/slova/${f}`, import.meta.url), 'utf8'), src = read('slova.js'); let n = 0;
for (const l of ['ru', 'kz']) { assert.deepEqual(Object.keys(WORDS[l]), WHY); const all = Object.values(WORDS[l]).flat(); assert.equal(new Set(all).size, all.length, 'повторы'); for (const k of WHY) assert.equal(WORDS[l][k].length, 5, k); for (const t of all) { assert(t.length <= 200 && t === t.trim() && /[.!?]$/.test(t), t); n++; } }
for (const t of Object.values(WORDS.ru).flat()) assert(!/[әғқңөұүһі]/i.test(t), t); // языки не перепутаны
for (const k of WHY) { assert(STYLE_OF[k]); assert.equal([...src.matchAll(new RegExp(`\\b${k}: '`, 'g'))].length, 2, k); }
const kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of read('index.html').matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
