// Картинки «Письма в бутылке»: node tools/pismo_shots.cjs → pismo/img и pics/povod/pis-*.webp. Нужны playwright и python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public'), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// файл, ширина, высота, берег, цветы, рамка бутылки [x, y, ширина, высота]
const S = [['pismo/img/home-1.webp', 1400, 1050, 'sunset', 'rose', [110, 60, 1290, 960]], ['pismo/img/home-2.webp', 1400, 1050, 'night', 'lavender', [110, 60, 1290, 960]], ['pismo/img/share.jpg', 1200, 630, 'sunset', 'rose', [160, 20, 940, 600]], ['pics/povod/pis-sunset.webp', 400, 500, 'sunset', 'rose', [14, 90, 386, 330]], ['pics/povod/pis-night.webp', 400, 500, 'night', 'lavender', [14, 90, 386, 330]]].filter((s) => !process.argv[2] || s[0].includes(process.argv[2]));
(async () => {
  const srv = http.createServer((q, s) => { let u = q.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(pub, path.normalize(u)), (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); s.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [file, W, H, place, herbs, [x, y, w, h]] of S) {
    const k = W < 500 ? 3 : 2, p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: k, reducedMotion: 'reduce' }); p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${srv.address().port}/pismo/?dev&place=${place}&herbs=${herbs}`); await p.waitForSelector('html.live3d', { state: 'attached' });
    await p.addStyleTag({ content: `header,.panel,.others,footer,.talk,.sound{display:none!important}.maker{display:block!important}.scene{position:fixed!important;inset:0;height:100vh!important;min-height:0!important}.frame{position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;margin:0!important}` });
    await p.waitForTimeout(600); await p.evaluate(() => { window.__pis.still(); }); await p.waitForTimeout(300); const t = path.join(os.tmpdir(), `pis-${process.pid}.png`); await p.screenshot({ path: t }); await p.close();
    execFileSync('python3', ['-c', "from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').resize((int(sys.argv[3]),int(sys.argv[4])),1).save(sys.argv[2],quality=86)", t, path.join(pub, file), W, H].map(String)); console.log(file);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
