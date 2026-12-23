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
  const ok = await p.waitForSelector('.hero.live', { timeout: 30000 }).then(() => true, () => false);
  const nogl = await p.locator('.nogl').isVisible().catch(() => null);
  console.log('3D:', ok, '| заглушка видна:', nogl, '|', await p.title());
  await b.close(); process.exit(ok && !nogl ? 0 : 1);
})();
