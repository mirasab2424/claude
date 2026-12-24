// Проверка «Кольца в розах»: ссылка туда и обратно, старая ссылка, огранка камней, подписи на двух языках, картинки.
import assert from 'node:assert'; import fs from 'node:fs'; import * as c from '../public/kolco/codec.js'; import { notes } from '../public/shar/music.js';
const url = (f) => new URL(`../public/kolco/${f}`, import.meta.url), read = (f) => fs.readFileSync(url(f), 'utf8'); let n = 0;
for (const [k, l] of c.LISTS) for (const v of l) { const st = { ...Object.fromEntries(c.LISTS.map(([a, b]) => [a, b[0]])), [k]: v, name: 'Әсел 💍', from: 'Тимур', ask: 'Ты выйдешь за меня?', text: 'Для тебя.\nСен үшін!', phone: '77001234567' }; assert.deepEqual(c.decode(c.encode(st)), st); n++; }
// старая ссылка: порядок списков не менялся
assert.deepEqual(c.decode('AQECAQECAQIBAgHQkNGPAAAAAA'), { jewel: 'halo', metal: 'white', stone: 'sapphire', cut: 'oval', shape: 'octagon', velvet: 'navy', tone: 'white', font: 'italic', scene: 'night', tune: 'elise', name: 'Ая', from: '', ask: '', text: '', phone: '' });
for (const bad of ['', 'x', 'AQ', 'AQkCAQECAQIBAgHQkNGPAAAAAA', 'AgECAQECAQIBAgHQkNGPAAAAAA', '%%%']) assert.equal(c.decode(bad), null, bad);
for (const [a, b] of [['8 700 123 45 67', '77001234567'], ['+7 (700) 123-45-67', '77001234567'], ['7001234567', '77001234567'], ['123', ''], ['', '']]) assert.equal(c.digits(a), b, a);
// огранка: многогранник замкнут (вершины − рёбра + грани = 2)
const src3 = read('gem.js').replace(/^import .*$/m, 'const THREE = null;'), G = await import('data:text/javascript,' + encodeURIComponent(src3)); assert.deepEqual([...G.cuts].sort(), [...c.CUTS].sort()); for (const v of c.STONES) assert(G.STONE[v], v);
for (const cut of c.CUTS) { const F = G.hull(G.planes(cut)), V = new Set(), id = (p) => p.map((x) => (Math.round(x * 2e3) / 2e3 + 0).toFixed(4)).join(), E = new Map(); for (const f of F) f.v.forEach((p, i) => { const a = id(p), b = id(f.v[(i + 1) % f.v.length]); V.add(a); if (a !== b) { const k = [a, b].sort().join('|'); E.set(k, (E.get(k) || 0) + 1); } }); assert(F.length > 20, cut); assert([...E.values()].every((x) => x === 2), `${cut}: грани не сошлись`); assert.equal(V.size - E.size + F.length, 2, cut); n++; }
const src = read('kolco.js'), block = (name) => [...src.matchAll(new RegExp(`\\b${name}: \\{([^}]*)\\}`, 'g'))].map((x) => x[1]);
for (const [k, l] of c.LISTS) assert(block(k).filter((b) => l.every((v) => b.includes(`${v}: '`))).length >= 2, k);
const box = read('box.js'), scene = read('scene.js'), jewel = read('jewel.js'); for (const v of c.VELVETS) assert.equal(box.split(`${v}: '#`).length, 3, v); for (const v of c.TONES) assert(box.includes(`${v}: ['rose:`) && box.includes(`${v}: ['#`), v); for (const v of c.SHAPES) assert(new RegExp(`\\n  ${v}: \\(`).test(box), v); for (const v of c.METALS) assert(jewel.includes(`${v}: ['#`), v); for (const v of c.SCENES) assert(scene.includes(`\n  ${v}: { sky:`), v);
for (const v of c.JEWELS) { assert(jewel.includes(`kind === '${v}'`), v); assert(fs.existsSync(url(`img/${v}.webp`)), v); } for (const v of c.TUNES) if (v !== 'none') assert(notes(v).length > 20, v);
const html = read('index.html'), kz = src.match(/const KZ = \{(.*)\};/)[1]; for (const [, k] of html.matchAll(/data-t="(\w+)"/g)) assert(new RegExp(`\\b${k}: '`).test(kz), `нет перевода ${k}`);
console.log('ok', n);
