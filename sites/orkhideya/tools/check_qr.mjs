// Проверка QR-кода карточки: отпечатки кодов, которые сверены декодером zxing (все версии 1–40). Поменяли qr.js — сначала проверьте коды настоящим декодером, потом обновите отпечатки.
import assert from 'node:assert'; import { createHash } from 'node:crypto'; import { qr } from '../public/assets/qr.js';
const print = (s) => { const q = qr(s); let t = ''; for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) t += +q.dark(x, y); return `${q.version}${q.level} ${createHash('sha1').update(t).digest('hex').slice(0, 10)}`; };
const link = (n) => 'http://orkhideya.likesyou.org/shar/?k=' + 'AQYAAAACAALQkNGP'.repeat(n);
const WANT = { 1: '4M 407a882b65', 8: '9M f74872a37b', 30: '15L 1a9eba7ca4', 60: '22L 2ab35685d1' };
const got = Object.fromEntries(Object.keys(WANT).map((n) => [n, print(link(+n))])); if (process.argv[2] === 'show') console.log(JSON.stringify(got)); else { assert.deepEqual(got, WANT); assert.throws(() => qr('x'.repeat(4000))); console.log('ok', Object.keys(got).length); }
