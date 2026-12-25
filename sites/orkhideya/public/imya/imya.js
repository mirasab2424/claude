// «Букет из имени»: составить, отправить ссылкой, открыть письмо. Работает и без 3D.
import { thanks } from '../assets/spasibo.js?v=1';
import { ABC, flowersOf, encode, decode, alphabet, PALETTES, SCENES, LIMIT } from './letters.js?v=3';
import * as video from '../assets/video.js?v=1';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, orkh: 'Орхидея', pal: { soft: 'Нежный', berry: 'Ягодный', sunny: 'Солнечный', white: 'Белый', sky: 'Небесный', coral: 'Коралловый', wine: 'Винный' }, sc: { evening: 'Вечер', morning: 'Утро', winter: 'Снег', garden: 'Сад' },
    fl: { rose: 'Роза', orchid: 'Орхидея', tulip: 'Тюльпан', peony: 'Пион', gerbera: 'Гербера', chrys: 'Хризантема', lily: 'Лилия', sprayrose: 'Кустовая роза', eustoma: 'Эустома', ranunculus: 'Ранункулюс', hydrangea: 'Гортензия', carnation: 'Гвоздика', alstroemeria: 'Альстромерия', anemone: 'Анемон', calla: 'Калла', sunflower: 'Подсолнух', iris: 'Ирис', camomile: 'Ромашка' }, plus: 'Для нечётного числа', gift: 'Орхидея добавлена, чтобы число цветов было нечётным.', letter: (c, f) => `${c}: ${f}`,
    hints: [['День рождения', 'С днём рождения! Пусть этот год будет таким же ярким, как эти цветы.'], ['Новый год', 'С Новым годом! Пусть всё, что вы задумали, расцветёт.'], ['Спасибо', 'Спасибо вам! За помощь, за доброту и за то, что вы рядом.'], ['Люблю', 'Просто хочу, чтобы ты улыбнулась. Люблю тебя.'], ['Свадьба', 'С днём свадьбы! Пусть в вашем доме всегда будут цветы.'], ['Маме', 'Мама, спасибо тебе за всё. Эти цветы для тебя.'], ['8 Марта', 'С 8 Марта! Пусть весна будет долгой и тёплой.'], ['Наурыз', 'С праздником Наурыз! Мира и достатка вашему дому.']],
    cover: (n) => (n ? `Вам письмо. От кого: ${n}` : 'Вам письмо с цветами'), def: 'Каждая буква имени — цветок', by: (n) => `От кого: ${n}`,
    wa: (n, u) => `${n}, это вам букет из вашего имени. Откройте конверт: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, хотя бы одну букву.', saved: 'Картинка сохранена.', filming: 'Записываем видео, это займёт несколько секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    back: 'Вернуться к письму', own: 'Собрать букет в ответ', again: 'Ещё раз', live: 'Хочу такой живой', soundOn: 'Выключить звук', soundOff: 'Включить звук',
    hello: (n) => `Здравствуйте! Хочу букет из имени «${n}»:`, see: 'Посмотреть', ask: 'Подскажите, пожалуйста, наличие и цену.', poster: 'Букет из имени', broken: 'Ссылка повреждена, поэтому письмо не открылось. Можно составить новое.' },
  kz: { title: 'Есімнен гүлдесте — «Орхидея», Тараз', orkh: 'Орхидея', pal: { soft: 'Нәзік', berry: 'Жидек түсті', sunny: 'Шуақты', white: 'Ақ', sky: 'Көкшіл', coral: 'Маржан түсті', wine: 'Шарап түсті' }, sc: { evening: 'Кеш', morning: 'Таң', winter: 'Қар', garden: 'Бақ' },
    fl: { rose: 'Раушан', orchid: 'Орхидея', tulip: 'Қызғалдақ', peony: 'Пион', gerbera: 'Гербера', chrys: 'Хризантема', lily: 'Лалагүл', sprayrose: 'Бұта раушан', eustoma: 'Эустома', ranunculus: 'Ранункулюс', hydrangea: 'Гортензия', carnation: 'Қалампыргүл', alstroemeria: 'Альстромерия', anemone: 'Анемон', calla: 'Калла', sunflower: 'Күнбағыс', iris: 'Құртқашаш', camomile: 'Түймедақ' }, plus: 'Гүл саны тақ болуы үшін', gift: 'Гүл саны тақ болуы үшін орхидея қосылды.', letter: (c, f) => `${c}: ${f}`,
    hints: [['Туған күн', 'Туған күніңізбен! Бұл жыл осы гүлдердей жарқын болсын.'], ['Жаңа жыл', 'Жаңа жылыңызбен! Барлық арманыңыз орындалсын.'], ['Рақмет', 'Сізге көп рақмет! Көмегіңіз бен мейіріміңіз үшін.'], ['Сүйемін', 'Сенің күлімдегеніңді қалаймын. Сені сүйемін.'], ['Үйлену той', 'Үйлену тойларыңыз құтты болсын! Үйлеріңізден гүл үзілмесін.'], ['Анама', 'Анашым, бәрі үшін рақмет. Бұл гүлдер саған.'], ['8 Наурыз', '8 Наурыз мерекесімен! Көктем ұзақ әрі жылы болсын.'], ['Наурыз', 'Наурыз құтты болсын! Шаңырағыңызға бейбітшілік пен береке тілейміз.']],
    cover: (n) => (n ? `Сізге хат келді. Кімнен: ${n}` : 'Сізге гүлдері бар хат келді'), def: 'Есімнің әр әрпі — бір гүл', by: (n) => `Кімнен: ${n}`,
    wa: (n, u) => `${n}, бұл сізге есіміңізден жасалған гүлдесте. Конвертті ашыңыз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, кемінде бір әріп.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, бірнеше секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    back: 'Хатқа оралу', own: 'Жауапқа гүлдесте жинау', again: 'Қайтадан', live: 'Тірі гүлдесте алғым келеді', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу',
    hello: (n) => `Сәлеметсіз бе! «${n}» есімінен гүлдесте алғым келеді:`, see: 'Қарау', ask: 'Бар-жоғын және бағасын айтып жіберіңізші.', poster: 'Есімнен гүлдесте', broken: 'Сілтеме бүлінген, сондықтан хат ашылмады. Жаңасын жазуға болады.' },
};
const KZ = { mBox: 'Музыкалық қобдиша', mTort: 'Шамы бар торт', mSalut: 'Есіммен отшашу', film: 'Сториске бейне', navShar: 'Гүлді шар', others: 'Тағы сыйлықтар', mShar: 'Шыны астындағы гүлдер', mCard: 'Көлемді ашықхат', mPanno: 'Есіммен панно', mPole: 'Хат жазылған дала', navAbc: 'Гүлдер әліппесі', navBuilder: 'Гүлдесте жинау', navContacts: 'Байланыс', who: 'Есімнен гүлдесте', nogl: 'Бұл браузер 3D көрсетпейді. Хатты бәрібір жазып, жіберуге болады.', open: 'Ашу', palette: 'Гүлдестенің көңіл күйі', sceneL: 'Айналасы', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай ашылатынын көру', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', liveT: 'Тірі гүл сыйлау', order: 'Дүкеннен бағасын сұрау', abcT: 'Гүлдер әліппесі', abcS: 'Әр әріптің өз гүлі және өз нотасы бар, сондықтан әр есімнің өз гүлдестесі және өз әуені болады. Әріп саны жұп болса, біз орхидея қосамыз.', city: 'Тараз', foot: 'Хат тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны оқи алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));

const $ = (s) => document.querySelector(s), html = document.documentElement;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru';
const T = () => UI[lang];
const month = new Date().getMonth();
const st = { name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('imya-from') || '', text: '', palette: Object.hasOwn(PALETTES, query.get('p') || '') ? query.get('p') : 'soft', scene: month === 11 || month === 0 ? 'winter' : 'evening', ...(given || {}), abc: given ? given.abc : query.get('a') === '1' ? 1 : ABC };
const shown = () => (flowersOf(st.name).length ? st.name.trim() : T().orkh), flowers = () => flowersOf(shown(), st.palette, st.abc);
const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => String(s.contacts.whatsapp || '').replace(/\D/g, '')).catch(() => ''); let phone = ''; wa.then((x) => { phone = x; });
let view = null, base = 'make';

