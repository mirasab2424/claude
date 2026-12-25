// Картинки «Книжки обещаний» и «Нашей истории»: снимки самих страниц. Запуск: node tools/kupony_shots.cjs [kupony|istoriya]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), PUB = path.join(__dirname, '../public'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const only = process.argv[2];
(async () => {
  const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(PUB, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((ok) => s.listen(0, ok));
  const b = await chromium.launch(), K = await import(pathToFileURL(PUB + '/kupony/codec.js')), I = await import(pathToFileURL(PUB + '/istoriya/codec.js')), base = `http://localhost:${s.address().port}/`;
  const shot = async (url, w, h, scale, css, act, out) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, reducedMotion: 'reduce' }); await c.route((u) => u.hostname !== 'localhost', (r) => r.abort()); const p = await c.newPage(); await p.goto(base + url); await p.waitForTimeout(900); await p.addStyleTag({ content: 'header,footer,.others,.panel{display:none!important}.maker{display:block!important}.scene{position:fixed!important;inset:0!important;height:auto!important;margin:0!important;border-radius:0!important}' + css }); await p.evaluate(act); await p.waitForTimeout(900);
    const png = (await p.screenshot()).toString('base64'), type = out.endsWith('.jpg') ? 'image/jpeg' : 'image/webp', d = await p.evaluate(async ([x, t]) => { const i = new Image(); i.src = 'data:image/png;base64,' + x; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL(t, 0.86); }, [png, type]); const f = path.join(PUB, out); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(out, fs.statSync(f).size); await c.close();
  };
  const kup = (style, name, lines) => `kupony/?k=${K.encode({ style, name, from: 'Дана', lines })}`, bar = '.bar{display:none!important}.stand{margin:7% 0 9%!important}', turn = (i) => `for(let i=0;i<${i};i++)document.querySelector('#next').click()`;
  const love = ['Завтрак в постель', 'Вечер без телефонов', 'Прогулка, куда скажете', 'Ужин, который готовлю я'], mother = ['Обед, который готовлю я', 'Приеду на весь день', 'Долгий разговор за чаем'];
  if (only !== 'istoriya') {
    await shot(kup('powder', 'Аружан', love), 700, 525, 2, bar + '.book{--w:min(100cqw,calc(100cqh * .74))!important}', turn(1) + ';document.querySelector("#tear").click()', 'kupony/img/home-1.webp');
    await shot(kup('wine', 'Аружан', love), 1200, 630, 1, '.bar{display:none!important}.stand{margin:26px 0 40px!important}', '0', 'kupony/img/share.jpg');
    await shot(kup('wine', 'Аружан', love), 400, 500, 1, bar, turn(2), 'pics/povod/kup-love.webp'); await shot(kup('sky', 'Мама', mother), 400, 500, 1, bar, turn(1), 'pics/povod/kup-mother.webp');
  }
  const ist = (style, name, list) => `istoriya/?k=${I.encode({ style, name, from: '', text: 'Самое хорошее у нас ещё впереди.', list: list.map(([date, line]) => ({ date, line })) })}`, tale = '#down,.t-end .acts{display:none!important}html .t-top{min-height:0!important;padding:40px 20px 6px!important}', all = 'dispatchEvent(new Event("resize"));document.querySelectorAll("#items li").forEach(e=>e.classList.add("on"));document.querySelector("#stem").style.clipPath="none"';
  const pair = [['2015-05-16', 'Познакомились'], ['2016-08-20', 'Первая поездка вдвоём'], ['2018-09-08', 'Наша свадьба'], ['2020-03-14', 'Родился сын']], fam = [['2018-09-08', 'Наша свадьба'], ['2020-03-14', 'Родился сын'], ['2023-06-03', 'Переехали в свой дом']];
  if (only !== 'kupony') {
    await shot(ist('emerald', 'Дана и Алмас', pair), 840, 630, 1400 / 840, tale, all, 'istoriya/img/home-1.webp');
    await shot(ist('powder', 'Дана и Алмас', pair), 400, 500, 1, tale + '.t-top h2{font-size:34px!important}', all, 'pics/povod/ist-love.webp'); await shot(ist('wine', 'Семья Омаровых', fam), 400, 500, 1, tale + '.t-top h2{font-size:34px!important}', all, 'pics/povod/ist-wedding.webp');
  }
  await b.close(); s.close();
})();
