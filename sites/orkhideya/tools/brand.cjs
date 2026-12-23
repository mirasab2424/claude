// Брендбук и макеты «Орхидеи»: node tools/brand.cjs → brand/. Сначала tools/brand_mono.py. Нужны Playwright, python3 с segno и Pillow.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), pub = root + '/public', out = root + '/brand', cat = root + '/../orkhideya-catalog/public';
const SITE = 'https://orkhideya.loveslife.biz/', shop = JSON.parse(fs.readFileSync(pub + '/data/shop.json')).contacts;
for (const d of ['logo', 'print', 'instagram']) fs.mkdirSync(`${out}/${d}`, { recursive: true });
const tmp = fs.mkdtempSync('/tmp/brand-'), read = (f) => fs.readFileSync(f, 'utf8');

/* ---------- логотип: цветные файлы из сайта, знак без подложки ---------- */
for (const [src, tone, ink] of [['logo', 'na-svetlom', '#4a0d3a'], ['logo-white', 'na-temnom', '#fff']]) {
  const s = read(`${pub}/img/${src}.svg`); fs.writeFileSync(`${out}/logo/logo-cvetnoj-${tone}.svg`, s);
  let n = 0; fs.writeFileSync(`${out}/logo/znak-cvetnoj-${tone}.svg`, s.replace(/viewBox="[^"]+"/, 'viewBox="205 266 650 960"').replace(new RegExp(`<path fill="${ink}" fill-rule="evenodd" d="[^"]+"/>`, 'g'), (m) => (n++ === 1 ? '' : m)));
}
fs.copyFileSync(pub + '/img/mark.svg', out + '/logo/znak-na-podlozhke.svg');
execFileSync('python3', ['-c', `import segno,sys
q=segno.make(sys.argv[1],error='q',micro=False)
q.save(sys.argv[2]+'/print/qr-sajt.svg',border=4,dark='#4a0d3a',light='#ffffff',scale=10); q.save(sys.argv[2]+'/print/qr-sajt.png',border=4,dark='#4a0d3a',light='#ffffff',scale=30)`, SITE, out]);

const mime = { svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
const uri = (f) => `data:${mime[f.split('.').pop()]};base64,${fs.readFileSync(f).toString('base64')}`;
const L = { color: uri(out + '/logo/logo-cvetnoj-na-svetlom.svg'), white: uri(out + '/logo/logo-cvetnoj-na-temnom.svg'), mono: uri(out + '/logo/logo-odnocvetnyj-temnyj.svg'), monoW: uri(out + '/logo/logo-odnocvetnyj-belyj.svg'), o: uri(out + '/logo/znak-cvetnoj-na-svetlom.svg'), oW: uri(out + '/logo/znak-cvetnoj-na-temnom.svg'), oM: uri(out + '/logo/znak-odnocvetnyj-temnyj.svg'), oMW: uri(out + '/logo/znak-odnocvetnyj-belyj.svg'), mark: uri(out + '/logo/znak-na-podlozhke.svg'), qr: uri(out + '/print/qr-sajt.svg'), branch: uri(pub + '/img/branch.webp') };
const V = cat + '/vendor/', face = (fam, f, w, r) => `@font-face{font-family:${fam};src:url(${uri(V + f)}) format("woff2");font-weight:${w};unicode-range:${r}}`;
const CY = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116', CE = 'U+0460-048F,U+0492-04AF,U+04B2-052F', LA = 'U+0000-00FF,U+2000-206F,U+20A0-20BF';
const base = `<!doctype html><meta charset="utf-8"><style>${face('Y', 'yeseva-one-cyrillic-400-normal.woff2', 400, CY)}${face('Y', 'yeseva-one-cyrillic-ext-400-normal.woff2', 400, CE)}${face('Y', 'yeseva-one-latin-400-normal.woff2', 400, LA)}${face('G', 'golos-text-cyrillic-wght-normal.woff2', '400 900', CY)}${face('G', 'golos-text-cyrillic-ext-wght-normal.woff2', '400 900', CE)}${face('G', 'golos-text-latin-wght-normal.woff2', '400 900', LA)}
:root{--plum:#4a0d3a;--pink:#e7aecf;--lip:#a8125f;--mist:#f4e3ee;--paper:#fdf8fb;--leaf:#5f9c80;--petal:#e58aa6;--dim:#6d4d67}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:G;color:var(--plum);-webkit-print-color-adjust:exact;print-color-adjust:exact}img{display:block}</style>`;
const tel = shop.phone, ig = '@' + shop.instagram, addr = 'Тараз, мкр. Салтанат, 31/1', host = 'orkhideya.loveslife.biz';

/* ---------- печатные макеты: размеры в мм, 3 мм под обрез с каждой стороны ---------- */
const page = (w, h, bg, body) => `<section style="position:relative;width:${w}mm;height:${h}mm;background:${bg};overflow:hidden;break-after:page">${body}</section>`;
const at = (x, y, css, body) => `<div style="position:absolute;left:${x}mm;top:${y}mm;${css}">${body}</div>`;
const im = (src, x, y, w, css = '') => `<img src="${src}" style="position:absolute;left:${x}mm;top:${y}mm;width:${w}mm;${css}">`;
const PRINT = {
  'vizitka-90x50': [96, 56, page(96, 56, 'var(--plum)', im(L.white, 18, 13.2, 60)) + page(96, 56, 'var(--paper)',
    at(8, 9, 'font:400 5.4mm/1.15 Y', 'Цветы в Таразе<br>круглосуточно') + at(8, 27.5, 'font:600 4.1mm/1.3 G', tel) + at(8, 34, 'font:400 2.7mm/1.5 G', `${addr}<br>Instagram ${ig}<br>WhatsApp по этому же номеру`) +
    im(L.qr, 60.5, 9, 28) + at(60.5, 39.2, 'width:28mm;text-align:center;font:500 2.5mm/1.35 G', 'Каталог и букет в 3D'))],
  'naklejka-50': [56, 56, page(56, 56, 'var(--plum)', im(L.oW, 18.2, 9.5, 20.5) + at(3, 41.6, 'width:50mm;text-align:center;color:#fff;font:500 2.5mm/1.3 G', ig))],
  'naklejka-qr-60x80': [66, 86, page(66, 86, 'var(--pink)', im(L.color, 14, 8.5, 38) + at(14, 30.5, 'width:38mm;height:38mm;border-radius:2.5mm;background:#fff;overflow:hidden', `<img src="${L.qr}" style="width:38mm">`) + at(6, 71, 'width:54mm;text-align:center;font:600 3.3mm/1.3 G', 'Понравился букет?<br>Закажите ещё'))],
  'otkrytka-a6': [111, 154, page(111, 154, 'var(--mist)', im(L.branch, -4, 22, 122) + im(L.color, 30.5, 112, 50)) + page(111, 154, 'var(--paper)',
    at(13, 14, 'font:400 8mm/1.1 Y', 'С любовью') + [38, 50, 62, 74, 86].map((y) => at(13, y, 'width:85mm;border-top:.25mm solid #4a0d3a55', '')).join('') + im(L.qr, 73, 112, 25) + im(L.color, 13, 114, 34) + at(13, 133, 'width:58mm;font:400 2.9mm/1.45 G', `${tel}<br>${host}`))],
  'birka-50x90': [56, 96, page(56, 96, 'var(--plum)', at(25.5, 9, 'width:5mm;height:5mm;border-radius:50%;background:#fff', '') + im(L.oW, 14, 25, 28)) + page(56, 96, 'var(--paper)', at(25.5, 9, 'width:5mm;height:5mm;border-radius:50%;background:#fff;border:.2mm solid #4a0d3a', '') +
    at(8, 21, 'font:400 5.2mm/1.15 Y', 'Чтобы цветы<br>стояли дольше') + at(8, 38, 'width:41mm;font:400 2.75mm/1.4 G', '1. Подрежьте стебли наискосок на 2–3 см.<br>2. Уберите листья, которые окажутся в воде.<br>3. Меняйте воду каждый день или через день.<br>4. Держите букет дальше от батареи, солнца и фруктов.') + im(L.color, 8, 74, 26))],
};
/* буклет А4 в три сложения, вкладыш 97 мм; координаты с учётом 3 мм под обрез */
const idea = (n) => uri(`${pub}/img/idea-${n}.webp`), h = 'font:400 7.6mm/1.1 Y', tx = 'font:400 3.55mm/1.5 G';
const box = (x, w, bg) => at(x, 0, `width:${w}mm;height:216mm;background:${bg}`, '');
const steps = (list) => list.map(([a, b]) => `<b style="display:block;font-weight:600;font-size:4.1mm;margin-top:4.5mm">${a}</b>${b}`).join('');
const BOOK = {
  ru: { town: 'Цветы в Таразе<br>круглосуточно', careT: 'Чтобы цветы стояли дольше', care: ['Подрежьте стебли наискосок на 2–3 см острым ножом.', 'Снимите листья, которые окажутся в воде.', 'Меняйте воду каждый день или через день и мойте вазу.', 'Не ставьте букет у батареи, на солнце и рядом с фруктами.'], potT: 'Орхидея в горшке', pot: ['Поливайте, когда корни из зелёных стали серебристыми, обычно раз в 7–10 дней.', 'Слейте воду из кашпо через 15–20 минут.', 'Поставьте на светлое окно без прямого солнца в полдень.'],
    come: 'Приходите за цветами', addr: 'Мкр. Салтанат, 31/1,<br>рядом с остановкой<br>«Микрорайон Жайлау»', open: 'Круглосуточно', site: 'Каталог и заказ', haveT: 'Что у нас есть', have: ['Живые букеты', 'Комнатные растения', 'Искусственные и стабилизированные цветы', 'Композиции из мыльных цветов', 'Мягкие игрушки', 'Гелиевые шары'], wish: 'Соберём букет по вашему желанию.', bT: 'Соберите букет в&nbsp;3D', b: 'На сайте можно выбрать цветы, цвет, зелень и упаковку. Букет сразу виден со всех сторон, его можно покрутить и отправить нам.',
    oT: 'Как заказать', o: [['1. Откройте сайт', 'Наведите камеру телефона на код.'], ['2. Выберите букет', 'Готовый из каталога или свой в 3D.'], ['3. Отправьте в WhatsApp', 'Текст заявки уже будет готов.'], ['4. Дождитесь ответа', 'Мы подтвердим наличие и цену.']], pay: 'Оплата наличными или по QR-коду. Условия доставки уточняйте в WhatsApp.' },
  kz: { town: 'Тараздағы гүлдер<br>тәулік бойы', careT: 'Гүлдер ұзақ тұруы үшін', care: ['Сабақтарын өткір пышақпен қиғаштап 2–3 см кесіңіз.', 'Суға батып тұратын жапырақтарды алып тастаңыз.', 'Суды күн сайын немесе күнара ауыстырып, құмыраны жуыңыз.', 'Гүлдестені батареяның жанына, күн астына және жемістердің қасына қоймаңыз.'], potT: 'Құмыра топырағындағы орхидея', pot: ['Тамырлары жасылдан күміс түске өзгергенде суарыңыз, әдетте 7–10 күнде бір рет.', 'Суарғаннан кейін 15–20 минуттан соң сыртқы ыдыстағы суды төгіңіз.', 'Түскі күн тікелей түспейтін жарық терезеге қойыңыз.'],
    come: 'Гүлге келіңіз', addr: 'Салтанат шағын ауданы, 31/1,<br>«Жайлау шағын ауданы»<br>аялдамасының жанында', open: 'Тәулік бойы', site: 'Каталог және тапсырыс', haveT: 'Бізде не бар', have: ['Тірі гүлдестелер', 'Бөлме өсімдіктері', 'Жасанды және тұрақтандырылған гүлдер', 'Сабын гүлдерінен жасалған композициялар', 'Жұмсақ ойыншықтар', 'Гелий шарлары'], wish: 'Қалауыңыз бойынша гүлдесте жинаймыз.', bT: 'Гүлдестені 3D-де жинаңыз', b: 'Сайтта гүлдерді, түсін, жасыл желекті және ораманы таңдауға болады. Гүлдесте бірден жан-жағынан көрінеді, оны айналдырып, бізге жіберіңіз.',
    oT: 'Қалай тапсырыс беруге болады', o: [['1. Сайтты ашыңыз', 'Телефон камерасын кодқа бағыттаңыз.'], ['2. Гүлдестені таңдаңыз', 'Каталогтан дайынын немесе 3D-де өзіңіздікін.'], ['3. WhatsApp арқылы жіберіңіз', 'Өтінім мәтіні дайын болады.'], ['4. Жауап күтіңіз', 'Бар-жоғын және бағасын растаймыз.']], pay: 'Төлем қолма-қол немесе QR-код арқылы. Жеткізу шарттарын WhatsApp-тан сұраңыз.' },
};
const ul = (a) => `<ul style="padding-left:4mm;margin-top:3mm">${a.map((x) => `<li style="margin-bottom:1.6mm">${x}</li>`).join('')}</ul>`;
for (const [k, t] of Object.entries(BOOK)) PRINT['buklet-a4-' + k] = [303, 216,
  page(303, 216, 'var(--paper)', box(0, 100, 'var(--mist)') + box(200, 103, 'var(--plum)') + `<div lang="${k === 'kz' ? 'kk' : 'ru'}">` +
    at(12, 16, `width:78mm;${tx}`, `<p style="${h}">${t.careT}</p>${ul(t.care)}<p style="${h};margin-top:11mm">${t.potT}</p>${ul(t.pot)}`) +
    at(110, 16, `width:80mm;${tx}`, `<p style="${h};margin-bottom:6mm">${t.come}</p><p style="font:600 6mm/1.3 G">${tel}</p><p style="margin-top:3mm">${t.addr}</p><p style="margin-top:3mm">${t.open}</p><p style="margin-top:3mm">Instagram ${ig}</p>`) + im(L.qr, 110, 116, 46) + at(110, 166, tx, `<b style="font-weight:600">${t.site}</b><br>${host}`) + im(L.color, 110, 187, 30) +
    at(200, 92, 'width:103mm;height:100mm;overflow:hidden', im(L.branch, -28, 0, 150)) + im(L.white, 211, 24, 78) + at(213, 178, 'color:#fff;font:400 8.6mm/1.15 Y', t.town) + '</div>') +
  page(303, 216, 'var(--paper)', box(103, 100, 'var(--mist)') + box(203, 100, 'var(--pink)') + `<div lang="${k === 'kz' ? 'kk' : 'ru'}">` +
    at(14, 16, `width:78mm;${tx};font-size:4.3mm`, `<p style="${h}">${t.haveT}</p>${ul(t.have)}<p style="margin-top:6mm;font-weight:600">${t.wish}</p>`) + im(idea('morning'), 14, 118, 78, 'height:86mm;object-fit:contain') +
    at(114, 16, `width:78mm;${tx};font-size:4mm`, `<p style="${h};margin-bottom:5mm">${t.bT}</p>${t.b}`) + im(idea('sun'), 114, 88, 78, 'height:112mm;object-fit:contain') +
    at(214, 16, `width:76mm;${tx}`, `<p style="${h}">${t.oT}</p>${steps(t.o)}<p style="margin-top:8mm">${t.pay}</p>`) + at(214, 142, 'width:58mm;height:58mm;background:#fff;border-radius:3mm;overflow:hidden', `<img src="${L.qr}" style="width:58mm">`) + '</div>')];

/* здание: казахский первым, русский под ним */
const two = (kz, ru, size, w) => `<p lang="kk" style="font:400 ${size}mm/1.1 Y;width:${w}mm">${kz}</p><p style="font:400 ${size * .58}mm/1.25 G;width:${w}mm;margin-top:${size * .32}mm">${ru}</p>`;
const HOUSE = {
  'tablichka-na-dver-200x300': [206, 306, page(206, 306, 'var(--plum)', im(L.white, 33, 26, 140) + at(28, 118, 'color:#fff', two('Тәулік бойы', 'Круглосуточно', 21, 160)) + at(28, 171, 'color:#fff;font:600 10.5mm/1.3 G', tel) + at(28, 207, 'width:68mm;height:68mm;background:#fff;border-radius:4mm;overflow:hidden', `<img src="${L.qr}" style="width:68mm">`) + at(106, 240, 'color:#fff;width:80mm', two('Каталог және тапсырыс', 'Каталог и заказ', 8.4, 76)))],
  'shtender-600x1000': [606, 1006, page(606, 1006, 'var(--pink)', im(L.branch, 40, 250, 640) + im(L.color, 73, 60, 460) + at(63, 655, '', two('Гүлдер тәулік бойы', 'Цветы круглосуточно', 44, 490)) + at(63, 815, 'width:140mm;height:140mm;background:#fff;border-radius:8mm;overflow:hidden', `<img src="${L.qr}" style="width:140mm">`) + at(228, 862, 'font:600 34mm/1.3 G;white-space:nowrap', tel))],
  'cennik-90x60': [96, 66, page(96, 66, 'var(--paper)', im(L.oM, 8, 9, 8.5) + at(23, 11, 'width:65mm;border-bottom:.3mm solid #4a0d3a66;height:9mm', '') + at(23, 25, 'width:65mm;border-bottom:.3mm solid #4a0d3a66;height:7mm', '') + at(8, 42, 'width:80mm;height:16mm;border-radius:2mm;background:var(--mist);text-align:right;padding-right:4mm;font:600 10mm/16mm G', '₸'))],
};
for (const [n, kz, ru] of [['rozy', 'Раушан', 'Розы'], ['bukety', 'Дайын гүлдестелер', 'Готовые букеты'], ['rasteniya', 'Бөлме өсімдіктері', 'Комнатные растения'], ['iskusstvennye', 'Жасанды гүлдер', 'Искусственные цветы'], ['podarki', 'Сыйлықтар', 'Подарки'], ['oplata', 'Төлем', 'Оплата']]) HOUSE['ukazatel-' + n + '-400x120'] = [406, 126, page(406, 126, 'var(--plum)', im(L.oW, 21, 18, 61) + at(108, kz.length > 13 ? 36 : 32, 'color:#fff', two(kz, ru, kz.length > 13 ? 27 : 33, 290)))];
fs.mkdirSync(out + '/zdanie', { recursive: true });

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(pub, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shot = async (html, w, h, file, k = 1, o = {}) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: k }); await p.setContent(base + html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({ path: file, ...o }); await p.close(); };
  const hero = async (w, h, file) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: 'reduce' }); await p.goto(`http://localhost:${srv.address().port}/`);
    await p.addStyleTag({ content: `.top,.hero-foot,.skip,main>:not(.hero){display:none!important}.hero{height:${h}px!important;max-height:none!important}` });
    await p.waitForSelector('.hero.live'); await p.waitForTimeout(1500); await p.screenshot({ path: file, type: 'jpeg', quality: 90 }); await p.close();
  };
  await hero(1600, 900, tmp + '/hero.jpg'); srv.close();

  // PNG логотипа с прозрачным фоном
  for (const f of fs.readdirSync(out + '/logo').filter((x) => x.endsWith('.svg'))) {
    const [, , , vw, vh] = read(`${out}/logo/${f}`).match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/), w = vw > vh * 1.5 ? 1200 : 700, h = Math.round(w * vh / vw);
    await shot(`<img src="${uri(`${out}/logo/${f}`)}" style="width:${w}px;height:${h}px">`, w, h, `${out}/logo/${f.replace('.svg', '.png')}`, 2, { omitBackground: true });
  }
  // печать: PDF в размер с вылетами и картинки для брендбука
  const P = {};
  for (const [name, [w, h, html]] of Object.entries({ ...PRINT, ...HOUSE })) {
    const big = w > 250, p = await b.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: w > 600 ? 0.5 : big ? 1.5 : 4 }); await p.setContent(base + html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    await p.pdf({ path: `${out}/${HOUSE[name] ? 'zdanie' : 'print'}/${name}.pdf`, width: w + 'mm', height: h + 'mm', printBackground: true, pageRanges: html.split('<section').length > 2 ? '1-2' : '1' });
    P[name] = []; const mm = 96 / 25.4;
    for (const [i, s] of (await p.locator('section').all()).entries()) { const r = await s.boundingBox(), f = `${tmp}/${name}-${i}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 90, fullPage: true, clip: { x: r.x + 3 * mm, y: r.y + 3 * mm, width: (w - 6) * mm, height: (h - 6) * mm } }); P[name].push(uri(f)); }
    await p.close();
  }
  // Instagram
  const ph = (n) => uri(`${cat}/img/${n}.webp`);
  const IG = {
    'avatar-1080': [1080, 1080, `<div style="width:1080px;height:1080px;background:var(--plum);display:grid;place-items:center"><img src="${L.oW}" style="height:640px"></div>`],
    'storis-fon-1080x1920': [1080, 1920, `<div style="position:relative;width:1080px;height:1920px;background:var(--pink)"><div style="position:absolute;inset:270px 80px 430px;background:var(--paper);border-radius:28px"></div><img src="${L.color}" style="position:absolute;left:330px;top:1535px;width:420px"></div>`],
    'post-fon-1080x1350': [1080, 1350, `<div style="position:relative;width:1080px;height:1350px;background:var(--mist)"><img src="${L.branch}" style="position:absolute;width:1300px;left:-70px;top:60px"><img src="${L.color}" style="position:absolute;left:310px;bottom:120px;width:460px"></div>`],
    'post-obyavlenie-1080x1350': [1080, 1350, `<div style="position:relative;width:1080px;height:1350px;background:var(--plum);overflow:hidden"><img src="${L.oMW}" style="position:absolute;height:1500px;right:-430px;top:-120px;opacity:.09"><img src="${L.white}" style="position:absolute;left:90px;bottom:90px;width:340px"></div>`],
    'storis-novyj-buket-1080x1920': [1080, 1920, `<div style="position:relative;width:1080px;height:1920px;background:var(--plum)"><div style="position:absolute;left:80px;right:80px;top:270px;height:1000px;background:var(--mist);border-radius:28px"></div><img src="${L.white}" style="position:absolute;left:360px;top:1560px;width:360px"></div>`],
  };
  // обложки «Актуального»
  const ic = { bukety: '<circle cx="50" cy="34" r="9"/><path d="M50 25c-9-14 9-14 0 0M59 34c14-9 14 9 0 0M41 34c-14-9-14 9 0 0M50 43v43M50 68c-18 0-20-12-20-12s16-3 20 12M50 74c16 0 18-10 18-10s-14-3-18 10"/>', dostavka: '<path d="M14 32h44v36H14zM58 44h16l12 12v12H58z"/><circle cx="30" cy="70" r="7"/><circle cx="71" cy="70" r="7"/>', ceny: '<path d="M18 50 48 20h30v30L48 80z"/><circle cx="66" cy="32" r="5"/>', otzyvy: '<path d="M50 80C16 58 20 26 38 26c8 0 12 8 12 8s4-8 12-8c18 0 22 32-12 54z"/>', kontakty: '<path d="M50 86S24 58 24 40a26 26 0 0 1 52 0c0 18-26 46-26 46z"/><circle cx="50" cy="40" r="9"/>' };
  Object.entries(ic).forEach(([n, d], i) => { IG['aktualnoe-' + n] = [1080, 1080, `<div style="width:1080px;height:1080px;background:${i % 2 ? 'var(--pink)' : 'var(--plum)'};display:grid;place-items:center"><svg viewBox="0 0 100 100" width="470" fill="none" stroke="${i % 2 ? '#4a0d3a' : '#fff'}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">${d}</svg></div>`]; });
  for (const [n, [w, h, html]] of Object.entries(IG)) await shot(html, w, h, `${out}/instagram/${n}.png`);
  const I = Object.fromEntries(Object.keys(IG).map((n) => [n, uri(`${out}/instagram/${n}.png`)]));
  const book = require('./brand_book.cjs')({ base, L, P, I, ph, uri, pub, tmp, tel, ig, addr, host, SITE });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.setContent(book); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  // ничего не вылезает за страницу и текст не обрезан
  console.log('вылеты:', await p.evaluate(() => [...document.querySelectorAll('.pg')].flatMap((s, i) => { const r = s.getBoundingClientRect(); return [...s.querySelectorAll('h1,h2,h3,p,li,td,th')].filter((e) => { const q = e.getBoundingClientRect(); return q.right > r.right - 60 || q.bottom > r.bottom - 40 || q.left < r.left + 60; }).map((e) => `${i + 1}: ${e.textContent.slice(0, 40)}`); })));
  await p.pdf({ path: out + '/orkhideya-brandbook.pdf', preferCSSPageSize: true, printBackground: true });
  await b.close();
})();
