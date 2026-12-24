// Картинки «Панно с именем»: node tools/panno_shots.cjs → panno/img/home-paper.webp, home-lush.webp (главная), share.jpg (превью ссылки). Нужны playwright и python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public'), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const SHOTS = [['home-paper.webp', 900, 1120, 'paper', 'night', 'Аружан', 2, 'italic', 'tall'], ['home-lush.webp', 900, 1120, 'lush', 'poppy', 'Мария', 3, 'italic', 'tall'], ['share.jpg', 1200, 630, 'paper', 'night', 'Для вас', 1, 'italic', 'wide']];
(async () => {
  const srv = http.createServer((q, s) => { let f = path.join(pub, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(SHOTS.filter((x) => !process.argv[2] || x[0].startsWith(process.argv[2])).map(async ([file, w, h, style, theme, name, seed, font, f]) => {
    const p = await b.newPage({ viewport: { width: 320, height: 480 }, reducedMotion: 'reduce' }); p.setDefaultTimeout(110000); await p.goto(`http://localhost:${srv.address().port}/panno/`); await p.waitForSelector('html.live3d', { state: 'attached' });
    const u = await p.evaluate(async ([w, h, style, theme, name, seed, font, f]) => { panno.set({ style, theme, name, seed, font }); return (await panno.snapshot(w, h, { x: w * 0.03, y: h * 0.03, w: w * 0.94, h: h * 0.94 }, f, 32)).toDataURL('image/png'); }, [w, h, style, theme, name, seed, font, f]);
    const t = `/tmp/panno-${file}.png`; fs.writeFileSync(t, Buffer.from(u.split(',')[1], 'base64')); execFileSync('python3', ['-c', "from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=82)", t, `${pub}/panno/img/${file}`]); console.log(file);
  }));
  await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
