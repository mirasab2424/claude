// «Цветы под стеклом»: собрать шар, отправить ссылкой, встряхнуть. Работает и без 3D.
import { thanks } from '../assets/spasibo.js?v=1';
import { INSIDE, GLASS, BASES, AIR, SCENES, TONES, TUNES, LIMIT, encode, decode } from './codec.js?v=4';
import * as video from '../assets/video.js?v=1';
import { lines } from './lines.js?v=1';
import { box } from './music.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Орхидея',
    inside: { rose: 'Роза', orchid: 'Орхидея', vase: 'Ваза', tulips: 'Тюльпаны', meadow: 'Поляна', bear: 'Мишка', spruce: 'Ёлка', house: 'Домик', sakura: 'Сакура', heart: 'Сердце', cake: 'Торт', yurt: 'Юрта', arch: 'Арка', basket: 'Корзина' }, glass: { globe: 'Шар', dome: 'Колба' }, base: { walnut: 'Орех', marble: 'Мрамор', gold: 'Золото', black: 'Чёрный лак' }, air: { snow: 'Снег', petals: 'Лепестки', gold: 'Золотая пыль' }, scene: { evening: 'Вечер', morning: 'Утро', winter: 'Синяя ночь', garden: 'Сад' }, tone: { red: 'Красный', blush: 'Розовый', white: 'Белый', lilac: 'Сиреневый', sunny: 'Солнечный' }, tune: { elise: '«К Элизе»', silent: '«Тихая ночь»', jingle: 'Jingle Bells', birthday: 'С днём рождения', spring: '«Весна» Вивальди', canon: 'Канон Пахельбеля', none: 'Без музыки' },
    ready: { newyear: ['Новый год', 'С Новым годом! Пусть он будет тёплым, как свет на этой ёлке.'], birthday: ['День рождения', 'С днём рождения! Загадайте желание и задуйте свечи.'], love: ['Люблю', 'Эти розы не завянут. Как и то, что я к тебе чувствую.'], wedding: ['Свадьба', 'С днём свадьбы! Берегите друг друга и смейтесь чаще.'], mother: ['Маме', 'Мама, спасибо тебе за всё. Пусть у тебя всегда будет лето.'], spring: ['8 Марта', 'С 8 Марта! Пусть весна начнётся с этих цветов.'], nauryz: ['Наурыз', 'С праздником Наурыз! Мира и достатка вашему дому.'], thanks: ['Спасибо', 'Спасибо вам! За помощь, за доброту и за то, что вы рядом.'], baby: ['Рождение малыша', 'Поздравляем с рождением малыша! Пусть растёт здоровым и счастливым.'], just: ['Просто так', 'Без повода. Просто захотелось, чтобы вы улыбнулись.'] },
    cover: (n) => (n ? `Вам подарок под стеклом. От кого: ${n}` : 'Вам подарок под стеклом'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, это вам. Откройте и встряхните шар: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, его выгравируют на подставке.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, это займёт 10 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    back: 'Вернуться к шару', own: 'Собрать шар в ответ', again: 'Встряхнуть ещё', blow: 'Задуть свечи', relight: 'Зажечь снова', wish: 'Желание загадано. Пусть сбудется!', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравилась композиция:', ask: 'Подскажите, пожалуйста, что похожее можно собрать и сколько это стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому подарок не открылся. Можно собрать новый.' },
  kz: { title: 'Шыны астындағы гүлдер — «Орхидея», Тараз', sample: 'Орхидея',
    inside: { rose: 'Раушан', orchid: 'Орхидея', vase: 'Құмыра', tulips: 'Қызғалдақ', meadow: 'Алаңқай', bear: 'Аю', spruce: 'Шырша', house: 'Үйшік', sakura: 'Сакура', heart: 'Жүрек', cake: 'Торт', yurt: 'Киіз үй', arch: 'Арка', basket: 'Себет' }, glass: { globe: 'Шар', dome: 'Күмбез' }, base: { walnut: 'Жаңғақ', marble: 'Мәрмәр', gold: 'Алтын', black: 'Қара лак' }, air: { snow: 'Қар', petals: 'Күлтелер', gold: 'Алтын тозаң' }, scene: { evening: 'Кеш', morning: 'Таң', winter: 'Көк түн', garden: 'Бақ' }, tone: { red: 'Қызыл', blush: 'Қызғылт', white: 'Ақ', lilac: 'Күлгін', sunny: 'Шуақты' }, tune: { elise: '«Элизаға»', silent: '«Тыныш түн»', jingle: 'Jingle Bells', birthday: 'Туған күнмен', spring: 'Вивальди, «Көктем»', canon: 'Пахельбель каноны', none: 'Музыкасыз' },
    ready: { newyear: ['Жаңа жыл', 'Жаңа жылыңызбен! Ол осы шыршаның жарығындай жылы болсын.'], birthday: ['Туған күн', 'Туған күніңізбен! Тілек тілеп, шамдарды үрлеп сөндіріңіз.'], love: ['Сүйемін', 'Бұл раушандар солмайды. Саған деген сезімім де солай.'], wedding: ['Үйлену той', 'Үйлену тойларыңызбен! Бір-біріңізді қадірлеп, бақытты болыңыздар.'], mother: ['Анама', 'Анашым, бәрі үшін рақмет. Өміріңде әрқашан жаз болсын.'], spring: ['8 Наурыз', '8 Наурыз мерекесімен! Көктем осы гүлдерден басталсын.'], nauryz: ['Наурыз', 'Наурыз құтты болсын! Шаңырағыңызға бейбітшілік пен береке тілейміз.'], thanks: ['Рақмет', 'Сізге көп рақмет! Көмегіңіз бен мейіріміңіз үшін.'], baby: ['Сәби туғанда', 'Сәбилеріңіздің бауы берік болсын! Дені сау, бақытты болып өссін.'], just: ['Жай ғана', 'Себепсіз. Тек күлімдегеніңізді қаладым.'] },
    cover: (n) => (n ? `Сізге шыны астындағы сыйлық. Кімнен: ${n}` : 'Сізге шыны астындағы сыйлық'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, бұл сізге. Ашып, шарды сілкіңіз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол тұғырға жазылады.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 10 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    back: 'Шарға оралу', own: 'Жауап шар жинау', again: 'Тағы сілку', blow: 'Шамды үрлеп сөндіру', relight: 'Қайта жағу', wish: 'Тілек тіленді. Орындалсын!', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған мына композиция ұнады:', ask: 'Осыған ұқсас не жинауға болатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан сыйлық ашылмады. Жаңасын жинауға болады.' },
};
const KZ = { mBox: 'Музыкалық қобдиша', mTort: 'Шамы бар торт', mSalut: 'Есіммен отшашу', others: 'Тағы сыйлықтар', mName: 'Есімнен гүлдесте', mCard: 'Көлемді ашықхат', mPanno: 'Есіммен панно', mPole: 'Хат жазылған дала', navName: 'Есімнен гүлдесте', navPanno: 'Есіммен панно', navContacts: 'Байланыс', who: 'Шыны астындағы гүлдер', nogl: 'Бұл браузер 3D көрсетпейді. Сыйлықты бәрібір жинап, жіберуге болады.', shake: 'Сілку', name: 'Тұғырдағы есім', ready: 'Дайын сыйлықтар', inside: 'Ішінде не бар', tone: 'Түсі', air: 'Не қалықтайды', glass: 'Шыны', base: 'Тұғыр', sceneL: 'Айналасы', tune: 'Әуен', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай ашылатынын көру', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Осы композицияны дүкенге көрсетіп, ұқсас не жинауға болатынын сұраңыз.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Сыйлық тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOT = { red: '#b3142c', blush: '#f0a3ba', white: '#ffffff', lilac: '#9b7ac4', sunny: '#f4bf2c' };

const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, month = new Date().getMonth(), cold = month === 11 || month === 0;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
/** Удачное сочетание к каждой композиции: выбрали ёлку — пошёл снег. Любую часть потом можно сменить. */
const FIT = { rose: { air: 'petals', tone: 'red', scene: 'evening' }, orchid: { air: 'gold', tone: 'white', scene: 'garden' }, vase: { air: 'petals', tone: 'blush', scene: 'morning' }, tulips: { air: 'petals', tone: 'sunny', scene: 'garden' }, meadow: { air: 'petals', tone: 'lilac', scene: 'morning' }, bear: { air: 'petals', tone: 'blush', scene: 'evening' }, spruce: { air: 'snow', tone: 'red', scene: 'winter' }, house: { air: 'snow', tone: 'red', scene: 'winter' }, sakura: { air: 'petals', tone: 'blush', scene: 'morning' }, heart: { air: 'petals', tone: 'red', scene: 'evening' }, cake: { air: 'gold', tone: 'blush', scene: 'evening' }, yurt: { air: 'petals', tone: 'red', scene: 'garden' }, arch: { air: 'petals', tone: 'blush', scene: 'morning' }, basket: { air: 'petals', tone: 'sunny', scene: 'garden' } };
/** Готовые подарки: одно нажатие — и собрано всё, кроме имени. */
const READY = { newyear: ['spruce', 'globe', 'walnut', 'jingle'], birthday: ['cake', 'globe', 'marble', 'birthday'], love: ['heart', 'dome', 'black', 'canon'], wedding: ['arch', 'globe', 'marble', 'canon'], mother: ['basket', 'globe', 'walnut', 'elise'], spring: ['tulips', 'globe', 'gold', 'spring'], nauryz: ['yurt', 'globe', 'walnut', 'spring'], thanks: ['orchid', 'dome', 'marble', 'elise'], baby: ['bear', 'globe', 'marble', 'silent'], just: ['sakura', 'globe', 'walnut', 'elise'] };
/** Мелодия к случаю: меняется вместе с композицией, пока человек не выбрал свою. */
const tuneOf = (k) => (k === 'cake' ? 'birthday' : FIT[k].air === 'snow' ? 'jingle' : 'elise'); let ownTune = false;
const START = cold ? 'spruce' : 'rose', pick = INSIDE.includes(query.get('in')) ? query.get('in') : START;
const st = { name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('imya-from') || '', text: '', inside: pick, glass: 'globe', base: 'walnut', tune: tuneOf(pick), ...FIT[pick], ...(given || {}) };
const gift = !given && Object.hasOwn(READY, query.get('for') || '') ? query.get('for') : ''; if (gift) { const [inside, glass, base, tune] = READY[gift]; Object.assign(st, { inside, glass, base, tune }, FIT[inside]); st.text = T().ready[gift][1]; } // готовый подарок по ссылке с главной
for (const [q, k, l] of [['g', 'glass', GLASS], ['b', 'base', BASES], ['a', 'air', AIR], ['s', 'scene', SCENES], ['c', 'tone', TONES]]) if (!given && l.includes(query.get(q))) st[k] = query.get(q);
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = ''; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const music = box(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; music.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sound; if (sound) music.play(st.tune); soundUi(); };
document.addEventListener('visibilitychange', () => music.hush(document.hidden));
const shake = () => { view?.shake(1); music.chime(); }; $('#shake').onclick = shake;

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('shar', shown(), link()); // подарок попадает в «Мои подарки» на главной
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id;
  const row = (id, key, list, dots) => $(id).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => { st[key] = k; update(); if (key === 'tune') { ownTune = true; if (k === 'none') music.stop(); else music.play(k); } } }); if (dots) { const i = el('i'); i.style.setProperty('--c', dots[k]); b.append(i); } b.append(T()[key][k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  $('#ready').replaceChildren(...Object.entries(READY).map(([k, [inside, glass, b0, tune]]) => { const own = st.inside === inside && st.glass === glass && st.base === b0 && st.tune === tune, b = el('button', { type: 'button', textContent: T().ready[k][0], onclick: () => { const auto = [...Object.values(UI.ru.ready), ...Object.values(UI.kz.ready)].some((x) => x[1] === st.text) || !st.text.trim(); Object.assign(st, { inside, glass, base: b0, tune }, FIT[inside]); if (auto) st.text = $('#text').value = T().ready[k][1]; ownTune = false; update(); } }); b.setAttribute('aria-pressed', String(own)); return b; }));
  $('#inside').replaceChildren(...INSIDE.map((k) => { const b = el('button', { type: 'button', onclick: () => { Object.assign(st, { inside: k }, FIT[k]); if (!ownTune) st.tune = tuneOf(k); update(); } }, el('img', { src: `img/in-${k}.webp?v=1`, alt: '', width: 220, height: 220, loading: 'lazy' }), T().inside[k]); b.setAttribute('aria-pressed', String(st.inside === k)); return b; }));
  row('#tone', 'tone', TONES, DOT); row('#air', 'air', AIR); row('#glass', 'glass', GLASS); row('#base', 'base', BASES); row('#scenes', 'scene', SCENES); row('#tune', 'tune', [...TUNES.filter((x) => x !== 'none'), 'none']);
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
const look = () => ({ inside: st.inside, glass: st.glass, base: st.base, air: st.air, scene: st.scene, tone: st.tone, name: shown() });
function update() { html.dataset.scene = st.scene; drawPanel(); view?.set(look()); }
function fit() { const c = $('#card-text'); if (c.scrollHeight > c.clientHeight + 1) c.tabIndex = 0; else c.removeAttribute('tabindex'); /* длинный текст листается и с клавиатуры */ view?.setFrame($('#frame').getBoundingClientRect()); }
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
/** Заявка: состав и ссылка на вид без имени и личного текста. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = `?in=${st.inside}&g=${st.glass}&b=${st.base}&a=${st.air}&s=${st.scene}&c=${st.tone}`; const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.inside[st.inside]}, ${t.tone[st.tone].toLowerCase()}`, `• ${t.glass[st.glass]}, ${t.base[st.base].toLowerCase()}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { say(T().drawing); await new Promise((ok) => setTimeout(ok, 40)); const c = await poster(); give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'shar.jpg', T().saved); };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Общее для картинки и видео 1080×1920: небо, текст, логотип. scale — множитель размера. */
async function layers(scale = 1) {
  const { LOOK } = await import('./scene.js?v=6'), k = LOOK[st.scene], W = 1080, H = 1920, c = el('canvas', { width: W * scale, height: H * scale }), g = c.getContext('2d'), sky = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, H * 0.72), back = c;
  g.scale(scale, scale); k.sky.forEach((x, i) => sky.addColorStop([0, 0.58, 1][i], x)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const top = el('canvas', { width: W * scale, height: H * scale }), t = top.getContext('2d'); t.scale(scale, scale); await document.fonts.load('44px Golos', 'Аә'); return words(t, k, W).then(() => ({ back, top }));
}
async function words(g, k, W) {
  g.fillStyle = k.ink; g.textAlign = 'center'; lines(g, st.text, W / 2, 1430, { room: 204 }); const im = new Image(); im.src = st.scene === 'morning' ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1690, 300, 154);
}
const SPOT = { x: 20, y: 220, w: 1040, h: 1120 };
async function poster() { const { back, top } = await layers(), g = back.getContext('2d'); if (view) g.drawImage(view.snapshot(1080, 1920, SPOT, 0.4), 0, 0); g.drawImage(top, 0, 0); return back; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { const c = el('canvas', { width: w, height: h }), g = c.getContext('2d'), { LOOK } = await import('./scene.js?v=6'), q = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.62); LOOK[st.scene].sky.forEach((x, i) => q.addColorStop([0, 0.58, 1][i], x)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (view) g.drawImage(view.snapshot(w, h, { x: w * 0.1, y: h * 0.02, w: w * 0.8, h: h * 0.95 }, 0.4), 0, 0); return c; } }); };


