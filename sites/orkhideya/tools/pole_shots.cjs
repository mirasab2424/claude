// Картинка на главной (pole/img/home-*.webp, одна сцена во всех местах): node tools/pole_shots.cjs home. Карточки мест: node tools/pole_shots.cjs places. Картинки поля: node tools/pole_shots.cjs (или decor — только декор и примеры) → share.jpg (превью ссылки). Нужен python3 с Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), pub = path.join(__dirname, '../public');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(pub, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const only = process.argv[2]; // «decor» — только кнопки декора и карточки примеров
  if (!only || only === 'home') {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' }); await p.goto(`http://localhost:${srv.address().port}/pole/`);
    const shots = await p.evaluate(async () => {
const {createScene}=await import('./scene.js?v=10'),{flower,dress,along}=await import('./codec.js?v=6'),{createLand}=await import('./land.js?v=1');
const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:1200px;height:900px';document.body.append(c);const v=createScene(c,{calm:true}),L=createLand();
const line=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1))),put=(kind,x,z,size=2,rot=0,brush)=>({kind,x,z,size,rot,brush,born:-9});
L.replay([{tool:'up',size:4,points:line(18,t=>[-10+20*t,-10.6])},{tool:'water',size:3,points:line(10,t=>[-3.4+3.6*t,-2.4])},{tool:'water',size:3,points:line(8,t=>[-3+2.6*t,-1.2])},{tool:'stone',size:1,points:line(14,t=>[3.4-.5*t,3-6*t])}]);
const pr=[put('gazebo',-1.5,-5.6,4,.1,'rose:4:3'),put('arch',3.1,-3.0,4,-.1,'rose:3:2'),put('wisteria',-5.6,-4.2,4),put('sakura',6.6,-5.2,4,1),put('sakura',1.6,-8.2,4),put('willow',-9.2,-5.6,4),put('lilac',5.4,-2.4,4),put('swan',-2.6,-1.7,4,.9),put('swan',-.6,-2.6,3,-.6),put('lilypad',-3.8,-.8,3),put('reed',-5,-1.6,3),put('bridge',-1.6,.3,3,.05),put('bicycle',1.6,1.0,4,.25),put('basket',3.6,2.0,4,0,'peony:1:2'),put('topiary',4.9,.9,4),put('cupid',-4.0,1.5,4,.4),put('lamp',.5,-1.2,4),put('butterflies',-1.3,2.6,3),put('bird',.6,-4.2,4)];
v.setLand(L);v.setProps(pr);
const f=pr.flatMap(o=>dress(o,-9)),B=['peony:0:3','daisy:0:3','corn:0:3','rose:3:3','anemone:0:3','iris:0:3','cosmos:0:3','narcissus:0:3'];for(let i=0;i<420;i++){const z=7.2-4.4*((i*.618)%1),x=(((i*.7549)%1)-.5)*15;if(z<4.0-Math.abs(x)*.12&&Math.abs(x-.6)<4.2)continue;f.push({...flower(B[i%8],i,i%7,x,z,.52),born:-9})}
v.setFlowers(f);v.setFrame({left:0,top:0,width:1200,height:900});v.setBox({x0:-5.2,x1:5.2,z0:-3,z1:3,y1:2},true);const {PLACES}=await import('./places.js?v=1');return Object.keys(PLACES).map(k=>{v.setTime(k==='meadow'?'day':PLACES[k].time);v.setPlace(k);return [k,v.snapshot(1200,900,{x:0,y:140,w:1200,h:900,fov:36,look:{pitch:.2,zoom:1.02}}).toDataURL('image/png')]});
    });
