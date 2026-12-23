// Проверка живого сайта настоящим браузером (запускается после деплоя в GitHub Actions).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: process.env.CI ? 'chrome' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 600 }, reducedMotion: 'reduce' });
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('console:', m.text()));
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  p.on('requestfailed', (r) => console.log('FAILED', r.url(), r.failure()?.errorText));
  p.on('response', (r) => console.log(r.status(), r.headers()['content-type'], r.url()));
  await p.goto(process.argv[2], { waitUntil: 'load', timeout: 60000 });
  const ok = await p.waitForSelector(process.argv[4] || '.hero.live', { timeout: 30000 }).then(() => true, () => false);
  const nogl = await p.locator('.nogl').isVisible().catch(() => null);
  console.log('3D: страница ожила:', ok, '| заглушка видна:', nogl, '|', await p.title());
  // побайтная сверка сервера с репозиторием: бесплатный хостинг иногда портит загрузку
  const fs = require('fs'), path = require('path'), root = process.argv[3], bad = [];
  if (root) for (const f of fs.readdirSync(root, { recursive: true })) {
    const full = path.join(root, f); if (!fs.statSync(full).isFile() || path.basename(f).startsWith('.')) continue;
    const want = fs.readFileSync(full).toString('base64');
    const got = await p.evaluate(async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); const a = new Uint8Array(await r.arrayBuffer()); let x = ''; for (let i = 0; i < a.length; i += 8192) x += String.fromCharCode(...a.subarray(i, i + 8192)); return { status: r.status, body: btoa(x), size: a.length }; } catch (e) { return { status: String(e), body: '', size: 0 }; } }, '/' + f);
    // картинки хостинг может пережать, поэтому для них проверяем только ответ и размер
    const okImage = /\.(webp|png|jpg)$/.test(f) && got.status === 200 && got.size > fs.statSync(full).size * 0.5;
    if (got.body !== want && !okImage) { bad.push(f); console.log('Error: файл отличается', f, 'статус', got.status, 'байт', got.size, 'вместо', fs.statSync(full).size, '|', Buffer.from(got.body, 'base64').toString('latin1').slice(0, 80).replace(/[^ -~]+/g, ' ')); }
  }
  console.log('3D: отличающихся файлов:', bad.length);
  await b.close(); process.exit(ok && !nogl && !bad.length ? 0 : 1);
})();
