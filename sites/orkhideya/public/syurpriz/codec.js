// Ссылка на сюрпризы: ?k=… . Порядок GIFTS, PAPERS, SCENES и SECTIONS не менять, новое — только в конец: иначе в старых коробках окажется не то.
import { encode as tort } from '../tort/codec.js?v=1';
import { encode as salut } from '../salut/codec.js?v=1';
import { encode as shkatulka } from '../shkatulka/codec.js?v=1';
import { encode as shar } from '../shar/codec.js?v=4';
import { encode as otkrytka } from '../otkrytka/codec.js?v=2';
import { encode as imya } from '../imya/letters.js?v=3';
const ENCODE = { tort, salut, shkatulka, shar, otkrytka, imya };
export const SECTIONS = ['tort', 'salut', 'shkatulka', 'shar', 'otkrytka', 'imya', 'panno', 'pole', 'rostok', 'nebo', 'kolco', 'yolka', 'pazl', 'romashka'];
const cake = { tiers: 'two', finish: 'drip', cream: 'blush', decor: 'flowers', tone: 'blush', candles: 'n5', font: 'script', scene: 'evening', tune: 'birthday', age: 0 }, box = { body: 'walnut', ornament: 'vine', lining: 'wine', figure: 'dancer', tone: 'blush', font: 'script', scene: 'evening', tune: 'elise' }, globe = { glass: 'globe', base: 'walnut', air: 'petals', scene: 'evening', tone: 'red', tune: 'elise' }, card = { paper: 'powder', font: 'italic', light: 'day', tune: 'elise' }, sky = { colors: 'gold', shots: 'classic', font: 'italic', tune: 'none' };
/** Что может лежать в коробке: [id, раздел, настройки, картинка]. */
export const GIFTS = [
  ['cake', 'tort', cake, 'pics/povod/tort-drip.webp?v=1'],
  ['sky', 'salut', { ...sky, place: 'lake' }, 'pics/povod/salut-lake.webp?v=1'],
  ['dancer', 'shkatulka', box, 'shkatulka/img/home-1.webp?v=1'],
  ['rose', 'shar', { ...globe, inside: 'rose', glass: 'dome', base: 'black' }, 'shar/img/home-2.webp?v=1'],
  ['garden', 'otkrytka', { ...card, view: 'garden' }, 'pics/povod/otk-garden.webp?v=1'],
  ['letters', 'imya', { palette: 'soft', scene: 'evening' }, 'imya/img/pismo.webp?v=4'],
  ['berries', 'tort', { ...cake, finish: 'naked', cream: 'ivory', decor: 'berries', tone: 'red', tune: 'elise' }, 'pics/povod/tort-naked.webp?v=1'],
  ['hearts', 'salut', { ...sky, place: 'lake', colors: 'rose', shots: 'hearts' }, 'pics/povod/salut-hearts.webp?v=1'],
  ['heartbox', 'shkatulka', { ...box, body: 'ivory', figure: 'heart', tone: 'red', tune: 'canon' }, 'pics/povod/shk-heart.webp?v=1'],
  ['bear', 'shar', { ...globe, inside: 'bear', tone: 'blush', base: 'marble' }, 'pics/povod/shar-bear.webp?v=1'],
  ['swans', 'otkrytka', { ...card, view: 'swans', paper: 'mist', tune: 'canon' }, 'pics/povod/otk-swans.webp?v=1'],
  ['spruce', 'shar', { ...globe, inside: 'spruce', air: 'snow', scene: 'winter', tune: 'jingle' }, 'pics/povod/shar-spruce.webp?v=1'],
  ['winter', 'otkrytka', { ...card, view: 'winter', paper: 'night', light: 'evening', tune: 'jingle' }, 'pics/povod/otk-winter.webp?v=1'],
  ['snowsky', 'salut', { ...sky, place: 'snow' }, 'pics/povod/salut-snow.webp?v=1'],
  ['treebox', 'shkatulka', { ...box, lining: 'navy', figure: 'spruce', tone: 'red', tune: 'jingle' }, 'pics/povod/shk-spruce.webp?v=1'],
  ['steppe', 'otkrytka', { ...card, view: 'steppe', paper: 'wine', tune: 'spring' }, 'pics/povod/otk-steppe.webp?v=1'],
];
export const PAPERS = ['wine', 'emerald', 'winter', 'spring', 'kraft'];
export const SCENES = ['evening', 'garden', 'night', 'morning'];
export const LIMIT = { name: 24, from: 30, text: 160, boxes: 5, code: 700 };
/** Вместо готового пожелания в ссылку едет один знак: она втрое короче, QR-код крупнее, а текст берётся на языке получателя. */
export const READY = '\u0001';
const OWN = 255, b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), cut = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim(), CODE = /^[\w-]{1,700}$/;
/** Коробка: { gift: id, text, at } или { own: { s: раздел, k: код }, at }. at — минуты с 1970 года, 0 — открывать сразу. */
export function encode({ name, from, paper, scene, boxes }) {
  const list = boxes.slice(0, LIMIT.boxes), head = [1, Math.max(0, PAPERS.indexOf(paper)), Math.max(0, SCENES.indexOf(scene)), list.length], words = [cut(name, LIMIT.name), cut(from, LIMIT.from)];
  for (const b of list) { const at = Math.max(0, Math.round(b.at || 0)); head.push(b.own ? OWN : Math.max(0, GIFTS.findIndex((g) => g[0] === b.gift)), (at >>> 24) & 255, (at >>> 16) & 255, (at >>> 8) & 255, at & 255); words.push(b.own ? `${SECTIONS.indexOf(b.own.s).toString(36)}${b.own.k}` : cut(b.text, LIMIT.text)); }
  return b64([...head, ...new TextEncoder().encode(words.join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = a[3]; if (a[0] !== 1 || !PAPERS[a[1]] || !SCENES[a[2]] || !(n >= 1 && n <= LIMIT.boxes) || a.length < 4 + n * 5 + 2) return null;
    const words = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(4 + n * 5)).split('\0'); if (!words[0] || words.length !== n + 2) return null; const boxes = [];
    for (let i = 0; i < n; i++) { const o = 4 + i * 5, at = ((a[o + 1] << 24) | (a[o + 2] << 16) | (a[o + 3] << 8) | a[o + 4]) >>> 0, w = words[i + 2]; if (a[o] === OWN) { const old = /^1[01]A/.test(w) /* до исправления номера 10 и 11 писались двумя цифрами */, s = SECTIONS[old ? +w.slice(0, 2) : parseInt(w[0], 36)], code = w.slice(old ? 2 : 1); if (!s || !CODE.test(code)) return null; boxes.push({ own: { s, k: code }, at }); } else { const g = GIFTS[a[o]]; if (!g) return null; boxes.push({ gift: g[0], text: [...w].slice(0, LIMIT.text).join(''), at }); } }
    return { name: [...words[0]].slice(0, LIMIT.name).join(''), from: [...words[1]].slice(0, LIMIT.from).join(''), paper: PAPERS[a[1]], scene: SCENES[a[2]], boxes };
  } catch { return null; }
}
/** Раздел и код подарка из коробки. */
export function inside(b, { name, from }) { if (b.own) return b.own; const [, s, st] = GIFTS.find((g) => g[0] === b.gift); return { s, k: ENCODE[s]({ ...st, name, from, text: b.text }) }; }
/** Из ссылки «Моих подарков»: раздел и код, если их можно положить в коробку. */
export function ownOf(x) { try { const k = new URL(x.u).searchParams.get('k'); return SECTIONS.includes(x.s) && CODE.test(k || '') ? { s: x.s, k } : null; } catch { return null; } }