for (const [k, png] of shots) { fs.writeFileSync(`/tmp/pole-home-${k}.png`, Buffer.from(png.split(',')[1], 'base64')); execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').resize((1000,750),Image.LANCZOS).save(sys.argv[2],quality=74)`, `/tmp/pole-home-${k}.png`, `${pub}/pole/img/home-${k}.webp`]); }
    if (only) { await b.close(); srv.close(); return; }
  }
  if (!only || only === 'places') {
    const p = await b.newPage({ viewport: { width: 1080, height: 720 }, reducedMotion: 'reduce' }); await p.goto(`http://localhost:${srv.address().port}/pole/`);
    const cards = await p.evaluate(async () => { const { createScene } = await import('./scene.js?v=10'), { PLACES } = await import('./places.js?v=1'), { along, HEART } = await import('./codec.js?v=6'), c = document.createElement('canvas'); c.style.cssText = 'position:fixed;left:0;top:0;width:1080px;height:720px'; document.body.append(c); const v = createScene(c, { calm: true }), brush = { meadow: 'field', north: 'rose:0:2', park: 'peony:0:2', city: 'rose:4:2', mountain: 'tulip:1:1' };
      return Object.keys(PLACES).map((k) => { const big = k !== 'meadow', q = big ? 1.75 : 1; v.setTime(PLACES[k].time); v.setPlace(k); v.setFlowers(along(HEART.map(([x, z]) => [x * 2, z * 1.75 * q]), brush[k], 1).map((f) => ({ ...f, born: -9 }))); v.setFrame({ left: 0, top: 0, width: 1080, height: 720 }); v.setBox({ x0: -3.6, x1: 3.6, z0: -3, z1: 3 }, true); return [k, v.snapshot(1080, 720, { x: 0, y: big ? 190 : 20, w: 1080, h: big ? 500 : 680, look: { pitch: big ? 0.36 : 0.62 } }).toDataURL('image/png')]; }); });
    for (const [k, png] of cards) { const t = `/tmp/pole-pl-${k}.png`; fs.writeFileSync(t, Buffer.from(png.split(',')[1], 'base64')); execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=80)`, t, `${pub}/pole/img/pl-${k}.webp`]); } if (only) { await b.close(); srv.close(); return; }
  }
  if (!only || only === 'kinds') {
  await Promise.all([['share', 1200, 630, 'jpg']].map(async ([name, w, h, ext]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await p.goto(`http://localhost:${srv.address().port}/pole/`);
    const png = await p.evaluate(async ([w, h, name]) => {
      const { createScene } = await import('./scene.js?v=10'), { flower } = await import('./codec.js?v=6'), c = document.createElement('canvas'); c.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99`; document.body.append(c);
      const v = createScene(c), f = []; v.setTime('day'); for (let i = 0; i < 760; i++) { const z = 2.6 - 9 * ((i * 0.618) % 1), x = (((i * 0.7549) % 1) - 0.5) * (5 + (2.6 - z) * 1.7); f.push({ ...flower(i % 7 === 0 ? 'pink' : 'field', 5, i, x, z, 0.29), born: 0 }); f.at(-1).tall *= z > 0.5 ? 0.72 : 0.95; }
      v.setBox({ x0: -5, x1: 5, z0: -3, z1: 2 }); v.setFlowers(f); v.setFrame({ left: 0, top: 0, width: w, height: h }); const o = v.snapshot(w, h, { x: 0, y: 0, w, h, low: true });
      if (name === 'share') { const g = o.getContext('2d'), im = new Image(); im.src = '../img/logo.svg?v=3'; await im.decode(); g.drawImage(im, 60, 40, 360, 184); }
      return o.toDataURL('image/png');
    }, [w, h, name]);
    const t = `/tmp/pole-${name}.png`; fs.writeFileSync(t, Buffer.from(png.split(',')[1], 'base64')); execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=80)`, t, `${pub}/pole/img/${name}.${ext}`]);
  })); 
  // цветы на кнопках продвинутого режима: строка — вид, столбец — оттенок
  const p = await b.newPage({ reducedMotion: 'reduce' }); await p.goto(`http://localhost:${srv.address().port}/pole/`);
  const png = await p.evaluate(async () => { const { createScene } = await import('./scene.js?v=10'), { FLOWERS } = await import('./codec.js?v=6'), c = document.createElement('canvas'), v = createScene(c), P = 120, o = Object.assign(document.createElement('canvas'), { width: P * 10, height: P * Object.keys(FLOWERS).length }), g = o.getContext('2d'); v.setTime('day'); Object.entries(FLOWERS).forEach(([k, f], y) => f.colors.forEach(([, h], x) => g.drawImage(v.portrait(k, h, P * 2), x * P, y * P, P, P))); return o.toDataURL('image/png'); });
  fs.writeFileSync('/tmp/pole-kinds.png', Buffer.from(png.split(',')[1], 'base64')); execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=82)`, '/tmp/pole-kinds.png', `${pub}/pole/img/kinds.webp`]);
    if (only) { await b.close(); srv.close(); return; }
  }
  // декор на кнопках и карточки примеров; один пример: node tools/pole_shots.cjs ex gazebo
  const EX = ['love', 'lake', 'provence', 'party', 'tale', 'garden'], one = process.argv[3]; const webp = (name, data) => { const t = `/tmp/pole-${name}.png`; fs.writeFileSync(t, Buffer.from(data.split(',')[1], 'base64')); execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=80)`, t, `${pub}/pole/img/${name}.webp`]); };
  if (only !== 'ex') {
  const d = await b.newPage({ reducedMotion: 'reduce' }); await d.goto(`http://localhost:${srv.address().port}/pole/`);
  const art = await d.evaluate(async () => { const { createScene } = await import('./scene.js?v=10'), { DECOR } = await import('./decor.js?v=2'), { dress } = await import('./codec.js?v=6'), v = createScene(document.createElement('canvas'), { calm: true }), P = 120, o = Object.assign(document.createElement('canvas'), { width: P * 8, height: P * Math.ceil(Object.keys(DECOR).length / 8) }), g = o.getContext('2d'); v.setTime('day'); v.dress = (q) => dress(q, -9); Object.keys(DECOR).forEach((k, i) => g.drawImage(v.portraitProp(k, P * 2), (i % 8) * P, Math.floor(i / 8) * P, P, P)); return o.toDataURL('image/png'); });
  webp('decor', art); await d.close();
  }
  if (only !== 'decor') await Promise.all(EX.filter((k) => !one || k === one).map(async (k) => { const q = await b.newPage({ viewport: { width: 1080, height: 720 }, reducedMotion: 'reduce' }); q.on('pageerror', (e) => console.log(k, e.message)); await q.goto(`http://localhost:${srv.address().port}/pole/`); await q.waitForSelector('html.live3d', { state: 'attached', timeout: 60000 }); await q.click('#examples'); await q.click(`#cards button:nth-child(${EX.indexOf(k) + 1})`); await q.waitForTimeout(2500); await q.addStyleTag({ content: '#app>:not(canvas):not(.frame){visibility:hidden!important}.frame{position:absolute!important;inset:26px 24px}' }); await q.waitForTimeout(1500); webp(`ex-${k}`, 'x,' + (await q.screenshot()).toString('base64')); }));
  await b.close(); srv.close();
})();