/* ---------- звук: музыкальная шкатулка ---------- */
let ac = null, bus = null, out = null, sound = store.get('imya-sound') !== '0';
function wake() {
  if (!sound || ac) { ac?.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); bus = ac.createGain(); bus.gain.value = 0.32; const d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = 0.29; fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 2600;
  out = ac.createGain(); out.connect(ac.destination); bus.connect(out); bus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(out);
}
function ring(n) {
  if (!sound || !ac) return;
  const t = ac.currentTime + 0.01, f = 392 * 2 ** (n / 12);
  for (const [m, v, len] of [[1, 0.5, 1.9], [2, 0.16, 1.1], [4.02, 0.07, 0.4]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.05); }
}
const soundBtn = $('#sound');
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.setAttribute('aria-label', sound ? T().soundOn : T().soundOff); soundBtn.title = soundBtn.getAttribute('aria-label'); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); if (sound) { wake(); ring(7); } else ac?.suspend?.(); soundUi(); };

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('imya', shown(), link()); // подарок попадает в «Мои подарки» на главной
const count = () => { const n = new Map(); for (const f of flowers()) n.set(f.type, (n.get(f.type) || 0) + 1); return [...n].map(([t, c]) => `${T().fl[t].toLowerCase()} ×${c}`); };
/** Расшифровка «буква → цветок»: под букетом и в открытом письме. Картинки — цветы этого же букета. */
function drawLetters() {
  const fs = flowers(), pics = view ? view.portraits() : [];
  for (const box of ['#letters', '#card-letters']) $(box).replaceChildren(...fs.map((f, i) => { const b = el('button', { type: 'button', onclick: () => { wake(); if (view) view.pulse(i); else ring(f.note); } }); if (pics[i]) b.append(el('img', { src: pics[i], alt: '', width: 54, height: 54 })); b.append(el('b', { textContent: f.gift ? '+' : f.letter }), T().fl[f.type]); if (f.gift) b.title = T().gift; return el('li', {}, b); }));
  $('#card-how').textContent = T().def; $('#card-gift').textContent = fs.some((f) => f.gift) ? T().gift : '';
}
/* буква прямо на цветке: в письме буквы загораются по очереди и держатся, пока не раскроется весь букет; по нажатию — буква и название */
const tags = new Map(); let series = false, moving = 0;
function clearTags() { for (const x of tags.values()) { clearTimeout(x.off); x.e.remove(); } tags.clear(); series = false; }
function hideTag(i, wait) { const x = tags.get(i); if (!x) return; clearTimeout(x.off); x.off = setTimeout(() => { x.e.classList.add('gone'); x.off = setTimeout(() => { x.e.remove(); if (tags.get(i) === x) tags.delete(i); }, 400); }, wait); }
function follow() { moving = 0; for (const [i, x] of tags) { const p = view?.at(i); if (p) x.e.style.translate = `${p[0]}px ${p[1]}px`; } if (tags.size) moving = requestAnimationFrame(follow); }
function mark(f, i) {
  if (!series) for (const j of [...tags.keys()]) if (j !== i) hideTag(j, 0);
  const old = tags.get(i); if (old) { clearTimeout(old.off); old.e.remove(); }
  const e = el('span', { className: 'tag' }, el('span', {}, el('b', { textContent: f.gift ? '+' : f.letter }), series ? '' : f.gift ? T().plus : T().fl[f.type])); $('#tags').append(e); tags.set(i, { e, off: 0 }); if (!moving) follow();
  if (series) { $('#card').style.visibility = ''; $('#card-letters').children[i]?.classList.add('lit'); }
  for (const box of ['#letters', '#card-letters']) [...$(box).children].forEach((li, j) => { li.classList.toggle('on', j === i); if (j === i) li.parentNode.scrollTo({ left: li.offsetLeft - (li.parentNode.clientWidth - li.offsetWidth) / 2, behavior: 'smooth' }); });
  if (!series) hideTag(i, 1900); else if (i === flowers().length - 1) { for (const j of tags.keys()) hideTag(j, 2200); series = false; } else if (flowers().length > 9) hideTag(i, 500);
}
function drawPanel() {
  const chip = (text, on, dot, pick) => { const b = el('button', { type: 'button', onclick: pick }); if (dot) { const i = el('i'); i.style.setProperty('--c', dot); b.append(i); } b.append(text); b.setAttribute('aria-pressed', String(on)); return b; };
  const keep = document.activeElement?.closest?.('.chips')?.id;
  $('#palettes').replaceChildren(...Object.entries(PALETTES).map(([k, p]) => chip(T().pal[k], st.palette === k, p.dot, () => { st.palette = k; update(); })));
  $('#scenes').replaceChildren(...SCENES.map((k) => chip(T().sc[k], st.scene === k, '', () => { st.scene = k; update(); })));
  if (keep) $(`#${keep} [aria-pressed=true]`)?.focus();
  $('#hints').replaceChildren(...T().hints.map(([a, b]) => el('button', { type: 'button', className: 'link', textContent: a, onclick: () => { st.text = $('#text').value = b; } })));
  const s = count().join(', '); $('#live-list').textContent = s[0].toUpperCase() + s.slice(1) + '.';
}
let last = '';
function update() {
  html.dataset.scene = st.scene; const key = shown() + st.palette + st.abc; if (view && key !== last) { last = key; clearTags(); view.setFlowers(flowers(), st.palette); }
  drawLetters(); drawPanel();
  $('#name').style.width = `${Math.max(5, [...($('#name').value || T().orkh)].length * 0.74 + 1)}em`; view?.setScene(st.scene); requestAnimationFrame(fit);
}
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }
$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text;
$('#others').onclick = (e) => { const a = e.target.closest('a'); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = st.name.trim() ? `?n=${encodeURIComponent(st.name.trim())}` : ''; a.href = u.href; } }; // имя переходит вместе с человеком
$('#name').addEventListener('input', (e) => { st.name = e.target.value; update(); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });

