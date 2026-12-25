// Проверка «Бирок и карточек рассадки»: раскладка влезает в А4, список имён разбирается, листов хватает. node tools/check_birki.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { TYPES, STYLES, MAX, LONG, PAGE, GRID, per, cells, cut, parse, sheets } from '../public/birki/grid.js';
let n = 0; const ok = (v, m) => { assert.ok(v, m); n++; }, dir = new URL('../public/birki/', import.meta.url);
for (const t of TYPES) {
  const { w, h } = GRID[t], c = cells(t); ok(c.length === per(t), t);
  ok(c.every(([x, y]) => x >= 8 && y >= 8 && x + w <= PAGE[0] - 8 && y + h <= PAGE[1] - 8), `${t}: поля для принтера`);
  ok(c.every(([x, y], i) => c.every(([X, Y], j) => i === j || Math.abs(x - X) >= w || Math.abs(y - Y) >= h)), `${t}: не наезжают`);
}
const p = parse(' Асель ; стол 3 \n\n;;\r\nГүлназ\n'); assert.deepEqual(p, { all: 2, items: [{ name: 'Асель', sub: 'стол 3' }, { name: 'Гүлназ', sub: '' }] }); n++;
const many = parse(Array.from({ length: 75 }, (_, i) => `Гость ${i + 1}`).join('\n')); ok(many.all === 75 && many.items.length === MAX);
ok([...parse('😀'.repeat(200)).items[0].name].length === LONG && !/\ufffd/.test(cut('😀'.repeat(200), 5)));
for (const t of TYPES) {
  const s = sheets(t, many.items, false); ok(s.length === Math.ceil(MAX / per(t)) && s.flat().map((o) => o.name).join() === many.items.map((o) => o.name).join(), t);
  const one = sheets(t, many.items.slice(0, 1), true); ok(one.length === 1 && one[0].length === per(t) && one[0].every((o) => o.name === 'Гость 1')); ok(sheets(t, [], false)[0].length === per(t));
}
for (const s of STYLES) ok(fs.existsSync(new URL(`../toi/img/b-${s}.webp`, dir)));
const page = fs.readFileSync(new URL('index.html', dir), 'utf8'), js = fs.readFileSync(new URL('birki.js', dir), 'utf8'), kz = js.match(/const KZ = \{(.*)\};/)[1];
for (const [, k] of page.matchAll(/data-t="(\w+)"/g)) ok(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
for (const [, f] of page.matchAll(/(?:src|href)="((?:\.\.\/)?[\w./-]+\.\w+)(?:\?v=\d+)?"/g)) ok(fs.existsSync(new URL(f, dir)), f);
console.log('ok', n);
