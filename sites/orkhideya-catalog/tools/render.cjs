// Изображения-примеры букетов из 3D-моделей соседнего сайта: node tools/render.cjs [id …]
// Товарам с настоящими фото (photos в catalog.json) рендер не нужен.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const src = path.join(__dirname, '../../orkhideya/public'), pub = path.join(__dirname, '../public'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orc-'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, own = { '/lab.html': path.join(__dirname, 'lab.html'), '/catalog.json': path.join(pub, 'data/catalog.json') };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; fs.readFile(own[u] || path.join(src, path.normalize(u)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'text/plain' }); r.end(d); }); });
srv.listen(0, async () => {
  const only = process.argv.slice(2);
  const jobs = JSON.parse(fs.readFileSync(own['/catalog.json'])).items.filter((x) => !x.photos.length && (!only.length || only.includes(x.id))).flatMap((x) => [[x.id, `id=${x.id}`], [`${x.id}-2`, `id=${x.id}&top`]]);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([1, 2, 3, 4].map(async () => {
    const p = await b.newPage({ viewport: { width: 800, height: 960 } }); p.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
    for (let j; (j = jobs.shift());) { await p.goto(`http://localhost:${srv.address().port}/lab.html?${j[1]}`); await p.waitForFunction('window.ready', null, { timeout: 40000 }); await p.screenshot({ path: `${tmp}/${j[0]}.png` }); }
  }));
  await b.close(); srv.close();
  execFileSync('python3', ['-c', "import sys,glob,os\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+'/*.png'): Image.open(f).convert('RGB').save(sys.argv[2]+'/'+os.path.basename(f)[:-4]+'.webp',quality=80)", tmp, path.join(pub, 'img')]);
  fs.rmSync(tmp, { recursive: true });
});
