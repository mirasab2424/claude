// «Ёлка с именами»: нарядить, отправить ссылкой, зажечь гирлянду и найти свой шар с пожеланием. Без WebGL2 работает как письмо.
import { thanks } from '../assets/spasibo.js?v=1';
import { TREES, COLORS, FLOWERS, LIGHTS, TOPS, FONTS, SCENES, TUNES, LIMIT, LISTS, MAX, encode, decode, days } from './codec.js?v=1';
import { sounds } from '../tort/sound.js?v=1';
import * as video from '../assets/video.js?v=1';
import { box } from '../shar/music.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'день' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'дня' : 'дней');
const UI = {
  ru: { title: document.title, sample: ['Аружан', 'Тимур', 'Әже'],
    tree: { green: 'Зелёная', snow: 'В снегу', silver: 'Голубая ель' }, color: { ruby: 'Рубин', gold: 'Золото', ice: 'Лёд', blush: 'Пудра', emerald: 'Изумруд', royal: 'Синий' }, flower: { roses: 'Розы', orchids: 'Орхидеи', peonies: 'Пионы', cotton: 'Хлопок', none: 'Без цветов' }, light: { warm: 'Тёплая', white: 'Белая', color: 'Цветная' }, top: { star: 'Звезда', orchid: 'Орхидеи', bow: 'Бант' }, font: { script: 'От руки', italic: 'Курсив', serif: 'Классика' }, scene: { evening: 'Вечер', forest: 'Снежный лес', emerald: 'Зелёная гостиная', morning: 'Утро' }, tune: { jingle: 'Jingle Bells', silent: '«Тихая ночь»', elise: '«К Элизе»', spring: '«Весна» Вивальди', canon: 'Канон Пахельбеля', none: 'Без мелодии' },
    wishes: ['Пусть в новом году всё получится с первого раза.', 'Здоровья, сил и добрых новостей.', 'Пусть дом будет тёплым, а близкие рядом.', 'Пусть сбудется то, о чём вы давно мечтаете.', 'Больше поводов улыбаться каждый день.', 'Удачи во всём, за что возьмётесь.', 'Пусть год принесёт радостные встречи.'],
    text: 'С Новым годом! Пусть он будет добрым к каждому из вас.', cover: (n) => (n ? `Для вас ёлка. От кого: ${n}` : 'Для вас ёлка'), by: (n) => `От кого: ${n}`, wa: (u) => `С наступающим! Для вас ёлка. Зажгите её и найдите шар со своим именем: ${u}`, till: (n) => (n === null ? 'Нажмите на шар, внутри пожелание.' : n ? `До Нового года ${n} ${plural(n)}. Нажмите на шар, внутри пожелание.` : 'С Новым годом! Нажмите на шар, внутри пожелание.'),
    nm: (i) => `Имя на шаре ${i}`, ws: (i) => `Пожелание в шаре ${i}`, del: 'Убрать шар', copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите хотя бы одно имя.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, подождите 12 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    others: 'К другим шарам', letter: 'Прочитать письмо', back: 'Вернуться к сборке', own: 'Нарядить свою ёлку', again: 'К шарам', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравилась ёлка с цветами:', ask: 'Подскажите, пожалуйста, какой новогодний букет в таких цветах можно собрать и сколько он стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому ёлка не открылась. Можно нарядить новую.', card: 'Для вас' },
  kz: { title: 'Есімдері бар шырша — «Орхидея», Тараз', sample: ['Аружан', 'Тимур', 'Әже'],
    tree: { green: 'Жасыл', snow: 'Қар басқан', silver: 'Көгілдір шырша' }, color: { ruby: 'Лағыл', gold: 'Алтын', ice: 'Мұз', blush: 'Опа', emerald: 'Зүмірет', royal: 'Көк' }, flower: { roses: 'Раушан', orchids: 'Орхидея', peonies: 'Пион', cotton: 'Мақта', none: 'Гүлсіз' }, light: { warm: 'Жылы', white: 'Ақ', color: 'Түрлі түсті' }, top: { star: 'Жұлдыз', orchid: 'Орхидея', bow: 'Бант' }, font: { script: 'Қолжазба', italic: 'Көлбеу', serif: 'Классика' }, scene: { evening: 'Кеш', forest: 'Қарлы орман', emerald: 'Жасыл бөлме', morning: 'Таң' }, tune: { jingle: 'Jingle Bells', silent: '«Тыныш түн»', elise: '«Элизаға»', spring: 'Вивальди, «Көктем»', canon: 'Пахельбель каноны', none: 'Әуенсіз' },
    wishes: ['Жаңа жылда бәрі бірден сәтті болсын.', 'Денсаулық, күш-қуат және жақсы жаңалық тілеймін.', 'Үйіңіз жылы, жақындарыңыз қасыңызда болсын.', 'Көптен армандағаныңыз орындалсын.', 'Күн сайын күлетін себеп көп болсын.', 'Қолға алған ісіңіз сәтті болсын.', 'Бұл жыл қуанышты кездесулер сыйласын.'],
    text: 'Жаңа жылдарыңызбен! Бұл жыл әрқайсыңызға мейірімді болсын.', cover: (n) => (n ? `Сізге шырша. Кімнен: ${n}` : 'Сізге шырша'), by: (n) => `Кімнен: ${n}`, wa: (u) => `Жаңа жыл құтты болсын! Сізге шырша. Шамдарын жағып, өз есіміңіз жазылған шарды табыңыз: ${u}`, till: (n) => (n === null ? 'Шарды басыңыз, ішінде тілек бар.' : n ? `Жаңа жылға ${n} күн қалды. Шарды басыңыз, ішінде тілек бар.` : 'Жаңа жылыңызбен! Шарды басыңыз, ішінде тілек бар.'),
    nm: (i) => `${i}-шардағы есім`, ws: (i) => `${i}-шардағы тілек`, del: 'Шарды алып тастау', copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Кемінде бір есім жазыңыз.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 12 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    others: 'Басқа шарларға', letter: 'Хатты оқу', back: 'Жинауға оралу', own: 'Өз шыршамды безендіру', again: 'Шарларға', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған гүлді шырша ұнады:', ask: 'Осындай гүлдерден қандай жаңа жылдық гүлдесте жинауға болатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан шырша ашылмады. Жаңасын безендіруге болады.', card: 'Сізге' },
};
const KZ = { balls: 'Шарларда кімнің есімі', ballsS: 'Жеті есімге дейін. Адам өз шарын басқанда тілек ашылады.', more: 'Шар қосу', color: 'Шарлар мен сыйлықтар', tree: 'Шырша', flower: 'Бұтақтағы гүлдер', light: 'Шамдар', top: 'Шыршаның ұшы', run: 'Шамдарды жағу', find: 'Өз шарыңызды табыңыз', toLetter: 'Хатты оқу', mBox: 'Музыкалық қобдиша', others: 'Тағы сыйлықтар', mName: 'Есімнен гүлдесте', mCard: 'Көлемді ашықхат', mShar: 'Шыны астындағы гүлдер', navName: 'Есімнен гүлдесте', navSalut: 'Есіммен отшашу', navContacts: 'Байланыс', who: 'Есімдері бар шырша', nogl: 'Бұл браузер шыршаны 3D түрінде көрсете алмайды. Оны бәрібір жинап, жіберуге болады.', open: 'Шыршаны жағу', font: 'Әріптер', scene: 'Қай жерде', tune: 'Әуен', text: 'Бәріне арналған хат', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Шыршаны дүкенге көрсетіп, осындай түсті гүлдесте сұраңыз. Дүкен шырша сатпайды.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Шырша тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
const START = { tree: 'green', color: 'ruby', flower: 'roses', light: 'warm', top: 'star', font: 'script', scene: 'evening', tune: 'jingle' }, blank = () => ({ name: '', wish: '' });
const st = { ...START, balls: [{ name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), wish: '' }, blank(), blank()], from: store.get('imya-from') || '', text: T().text, ...(given || {}) };
if (!given) for (const [k, l] of LISTS) if (l.includes(query.get(k))) st[k] = query.get(k);
/** Шары, как их увидят: без пустых строк, а пока имён нет — образец; пустое пожелание заменяет готовое. */
const shown = () => { const a = st.balls.map((b, i) => ({ name: b.name.trim(), wish: b.wish.trim() || T().wishes[i % MAX] })).filter((b) => b.name); return a.length ? a : T().sample.map((name, i) => ({ name, wish: T().wishes[i] })); };
let view = null, base = 'make', phone = ''; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const music = box(), sky = sounds(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; music.on = sky.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sky.on = sound; if (sound && html.dataset.mode === 'open' && st.tune !== 'none') music.play(st.tune); soundUi(); };
document.addEventListener('visibilitychange', () => { music.hush(document.hidden); sky.hush(document.hidden); });

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, balls: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const title = () => shown().map((b) => b.name).join(', '), mine = () => keep('yolka', title().slice(0, 40), link()); // подарок попадает в «Мои подарки» на главной
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id;
  const row = (key, list) => $(`#${key === 'scene' ? 'where' : key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', textContent: T()[key][k], onclick: () => { st[key] = k; update(); if (key === 'tune') { if (k === 'none') music.stop(); else music.play(k); } } }); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  $('#color').replaceChildren(...COLORS.map((k) => { const b = el('button', { type: 'button', onclick: () => { st.color = k; update(); } }, el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 300, height: 300, loading: 'lazy' }), T().color[k]); b.setAttribute('aria-pressed', String(st.color === k)); return b; }));
  row('tree', TREES); row('flower', FLOWERS); row('light', LIGHTS); row('top', TOPS); row('font', FONTS); row('scene', SCENES); row('tune', TUNES);
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
let later = 0, typing = 0; const look = () => ({ ...Object.fromEntries(LISTS.map(([k]) => [k, st[k]])), balls: shown() }), push = () => { clearTimeout(typing); typing = setTimeout(() => view?.set(look()), 350); };
function update() { html.dataset.scene = st.scene; drawPanel(); clearTimeout(later); later = setTimeout(() => view?.set(look()), 20); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }
/** Список шаров: имя, пожелание, убрать. */
function drawBalls() {
  $('#balls').replaceChildren(...st.balls.map((b, i) => { const n = el('input', { type: 'text', value: b.name, maxLength: LIMIT.name, autocomplete: 'off', placeholder: T().sample[i] || '', oninput: (e) => { b.name = e.target.value; push(); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } }), w = el('textarea', { value: b.wish, maxLength: LIMIT.wish, rows: 2, placeholder: T().wishes[i], oninput: (e) => { b.wish = e.target.value; } }), d = el('button', { type: 'button', className: 'del', title: T().del, innerHTML: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16"/></svg>', onclick: () => { st.balls.splice(i, 1); drawBalls(); push(); ($('#balls').children[Math.min(i, st.balls.length - 1)]?.querySelector('input') || $('#more')).focus(); } }); n.setAttribute('autocapitalize', 'words'); n.setAttribute('aria-label', T().nm(i + 1)); w.setAttribute('aria-label', T().ws(i + 1)); d.setAttribute('aria-label', `${T().del} ${i + 1}`); d.hidden = st.balls.length < 2; return el('li', {}, n, d, w); }));
  $('#more').hidden = st.balls.length >= MAX;
}
$('#more').onclick = () => { st.balls.push(blank()); drawBalls(); $('#balls').lastElementChild.querySelector('input').focus(); };

$('#from').value = st.from; $('#text').value = st.text;
$('#others').onclick = (e) => { const a = e.target.closest('a'), n = st.balls.find((b) => b.name.trim())?.name.trim(); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = n ? `?n=${encodeURIComponent(n)}` : ''; a.href = u.href; } }; // имя переходит вместе с человеком
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });
$('#fold').onclick = async () => { const b = $('#fold'); b.disabled = true; sky.wake(); view.focus(-1); view.all(false); view.room(0.12); await new Promise((ok) => setTimeout(ok, calm ? 0 : 700)); await view.run(); sky.chime(); view.room(0.5); b.disabled = false; };

const say = (text) => { $('#status').textContent = text; }, ready = () => { if (st.balls.some((b) => b.name.trim())) return true; say(T().need); $('#balls input')?.focus(); return false; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(mine()) + srok.note())); } };
$('#copy').onclick = async () => { if (!ready()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/** Заявка: цвета и ссылка на вид без имён и личных слов. */
const order = async () => { await wa; const u = new URL('./', location.href), t = T(); u.search = '?' + LISTS.filter(([k]) => k !== 'tune').map(([k]) => `${k}=${st[k]}`).join('&'); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.flower[st.flower]}, ${t.color[st.color].toLowerCase()}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await new Promise((ok) => setTimeout(ok, 40)); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'yolka.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Подпись и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'), day = st.scene === 'morning'; g.scale(k, k); await document.fonts.load('46px Yeseva', 'Аә'); g.fillStyle = day ? '#4a0d3a' : '#ffffff'; g.textAlign = 'center'; if (!day) { g.shadowColor = '#0a0410'; g.shadowBlur = 22 * k; } g.font = '46px Yeseva, Georgia, serif'; const lines = [];
  for (const par of st.text.trim().split('\n')) { let l = ''; for (const w of par.split(' ')) { if (g.measureText(`${l} ${w}`).width > 860 && l) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lines.push(l); }
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 1530 + i * 60)); const im = new Image(); im.src = day ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1710, 300, 154); return c;
}
const SPOT = { x: 30, y: 230, w: 1020, h: 1210 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(view.snapshot(1080, 1920, SPOT, { light: 0.45 }), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown().length === 1 ? shown()[0].name : T().card, lang, picture: async (w, h) => (view ? view.snapshot(w, h, { x: 20, y: 16, w: w - 40, h: h - 30 }) : el('canvas', { width: w, height: h })) }); };
/* видео: 12 секунд, 720×1280: гирлянда загорается снизу вверх, камера обходит ёлку */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = $('#fold').disabled = true; say(T().filming);
  try {
    const song = st.tune !== 'none' && sound, voice = sound ? sky.track(song ? music.track() : null) : null, top = await words(1080, 1920, k); shot = view.film(720, 1280, spot); if (song) music.play(st.tune); let rung = false;
    const b = await video.record({ w: 720, h: 1280, seconds: 12, voice, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); if (!rung && t > 3.2) { rung = true; sky.chime(); } g.globalAlpha = Math.min(1, Math.max(0, (t - 4.6) / 0.9)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `yolka.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); music.stop(); btn.disabled = $('#save').disabled = $('#fold').disabled = false; fit();
};

/* ---------- ёлка у получателя: зажечь, найти шар, прочитать ---------- */
let step = 0, at = -1; const seen = new Set();
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = $('#find').hidden = true; scrollTo(0, 0); requestAnimationFrame(fit); }
function under(e) { for (const x of ['#card', '#find']) $(x).hidden = $(x) !== e; html.style.setProperty('--card', Math.min(e.offsetHeight - 40, innerHeight * 0.5) + 'px'); fit(); }
const btn = (textContent, onclick, className = 'btn ghost') => el('button', { type: 'button', textContent, onclick, className });
const fillCover = () => { $('#cover-from').textContent = T().cover(st.from.trim()); };
/** Вся ёлка и список имён под ней. */
function hunt() {
  at = -1; view?.focus(-1); $('#till').textContent = T().till(days()); $('#names').replaceChildren(...shown().map((b, i) => { const x = btn(b.name, () => pick(i), seen.has(i) ? 'seen' : ''); return x; })); $('#letter-open').hidden = !st.text.trim(); under($('#find'));
}
function show(name, text, from, ...acts) { const c = $('#card'); $('#card-name').textContent = name; $('#card-text').textContent = text; $('#card-from').textContent = from; $('#card-acts').replaceChildren(...acts.filter(Boolean)); under(c); c.classList.remove('rise'); void c.offsetWidth; c.classList.add('rise'); c.focus({ preventScroll: true }); }
/** Открыть шар: камера подлетает, под ним пожелание. */
function pick(i) { const b = shown()[i]; if (!b) return; at = i; seen.add(i); sky.chime(); view?.focus(i); const all = seen.size >= shown().length, last = all && st.text.trim(), end = all && !last && base === 'letter'; show(b.name, b.wish, '', last ? btn(T().letter, letterCard, 'btn') : null, shown().length > 1 || !last ? btn(T().others, () => { hunt(); $('#names').children[i]?.focus({ preventScroll: true }); }) : null, end ? btn(T().own, reply) : null, end ? thanks(lang) : null); } // письма нет — ответить можно прямо с последнего шара
function letterCard() { at = -1; view?.focus(-1); view?.sparkle(); show('', st.text.trim(), st.from.trim() ? T().by(st.from.trim()) : '', btn(T().again, hunt, 'btn'), base === 'letter' ? btn(T().own, reply) : btn(T().back, back), base === 'letter' ? btn(T().shop, order, 'link') : null, base === 'letter' ? thanks(lang) : null); }
$('#letter-open').onclick = letterCard;
function letter() { step++; seen.clear(); fillCover(); music.stop(); if (view) { view.focus(-1); view.all(false); view.room(0.2, true); } mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
async function run() {
  const me = ++step, gone = () => me !== step || html.dataset.mode !== 'open'; sky.wake(); mode('open'); if (st.tune !== 'none') music.play(st.tune);
  if (view) { view.all(false); view.room(0.12); await new Promise((ok) => setTimeout(ok, calm ? 0 : 500)); if (gone()) return; await view.run(); if (gone()) return; sky.chime(); view.room(0.5); await new Promise((ok) => setTimeout(ok, calm ? 0 : 900)); if (gone()) return; }
  hunt(); $('#names button')?.focus({ preventScroll: true });
}
$('#open').onclick = () => { if (html.dataset.mode === 'closed') run(); }; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function rest() { step++; at = -1; music.stop(); $('#fold').hidden = !view; if (view) { view.focus(-1); view.all(true); view.room(0.5); } }
function back() { rest(); mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); rest(); Object.assign(st, { balls: [{ name: [...to].slice(0, LIMIT.name).join(''), wish: '' }, blank(), blank()], text: T().text, from: store.get('imya-from') || '' }); $('#text').value = st.text; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); mode('make'); drawBalls(); update(); srok.mount($('#from').closest('label'), lang); }
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || html.dataset.mode === 'make') return; if (at >= 0) hunt(); else if (base === 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (base === 'make' && (!st.text.trim() || [UI.ru.text, UI.kz.text].includes(st.text))) { st.text = UI[l].text; $('#text').value = st.text; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); soundUi(); drawBalls(); update(); fillCover(); if (!$('#find').hidden) hunt(); else if (!$('#card').hidden) { if (at >= 0) pick(at); else letterCard(); }
  if (base === 'make') srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: title(), from: st.from });
try {
  const [{ createScene }, fonts] = await Promise.all([import('./scene.js?v=2'), fetch('../panno/fonts.json?v=2').then((r) => r.json())]); view = await createScene($('#c'), fonts, { calm });
  view.onball((i) => { const m = html.dataset.mode; if (m === 'make') { at = i === at ? -1 : i; view.focus(at); } else if (m === 'open' && (!$('#find').hidden || !$('#card').hidden)) { if (i >= 0 && i !== at) pick(i); else if (at >= 0) hunt(); } });
  view.set(look()); if (html.dataset.mode === 'closed') { view.all(false); view.room(0.2, true); } new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime || calm; $('#fold').hidden = false;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#qr').hidden = $('#fold').hidden = true; }
