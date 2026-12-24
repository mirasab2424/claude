// Картинки цветов для азбуки: node tools/letters_img.cjs → public/imya/img/*.webp
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), pub = path.join(__dirname, '../public');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(pub, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ reducedMotion: 'reduce' }); await p.goto(`http://localhost:${srv.address().port}/imya/`);
  const out = await p.evaluate(async () => {
    const { THREE, makeStage, geometry, petalMaterial, greenMaterial, tube } = await import('../assets/flowers.js?v=8'), res = {};
    const c = Object.assign(document.createElement('canvas'), { width: 300, height: 330 }); c.dataset.capture = '1'; c.style.cssText = 'position:fixed;width:300px;height:330px'; document.body.append(c);
    const s = makeStage(c, { fov: 26 }); s.renderer.setPixelRatio(1); s.resize(); const stem = new THREE.Mesh(tube([[0.1, -1.7, -0.5], [0, -0.7, -0.2], [0, 0, 0]], 0.035, '#4f7d3c'), greenMaterial); s.scene.add(stem);
    for (const [t, col] of Object.entries({ rose: 'pink', orchid: 'magenta', tulip: 'yellow', peony: 'crimson', gerbera: 'orange', chrys: 'lilac', lily: 'pink' })) {
      const m = new THREE.Mesh(geometry(t, col), petalMaterial); m.castShadow = m.receiveShadow = true; const flat = ['orchid', 'gerbera', 'chrys'].includes(t); m.rotation.x = flat ? 1.15 : t === 'tulip' ? 0.12 : 0.6; s.scene.add(m);
      s.camera.position.set(0, 0.35, 6.1); s.camera.lookAt(0, t === 'tulip' || t === 'lily' ? 0.15 : -0.25, 0); s.render(); res[t] = c.toDataURL('image/webp', 0.88); s.scene.remove(m);
    } return res; });
  for (const [t, u] of Object.entries(out)) fs.writeFileSync(`${pub}/imya/img/${t}.webp`, Buffer.from(u.split(',')[1], 'base64'));
  await b.close(); srv.close();
})();
