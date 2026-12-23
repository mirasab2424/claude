// Картинки для инструкции: снимает саму админку. node help_shots.cjs http://localhost:8097/ пароль
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), out = __dirname + '/../public/admin/img/';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 }), U = process.argv[2] + 'admin/';
  const shot = async (sel, name) => { await p.locator(sel).first().screenshot({ path: `/tmp/${name}.png` }); execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('/tmp/${name}.png').convert('RGB'); im.save('${out}${name}.webp',quality=84); print('${name}',im.size)`], { stdio: 'inherit' }); };
  await p.goto(U); await p.fill('#password', process.argv[3]); await p.click('.btn'); await p.waitForSelector('.items');
  const li = p.locator('.items li').first(); await li.locator('[data-price]').fill('15000'); await li.locator('[data-price]').blur(); await li.locator('.state', { hasText: 'Сохранено' }).waitFor(); await shot('.items li', 'help-price');
  await p.goto(U + '?p=about'); await p.evaluate(() => { document.querySelectorAll('.pics li').forEach((l, i) => i > 1 && l.remove()); document.querySelector('.pics').closest('.f').querySelector('.hint').remove(); }); await shot('[data-photos]', 'help-photo');
  await b.close();
})();
