// Картинки «Билета на свидание»: node tools/bilet_shots.cjs (нужны playwright и python3 с Pillow).
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const pub = path.join(__dirname, '../public'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const words = (head, title, when, day, place, wear, text) => ({ head: `Билет для: ${head}`, title, when, day, rows: [['Где', place], ['Что надеть', wear]], text, stub: ['Оторвите, если придёте', 'От кого: Алмас'] });
const dinner = words('Аружан', 'Ужин вдвоём', '14 февраля, 19:00', 'воскресенье', 'У вашего дома', 'Что-нибудь нарядное', 'Свечи, вкусная еда и никаких телефонов.');
const L = [['bilet/img/home-1.webp', 1400, 1050, 'wine', dinner, { cx: 690, cy: 505, w: 610, a: -0.05, torn: true }], ['bilet/img/share.jpg', 1200, 630, 'wine', dinner, { cx: 600, cy: 500, w: 600 }],
  ['pics/povod/bil-dinner.webp', 400, 500, 'powder', dinner, { cx: 198, cy: 240, w: 292, a: -0.04, torn: true }]];
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(pub, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((ok) => s.listen(0, ok));
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(`http://localhost:${s.address().port}/bilet/index.html`); fs.mkdirSync(path.join(pub, 'bilet/img'), { recursive: true });
  for (const [out, w, h, style, t, o] of L) {
    const u = await p.evaluate(async ([w, h, style, t, o]) => { const { picture } = await import('/bilet/picture.js?v=1'), c = await picture(w * 2, h * 2, style, t, { ...o, cx: o.cx * 2, cy: o.cy * 2, w: o.w * 2 }), d = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); return d.toDataURL('image/png'); }, [w, h, style, t, o]);
    execFileSync('python3', ['-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").save(sys.argv[1],quality=86)', path.join(pub, out)], { input: Buffer.from(u.split(',')[1], 'base64') }); console.log(out, fs.statSync(path.join(pub, out)).size);
  }
  await b.close(); s.close();
})();
