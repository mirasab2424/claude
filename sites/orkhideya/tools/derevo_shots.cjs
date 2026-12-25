// Картинки «Семейного дерева»: node tools/derevo_shots.cjs → derevo/img и pics/povod/der-cream.webp. Нужны playwright и python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public'), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const G = [['Роза', 'Серик'], ['Айгуль', 'Данияр'], ['Алия', 'Тимур', 'Аружан'], ['Амир', 'Сафия']], S = [['derevo/img/home-1.webp', 1400, 1050, 'cream', G], ['derevo/img/share.jpg', 1200, 630, 'cream', G], ['pics/povod/der-cream.webp', 400, 500, 'cream', G]];
(async () => {
  const srv = http.createServer((q, s) => { let u = q.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(pub, path.normalize(u)), (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); s.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${srv.address().port}/derevo/?dev`); await p.waitForSelector('html.ready', { state: 'attached' });
  for (const [file, W, H, style, gens] of S) {
    const u = await p.evaluate(async ([w, h, style, gens]) => (await window.__tree.sheet(w, h, { style, shift: 0, title: '', text: '', from: '', gens }, { wide: true })).toDataURL('image/png'), [W * 2, H * 2, style, gens]), t = path.join(os.tmpdir(), 'der.png'); fs.writeFileSync(t, Buffer.from(u.split(',')[1], 'base64'));
    execFileSync('python3', ['-c', "from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').resize((int(sys.argv[3]),int(sys.argv[4])),1).save(sys.argv[2],quality=86)", t, path.join(pub, file), W, H].map(String)); console.log(file);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
