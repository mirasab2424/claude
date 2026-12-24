// Проверка поля и ссылок: node tools/check_pole.mjs
import assert from 'node:assert/strict';
import { encode, decode, simplify, along, lines, HEART, LIMIT, BRUSHES, TIMES, FLOWERS, SIZES, dress, FONTS, TEXT } from '../public/pole/codec.js';
import { PLACE } from '../public/pole/places.js';
import { createLand, TOOLS, RADII, LEVEL } from '../public/pole/land.js';
import { DECOR, GROUPS, PSIZES } from '../public/pole/decor.js';
import { EXAMPLES } from '../public/pole/examples.js';
const heart = simplify(HEART.map(([x, z]) => [Math.round(x * 20) / 10 || 0, Math.round(z * 20) / 10 || 0]));
const s = { word: 'Люблю тебя', from: 'Мирас', brush: 'pink', time: 'night', strokes: [{ brush: 'red', points: heart }] };
assert.deepEqual(decode(encode(s)), s); assert.match(encode(s), /^[\w-]+$/);
assert.deepEqual(decode(encode({ ...s, word: '❤️ Әсел', strokes: [] })).word, '❤️ Әсел');
assert.equal(decode(encode({ ...s, word: ' ', strokes: [] })), null);
const long = Array.from({ length: 900 }, (_, i) => [Math.sin(i) * 12, Math.cos(i * 1.3) * 12]), big = encode({ ...s, strokes: [{ brush: 'sun', points: long }, { brush: 'red', points: long }, { brush: 'red', points: long }] });
assert.ok(big.length < 1400, 'длинно ' + big.length); assert.equal(decode(big).strokes.reduce((a, x) => a + x.points.length, 0), LIMIT.points);
for (const bad of ['', '!!', 'AA', 'zzzz', 'AAD_', 'AAAAAAAB', '____']) assert.equal(decode(bad), null, bad);
const p = [[0, 0], [1, 0], [2, 1], [4, 1], [4, 3]], full = along(p, 'field', 3); for (let n = 1; n < p.length; n++) assert.deepEqual(along(p.slice(0, n), 'field', 3), full.slice(0, along(p.slice(0, n), 'field', 3).length));
assert.deepEqual(lines('С днём рождения мама'), ['С днём', 'рождения', 'мама']); assert.deepEqual(lines('Я тебя люблю'), ['Я тебя', 'люблю']); assert.deepEqual(lines('Люблю тебя'), ['Люблю', 'тебя']); assert.deepEqual(lines('  '), []);
assert.deepEqual(Object.keys(BRUSHES), ['field', 'pink', 'red', 'white', 'sun', 'orchid']); assert.deepEqual(TIMES, ['dawn', 'day', 'night']);
// продвинутый режим
for (const [k, v] of Object.entries(FLOWERS)) v.colors.forEach((c, i) => SIZES.forEach((_, z) => { const b = `${k}:${i}:${z}`, x = { ...s, brush: b, strokes: [{ brush: b, points: heart }, { brush: 'sun', points: heart }] }; assert.deepEqual(decode(encode(x)), x); assert.ok(along(heart, b, 1).every((f) => f.type === k && f.color === c[1])); }));
assert.deepEqual(Object.keys(FLOWERS), ['rose', 'tulip', 'peony', 'lily', 'gerbera', 'chrys', 'orchid', 'daisy', 'poppy', 'corn', 'sunflower', 'lavender', 'hydrangea', 'iris', 'anemone', 'delphinium', 'allium', 'cosmos', 'narcissus', 'echinacea']);
// ссылка, отправленная до продвинутого режима, открывается так же
assert.deepEqual(decode('AQAO0J7RgNGF0LjQtNC10Y8K0JzQuNGA0LDRgQ'), { word: 'Орхидея', from: 'Мирас', brush: 'field', time: 'day', strokes: [] });
// декор и ландшафт: порядок номеров менять нельзя, иначе старые ссылки покажут другое
assert.deepEqual(TOOLS, ['up', 'down', 'smooth', 'water', 'grass', 'earth', 'sand', 'stone', 'snow']); assert.deepEqual(RADII, [0.7, 1.1, 1.7, 2.5, 3.6]); assert.equal(PSIZES.length, 5);
assert.equal(Object.keys(DECOR).slice(0, 40).join(), 'bush,bloom,ball,cypress,tree,sakura,branch,pampas,reed,lilypad,pot,urn,basket,crate,barrow,can,bear,bunny,elephant,duck,column,arch,lamp,bench,fence,fountain,stones,bridge,gift,balloons,mill,candles,butterflies,bird,cupid,fairy,swan,hearts,rainbow,airship');
for (const [k, d] of Object.entries(DECOR)) { assert.ok(GROUPS.includes(d.g), k); const o = { kind: k, x: 1.5, z: -2, rot: 0, size: 3, ...(d.slots && { brush: 'rose:1:2' }) }, r = decode(encode({ ...s, word: '', strokes: [], props: [o] })); assert.deepEqual(r.props, [o], k); assert.equal(dress(o).length, d.slots?.length || 0); }
for (const [k, x] of Object.entries(EXAMPLES)) {
  const code = encode({ ...x, from: 'Имя' }), d = decode(code); assert.ok(d && code.length < 1500, k + ' ' + code.length); assert.equal(d.props.length, x.props.length); x.props.forEach((o, i) => { assert.ok(DECOR[o.kind]); assert.deepEqual([d.props[i].kind, d.props[i].x, d.props[i].z, d.props[i].size, d.props[i].brush], [o.kind, o.x, o.z, o.size, o.brush]); assert.ok(Math.abs(Math.sin((d.props[i].rot - o.rot) / 2)) < 0.02); }); assert.deepEqual(d.land, x.land); assert.deepEqual(d.strokes, x.strokes);
  assert.ok(x.props.flatMap((o) => dress(o)).length + x.strokes.reduce((a, q) => a + along(q.points, q.brush, 1).length, 0) < 1100, k + ': много цветов');
  const l = createLand().replay(x.land); for (const o of x.props) if (['swan', 'duck', 'lilypad'].includes(o.kind) && k !== 'party') assert.ok(l.isWet(o.x, o.z), `${k}: ${o.kind} не в воде`); else if (['bench', 'bear', 'lamp', 'fountain', 'pot', 'basket'].includes(o.kind)) assert.ok(!l.isWet(o.x, o.z), `${k}: ${o.kind} в воде`);
}
{ const l = createLand().replay([{ tool: 'up', size: 2, points: Array(12).fill([-5, 0]) }, { tool: 'water', size: 2, points: Array(6).fill([5, 0]) }]); assert.ok(l.at(-5, 0) > 0.8 && l.at(5, 0) < LEVEL && l.isWet(5, 0) && !l.isWet(-5, 0) && l.at(0, 9) === 0); const dry = createLand().replay([{ tool: 'down', size: 2, points: Array(12).fill([5, 0]) }]); assert.ok(dry.at(5, 0) < LEVEL && !dry.isWet(5, 0), 'яма сама не заполняется'); }
// место
for (const place of PLACE.slice(1)) assert.deepEqual(decode(encode({ ...s, place })), { ...s, place }); assert.equal(encode({ ...s, place: 'meadow' }), encode(s)); assert.deepEqual(PLACE, ['meadow', 'north', 'park', 'city', 'mountain']);
// шрифт, размер, поворот и место слова; у обычного слова в ссылке ничего не добавляется
assert.deepEqual(Object.keys(FONTS), ['plain', 'round', 'lobster', 'brush', 'hand', 'serif']); assert.equal(encode({ ...s, text: { ...TEXT } }), encode(s)); assert.equal(encode({ ...s, word: ' ', text: { ...TEXT, x: 3 } }), encode({ ...s, word: ' ' }));
for (const font of Object.keys(FONTS)) for (const [size, rot] of [[30, 0], [100, 45], [220, 355]]) { const x = { ...s, text: { font, size, rot, x: -7.5, z: 4.2, left: size > 50 } }; assert.deepEqual(decode(encode(x)), x); }
{ const many = Array.from({ length: 1000 }, (_, i) => [Math.round(Math.sin(i) * 100) / 10, 0]); assert.equal(decode(encode({ ...s, land: [{ tool: 'up', size: 1, points: many }] })).land.reduce((a, x) => a + x.points.length, 0), LIMIT.dabs); }
console.log('ok');
