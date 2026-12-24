// Проверка «Музыкальной шкатулки»: ссылка туда и обратно, старая ссылка, подписи на двух языках, картинки, цвета в модели, мелодии.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/shkatulka/codec.js'; import { notes } from '../public/shar/music.js';
const url = (f) => new URL(`../public/shkatulka/${f}`, import.meta.url), read = (f) => fs.readFileSync(url(f), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, name: 'Әсел 🎂', from: 'Мирас', text: 'Для вас.\nСізге!' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQABAgEAAQIB0JDRjwAA'), { body: 'walnut', ornament: 'frame', lining: 'navy', figure: 'dancer', tone: 'red', font: 'italic', scene: 'night', tune: 'canon', name: 'Ая', from: '', text: '' });
for (const bad of ['', 'x', 'AQ', 'AQkBAgEAAQIB0JDRjwAA', 'AgABAgEAAQIB0JDRjwAA', '%%%']) assert.equal(c.decode(bad), null, bad);
const src = read('shkatulka.js'), block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]).slice(0, 2);
for (const [k, l] of [...c.LISTS, ['wish', c.SCENES]]) assert(block(k).length === 2 && block(k).every((b) => l.every((v) => b.includes(`${v}: '`))), k);
const box = read('case.js'), scene = read('scene.js'), dancer = read('dancer.js'), song = src.match(/const SONG = \{(.*)\}/)[1];
for (const v of c.BODIES) assert(new RegExp(`\\b${v}: \\['#`).test(box), v); for (const v of c.LININGS) assert(new RegExp(`\\b${v}: '#`).test(box), v); for (const v of c.TONES) assert(box.includes(`${v}: ['`) && dancer.includes(`${v}: ['#`), v); for (const v of c.SCENES) assert(scene.includes(`\n  ${v}: { sky:`), v);
for (const v of c.FIGURES) { assert(fs.existsSync(url(`img/${v}.webp`)), v); assert(c.TUNES.includes(song.match(new RegExp(`\\b${v}: '(\\w+)'`))?.[1]), v); } for (const v of c.TUNES) assert(notes(v).length > 20, v);
const html = read('index.html'), kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of html.matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
