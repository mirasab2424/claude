// Проверка «Ромашки с причинами»: ссылка туда и обратно, старая ссылка, пределы, тексты на двух языках.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/romashka/codec.js';
const read = (f) => fs.readFileSync(new URL(`../public/romashka/${f}`, import.meta.url), 'utf8'); let n = 0;
for (const tone of c.LISTS.tone) for (const scene of c.LISTS.scene) { const st = { tone, scene, name: 'Нұргүл', from: n % 2 ? 'Дана 🌷' : '', text: n % 3 ? 'Рақмет!' : '', lines: Array.from({ length: c.MIN + (n % (c.MAX - c.MIN + 1)) }, (_, i) => `Причина ${i + 1}`) }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
assert.deepEqual(c.decode('AQMC0JDRjwAAAGEAYgBj'), { tone: 'sunny', scene: 'garden', name: 'Ая', from: '', text: '', lines: ['a', 'b', 'c'] }); // старая ссылка: порядок не менялся
for (const bad of ['', '%%', 'AQ', 'AgMC0JDRjwAAAGEAYgBj', 'AQkC0JDRjwAAAGEAYgBj', 'AQMC0JDRjwAAAGEAYg']) assert.equal(c.decode(bad), null, bad);
assert.deepEqual(c.split(' а \n\n б\r\n' + 'в\n'.repeat(20)).length, c.MAX); assert.equal([...c.split('ә'.repeat(200))[0]].length, c.LIMIT.line);
const src = read('romashka.js'), sc = read('scene.js'); for (const l of Object.values(c.LISTS)) for (const v of l) assert(new RegExp(`\\b${v}: '`).test(src), v); for (const t of c.LISTS.tone) assert(sc.includes(`${t}: ['#`), t); for (const s of c.LISTS.scene) assert(sc.includes(`${s}: '#`), s);
for (const k of ['love', 'mother', 'friend', 'teacher']) assert.equal([...src.matchAll(new RegExp(`\\b${k}: \\['`, 'g'))].length, 2, k);
const kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of read('index.html').matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
