// Проверка примерки букета на фото: подписи на двух языках, кнопка на главной, версии файлов сходятся.
import assert from 'node:assert'; import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8'), src = read('assets/primerka.js'), rows = [...src.matchAll(/^  (ru|kz): \{(.*)\},$/gm)].map((m) => [...m[2].matchAll(/(\w+): '/g)].map((x) => x[1]));
assert.equal(rows.length, 2); assert.deepEqual(rows[0], rows[1]); for (const [, k] of src.matchAll(/\bt\.(\w+)/g)) assert(rows[0].includes(k), k);
assert(read('index.html').includes('id="try"')); assert(/tryIt: '/.test(read('assets/app.js'))); assert(read('assets/bouquet.js').includes('cutout'));
const v = (f, x) => read(f).match(new RegExp(`${x}\\?v=(\\d+)`))[1]; assert.equal(v('index.html', 'blooms\\.js'), v('assets/bouquet.js', 'blooms\\.js')); console.log('ok', rows[0].length);
