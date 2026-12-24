// Картинки «Ромашки с причинами»: node tools/romashka_shots.cjs → romashka/img: home-1.webp, share.jpg и pics/povod/rom-*.webp. Нужны playwright и python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public'), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// файл, ширина, высота, цвет, место, рамка цветка [x, y, ширина, высота], снятые лепестки
const S = [['romashka/img/home-1.webp', 1400, 1050, 'blush', 'evening', [250, 20, 900, 860], [3]], ['romashka/img/share.jpg', 1200, 630, 'white', 'garden', [250, 10, 700, 560], []], ['pics/povod/rom-white.webp', 400, 500, 'white', 'morning', [6, 14, 388, 380], []], ['pics/povod/rom-sunny.webp', 400, 500, 'sunny', 'garden', [6, 14, 388, 380], []]];
(async () => {
  const srv = http.createServer((q, s) => { let u = q.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(pub, path.normalize(u)), (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); s.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [file, W, H, tone, scene, [x, y, w, h], off] of S) {
    const k = W < 500 ? 3 : 2, p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: k, reducedMotion: 'reduce' }); p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${srv.address().port}/romashka/?dev&tone=${tone}&scene=${scene}`); await p.waitForSelector('html.live3d', { state: 'attached' });
    await p.addStyleTag({ content: `header,.panel,.others,footer,.talk>*,.sound{display:none!important}.maker{display:block!important}.scene{position:fixed!important;inset:0;height:100vh!important;min-height:0!important}.talk::before{display:none}.frame{position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;margin:0!important}` });
    await p.waitForTimeout(600); await p.evaluate((o) => { window.__rom.still(o); }, off); await p.waitForTimeout(300); const t = path.join(os.tmpdir(), 'rom.png'); await p.screenshot({ path: t }); await p.close();
    execFileSync('python3', ['-c', "from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').resize((int(sys.argv[3]),int(sys.argv[4])),1).save(sys.argv[2],quality=86)", t, path.join(pub, file), W, H].map(String)); console.log(file);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
