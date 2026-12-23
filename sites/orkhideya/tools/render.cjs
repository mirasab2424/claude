// Картинки сайта (public/img) из 3D-моделей: node tools/render.cjs (нужны Playwright и Python с Pillow).
// Запускать после правок flowers.js или идей в data/shop.json.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const pub = path.join(__dirname, '../public'), img = path.join(pub, 'img'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ork-'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/lab.html' ? path.join(__dirname, 'lab.html') : path.join(pub, path.normalize(u)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(d); }); });
srv.listen(0, async () => {
  const ideas = JSON.parse(fs.readFileSync(path.join(pub, 'data/shop.json'))).ideas.map((x) => [`idea-${x.id}`, `idea=${x.id}`, 720, 720]);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([...ideas, ['branch', 'branch', 1600, 1000], ['favicon', 'icon', 256, 256]].map(async ([n, q, width, height]) => {
    const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
    await p.goto(`http://localhost:${srv.address().port}/lab.html?${q}`); await p.waitForFunction('window.ready', null, { timeout: 40000 });
    await p.screenshot({ path: `${tmp}/${n}.png`, omitBackground: true });
  }));
  await b.close(); srv.close();
  execFileSync('python3', ['-c', `
import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
t,o=sys.argv[1:]
for f in glob.glob(t+'/*.png'):
    n=os.path.basename(f)[:-4]; i=Image.open(f)
    i.save(f'{o}/{n}.png' if n=='favicon' else f'{o}/{n}.webp',**({} if n=='favicon' else dict(quality=84)))
g=Image.new('RGB',(1200,630),'#e7aecf'); b=Image.open(t+'/branch.png').resize((1200,750)); g.paste(b,(0,-20),b); g.save(o+'/share.jpg',quality=86)`, tmp, img]);
  fs.rmSync(tmp, { recursive: true });
});
