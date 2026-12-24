// Проверка азбуки и ссылок: node tools/check_letters.mjs
import assert from 'node:assert/strict';
import { ABC, flowersOf, specOf, encode, decode, alphabet, PALETTES, MAX_LETTERS } from '../public/imya/letters.js';
const all = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯӘҒҚҢӨҰҮҺІABCDEFGHIJKLMNOPQRSTUVWXYZ';
for (const c of all) { assert.equal(flowersOf(c).length, 1, 'нет цветка для ' + c); assert.equal(flowersOf(c.toLowerCase())[0].type, flowersOf(c)[0].type); }
assert.equal(new Set(Object.values(alphabet(true)).flat()).size, 41);   // 42 буквы без Ё: она читается как Е
assert.equal(Object.values(alphabet(true)).flat().length, 41);
for (const n of ['Айгуль', 'Анна-Мария', 'Гүлнұр', 'Ян', 'ы'.repeat(40)]) { const f = flowersOf(n); assert.equal(f.length % 2, 1); assert.ok(f.length <= MAX_LETTERS + 1); assert.equal(specOf(f, 'soft').flowers.reduce((a, x) => a + x.count, 0), f.length); }
assert.equal(flowersOf('123 !').length, 0);
for (const p of Object.keys(PALETTES)) for (const [text, from] of [['С днём рождения!\nОбнимаю', 'Мирас'], ['Люблю ❤️👨‍👩‍👧', ''], ['', ''], ['ң'.repeat(240), 'ы'.repeat(30)]]) {
  const x = { name: 'Әсел', from, text, palette: p, scene: 'winter', abc: from ? ABC : 1 }, k = encode(x); assert.deepEqual(decode(k), x); assert.match(k, /^[\w-]+$/); assert.ok(k.length < 420, 'длинно: ' + k.length);
}
for (const bad of ['', '!!!', 'AA', 'zzzz', '____', 'A'.repeat(5000)]) decode(bad);
assert.equal(decode('!!!'), null); assert.equal(decode(''), null); assert.ok(decode(encode({ name: 'я'.repeat(99), text: 'а'.repeat(999) })).text.length === 240);
// письма первой азбуки читаются как раньше
assert.deepEqual(flowersOf('Мария', 'soft', 1).map((f) => f.type), ['lily', 'rose', 'rose', 'tulip', 'orchid']); assert.equal(new Set(flowersOf('Мария').map((f) => f.type)).size, 5);
for (const c of all) assert.equal(flowersOf(c, 'soft', 1).length, 1);
const src = (await import('node:fs')).readFileSync(new URL('../public/assets/blooms.js', import.meta.url), 'utf8'); for (const [p, x] of Object.entries(PALETTES)) for (const [t, c] of Object.entries(x.colors)) assert.match(src, new RegExp(`^  ${t}: \\{.*\\b${c}: \\[`, 'm'), `${p}: у ${t} нет цвета ${c}`);
console.log('ok');
