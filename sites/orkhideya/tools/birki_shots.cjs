// Картинки «Бирок и карточек рассадки»: node tools/birki_shots.cjs → birki/img/home-1.webp и share.jpg. Нужны playwright и python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public'), TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
// деталь: [вид, стиль, имя, подпись, строка сверху, строка внизу, x, y, поворот, ширина]
const D = [['tag', 'wine', 'Асель', '', 'С любовью', 'Тимур', 250, 545, -0.13, 370], ['tag', 'powder', 'Аружан', '', 'С днём рождения', 'Дана', 1130, 610, 0.12, 370], ['place', 'ivory', 'Гүлназ', 'стол 3', 'Добро пожаловать', '', 690, 330, -0.03, 560], ['sticker', 'emerald', 'Дана и Алмас', '', 'Спасибо, что вы с нами', '', 690, 780, 0.05, 380]];
const S = [['birki/img/home-1.webp', 1400, 1050, 1, 0, 0], ['birki/img/share.jpg', 1200, 630, 0.66, 138, -30]];
(async () => {
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/lab') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end('<link rel="stylesheet" href="/assets/style.css"><link rel="stylesheet" href="/birki/birki.css">'); } fs.readFile(path.join(pub, path.normalize(u)), (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); s.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${srv.address().port}/lab`);
  for (const [file, W, H, z, dx, dy] of S) {
    const u = await p.evaluate(async ([W, H, z, dx, dy, D]) => {
      const { sheet } = await import('/birki/sheet.js'), { GRID, cells } = await import('/birki/grid.js'), k = 2, c = Object.assign(document.createElement('canvas'), { width: W * k, height: H * k }), g = c.getContext('2d'), G = g.createLinearGradient(0, 0, W, H); g.scale(k, k); G.addColorStop(0, '#ecd8d8'); G.addColorStop(1, '#cfa6ac'); g.fillStyle = G; g.fillRect(0, 0, W, H); g.translate(dx, dy); g.scale(z, z); g.imageSmoothingQuality = 'high';
      for (const [type, style, name, sub, line, from, x, y, a, w] of D) {
        const im = await sheet(2480, { type, style, line, from }, [{ name, sub }]), m = 2480 / 210, q = GRID[type], [cx, cy] = cells(type)[0], half = type === 'place', sw = q.w * m, sh = (half ? q.h / 2 : q.h) * m, h = (w * sh) / sw, round = type === 'sticker', e = 3;
        g.save(); g.translate(x, y); g.rotate(a); const shape = () => { g.beginPath(); if (round) g.arc(0, 0, w / 2 - 1, 0, 7); else g.rect(-w / 2, -h / 2, w, h); };
        g.shadowColor = '#4a122a66'; g.shadowBlur = 60; g.shadowOffsetY = 28; g.fillStyle = '#fff'; shape(); g.fill(); g.shadowColor = '#0000'; shape(); g.clip(); g.drawImage(im, cx * m + e, (cy + (half ? q.h / 2 : 0)) * m + e, sw - e * 2, sh - e * 2, -w / 2, -h / 2, w, h); g.restore();
        if (type === 'tag') { g.save(); g.translate(x, y); g.rotate(a); const hy = -h / 2 + (9 / 90) * h, r = (2.5 / 60) * w; g.fillStyle = '#c79aa1'; g.beginPath(); g.arc(0, hy, r, 0, 7); g.fill(); g.strokeStyle = '#b98a3c'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = '#7a1f45'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, hy); g.bezierCurveTo(-26, hy - 60, -60, hy - 130, -34, hy - 330); g.moveTo(0, hy); g.bezierCurveTo(20, hy - 70, 40, hy - 150, 14, hy - 330); g.stroke(); g.restore(); }
      }
      return c.toDataURL('image/png');
    }, [W, H, z, dx, dy, D]);
    const t = path.join(os.tmpdir(), 'birki.png'); fs.writeFileSync(t, Buffer.from(u.split(',')[1], 'base64')); execFileSync('python3', ['-c', "from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').resize((int(sys.argv[3]),int(sys.argv[4])),1).save(sys.argv[2],quality=86)", t, path.join(pub, file), W, H]); console.log(file);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