const say = (text, box = '#status') => { $(box).textContent = text; };
const ready = () => { if (flowersOf(st.name).length) return true; say(T().need); $('#name').focus(); return false; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(shown(), mine()) + srok.note())); } };
$('#copy').onclick = async () => {
  if (!ready()) return; const u = mine();
  try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); }
};
/** Заявка в магазин: состав и ссылка на письмо без личного текста. */
const order = () => { const u = new URL('./', location.href); u.search = `?n=${encodeURIComponent(shown())}&p=${st.palette}${st.abc === 1 ? '&a=1' : ''}`; go(`https://wa.me/${phone}?text=${encodeURIComponent([T().hello(shown()), ...count().map((x) => '• ' + x), `${T().pal[st.palette]}`, `${T().see}: ${u.href}`, '', T().ask].join('\n'))}`); };
$('#order').onclick = order;
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
$('#save').onclick = async () => { const c = await poster(); give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'buket.jpg', T().saved); };

const SPOT = { x: 80, y: 540, w: 920, h: 880 };
/** Слои картинки и видео 1080×1920: небо; имя с логотипом; портреты цветов с буквами. k — множитель размера. */
async function layers(k = 1) {
  const { LOOK } = await import('./scene.js?v=10'), look = LOOK[st.scene], W = 1080, H = 1920, sheet = () => { const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'); g.scale(k, k); g.fillStyle = look.ink; g.textAlign = 'center'; return [c, g]; };
  const [back, b] = sheet(), [top, g] = sheet(), sky = b.createRadialGradient(W / 2, H * 0.47, 0, W / 2, H * 0.47, H * 0.72); look.sky.forEach((x, i) => sky.addColorStop([0, 0.58, 1][i], x)); b.fillStyle = sky; b.fillRect(0, 0, W, H);
  await Promise.all([document.fonts.load('90px Yeseva', shown()), document.fonts.load('40px Golos', shown())]);
  g.font = '500 40px Golos'; g.fillText(T().poster, W / 2, 330);
  let px = 190; do { g.font = `${px}px Yeseva`; px -= 6; } while (g.measureText(shown()).width > 940 && px > 40); g.fillText(shown(), W / 2, 500);
  const im = new Image(); im.src = st.scene === 'morning' ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1710, 300, 154);
  // расшифровка: цветок и его буква, длинное имя — в два ряда
  const fs = flowers(), pics = view ? view.portraits(200) : [], per = fs.length > 9 ? Math.ceil(fs.length / 2) : fs.length, cell = Math.min(128, 960 / per), rows = Math.ceil(fs.length / per);
  const cells = await Promise.all(fs.map(async (f, i) => { const r = Math.floor(i / per), n = Math.min(per, fs.length - r * per), p = new Image(); p.src = pics[i] || ''; await p.decode().catch(() => {}); return { p, text: f.gift ? '+' : f.letter, x: W / 2 + ((i % per) - (n - 1) / 2) * cell, y: 1560 + (r - (rows - 1) / 2) * (cell + 62) }; }));
  return { back, top, look, letter(q, i) { const { p, text, x, y } = cells[i]; if (p.naturalWidth) q.drawImage(p, x - cell * 0.46, y - cell * 0.92, cell * 0.92, cell * 0.92); q.fillStyle = look.ink; q.textAlign = 'center'; q.font = `${Math.min(46, cell * 0.42)}px Yeseva`; q.fillText(text, x, y + 44); } };
}
async function poster() {
  const { back, top, letter } = await layers(), g = back.getContext('2d'); if (view) g.drawImage(view.snapshot(1080, 1920, SPOT), 0, 0); g.drawImage(top, 0, 0); flowers().forEach((f, i) => letter(g, i)); return back;
}
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { const c = el('canvas', { width: w, height: h }), g = c.getContext('2d'), { LOOK } = await import('./scene.js?v=10'), q = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.62); LOOK[st.scene].sky.forEach((x, i) => q.addColorStop([0, 0.58, 1][i], x)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (view) g.drawImage(view.snapshot(w, h, { x: w * 0.08, y: h * 0.03, w: w * 0.84, h: h * 0.93 }), 0, 0); return c; } }); };


