// Картинки «письма»: node tools/letters_shots.cjs → imya/img/pismo.webp (главная) и share.jpg (превью ссылки). Нужен python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(pub, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([['pismo', 1200, 900, 'webp'], ['share', 1200, 630, 'jpg']].map(async ([name, w, h, ext]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(`http://localhost:${srv.address().port}/imya/`);
    const png = await p.evaluate(async ([w, h, name]) => {
      const { createScene, LOOK } = await import('./scene.js?v=2'), { flowersOf } = await import('./letters.js?v=2');
      const c = document.createElement('canvas'); c.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99`; document.body.append(c);
      const v = await createScene(c), o = document.createElement('canvas'), g = o.getContext('2d'); o.width = w; o.height = h; v.setScene('evening');
      const sky = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.65); LOOK.evening.sky.forEach((x, i) => sky.addColorStop([0, 0.6, 1][i], x)); g.fillStyle = name === 'share' ? sky : '#4a0d3a'; g.fillRect(0, 0, w, h);
      v.setFlowers(flowersOf('Орхидея', 'berry'), 'berry'); v.setFrame({ left: 0, top: 0, width: w, height: h });
      const k = name === 'share' ? [w * 0.5, 10, w * 0.46, h - 20] : [w * 0.12, 20, w * 0.76, h - 40]; g.drawImage(v.snapshot(w, h, { x: k[0], y: k[1], w: k[2], h: k[3] }), 0, 0);
      if (name === 'share') { const im = new Image(); im.src = '../img/logo-white.svg?v=3'; await im.decode(); g.drawImage(im, 80, 110, 420, 215); await document.fonts.load('60px Yeseva', 'Вам'); g.fillStyle = '#fff'; g.font = '60px Yeseva'; g.fillText('Букет', 90, 430); g.fillText('из вашего имени', 90, 500); }
      return o.toDataURL('image/png');
    }, [w, h, name]);
    const t = `/tmp/imya-${name}.png`; fs.writeFileSync(t, Buffer.from(png.split(',')[1], 'base64'));
    execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=86)`, t, `${pub}/imya/img/${name}.${ext}`]);
  })); await b.close(); srv.close();
})();