/* видео: 9 секунд, 720×1280, со звуком шкатулки. Кнопка видна, только если браузер умеет записывать. */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, W = 720, H = 1280, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming');
  try {
    const voice = st.tune !== 'none' && sound ? music.track() : null, { back, top } = await layers(k); shot = view.film(W, H, spot);
    const b = await video.record({ w: W, h: H, seconds: 9, voice, start: () => { if (voice) music.play(st.tune); }, draw: (g, t, dt) => { g.globalAlpha = 1; g.drawImage(back, 0, 0); g.drawImage(shot.next(t, dt), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 2.6) / 0.9)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `shar.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); music.stop(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; fit();
};

/* ---------- подарок у получателя ---------- */
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = m !== 'open'; if (view) view.spin = m === 'open' ? 0.12 : 0; scrollTo(0, 0); requestAnimationFrame(fit); }
function fillCard() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#card-name').textContent = shown(); $('#card-name').style.setProperty('--len', [...shown()].length); $('#card-text').textContent = st.text.trim(); $('#card-from').textContent = st.from.trim() ? T().by(st.from.trim()) : '';
  const cake = st.inside === 'cake', again = el('button', { type: 'button', className: cake ? 'btn ghost' : 'btn', textContent: T().again, onclick: shake }); view?.light(); const words = (t, on) => { $('#card-text').textContent = t; $('#card-text').classList.toggle('wish', on); }; words(st.text.trim(), false);
  // торт: сначала загадать желание и задуть свечи
  const blow = cake && el('button', { type: 'button', className: 'btn', textContent: T().blow, onclick: async () => {
    if (blow.lit === false) { view?.light(); blow.lit = true; blow.textContent = T().blow; words(st.text.trim(), false); return; }
    blow.disabled = true; music.puff(); await view?.blow(); music.chime(); blow.disabled = false; blow.lit = false; blow.textContent = T().relight; words(T().wish, true); blow.focus({ preventScroll: true }); } });
  $('#card-acts').replaceChildren(...(base === 'letter' ? [...(blow ? [blow] : []), again, el('button', { type: 'button', className: 'btn ghost', textContent: T().own, onclick: reply }), thanks(lang), el('button', { type: 'button', className: 'link', textContent: T().shop, onclick: order })] : [...(blow ? [blow] : []), again, el('button', { type: 'button', className: 'btn ghost', textContent: T().back, onclick: back })]));
}
function letter() { fillCard(); music.stop(); view?.closed(); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
const reveal = async () => {
  if (html.dataset.mode !== 'closed') return; music.chime(); if (st.tune !== 'none') music.play(st.tune); const card = $('#card'); mode('open'); card.style.visibility = 'hidden'; html.style.setProperty('--card', Math.min(card.offsetHeight, innerHeight * 0.6) + 'px'); fit();
  await view?.open(); card.style.visibility = ''; if (html.dataset.mode !== 'open') return; card.hidden = true; void card.offsetWidth; card.hidden = false; card.classList.add('rise'); card.focus({ preventScroll: true });
};
$('#open').onclick = reveal; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function back() { music.stop(); view?.light(); view?.rest(); $('#card').style.visibility = ''; mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); music.stop(); Object.assign(st, { name: [...to].slice(0, LIMIT.name).join(''), text: '', from: store.get('imya-from') || '' }); $('#name').value = st.name; $('#text').value = ''; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); view?.light(); view?.rest(); $('#card').style.visibility = ''; mode('make'); update(); srok.mount($('#from').closest('label'), lang); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (base === 'make') { const k = Object.keys(READY).find((x) => [UI.ru, UI.kz].some((u) => u.ready[x][1] === st.text)); if (k) $('#text').value = st.text = UI[l].ready[k][1]; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; soundUi(); update(); fillCard();
  if (base === 'make') srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const { createScene } = await import('./scene.js?v=6'); view = await createScene($('#c'), { calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
  view.set(look()); view.onShake = () => { if (html.dataset.mode !== 'closed') music.chime(); else if (!srok.locked()) reveal(); }; if (html.dataset.mode === 'closed') view.closed(); else if (html.dataset.mode === 'make') setTimeout(() => view.shake(0.45), 500);
  new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#shake').hidden = true; }
