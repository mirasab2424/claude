// Иконка вкладки и картинка для ссылок из логотипа: node tools/share.cjs (нужны Playwright и Pillow)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../public'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const tmp = fs.mkdtempSync('/tmp/share-');
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' }); await p.goto(url);
  await p.addStyleTag({ content: '.top,.hero-foot,.skip,main>:not(.hero){display:none!important}.hero{height:630px!important}' });
  await p.waitForSelector('.hero.live'); await p.waitForTimeout(1200); await p.screenshot({ path: tmp + '/s.png' });
  const m = await b.newPage({ viewport: { width: 256, height: 256 } }); await m.setContent(`<body style="margin:0"><img src="data:image/svg+xml;base64,${fs.readFileSync(root + '/img/mark.svg').toString('base64')}" width="256" height="256">`); await m.waitForTimeout(400); await m.screenshot({ path: tmp + '/m.png', omitBackground: true });
  await b.close(); srv.close();
  execFileSync('python3', ['-c', "import sys;from PIL import Image;t,o=sys.argv[1:];Image.open(t+'/s.png').convert('RGB').save(o+'/share.jpg',quality=88);Image.open(t+'/m.png').save(o+'/favicon.png',optimize=True)", tmp, root + '/img']);
});