/* видео 720×1280: цветы раскрываются по буквам под мелодию имени. Кнопка видна, только если браузер умеет записывать. */
$('#film').onclick = async () => {
  const k = 720 / 1080, busy = (x) => { for (const id of ['#film', '#save', '#name', '#preview']) $(id).disabled = x; $('#palettes').inert = $('#scenes').inert = x; $('#c').classList.toggle('filming', x); }; let shot = null, tap = null; clearTags(); busy(true); say(T().filming); wake();
  try {
    const { back, top, look, letter } = await layers(k), fs = flowers(), born = fs.map(() => -1); let now = 0;
    if (sound && ac) { tap = ac.createMediaStreamDestination(); out.connect(tap); }
    shot = view.film(720, 1280, Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])), (f, i) => { born[i] = now; ring(f.note); });
    const LONG = shot.seconds, draw = (g, t, dt) => {
      now = t; g.globalAlpha = 1; g.drawImage(back, 0, 0); g.drawImage(shot.next(t, dt), 0, 0); g.drawImage(top, 0, 0);
      fs.forEach((f, i) => { if (born[i] < 0) return; const a = Math.min(1, (t - born[i]) / 0.35), gone = LONG - 1.7 - t; g.save(); g.globalAlpha = a; g.scale(k, k); letter(g, i); g.restore();
        const at = view.at(i), life = Math.min(a, Math.max(0, gone / 0.4), fs.length > 9 ? Math.max(0, 1.4 - (t - born[i])) : 1); if (at && life > 0) { const r = 26 * (0.6 + 0.4 * a); g.globalAlpha = life; g.fillStyle = look.ink; g.beginPath(); g.arc(at[0], at[1], r, 0, 7); g.fill(); g.fillStyle = look.sky[2]; g.textAlign = 'center'; g.font = `${r * 1.25}px Yeseva`; g.fillText(f.gift ? '+' : f.letter, at[0], at[1] + r * 0.43); } });
      g.globalAlpha = 1;
    };
    const b = await video.record({ w: 720, h: 1280, seconds: LONG, voice: tap?.stream.getAudioTracks()[0] || null, draw }); shot.done(); shot = null; await give(b, `buket.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); if (tap) out.disconnect(tap); busy(false); fit();
};

/* ---------- письмо ---------- */
function mode(m) { clearTags(); $('#card').classList.remove('part', 'full'); html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = m !== 'open'; scrollTo(0, 0); requestAnimationFrame(fit); }
function fillCard() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#card-name').textContent = shown(); $('#card-name').style.setProperty('--len', [...shown()].length); $('#card-text').textContent = st.text.trim(); $('#card-from').textContent = st.from.trim() ? T().by(st.from.trim()) : '';
  const again = el('button', { type: 'button', className: 'link', textContent: T().again, onclick: () => { wake(); clearTags(); series = true; view?.replay(); } });
  $('#card-acts').replaceChildren(...(base === 'letter'
    ? [el('button', { type: 'button', className: 'btn', textContent: T().own, onclick: reply }), el('button', { type: 'button', className: 'btn ghost', textContent: T().live, onclick: order }), again, thanks(lang)]
    : [el('button', { type: 'button', className: 'btn', textContent: T().back, onclick: back }), again]));
}
function letter() { fillCard(); view?.closed(shown()); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
$('#open').onclick = async () => {
  wake(); $('#cover').hidden = true;
  // место под письмо меряем заранее, чтобы букет не прыгал, когда оно появится
  const card = $('#card'); card.hidden = false; card.classList.remove('full'); if (view) card.classList.add('part'); card.style.visibility = 'hidden'; html.dataset.mode = 'open'; html.style.setProperty('--card', Math.min(card.offsetHeight, innerHeight * 0.7) + 'px'); fit();
  clearTags(); series = true; await view?.open(); series = false; if (html.dataset.mode !== 'open') return; card.classList.remove('part'); card.classList.add('full'); card.style.visibility = ''; card.focus({ preventScroll: true });
};
$('#preview').onclick = () => { if (ready()) { say(''); wake(); letter(); } };
function back() { view?.rest(); $('#card').style.visibility = ''; mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); Object.assign(st, { abc: ABC, name: flowersOf(to).length ? [...to].slice(0, LIMIT.name).join('') : '', text: '', from: store.get('imya-from') || '' }); $('#name').value = st.name; $('#text').value = ''; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); view?.rest(); mode('make'); update(); srok.mount($('#from').closest('label'), lang); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык ---------- */
function setLang(l) {
  lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().orkh;
  $('#abc-list').replaceChildren(...Object.entries(alphabet(l === 'kz')).map(([t, cs]) => el('li', {}, el('img', { src: `img/${t}.webp?v=3`, alt: '', loading: 'lazy', width: 104, height: 114 }), el('div', {}, el('h3', { textContent: T().fl[t] }), el('p', { textContent: cs.join(' ') })))));
  soundUi(); update(); fillCard();
  if (base === 'make') srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const { createScene } = await import('./scene.js?v=10');
  view = await createScene($('#c'), { calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
  view.onNote = (f, i) => { ring(f.note); mark(f, i); }; view.onPick = (i) => { wake(); view.pulse(i); }; last = ''; update();
  if (html.dataset.mode === 'closed') view.closed(shown());
  new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = true; }
