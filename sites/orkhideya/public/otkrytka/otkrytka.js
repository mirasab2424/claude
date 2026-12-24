// «Объёмная открытка»: собрать, отправить ссылкой, раскрыть. Работает и без 3D.
import { thanks } from '../assets/spasibo.js?v=1';
import { VIEWS, PAPERS, FONTS, LIGHTS, TUNES, LIMIT, encode, decode } from './codec.js?v=2';
import * as video from '../assets/video.js?v=1';
import { box } from '../shar/music.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Орхидея',
    view: { garden: 'Сад', steppe: 'Степь', winter: 'Зима', swans: 'Лебеди', cake: 'Торт', wedding: 'Свадьба', orchids: 'Орхидеи', eight: '8 Марта', sea: 'Море', baby: 'Малыш', flight: 'Шары', city: 'Город' }, paper: { powder: 'Пудра', emerald: 'Изумруд', night: 'Ночь', wine: 'Бордо', sage: 'Шалфей', mist: 'Дымка' }, light: { day: 'День', evening: 'Вечер, свет внутри' }, font: { italic: 'Курсив', script: 'От руки', serif: 'Классика' }, tune: { elise: '«К Элизе»', silent: '«Тихая ночь»', jingle: 'Jingle Bells', birthday: 'С днём рождения', spring: '«Весна» Вивальди', canon: 'Канон Пахельбеля', none: 'Без музыки' },
    wish: { garden: 'Пусть у вас всегда будет место, где хорошо и спокойно.', steppe: 'С праздником Наурыз! Мира и достатка вашему дому.', winter: 'С Новым годом! Пусть дома всегда ждут и горит свет.', swans: 'Как хорошо, что мы есть друг у друга.', cake: 'С днём рождения! Пусть сбудется то, что вы загадали.', wedding: 'С днём свадьбы! Берегите друг друга и смейтесь чаще.', orchids: 'Просто так. Захотелось, чтобы вы улыбнулись.', eight: 'С 8 Марта! Пусть весна будет долгой и тёплой.', sea: 'Попутного ветра во всём, что задумали.', baby: 'С рождением малыша! Пусть растёт здоровым и счастливым.', flight: 'Пусть впереди будет много лёгких и ярких дней.', city: 'Мне хорошо везде, где есть вы.' },
    cover: (n) => (n ? `Вам открытка. От кого: ${n}` : 'Вам открытка'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, это вам. Раскройте открытку: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, оно появится на обложке и внутри.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, это займёт 9 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    close: 'Закрыть', open: 'Раскрыть', back: 'Вернуться к открытке', own: 'Собрать открытку в ответ', again: 'Раскрыть ещё раз', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравилась открытка:', ask: 'Подскажите, пожалуйста, какой букет к ней подойдёт и сколько он стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому открытка не открылась. Можно собрать новую.' },
  kz: { title: 'Көлемді ашықхат — «Орхидея», Тараз', sample: 'Орхидея',
    view: { garden: 'Бақ', steppe: 'Дала', winter: 'Қыс', swans: 'Аққулар', cake: 'Торт', wedding: 'Үйлену той', orchids: 'Орхидея', eight: '8 Наурыз', sea: 'Теңіз', baby: 'Сәби', flight: 'Әуе шарлары', city: 'Қала' }, paper: { powder: 'Қызғылт', emerald: 'Зүмірет', night: 'Түн', wine: 'Бордо', sage: 'Ақшыл жасыл', mist: 'Көгілдір' }, light: { day: 'Күндіз', evening: 'Кеш, ішінде жарық' }, font: { italic: 'Көлбеу', script: 'Қолжазба', serif: 'Классика' }, tune: { elise: '«Элизаға»', silent: '«Тыныш түн»', jingle: 'Jingle Bells', birthday: 'Туған күнмен', spring: 'Вивальди, «Көктем»', canon: 'Пахельбель каноны', none: 'Музыкасыз' },
    wish: { garden: 'Сізде әрқашан жаныңыз жай табатын жер болсын.', steppe: 'Наурыз құтты болсын! Шаңырағыңызға бейбітшілік пен береке тілейміз.', winter: 'Жаңа жылыңызбен! Үйіңізде әрқашан жарық болсын.', swans: 'Біздің бір-біріміз бар екеніміз қандай жақсы.', cake: 'Туған күніңізбен! Тілегеніңіз орындалсын.', wedding: 'Үйлену тойларыңызбен! Бір-біріңізді қадірлеп, бақытты болыңыздар.', orchids: 'Жай ғана. Күлімдегеніңізді қаладым.', eight: '8 Наурыз мерекесімен! Көктем ұзақ әрі жылы болсын.', sea: 'Ойлаған ісіңіздің бәрінде жолыңыз болсын.', baby: 'Сәбилеріңіз құтты болсын! Дені сау, бақытты болып өссін.', flight: 'Алда жарқын да жеңіл күндер көп болсын.', city: 'Сіз бар жерде маған әрқашан жақсы.' },
    cover: (n) => (n ? `Сізге ашықхат. Кімнен: ${n}` : 'Сізге ашықхат'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, бұл сізге. Ашықхатты ашыңыз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол мұқабада және ішінде тұрады.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 9 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    close: 'Жабу', open: 'Ашу', back: 'Ашықхатқа оралу', own: 'Жауап ашықхат жинау', again: 'Тағы ашу', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған мына ашықхат ұнады:', ask: 'Оған қандай гүлдесте жарасатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан ашықхат ашылмады. Жаңасын жинауға болады.' },
};
const KZ = { mBox: 'Музыкалық қобдиша', mTort: 'Шамы бар торт', mSalut: 'Есіммен отшашу', others: 'Тағы сыйлықтар', mName: 'Есімнен гүлдесте', mPanno: 'Есіммен панно', mPole: 'Хат жазылған дала', mShar: 'Шыны астындағы гүлдер', navName: 'Есімнен гүлдесте', navShar: 'Шыны астындағы гүлдер', navContacts: 'Байланыс', who: 'Көлемді ашықхат', nogl: 'Бұл браузер 3D көрсетпейді. Ашықхатты бәрібір жинап, жіберуге болады.', open: 'Ашу', name: 'Ашықхаттағы есім', view: 'Ішінде не бар', paper: 'Қағаз', light: 'Жарық', font: 'Әріптер', tune: 'Әуен', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай ашылатынын көру', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Ашықхатты дүкенге көрсетіп, оған қандай гүлдесте жарасатынын сұраңыз.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Ашықхат тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
/** Стол под открыткой: цвет страницы и надписей, пока грузится 3D. То же, что LOOK в scene.js. */
const DESK = { powder: ['#efd3cb', '#5b2a3a', 1, '#eabcb3'], emerald: ['#14463a', '#092720', 0, '#23604d'], night: ['#2c3950', '#131a29', 0, '#3a4e6d'], wine: ['#541627', '#280811', 0, '#8c2a3d'], sage: ['#cfdbc6', '#25382a', 1, '#9dba96'], mist: ['#4d6b87', '#1c2b3b', 0, '#82a3c0'] };

const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, month = new Date().getMonth(), day = new Date().getDate();
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
/** К каждой открытке своя бумага и мелодия. Мелодию и бумагу потом можно сменить. */
const FIT = { garden: { paper: 'powder', tune: 'elise' }, steppe: { paper: 'wine', tune: 'spring' }, winter: { paper: 'night', tune: 'jingle' }, swans: { paper: 'mist', tune: 'canon' }, cake: { paper: 'powder', tune: 'birthday' }, wedding: { paper: 'sage', tune: 'canon' }, orchids: { paper: 'emerald', tune: 'elise' }, eight: { paper: 'wine', tune: 'spring' }, sea: { paper: 'mist', tune: 'spring' }, baby: { paper: 'powder', tune: 'elise' }, flight: { paper: 'sage', tune: 'canon' }, city: { paper: 'night', tune: 'elise' } }, LAMP = (v) => (v === 'city' ? 'evening' : 'day'); // город сразу вечерний, с огнями в окнах
/** Сюжет по времени года: зимой — зима, в начале марта — 8 Марта, потом Наурыз. */
const START = month === 11 || month === 0 ? 'winter' : month === 2 ? (day <= 8 ? 'eight' : 'steppe') : 'garden', pick = VIEWS.includes(query.get('view')) ? query.get('view') : START;
const st = { name: (query.get('n') || '').slice(0, LIMIT.name), from: store.get('imya-from') || '', view: pick, font: 'italic', light: LAMP(pick), ...FIT[pick], text: T().wish[pick], ...(given || {}) }; let ownTune = false, ownLight = Boolean(given) || LIGHTS.includes(query.get('light'));
for (const [k, l] of [['paper', PAPERS], ['light', LIGHTS], ['font', FONTS]]) if (!given && l.includes(query.get(k))) st[k] = query.get(k);
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = ''; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const music = box(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; music.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sound; if (sound) music.play(st.tune); soundUi(); };
document.addEventListener('visibilitychange', () => music.hush(document.hidden));

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('otkrytka', shown(), link()); // подарок попадает в «Мои подарки» на главной
const auto = () => !st.text.trim() || [UI.ru, UI.kz].some((u) => Object.values(u.wish).includes(st.text)); // текст ещё готовый, его можно менять вместе с сюжетом
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id;
  const row = (key, list, dots) => $(`#${key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => { st[key] = k; if (key === 'light') ownLight = true; update(); if (key === 'tune') { ownTune = true; if (k === 'none') music.stop(); else music.play(k); } } }); if (dots) { const i = el('i'); i.style.setProperty('--c', dots[k][3]); b.append(i); } b.append(T()[key][k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  $('#view').replaceChildren(...VIEWS.map((k) => { const b = el('button', { type: 'button', onclick: () => { const a = auto(), tune = ownTune ? st.tune : FIT[k].tune; Object.assign(st, { view: k }, FIT[k], { tune }, ownLight ? {} : { light: LAMP(k) }); if (a) st.text = $('#text').value = T().wish[k]; update(); view?.open(); foldUi(); } }, el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 260, height: 260, loading: 'lazy' }), T().view[k]); b.setAttribute('aria-pressed', String(st.view === k)); return b; }));
  row('paper', PAPERS, DESK); row('light', LIGHTS); row('font', FONTS); row('tune', [...TUNES.filter((x) => x !== 'none'), 'none']);
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
const look = () => ({ view: st.view, paper: st.paper, light: st.light, font: st.font, name: shown() });
function update() { const [day, dim, pale] = DESK[st.paper], dark = st.light === 'evening', s = html.style; s.setProperty('--desk', dark ? dim : day); s.setProperty('--ink', pale && !dark ? '#4a0d3a' : '#ffffff'); s.setProperty('--veil', dark ? dim : day); drawPanel(); view?.set(look()); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }
const foldUi = () => { $('#fold').textContent = view?.opened === false ? T().open : T().close; };
$('#fold').onclick = () => { const on = !view.opened; music.rustle(on ? 0.9 : 0.6); view.open(on); foldUi(); };
$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text; let typing = 0;
$('#others').onclick = (e) => { const a = e.target.closest('a'); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = st.name.trim() ? `?n=${encodeURIComponent(st.name.trim())}` : ''; a.href = u.href; } }; // имя переходит вместе с человеком
$('#name').addEventListener('input', (e) => { st.name = e.target.value; clearTimeout(typing); typing = setTimeout(() => view?.set(look()), 120); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });

const say = (text) => { $('#status').textContent = text; }, ready = () => { if (st.name.trim()) return true; say(T().need); $('#name').focus(); return false; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(shown(), mine()) + srok.note())); } };
$('#copy').onclick = async () => { if (!ready()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/** Заявка: сюжет и ссылка на вид без имени и личного текста. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = `?view=${st.view}&paper=${st.paper}&light=${st.light}&font=${st.font}`; const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.view[st.view]}, ${t.paper[st.paper].toLowerCase()}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await new Promise((ok) => setTimeout(ok, 40)); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'otkrytka.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Подпись и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'), light = DESK[st.paper][2] && st.light === 'day'; g.scale(k, k); await document.fonts.load('44px Golos', 'Аә');
  g.fillStyle = light ? '#4a0d3a' : '#ffffff'; g.textAlign = 'center'; g.font = '500 44px Golos'; const lines = []; for (const par of (st.text.trim() || '').split('\n')) { let l = ''; for (const w of par.split(' ')) { if (g.measureText(`${l} ${w}`).width > 860 && l) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lines.push(l); }
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 1400 + i * 60)); const im = new Image(); im.src = light ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1690, 300, 154); return c;
}
const SPOT = { x: 40, y: 300, w: 1000, h: 980 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(await view.snapshot(1080, 1920, SPOT), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { return view ? view.snapshot(w, h, { x: 30, y: 16, w: w - 60, h: h - 26 }) : el('canvas', { width: w, height: h }); } }); };


/* видео: 9 секунд, 720×1280: обложка, раскрытие, подпись */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming');
  try {
    const voice = st.tune !== 'none' && sound ? music.track() : null, top = await words(1080, 1920, k); shot = view.film(720, 1280, spot);
    const b = await video.record({ w: 720, h: 1280, seconds: 9, voice, start: () => { if (voice) { music.play(st.tune); setTimeout(() => music.rustle(), 1300); } }, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 3.6) / 0.9)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `otkrytka.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); music.stop(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; fit();
};

/* ---------- рука: повернуть, а закрытую — потянуть за край ---------- */
{ const c = $('#c'); let p = null; c.addEventListener('pointerdown', (e) => { p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pull: false }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (!p || !view) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (html.dataset.mode === 'closed') { const up = (p.y0 - e.clientY) / (c.clientHeight * 0.45); if (p.pull || up > 0.03) { if (!p.pull) music.rustle(); p.pull = true; view.pull(Math.min(0.75, up * 0.75)); } }
    else view.turn(-dx * 0.004, e.pointerType === 'mouse' ? dy * 0.003 : 0); });
  const end = () => { const q = p; p = null; if (!q || html.dataset.mode !== 'closed') return; if (q.pull && view.fold < 0.2) view.open(false); else if (q.pull || Math.hypot(q.x - q.x0, q.y - q.y0) < 8) reveal(); };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('dblclick', () => view?.straight()); }

/* ---------- открытка у получателя ---------- */
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = m !== 'open'; scrollTo(0, 0); requestAnimationFrame(fit); }
function fillCard() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#card-name').textContent = shown(); $('#card-name').style.setProperty('--len', [...shown()].length); $('#card-text').textContent = st.text.trim(); $('#card-from').textContent = st.from.trim() ? T().by(st.from.trim()) : '';
  const again = el('button', { type: 'button', className: 'btn', textContent: T().again, onclick: async () => { if (!view) return; again.disabled = true; music.rustle(0.6); await view.open(false); await new Promise((ok) => setTimeout(ok, 350)); music.rustle(); await view.open(); again.disabled = false; again.focus({ preventScroll: true }); } });
  $('#card-acts').replaceChildren(...(view ? [again] : []), ...(base === 'letter' ? [el('button', { type: 'button', className: 'btn ghost', textContent: T().own, onclick: reply }), thanks(lang), el('button', { type: 'button', className: 'link', textContent: T().shop, onclick: order })] : [el('button', { type: 'button', className: 'btn ghost', textContent: T().back, onclick: back })]));
}
function letter() { fillCard(); music.stop(); view?.jump(0); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
const reveal = async () => {
  if (html.dataset.mode !== 'closed') return; if (!(view?.fold > 0.03)) music.rustle(); if (st.tune !== 'none') music.play(st.tune); fillCard(); const card = $('#card'); mode('open'); card.style.visibility = 'hidden'; html.style.setProperty('--card', Math.min(card.offsetHeight, innerHeight * 0.6) + 'px'); fit();
  await view?.open(); card.style.visibility = ''; if (html.dataset.mode !== 'open') return; card.hidden = true; void card.offsetWidth; card.hidden = false; card.classList.add('rise'); card.focus({ preventScroll: true });
};
$('#open').onclick = reveal; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function back() { music.stop(); view?.jump(1); $('#card').style.visibility = ''; mode('make'); foldUi(); $('#preview').focus(); }
function reply() { const to = st.from.trim(); music.stop(); Object.assign(st, { name: to.slice(0, LIMIT.name), text: T().wish[st.view], from: store.get('imya-from') || '' }); $('#name').value = st.name; $('#text').value = st.text; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); view?.jump(1); mode('make'); update(); foldUi(); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (!given && auto()) { st.text = UI[l].wish[st.view]; $('#text').value = st.text; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; soundUi(); foldUi(); update(); fillCard();
  if (!given) srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const [{ createScene }, fonts] = await Promise.all([import('./scene.js?v=2'), fetch('../panno/fonts.json?v=2').then((r) => r.json())]); view = await createScene($('#c'), fonts, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
  view.jump(0); view.set(look()); fillCard(); new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime; foldUi();
  if (html.dataset.mode === 'make') setTimeout(() => { if (html.dataset.mode === 'make') { view.open(); foldUi(); } }, 600); else if (html.dataset.mode === 'open') view.open();
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#fold').hidden = true; }
