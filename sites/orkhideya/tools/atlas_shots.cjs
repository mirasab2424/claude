// Картинки «Атласа цветов»: node tools/atlas_shots.cjs → atlas/img/home-1.webp и share.jpg. Нужны playwright и python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public'), TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const LIST = [['delphinium', 'blue', 0.1], ['rose', 'red', 0.2], ['calla', 'white', -0.2]];
(async () => {
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/lab') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end('<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js","three/addons/":"/vendor/three/addons/"}}</script><style>body{margin:0}</style><canvas id="c" data-capture="1" style="width:900px;height:1050px;display:block"></canvas>'); } fs.readFile(path.join(pub, path.normalize(u)), (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); s.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 1050 }, deviceScaleFactor: 2 }), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atl-')); p.on('pageerror', (e) => { console.error(e.message); process.exit(1); }); await p.goto(`http://localhost:${srv.address().port}/lab`);
  const out = await p.evaluate(async (list) => { const { createScene } = await import('/atlas/scene.js'), { FACTS } = await import('/atlas/facts.js'), c = document.querySelector('#c'), s = createScene(c, { calm: true, box: () => ({ x: 0, y: 40, w: 900, h: 930 }) }), r = []; for (const [t, k, y] of list) { s.set(t, k, FACTS[t]); s.still(0, y, 0.1); r.push(s.shot().toDataURL('image/png')); } return r; }, LIST);
  out.forEach((u, i) => fs.writeFileSync(`${tmp}/${i}.png`, Buffer.from(u.split(',')[1], 'base64')));
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
t,o=sys.argv[1:3]; im=[Image.open(f'{t}/{i}.png').convert('RGBA') for i in range(3)]
from PIL import ImageChops
for i,m in enumerate(im): # тень у края кадра плавно исчезает
    r=Image.new('L',(m.width,1)); w=m.width; [r.putpixel((x,0),round(255*max(0,min(1,(w-x)/(w*.2),x/(w*.06))))) for x in range(w)]; m.putalpha(ImageChops.multiply(m.getchannel('A'),r.resize(m.size)))
def make(W,H,h,xs,ys,file,**k):
    S=2; g=Image.new('RGB',(1,256)); a,b=(228,236,228),(176,196,181)
    for y in range(256): g.putpixel((0,y),tuple(round(p+(q-p)*y/255) for p,q in zip(a,b)))
    c=g.resize((W*S,H*S)).convert('RGBA')
    for m,x,y in sorted(zip(im,xs,ys),key=lambda q:q[2]):
        f=h*S/m.height; n=m.resize((round(m.width*f),round(m.height*f)),Image.LANCZOS); l=Image.new('RGBA',c.size); l.paste(n,(round(x*S-n.width/2),round(y*S))); c=Image.alpha_composite(c,l)
    c.convert('RGB').resize((W,H),Image.LANCZOS).save(o+'/'+file,**k)
make(1400,1050,1010,(330,730,1110),(0,34,8),'home-1.webp',quality=86)
make(1200,630,620,(330,600,860),(0,14,2),'share.jpg',quality=88)
`, tmp, path.join(pub, 'atlas/img')]); await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true });
})().catch((e) => { console.error(e.message); process.exit(1); });
