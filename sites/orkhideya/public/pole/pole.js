// «Поле с посланием»: рисуем и пишем цветами, отправляем ссылкой, читаем с высоты.
import { thanks } from '../assets/spasibo.js?v=1';
import { BRUSHES, FLOWERS, SIZES, brushOf, TIMES, LIMIT, HEART, encode, decode, simplify, along, flower, lines, dress, FONTS, TEXT, TSIZE } from './codec.js?v=7';
import { DECOR, GROUPS, PSIZES } from './decor.js?v=2';
import { createLand, TOOLS, RADII } from './land.js?v=1';
import { PLACES, PLACE } from './places.js?v=1';
import * as video from '../assets/video.js?v=1';
import { EXAMPLES } from './examples.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, word: 'Напишите слово', heart: 'Сердце', undo: 'Отменить', clear: 'Очистить поле', fold: 'Скрыть панель', unfold: 'Показать панель', close: 'Закрыть', brushes: 'Цветы', timesL: 'Время суток', br: { field: 'Полевые', pink: 'Розовые', red: 'Красные', white: 'Белые', sun: 'Жёлтые', orchid: 'Орхидеи' }, tm: { dawn: 'Рассвет', day: 'День', night: 'Ночь' },
    placeB: 'Выбрать место', pl: { meadow: 'Летний луг', north: 'Северное сияние', park: 'Старый парк', city: 'Яркий город', mountain: 'Горное озеро' },
    textB: 'Шрифт, размер и место', textS: 'Шрифт', done: 'Готово', fontsL: 'Шрифт', center: 'Вернуть надпись в центр', hintT: 'Коснитесь поля, и текст начнётся там. Надпись можно перетащить.', hintW: 'Коснитесь места, где начать, и напишите слово.', fonts: { plain: 'Простой', round: 'Округлый', lobster: 'Нарядный', brush: 'Кисть', hand: 'Ручной', serif: 'Строгий' },
    tabs: 'Что меняем', angleT: 'Посмотреть сбоку', angleB: 'Посмотреть сверху', groups: { plant: 'Растения', pot: 'Горшки и корзины', toy: 'Игрушки', decor: 'Украшения', magic: 'Волшебство' }, hintD: 'Коснитесь поля, чтобы поставить. Готовый предмет можно перетащить.', hintP: (n) => `Выбрано: ${n}. Перетащите или настройте ниже.`, hintL: 'Ведите по полю или удерживайте на месте.', hintF: (n) => `Выберите цветы: ${n}`, many: 'Предметов уже много. Уберите что-нибудь, чтобы поставить новый.',
    tools: { up: 'Гора', down: 'Яма', smooth: 'Сгладить', water: 'Вода', grass: 'Трава', earth: 'Земля', sand: 'Песок', stone: 'Камень', snow: 'Снег' }, ex: { love: 'Признание вечером', lake: 'Лебединое озеро', provence: 'Лавандовые поля', party: 'День рождения', tale: 'Сказочный сад', garden: 'Сад с беседкой' },
    th: { lilac: 'Сирень', wisteria: 'Глициния', willow: 'Ива', birch: 'Берёзы', topiary: 'Сердце из листвы', gazebo: 'Беседка', swing: 'Качели', bicycle: 'Велосипед', bush: 'Куст', bloom: 'Цветущий куст', ball: 'Деревце', cypress: 'Кипарис', tree: 'Дерево', sakura: 'Сакура', branch: 'Ветка', pampas: 'Пампасная трава', reed: 'Камыш', lilypad: 'Кувшинки', pot: 'Горшок', urn: 'Ваза', basket: 'Корзина', crate: 'Ящик', barrow: 'Тачка', can: 'Лейка', bear: 'Мишка', bunny: 'Зайка', elephant: 'Слоник', duck: 'Уточка', column: 'Колонна', arch: 'Арка', lamp: 'Фонарь', bench: 'Скамейка', fence: 'Забор', fountain: 'Фонтан', stones: 'Камни', bridge: 'Мостик', gift: 'Подарок', balloons: 'Шарики', mill: 'Мельница', candles: 'Свечи', butterflies: 'Бабочки', bird: 'Птички', cupid: 'Купидон', fairy: 'Фея', swan: 'Лебедь', hearts: 'Сердечки', rainbow: 'Радуга', airship: 'Воздушный шар' },
    modes: 'Режим', kinds: 'Вид цветка', shade: (c) => `Оттенок: ${c}`, fl: { rose: 'Роза', tulip: 'Тюльпан', peony: 'Пион', lily: 'Лилия', gerbera: 'Гербера', chrys: 'Хризантема', orchid: 'Орхидея', daisy: 'Ромашка', poppy: 'Мак', corn: 'Василёк', sunflower: 'Подсолнух', lavender: 'Лаванда', hydrangea: 'Гортензия', iris: 'Ирис', anemone: 'Анемон', delphinium: 'Дельфиниум', allium: 'Аллиум', cosmos: 'Космея', narcissus: 'Нарцисс', echinacea: 'Эхинацея' }, sizes: ['Крошечный', 'Маленький', 'Обычный', 'Крупный', 'Огромный'],
    col: { red: 'красный', wine: 'бордовый', hot: 'малиновый', pink: 'розовый', blush: 'нежно-розовый', white: 'белый', cream: 'кремовый', yellow: 'жёлтый', lemon: 'лимонный', orange: 'оранжевый', coral: 'коралловый', lilac: 'сиреневый', violet: 'фиолетовый', blue: 'синий', sky: 'голубой', green: 'зеленоватый', bronze: 'бронзовый', dark: 'почти чёрный' },
    cover: (n) => (n ? `Вам послание в поле. От кого: ${n}` : 'Вам послание в поле'), by: (n) => `От кого: ${n}`, down: 'Спуститься к цветам', upAgain: 'Подняться над полем', own: 'Вырастить поле в ответ', shop: 'Живые цветы', back: 'Вернуться к полю',
    wa: (u) => `Вам послание в поле. Откройте и поднимитесь повыше: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', empty: 'Поле пустое. Напишите слово или нарисуйте что-нибудь.', full: 'Поле заполнено. Можно отменить последнюю линию или очистить.', filming: 'Записываем видео, это займёт несколько секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.', saved: 'Картинка сохранена.', broken: 'Ссылка повреждена, поэтому послание не открылось. Можно вырастить своё поле.', soundOn: 'Выключить звук', soundOff: 'Включить звук' },
  kz: { title: 'Даладағы хат — «Орхидея», Тараз', word: 'Сөз жазыңыз', heart: 'Жүрек', undo: 'Болдырмау', clear: 'Даланы тазалау', fold: 'Панельді жасыру', unfold: 'Панельді көрсету', close: 'Жабу', brushes: 'Гүлдер', timesL: 'Тәулік мезгілі', br: { field: 'Дала гүлдері', pink: 'Қызғылт', red: 'Қызыл', white: 'Ақ', sun: 'Сары', orchid: 'Орхидеялар' }, tm: { dawn: 'Таң', day: 'Күндіз', night: 'Түн' },
    placeB: 'Орын таңдау', pl: { meadow: 'Жазғы дала', north: 'Солтүстік шұғыла', park: 'Ескі саябақ', city: 'Жарық қала', mountain: 'Тау көлі' },
    textB: 'Қаріп, өлшем және орын', textS: 'Қаріп', done: 'Дайын', fontsL: 'Қаріп', center: 'Жазуды ортаға қайтару', hintT: 'Даланы түртіңіз, мәтін сол жерден басталады. Жазуды сүйреуге болады.', hintW: 'Мәтін басталатын жерді түртіп, сөз жазыңыз.', fonts: { plain: 'Қарапайым', round: 'Дөңгелек', lobster: 'Сәнді', brush: 'Қылқалам', hand: 'Қолжазба', serif: 'Салтанатты' },
    tabs: 'Нені өзгертеміз', angleT: 'Бүйірінен қарау', angleB: 'Үстінен қарау', groups: { plant: 'Өсімдіктер', pot: 'Құмыралар мен себеттер', toy: 'Ойыншықтар', decor: 'Әшекейлер', magic: 'Сиқыр' }, hintD: 'Қою үшін даланы түртіңіз. Дайын затты сүйреуге болады.', hintP: (n) => `Таңдалды: ${n}. Сүйреңіз немесе төменде баптаңыз.`, hintL: 'Дала бойымен жүргізіңіз немесе бір жерде ұстап тұрыңыз.', hintF: (n) => `Гүл таңдаңыз: ${n}`, many: 'Зат көбейіп кетті. Жаңасын қою үшін біреуін алып тастаңыз.',
    tools: { up: 'Тау', down: 'Шұңқыр', smooth: 'Тегістеу', water: 'Су', grass: 'Шөп', earth: 'Топырақ', sand: 'Құм', stone: 'Тас', snow: 'Қар' }, ex: { love: 'Кешкі махаббат', lake: 'Аққулы көл', provence: 'Лаванда алқабы', party: 'Туған күн', tale: 'Ертегі бағы', garden: 'Шатырлы бақ' },
    th: { lilac: 'Сирень', wisteria: 'Глициния', willow: 'Тал', birch: 'Қайыңдар', topiary: 'Жапырақ жүрек', gazebo: 'Шатыр', swing: 'Әткеншек', bicycle: 'Велосипед', bush: 'Бұта', bloom: 'Гүлді бұта', ball: 'Кіші ағаш', cypress: 'Кипарис', tree: 'Ағаш', sakura: 'Сакура', branch: 'Бұтақ', pampas: 'Пампас шөбі', reed: 'Қамыс', lilypad: 'Тұңғиық', pot: 'Құмыра', urn: 'Ваза', basket: 'Себет', crate: 'Жәшік', barrow: 'Арба', can: 'Су құйғыш', bear: 'Аю', bunny: 'Қоян', elephant: 'Піл', duck: 'Үйрек', column: 'Баған', arch: 'Арка', lamp: 'Шам', bench: 'Орындық', fence: 'Қоршау', fountain: 'Субұрқақ', stones: 'Тастар', bridge: 'Көпір', gift: 'Сыйлық', balloons: 'Шарлар', mill: 'Диірмен', candles: 'Балауыздар', butterflies: 'Көбелектер', bird: 'Құстар', cupid: 'Купидон', fairy: 'Пері', swan: 'Аққу', hearts: 'Жүрекшелер', rainbow: 'Кемпірқосақ', airship: 'Әуе шары' },
    modes: 'Режим', kinds: 'Гүл түрі', shade: (c) => `Реңі: ${c}`, fl: { rose: 'Раушан', tulip: 'Қызғалдақ', peony: 'Пион', lily: 'Лалагүл', gerbera: 'Гербера', chrys: 'Хризантема', orchid: 'Орхидея', daisy: 'Түймедақ', poppy: 'Көкнәр', corn: 'Гүлкекіре', sunflower: 'Күнбағыс', lavender: 'Лаванда', hydrangea: 'Гортензия', iris: 'Құртқашаш', anemone: 'Анемон', delphinium: 'Дельфиниум', allium: 'Аллиум', cosmos: 'Космея', narcissus: 'Нарцисс', echinacea: 'Эхинацея' }, sizes: ['Өте кішкентай', 'Кішкентай', 'Қалыпты', 'Үлкен', 'Өте үлкен'],
    col: { red: 'қызыл', wine: 'қою қызыл', hot: 'таңқурай түсті', pink: 'қызғылт', blush: 'ақшыл қызғылт', white: 'ақ', cream: 'кілегей түсті', yellow: 'сары', lemon: 'лимон түсті', orange: 'қызғылт сары', coral: 'маржан түсті', lilac: 'ақшыл күлгін', violet: 'күлгін', blue: 'көк', sky: 'көгілдір', green: 'жасылдау', bronze: 'қола түсті', dark: 'қара дерлік' },
    cover: (n) => (n ? `Сізге далада хат бар. Кімнен: ${n}` : 'Сізге далада хат бар'), by: (n) => `Кімнен: ${n}`, down: 'Гүлдерге түсу', upAgain: 'Даланың үстіне көтерілу', own: 'Жауап ретінде дала өсіру', shop: 'Тірі гүлдер', back: 'Далаға оралу',
    wa: (u) => `Сізге далада хат бар. Ашып, жоғары көтеріліңіз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', empty: 'Дала бос. Сөз жазыңыз немесе бірдеңе салыңыз.', full: 'Дала толды. Соңғы сызықты болдырмауға немесе тазалауға болады.', filming: 'Бейне жазылып жатыр, бірнеше секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.', saved: 'Сурет сақталды.', broken: 'Сілтеме бүлінген, сондықтан хат ашылмады. Өз далаңызды өсіре аласыз.', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу' },
};
const KZ = { qr: 'Гүлдестеге карточка', film: 'Сториске бейне', nogl: 'Бұл браузер 3D көрсетпейді, сондықтан дала ашылмады. Басқа браузерді қолданып көріңіз.', title: 'Даладағы хат', lead: 'Шөптің үстіне сурет салыңыз немесе сөз жазыңыз. Сол жерде гүлдер өседі.', wordL: 'Даладағы сөз', simple: 'Қарапайым', pro: 'Кеңейтілген', tabT: 'Мәтін', placeT: 'Гүлдер қайда өседі', placeS: 'Жарық, жер және әшекейлер орынға сай өзгереді. Хатыңыз сақталады.', examples: 'Үлгілер', tabF: 'Гүлдер', tabD: 'Безендіру', tabL: 'Жер бедері', turn: 'Бұру', refill: 'Гүлін ауыстыру', remove: 'Алып тастау', brushS: 'Қылқалам өлшемі', spin: 'Даланы бұруға болады: оны сүйреңіз.', exS: 'Даланы таңдаңыз, ол толығымен өседі, әрі оны өзіңіздікіндей өзгертуге болады. Бұрынғы даланы «Болдырмау» батырмасы қайтарады.', size: 'Өлшемі', next: 'Жіберу', up: 'Даланың үстіне көтерілу', sendT: 'Даланы жіберу', sendS: 'Алушы шөптің арасында тұрады, ал жоғары көтерілгенде хатыңызды оқиды.', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', fine: 'Хат тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны оқи алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const SHOP = 'https://orkhideya.loveslife.biz/';

const $ = (s) => document.querySelector(s), html = document.documentElement, canvas = $('#c');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru';
const T = () => UI[lang], ICON = { heart: 'M12 20S4 15 4 9.2C4 6.3 6.2 4.5 8.4 4.5c1.7 0 3 1 3.6 2.3.6-1.3 1.9-2.3 3.6-2.3 2.2 0 4.4 1.8 4.4 4.7C20 15 12 20 12 20z', undo: 'M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5 5 0 0 1 0 10h-3', clear: 'M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5', x: 'M6 6l12 12M18 6 6 18' };
for (const [id, d] of [['heart', ICON.heart], ['undo', ICON.undo], ['clear', ICON.clear], ['dlg-x', ICON.x], ['ex-x', ICON.x], ['pl-x', ICON.x], ['center', 'M12 2v5m0 10v5M2 12h5m10 0h5M14.6 12a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0']]) $('#' + id).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
$('#angle').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg>';
$('#sound').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';

const st = { word: '', from: store.get('imya-from') || '', brush: 'field', time: 'dawn', strokes: [], props: [], land: [], text: { ...TEXT }, place: 'meadow', ...(given || {}) };
// ссылка с главной открывает сразу нужное место
if (!given && PLACE.includes(query.get('place'))) { st.place = query.get('place'); st.time = PLACES[st.place].time; } st.wordBrush = st.brush;
// что трогали последним: новая кисть перекрашивает слово, только пока занимаемся словом
let last = 'word', easy = BRUSHES[st.brush] ? st.brush : 'field', pro = store.get('pole-pro') === '1', pick = { kind: 'rose', size: 2, shade: {} };
let view = null, base = given ? 'letter' : 'make', wordBeds = [], strokeBeds = st.strokes.map((s, i) => along(s.points, s.brush, i + 1)), history = [];
let tab = 'flowers', group = 'plant', thing = { kind: 'bush', size: 2, rot: 0 }, tool = { kind: 'up', size: 2 }, chosen = null, looked = false;
const land = createLand().replay(st.land), old = () => (view?.now || 0) - 9;

/* ---------- звук: ветер и ноты ---------- */
let ac = null, bus = null, out = null, sound = store.get('imya-sound') !== '0', lastNote = 0;
function wake() {
  if (!sound || ac) { ac?.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.connect(ac.destination); bus = ac.createGain(); bus.gain.value = 0.2; const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = 0.33; fb.gain.value = 0.42; bus.connect(out); bus.connect(d); d.connect(fb); fb.connect(d); fb.connect(out);
  const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), a = n.getChannelData(0); let q = 0; for (let i = 0; i < a.length; i++) { q = q * 0.985 + (Math.random() * 2 - 1) * 0.015; a[i] = q; } const f = Math.floor(ac.sampleRate * 0.4); for (let i = 0; i < f; i++) { const t = i / f; a[i] = a[i] * t + a[a.length - f + i] * (1 - t); }
  const s = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(); s.buffer = n; s.loop = true; s.loopEnd = 3.6; lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.value = 0.28; lfo.frequency.value = 0.13; lg.gain.value = 0.14; lfo.connect(lg).connect(g.gain); s.connect(lp).connect(g).connect(out); s.start(); lfo.start();
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function ring(x) { if (!sound || !ac) return; const t = ac.currentTime; if (t - lastNote < 0.075) return; lastNote = t; const f = 330 * 2 ** (SCALE[Math.max(0, Math.min(10, Math.round((x + 6) / 1.2)))] / 12); for (const [m, v, l] of [[1, 0.5, 1.6], [3, 0.08, 0.5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + l); o.connect(g).connect(bus); o.start(t); o.stop(t + l + 0.05); } }
const soundUi = () => { const b = $('#sound'); b.setAttribute('aria-pressed', String(sound)); b.title = sound ? T().soundOn : T().soundOff; b.setAttribute('aria-label', b.title); };
$('#sound').onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); if (sound) wake(); else ac?.suspend?.(); soundUi(); };

/* ---------- слово → цветы ---------- */
let box = null; // надпись в метрах: ширина, высота и высота строки
const toField = (lx, lz, t = st.text) => { const c = Math.cos((t.rot * Math.PI) / 180), q = Math.sin((t.rot * Math.PI) / 180); return [t.x + lx * c + lz * q, t.z + lz * c - lx * q]; };
const corners = () => { if (!box) return null; const x = st.text.left ? 0 : -box.w / 2, z = st.text.left ? -box.lh / 2 : -box.h / 2, e = 0.25; const g = (box.h / 2) * box.flare * (box.w / 2); return [[x - e - g, z - e], [x + box.w + e + g, z - e], [x + box.w + e - g, z + box.h + e], [x - e + g, z + box.h + e]].map((p) => toField(...p)); };
async function plantWord() {
  const { deep, flare } = PLACES[st.place];
  const t = { ...st.text }, F = FONTS[t.font], { size, scale, room } = brushOf(st.wordBrush), own = Math.max(0.72, Math.min(1.18, size));
  const ls = lines(st.word); if (!ls.length) { box = null; return []; } await document.fonts.load(F.css, st.word).catch(() => {});
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), GAP = F.gap; g.font = F.css; // буквы вразрядку: цветы шире линий, и вплотную они слипаются
  const chars = (l) => (globalThis.Intl?.Segmenter ? [...new Intl.Segmenter().segment(l)].map((x) => x.segment) : [...l]), width = (l) => chars(l).reduce((a, x) => a + g.measureText(x).width + GAP, -GAP), wide = Math.max(...ls.map(width)), LH = F.lh; c.width = Math.ceil(wide) + F.pad * 2; c.height = LH * ls.length + 30; g.font = F.css; g.textBaseline = 'middle'; g.lineWidth = F.fat; g.lineJoin = 'round';
  ls.forEach((l, i) => { let x = t.left ? F.pad : (c.width - width(l)) / 2; for (const q of chars(l)) { g.fillText(q, x, LH * (i + 0.5) + 15); if (F.fat) g.strokeText(q, x, LH * (i + 0.5) + 15); x += g.measureText(q).width + GAP; } });
  const a = g.getImageData(0, 0, c.width, c.height).data, m = t.size / 100, k = Math.min(Math.min(9.6 / wide, 3.6 / 100, 7.4 / (LH * ls.length)) * m, 23 / wide); // метров в пикселе
  const ox = t.left ? F.pad : c.width / 2, oy = t.left ? LH / 2 + 15 : c.height / 2;
  let d = Math.max(0.12 * Math.min(1, Math.max(0.6, m)), Math.min(0.25 * Math.max(1, m), k * 100 * 0.07)) * own * (F.fine || 1), out;
  do { out = []; const px = d / k; let i = 0; for (let r = 0, y = px / 2; y < c.height; y += px * (flare ? 0.64 : 0.87), r++) for (let x = (r % 2) * px * 0.5; x < c.width; x += px, i++) { const j = Math.sin(i * 91.7) * px * 0.16, X = Math.round(x + j), Y = Math.round(y - j * 0.7); if (X >= 0 && Y >= 0 && X < c.width && Y < c.height && a[(Y * c.width + X) * 4 + 3] > 120) { const l0 = (X - ox) * k, lz = (Y - oy) * k * deep, mid = t.left ? (wide * k) / 2 : 0, lx = mid + (l0 - mid) * (1 - (lz - (t.left ? ((ls.length - 1) * LH * k * deep) / 2 : 0)) * flare), [fx, fz] = toField(lx, lz, t); out.push({ ...flower(st.wordBrush, 99, i, fx, fz, (d * 1.16 * scale) / room), along: lx }); } } d *= 1.12; } while (out.length > (F.fine ? 1050 : 900));
  box = { w: wide * k, h: LH * ls.length * k * deep, lh: LH * k * deep, flare }; return out.sort((p, q) => p.along - q.along);
}
const all = () => [...wordBeds, ...strokeBeds.flat(), ...st.props.flatMap((o) => (o.bed ||= dress(o, o.born ?? old())))], rich = () => !!(st.props.length || st.land.length);
const redress = (o) => { o.bed = dress(o, old()); };
/** Что должно попасть в кадр. При составлении рамка постоянная, чтобы поле не прыгало под пальцем. */
function bounds(make) {
  const f = all(), solid = st.props, tall = innerWidth < innerHeight, b = make || !(f.length || solid.length) ? (big() ? { x0: tall ? -4.4 : -5.4, x1: tall ? 4.4 : 5.4, z0: -2.4, z1: 2.4 } : tall ? { x0: -4.6, x1: 4.6, z0: -4.4, z1: 4.4 } : { x0: -6, x1: 6, z0: -3.4, z1: 3.4 }) : { x0: 99, x1: -99, z0: 99, z1: -99 };
  for (const q of make ? wordBeds : f) { b.x0 = Math.min(b.x0, q.x - 0.4); b.x1 = Math.max(b.x1, q.x + 0.4); b.z0 = Math.min(b.z0, q.z - 0.5); b.z1 = Math.max(b.z1, q.z + 0.4); }
  b.y1 = 0.7; for (const o of solid) { const r = (DECOR[o.kind].r + (DECOR[o.kind].span || 0) * 0.5) * PSIZES[o.size]; b.x0 = Math.min(b.x0, o.x - r); b.x1 = Math.max(b.x1, o.x + r); b.z0 = Math.min(b.z0, o.z - r); b.z1 = Math.max(b.z1, o.z + r); b.y1 = Math.max(b.y1, Math.min(2.4, view?.topOf(o) || 0)); }
  const pad = Math.max(0, 5 - (b.x1 - b.x0)) / 2; b.x0 -= pad; b.x1 += pad;
  // с декором кадр подбирается по самим предметам, а не по углам рамки: так поле ближе
  if (solid.length > 5) b.pts = [...f.map((q) => [q.x, 0.4, q.z]), ...solid.flatMap((o) => { const q = (DECOR[o.kind].span || DECOR[o.kind].r) * PSIZES[o.size] * 1.1, y = view?.topOf(o) || 1; return [[o.x - q, 0, o.z], [o.x + q, 0, o.z], [o.x - q * 0.6, y, o.z], [o.x + q * 0.6, y, o.z]]; })];
  return b;
}
function show() { view?.setProps(st.props); view?.setFlowers(all()); html.classList.toggle('rich', rich()); const n = !!(st.word.trim() || st.strokes.length || rich()); $('#undo').disabled = !history.length; $('#clear').disabled = !n; $('#intro').classList.toggle('gone', n || !!pen); }
let turn = 0;
/** Сажает слово заново. stagger — за сколько секунд прорастает, 0 — сразу стоит. */
async function setWord(stagger = 0.9) { const me = ++turn, next = await plantWord(); if (me !== turn) return; const t = view?.now || 0; wordBeds = next.map((f, i) => ({ ...f, born: t + (calm || !stagger ? -9 : (i / next.length) * stagger) })); keepIn(); textUi(); if (html.dataset.mode === 'make' && !pen) view?.setBox(bounds(true)); show(); return true; }

/* ---------- рисование ---------- */
const points = () => st.strokes.reduce((a, s) => a + s.points.length, 0), say = (t, b = '#status') => { $(b).textContent = t; if (t && b === '#status') fold(false); };
/** Панель уезжает вниз, остаётся язычок со стрелкой. Кадр не меняется, поэтому поле не прыгает. */
function fold(on) { if (!on && full) { full = false; frameNow(); } const b = $('#fold'); $('#tools').classList.toggle('folded', on); b.setAttribute('aria-expanded', String(!on)); b.title = on ? T().unfold : T().fold; b.setAttribute('aria-label', b.title); }
$('#fold').onclick = () => fold(!$('#tools').classList.contains('folded'));
let pen = null, full = false;
const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function addPoint(e) {
  const p = view.pick(...local(e)); if (!p || Math.abs(p[0]) > 12 || Math.abs(p[1]) > 12) return; const q = p.map((v) => Math.round(v * 10) / 10), l = pen.points.at(-1); if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) < 0.14) return;
  if (all().length >= LIMIT.flowers || points() + pen.points.length >= LIMIT.points) { say(T().full); return; }
  pen.points.push(q); const bed = strokeBeds[pen.i], next = along(pen.points, st.brush, pen.i + 1), t = view.now; for (let i = bed.length; i < next.length; i++) { bed.push({ ...next[i], born: calm ? t - 9 : t }); ring(next[i].x); } show();
}
/* ---------- рельеф ---------- */
const dabs = () => st.land.reduce((a, q) => a + q.points.length, 0), SHAPE = ['up', 'down', 'smooth', 'water']; let landWait = 0;
function landShow() { if (landWait) return; landWait = requestAnimationFrame(() => { landWait = 0; land.settle(); view?.setLand(land); if (st.props.length) view?.setFlowers(all()); }); }
function relief() { land.replay(st.land); view?.setLand(land); }
function addDab(p, still) { if (!p || Math.max(Math.abs(p[0]), Math.abs(p[1])) > 12.4) return; const q = p.map((v) => Math.round(v * 10) / 10), l = pen.points.at(-1); if (l && !still && Math.hypot(q[0] - l[0], q[1] - l[1]) < RADII[tool.size] * 0.3) return; if (dabs() + pen.points.length >= LIMIT.dabs) { say(T().full); return; } pen.points.push(q); land.dab(tool.kind, tool.size, ...q); landShow(); }

/* ---------- место, шрифт и размер надписи ---------- */
const hasWord = () => !!st.word.trim();
function slide(x, z) { const dx = x - st.text.x, dz = z - st.text.z; st.text.x = x; st.text.z = z; wordBeds = wordBeds.map((f) => ({ ...f, x: f.x + dx, z: f.z + dz })); }
/** Надпись не выходит за край поля: если не помещается, отодвигаем её внутрь. */
function keepIn() { const c = corners(); if (!c || !wordBeds.length) return; const off = [0, 1].map((k) => { const v = c.map((p) => p[k]), a = Math.min(...v), b = Math.max(...v); return b - a > 24.4 ? -(a + b) / 2 : a < -12.2 ? -12.2 - a : b > 12.2 ? 12.2 - b : 0; }); if (Math.abs(off[0]) + Math.abs(off[1]) < 0.05) return; const n = off.map((v, k) => Math.max(-12.4, Math.min(12.4, Math.round((st.text[k ? 'z' : 'x'] + v) * 10) / 10))); slide(...n); }
function textUi() { if (tab !== 'text' || html.dataset.mode !== 'make') return; if (hasWord() && box) view?.setFrameOn(corners()); else if (st.text.left) view?.setRing(st.text.x, st.text.z, 0.35); else view?.setRing(0, 0, 0); }
const textBack = () => { const t = { ...st.text }; return () => { st.text = t; setWord(0); }; };
function onWord(p) { if (!box || !hasWord()) return false; const t = st.text, c = Math.cos((t.rot * Math.PI) / 180), q = Math.sin((t.rot * Math.PI) / 180), dx = p[0] - t.x, dz = p[1] - t.z, lx = dx * c - dz * q + (t.left ? 0 : box.w / 2), lz = dz * c + dx * q + (t.left ? box.lh / 2 : box.h / 2); return lx > -0.4 && lz > -0.4 && lx < box.w + 0.4 && lz < box.h + 0.4; }
let textHeld = false; const textHold = () => { if (!textHeld) { textHeld = true; history.push(textBack()); } };
/** Поворот идёт вокруг середины надписи, чтобы она не уезжала из-под глаз; размер и шрифт меняются от точки начала. */
let pivot = null; const middle = () => (st.text.left && box ? toField(box.w / 2, (box.h - box.lh) / 2) : [st.text.x, st.text.z]);
async function reshape(change, spin) { textHold(); if (spin) pivot ||= middle(); const a = spin && pivot; change(); if (!(await setWord(0)) || !a) return; const b = middle(), d = [a[0] - b[0], a[1] - b[1]]; if (Math.hypot(...d) > 0.08) { slide(...d.map((v, k) => Math.round((st.text[k ? 'z' : 'x'] + v) * 10) / 10)); keepIn(); textUi(); show(); } }
$('#tsize').addEventListener('input', (e) => { const v = +e.target.value; e.target.setAttribute('aria-valuetext', v + '%'); reshape(() => { st.text.size = v; }); });
$('#trot').addEventListener('input', (e) => { const v = +e.target.value; e.target.setAttribute('aria-valuetext', v + '°'); reshape(() => { st.text.rot = (360 - v) % 360; }, true); });
for (const id of ['#tsize', '#trot']) $(id).addEventListener('change', () => { textHeld = false; pivot = null; });
$('#center').onclick = () => { history.push(textBack()); Object.assign(st.text, { x: 0, z: 0, rot: 0, left: false }); setWord(0.5); drawTools(); };
$('#textb').onclick = () => { const on = tab !== 'text'; setTab(on ? 'text' : 'flowers'); if (on && !hasWord()) $('#word').focus(); };
function drawText(press) {
  $('#tools').dataset.tab = pro || tab === 'text' ? tab : 'flowers'; const on = tab === 'text', b = $('#textb'); b.textContent = on ? T().done : innerHeight <= 480 ? T().textS : T().textB; b.setAttribute('aria-expanded', String(on)); b.hidden = !on && !hasWord(); $('#text-hint').textContent = hasWord() ? T().hintT : T().hintW;
  const list = $('#fonts'), at = list.scrollLeft; list.setAttribute('aria-label', T().fontsL); if (on) list.replaceChildren(...Object.keys(FONTS).map((k) => { const x = press(el('button', { type: 'button', textContent: T().fonts[k], onclick: () => { if (st.text.font === k) return; reshape(() => { st.text.font = k; }); textHeld = false; drawTools(); } }), st.text.font === k, `f-${k}`); x.style.fontFamily = FONTS[k].css.split('px ')[1]; return x; })); list.scrollLeft = at;
  $('#tsize').value = st.text.size; $('#trot').value = st.text.rot > 180 ? 360 - st.text.rot : -st.text.rot; $('#center').title = T().center; $('#center').setAttribute('aria-label', T().center); $('#center').disabled = !st.text.x && !st.text.z && !st.text.rot && !st.text.left;
}

/* ---------- предметы ---------- */
const kept = (o) => { const { x, z, rot, size, brush } = o; return () => { Object.assign(o, { x, z, rot, size, brush }); redress(o); }; };
function choose(o) { chosen = o; if (o) { thing.size = o.size; thing.rot = o.rot; } ringUi(); drawTools(); }
function ringUi() { if (chosen) view?.setRing(chosen.x, chosen.z, DECOR[chosen.kind].r * PSIZES[chosen.size] * 1.25 + 0.08); else view?.setRing(0, 0, 0); }
function putThing([x, z]) { const slots = DECOR[thing.kind].slots?.length || 0; if (st.props.length >= LIMIT.props || all().length + slots > 1850) { say(T().many); return null; } const t = view.now, o = { kind: thing.kind, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, size: thing.size, rot: thing.rot, born: calm ? t - 9 : t }; o.bed = dress(o, calm ? t - 9 : t + 0.35); st.props.push(o); history.push(() => { st.props = st.props.filter((q) => q !== o); }); ring(x); show(); choose(o); return o; }
function change(fn) { if (!chosen) return; fn(chosen); redress(chosen); show(); ringUi(); }
$('#remove').onclick = () => { if (!chosen) return; const o = chosen, i = st.props.indexOf(o); st.props = st.props.filter((q) => q !== o); history.push(() => { st.props.splice(i, 0, o); o.born = old(); redress(o); }); choose(null); show(); };
$('#refill').onclick = () => { setTab('flowers', chosen); };
let held = null; const hold = () => { if (chosen && held !== chosen) { held = chosen; history.push(kept(chosen)); } }; // одна запись в отмену на одно движение ползунка
for (const id of ['#psize', '#prot']) $(id).addEventListener('change', () => { held = null; });
$('#psize').addEventListener('input', (e) => { thing.size = +e.target.value; hold(); change((o) => { o.size = thing.size; }); });
$('#prot').addEventListener('input', (e) => { thing.rot = (+e.target.value / 180) * Math.PI; hold(); change((o) => { o.rot = thing.rot; }); });

/* ---------- палец, мышь и камера ---------- */
const fingers = new Map(); let orbit = null;
const turnBy = (dx, dy) => { const c = view.camera; view.look({ yaw: c.yaw - dx * 0.006, pitch: c.pitch + dy * 0.005 }, true); looked = true; };
function panBy(from, to) { const a = view.pick(...from), b = view.pick(...to); if (!a || !b) return; const c = view.camera, k = Math.min(1, 3 / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1)); view.look({ x: c.x + (a[0] - b[0]) * k, z: c.z + (a[1] - b[1]) * k }, true); looked = true; }
function abort() { if (!pen) return; clearInterval(pen.timer); $('#tools').classList.remove('drawing'); if (pen.job === 'flowers') strokeBeds.length = pen.i; else if (pen.job === 'land') relief(); else if (pen.back) { pen.back(); if (pen.fresh) { history.pop(); chosen = null; } } pen = null; show(); ringUi(); }
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (!view || !['make', 'read'].includes(html.dataset.mode)) return; e.preventDefault(); view.look({ zoom: view.camera.zoom * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022) }); looked = true; }, { passive: false });
canvas.addEventListener('pointerdown', (e) => {
  if (!view) return; const at = local(e), making = html.dataset.mode === 'make'; fingers.set(e.pointerId, at); canvas.setPointerCapture(e.pointerId); wake(); if (!e.button) view.wind(...at);
  if (fingers.size > 1 && (making || html.dataset.mode === 'read')) { abort(); orbit = { job: 'pinch' }; return; }
  if (e.button || html.dataset.mode === 'read') { if (making || html.dataset.mode === 'read') orbit = { job: e.button === 1 ? 'pan' : 'turn', id: e.pointerId, at }; return; }
  if (!making || pen || orbit) return; $('#word').blur(); say(''); const job = pro || tab === 'text' ? tab : 'flowers', base0 = { id: e.pointerId, points: [], job };
  if (job === 'decor') { const hit = view.pickProp(...at), p = view.pick(...at); if (hit) { pen = { ...base0, o: hit, back: kept(hit), grab: p ? [hit.x - p[0], hit.z - p[1]] : [0, 0] }; choose(hit); } else if (p && Math.max(Math.abs(p[0]), Math.abs(p[1])) < 12) { const o = putThing(p); if (o) pen = { ...base0, o, fresh: true, back: () => { st.props = st.props.filter((q) => q !== o); }, grab: [0, 0] }; } return; }
  if (job === 'text') { const p = view.pick(...at); if (!p) return; const back = textBack(), hit = onWord(p); pen = { ...base0, back, grab: hit ? [st.text.x - p[0], st.text.z - p[1]] : [0, 0], from: at, fresh: !hit }; $('#tools').classList.add('drawing'); if (!hit) { const [x, z] = p.map((v) => Math.round(Math.max(-12, Math.min(12, v)) * 10) / 10); history.push(back); Object.assign(st.text, { x, z, left: true }); ring(x); setWord(0.5); } return; }
  chosen = null; $('#tools').classList.add('drawing');
  if (job === 'land') { pen = base0; addDab(view.pick(...at)); pen.now = at; if (SHAPE.includes(tool.kind)) pen.timer = setInterval(() => { if (pen) addDab(view.pick(...pen.now), true); }, 120); return; }
  ringUi(); pen = { ...base0, i: st.strokes.length }; strokeBeds[pen.i] = []; addPoint(e);
});
canvas.addEventListener('pointermove', (e) => {
  if (!view) return; const at = local(e), was = fingers.get(e.pointerId);
  if (orbit?.job === 'pinch' && was) { const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]; if (other) { const d0 = [was[0] - other[0], was[1] - other[1]], d1 = [at[0] - other[0], at[1] - other[1]], l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1; let a = Math.atan2(d1[1], d1[0]) - Math.atan2(d0[1], d0[0]); a = Math.atan2(Math.sin(a), Math.cos(a)); const c = view.camera; view.look({ zoom: c.zoom * (l0 / l1), yaw: c.yaw + a }, true); panBy([(was[0] + other[0]) / 2, (was[1] + other[1]) / 2], [(at[0] + other[0]) / 2, (at[1] + other[1]) / 2]); } fingers.set(e.pointerId, at); return; }
  if (was) fingers.set(e.pointerId, at); if (orbit?.id === e.pointerId) { if (orbit.job === 'pan' || e.shiftKey) panBy(orbit.at, at); else turnBy(at[0] - orbit.at[0], at[1] - orbit.at[1]); orbit.at = at; return; }
  view.wind(...at); if (html.dataset.mode === 'make' && pro && tab === 'land') { const p = view.pick(...at); if (p) view.setRing(p[0], p[1], RADII[tool.size]); }
  if (pen?.id !== e.pointerId) return; if (pen.job === 'land') { pen.now = at; addDab(view.pick(...at)); return; }
  if (pen.job === 'text') { const p = view.pick(...at); if (!p || (!pen.moved && Math.hypot(at[0] - pen.from[0], at[1] - pen.from[1]) < 8)) return; pen.moved = true; const n = p.map((v, k) => Math.round(Math.max(-12.4, Math.min(12.4, v + pen.grab[k])) * 10) / 10); if (n[0] === st.text.x && n[1] === st.text.z) return; slide(...n); textUi(); show(); return; }
  if (pen.job === 'decor') { const p = view.pick(...at); if (!p) return; const x = Math.round(Math.max(-12, Math.min(12, p[0] + pen.grab[0])) * 10) / 10, z = Math.round(Math.max(-12, Math.min(12, p[1] + pen.grab[1])) * 10) / 10; if (x !== pen.o.x || z !== pen.o.z) { if (!pen.moved && Math.hypot(x - pen.o.x, z - pen.o.z) < 0.15) return; pen.moved = true; pen.o.x = x; pen.o.z = z; redress(pen.o); show(); ringUi(); } return; }
  for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) addPoint(x);
});
const lift = (e) => {
  fingers.delete(e.pointerId); if (orbit && (orbit.id === e.pointerId || (orbit.job === 'pinch' && !fingers.size))) { orbit = null; return; } if (pen?.id !== e.pointerId) return; clearInterval(pen.timer); $('#tools').classList.remove('drawing');
  if (pen.job === 'land') { if (pen.points.length) { st.land.push({ tool: tool.kind, size: tool.size, points: pen.points }); history.push(() => { st.land.pop(); relief(); }); } }
  else if (pen.job === 'text') { if (pen.moved) { keepIn(); textUi(); if (!pen.fresh) history.push(pen.back); } pen = null; show(); drawTools(); if (!hasWord()) $('#word').focus(); return; }
  else if (pen.job === 'decor') { if (pen.moved && !pen.fresh) history.push(pen.back); }
  else if (pen.points.length) { st.strokes.push({ brush: st.brush, points: simplify(pen.points) }); last = 'stroke'; history.push(unstroke); } else strokeBeds.length = pen.i; pen = null; show();
};
const unstroke = () => { st.strokes.pop(); strokeBeds.pop(); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { if (tab === 'land' && !pen) view?.setRing(0, 0, 0); });
/** Обычный наклон камеры: на лугу почти сверху, в больших местах ниже, чтобы было видно даль. */
const top = () => PLACES[st.place].pitch; const SIDE = 0.62, big = () => st.place !== 'meadow', home = (pitch, now) => { looked = false; view?.look({ yaw: 0, pitch, zoom: 1, x: 0, z: 0 }, now); }, angleUi = () => { const b = $('#angle'); b.title = (view?.camera.pitch ?? top()) > 0.95 ? T().angleT : T().angleB; b.setAttribute('aria-label', b.title); };
$('#angle').onclick = () => { if (!view) return; home(view.camera.pitch > 0.95 ? (big() ? top() : SIDE) : 1.2); angleUi(); };
addEventListener('keydown', (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && chosen && html.dataset.mode === 'make' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { e.preventDefault(); $('#remove').click(); } });

$('#heart').onclick = () => {
  wake(); say(''); if (points() + 41 > LIMIT.points) { say(T().full); return; }
  // сердце вокруг пустого места: под словом или по центру
  const low = wordBeds.length ? Math.min(10, Math.max(...wordBeds.map((f) => f.z)) + (big() ? 3 : 1.9)) : 0, mid = wordBeds.length ? (Math.min(...wordBeds.map((f) => f.x)) + Math.max(...wordBeds.map((f) => f.x))) / 2 : 0, k = wordBeds.length ? 1.15 : 2.6, n = st.strokes.filter((s) => s.heart).length, dx = [0, -2.9, 2.9][n % 3], raw = HEART.map(([x, z]) => [Math.round((x * k + (wordBeds.length ? dx + mid : dx * 1.2)) * 10) / 10, Math.round((z * k * (big() ? 1.75 : 1) + low) * 10) / 10]), i = st.strokes.length, t = view?.now || 0;
  st.strokes.push({ brush: st.brush, points: simplify(raw), heart: true }); last = 'stroke'; const bed = along(st.strokes[i].points, st.brush, i + 1); strokeBeds[i] = bed.map((f, j) => ({ ...f, born: t + (calm ? -9 : j * 0.025) })); if (!calm) bed.forEach((f, j) => j % 4 === 0 && setTimeout(() => ring(f.x), j * 25)); history.push(unstroke); show(); fitMake();
};
function fitMake(now) { if (html.dataset.mode !== 'make') return; const b = bounds(true); for (const q of strokeBeds.flat()) b.z1 = Math.max(b.z1, Math.min(9, q.z + 0.4)); view?.setBox(b, now); }
/** Всё поле целиком — чтобы вернуть его после «Очистить» и после примера. */
let placed = 'meadow'; function usePlace() { placed = st.place; view?.setPlace(st.place); $('#place-name').textContent = T().pl[st.place]; $('#place').title = T().placeB; html.dataset.place = st.place; }
function toPlace(k) { $('#pl-dlg').close(); if (k === st.place) return; history.push(memo()); st.place = k; st.time = PLACES[k].time; full = false; const v = document.createElement('i'); v.className = 'veil'; $('#app').append(v); setTimeout(() => { view?.setTime(st.time); usePlace(); home(top(), true); setWord(0); angleUi(); drawTools(); show(); fitMake(true); frameNow(); requestAnimationFrame(() => { v.classList.add('off'); setTimeout(() => v.remove(), 700); }); }, calm ? 0 : 260); }
$('#place').onclick = () => { $('#places').replaceChildren(...PLACE.map((k) => { const b = el('button', { type: 'button', onclick: () => toPlace(k) }, el('img', { src: `img/pl-${k}.webp?v=2`, alt: '', width: 720, height: 480 }), T().pl[k]); if (k === st.place) b.setAttribute('aria-current', 'true'); return b; })); $('#pl-dlg').showModal(); };
function memo() { const { word, wordBrush, time, place } = st, text = { ...st.text }, bx = box, strokes = [...st.strokes], props = [...st.props], reliefs = [...st.land], wb = wordBeds, sb = [...strokeBeds], l = last; return () => { turn++; Object.assign(st, { word, wordBrush, time, place, strokes, props, land: reliefs, text }); box = bx; wordBeds = wb; strokeBeds = sb; last = l; $('#word').value = word; view?.setTime(time); if (placed !== place) { usePlace(); home(top()); } relief(); grown(); drawTools(); }; }
$('#undo').onclick = () => { if (!history.length || pen) return; const o = chosen; history.pop()(); if (o && !st.props.includes(o)) chosen = null; say(''); show(); ringUi(); textUi(); drawTools(); fitMake(); };
const wipe = () => { st.word = $('#word').value = ''; st.strokes = []; st.props = []; st.land = []; st.text = { ...TEXT }; box = null; strokeBeds = []; wordBeds = []; turn++; chosen = null; relief(); };
$('#clear').onclick = () => { const m = memo(); wipe(); history.push(m); say(''); show(); ringUi(); textUi(); drawTools(); fitMake(); };

/* ---------- примеры ---------- */
async function plantExample(k) {
  const x = EXAMPLES[k], m = memo(); $('#ex-dlg').close(); if (tab === 'text') tab = 'flowers'; view?.setRing(0, 0, 0); wake(); wipe(); history.push(m); Object.assign(st, { place: 'meadow', word: x.word, wordBrush: x.brush, time: x.time, strokes: x.strokes.map((q) => ({ brush: q.brush, points: q.points.map((p) => [...p]) })), land: x.land.map((q) => ({ ...q })), props: x.props.map((o) => ({ ...o })) }); $('#word').value = x.word; last = 'stroke';
  usePlace(); relief(); view?.setTime(x.time); const t = view?.now || 0, me = ++turn; st.props.forEach((o, i) => { o.born = calm ? t - 9 : t + 0.3 + i * 0.07; o.bed = dress(o, calm ? t - 9 : o.born + 0.5); }); strokeBeds = st.strokes.map((q, i) => along(q.points, q.brush, i + 1).map((f, j, a) => ({ ...f, born: calm ? t - 9 : t + 0.8 + i * 0.12 + (j / a.length) * 1.4 }))); drawTools(); show();
  const w = await plantWord(); if (me !== turn) return; const t2 = view?.now || 0; wordBeds = w.map((f, i) => ({ ...f, born: calm ? t2 - 9 : t2 + 1 + (i / w.length) * 1.6 })); show(); fold(true); full = true; frameNow(); home(readPitch()); angleUi(); fitMake(); if (!calm) for (let i = 0; i < 20; i++) setTimeout(() => ring(-6 + i * 0.6), 300 + i * 130);
}
$('#examples').onclick = () => { $('#cards').replaceChildren(...Object.keys(EXAMPLES).map((k) => el('button', { type: 'button', onclick: () => plantExample(k) }, el('img', { src: `img/ex-${k}.webp?v=3`, alt: '', width: 720, height: 480, loading: 'lazy' }), T().ex[k]))); $('#ex-dlg').showModal(); };
$('#word').addEventListener('input', (e) => { st.word = e.target.value; st.wordBrush = st.brush; last = 'word'; say(''); setWord(); drawTools(); });
$('#word').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

function setBrush() { st.brush = pro ? `${pick.kind}:${pick.shade[pick.kind] || 0}:${pick.size}` : easy; if (pro && chosen && DECOR[chosen.kind].slots) { history.push(kept(chosen)); change((o) => { o.brush = st.brush; }); drawTools(); return; } drawTools(); if (st.word.trim() && st.wordBrush !== st.brush && (last === 'word' || tab === 'text' || !st.strokes.length)) { st.wordBrush = st.brush; setWord(0.5); } }
const face = (b, kind, c) => { b.style.backgroundPosition = `${(c / 9) * 100}% ${(Object.keys(FLOWERS).indexOf(kind) / (Object.keys(FLOWERS).length - 1)) * 100}%`; };
/** Продвинутый режим: вид, оттенок, размер. */
function drawPro(press) {
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', String(!!b.dataset.pro === pro))); $('#tools').classList.toggle('is-pro', pro); if (!pro) return; drawTabs(press);
  const box = $('#kinds'), at = box.scrollLeft; box.replaceChildren(...Object.keys(FLOWERS).map((k) => { const i = el('i'); face(i, k, pick.shade[k] || 0); return press(el('button', { type: 'button', onclick: () => { pick.kind = k; setBrush(); } }, i, el('span', { textContent: T().fl[k] })), pick.kind === k, `k-${k}`); })); box.scrollLeft = at;
  const now = pick.shade[pick.kind] || 0, colors = FLOWERS[pick.kind].colors; $('#shades').replaceChildren(...colors.map(([name], c) => { const b = el('button', { type: 'button', title: T().col[name], onclick: () => { pick.shade[pick.kind] = c; setBrush(); } }); b.setAttribute('aria-label', T().col[name]); const i = el('i'); face(i, pick.kind, c); b.append(i); return press(b, now === c, `c-${c}`); }));
  $('#shade-name').textContent = T().shade(T().col[colors[now][0]]); const z = $('#size'); z.value = pick.size; z.setAttribute('aria-valuetext', T().sizes[pick.size]);
}
const SIGN = { up: '<path d="m3 19 6.5-11 4 6.5 2-3L21 19zM17 3v5M14.5 5.5 17 3l2.5 2.5"/>', down: '<path d="M2.5 9H7c1 6 2.500 8 5 8s4-2 5-8h4.500M12 3v8M9.500 8.500 12 11l2.500-2.500"/>', smooth: '<path d="M3 16c3 0 3.500-7 7-7s4 5 11 5M3 20h18"/>', water: '<path d="M12 3s6 6.800 6 11a6 6 0 0 1-12 0c0-4.200 6-11 6-11zM9.500 14.500a2.600 2.600 0 0 0 2.500 2.500"/>' }, GROUND = { up: '#4e7a3a', down: '#5b4a34', smooth: '#5f7f55', water: '#1f7f98', grass: '#5c9a34', earth: '#6b4a30', sand: '#e6cf9c', stone: '#a59f94', snow: '#eef3fa' };
/** Вкладки продвинутого режима: цветы, декор, ландшафт. */
function drawTabs(press) {
  const box = $('#tools'); box.dataset.tab = tab; document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab))); $('#hint').textContent = tab === 'land' ? T().hintL : chosen ? T().hintP(T().th[chosen.kind]) : T().hintD;
  $('#groups').replaceChildren(...GROUPS.map((g) => press(el('button', { type: 'button', textContent: T().groups[g], onclick: () => { group = g; thing.kind = Object.keys(DECOR).find((k) => DECOR[k].g === g); choose(null); $('#things').scrollLeft = 0; } }), group === g, `g-${g}`)));
  const ids = Object.keys(DECOR), list = $('#things'), at = list.scrollLeft; list.replaceChildren(...ids.filter((k) => DECOR[k].g === group).map((k) => { const i = el('i'), n = ids.indexOf(k); i.style.backgroundPosition = `${((n % 8) / 7) * 100}% ${(Math.floor(n / 8) / (Math.ceil(ids.length / 8) - 1)) * 100}%`; return press(el('button', { type: 'button', onclick: () => { thing.kind = k; choose(null); } }, i, el('span', { textContent: T().th[k] })), thing.kind === k, `t-${k}`); })); list.scrollLeft = at;
  $('#earth').replaceChildren(...TOOLS.map((k) => { const i = el('i'); i.style.background = GROUND[k]; if (SIGN[k]) i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGN[k]}</svg>`; return press(el('button', { type: 'button', onclick: () => { tool.kind = k; drawTools(); } }, i, el('span', { textContent: T().tools[k] })), tool.kind === k, `l-${k}`); }));
  $('#psize').value = thing.size; $('#prot').value = Math.round((thing.rot / Math.PI) * 18) * 10; $('#lsize').value = tool.size; for (const [id, v] of [['#psize', thing.size], ['#lsize', tool.size]]) $(id).setAttribute('aria-valuetext', T().sizes[v]); $('#remove').hidden = !chosen; $('#refill').hidden = !(chosen && DECOR[chosen.kind].slots);
}
function setTab(t, keep = null) { tab = t; chosen = keep; if (t === 'text') last = 'word'; view?.setRing(0, 0, 0); ringUi(); textHeld = false; if (!looked && !(full && t === 'text')) home((t === 'flowers' || t === 'text') && !keep ? (big() ? top() : rich() ? 0.9 : 1.2) : big() ? 0.6 : 0.72); angleUi(); drawTools(); textUi(); if (keep) { const [k, c, z] = (keep.brush || DECOR[keep.kind].brush).split(':'); if (z) Object.assign(pick, { kind: k, size: +z }), (pick.shade[k] = +c); drawTools(); } }
document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
$('#lsize').addEventListener('input', (e) => { tool.size = +e.target.value; $('#lsize').setAttribute('aria-valuetext', T().sizes[tool.size]); });
$('#size').max = SIZES.length - 1; $('#size').addEventListener('input', (e) => { pick.size = +e.target.value; setBrush(); });
document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => { pro = !!b.dataset.pro; store.set('pole-pro', pro ? '1' : '0'); chosen = null; view?.setRing(0, 0, 0); if (!pro && tab !== 'text') tab = 'flowers'; textUi(); last = st.strokes.length ? 'stroke' : last; const keep = st.wordBrush; if (st.word.trim()) { st.brush = pro ? `${pick.kind}:${pick.shade[pick.kind] || 0}:${pick.size}` : easy; st.wordBrush = keep; drawTools(); } else setBrush(); $('#kinds').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }));
function drawTools() {
  const keep = document.activeElement?.dataset?.k, press = (b, on, k) => { b.setAttribute('aria-pressed', String(on)); b.dataset.k = k; return b; };
  $('#brushes').replaceChildren(...Object.entries(BRUSHES).map(([k, v]) => { const i = el('i'); i.style.setProperty('--c', v.dot); const b = el('button', { type: 'button', title: T().br[k], className: k === 'field' ? 'mix' : '', onclick: () => { easy = k; setBrush(); } }, i); b.setAttribute('aria-label', T().br[k]); return press(b, easy === k, k); }));
  $('#times').replaceChildren(...TIMES.map((k) => press(el('button', { type: 'button', textContent: T().tm[k], onclick: () => { st.time = k; drawTools(); view?.setTime(k); } }), st.time === k, k))); drawPro(press); drawText(press);
  if (keep) document.querySelector(`[data-k=${keep}]`)?.focus();
}

/* ---------- отправка ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, brush: st.wordBrush })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; }, dlg = $('#dlg');
const mine = () => keep('pole', st.word, link()); // подарок попадает в «Мои подарки» на главной
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#next').onclick = () => { if (!st.word.trim() && !st.strokes.length && !rich()) { say(T().empty); return; } say(''); say('', '#dlg-status'); dlg.showModal(); };
$('#from').value = st.from; $('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });
$('#send').onclick = () => go('https://wa.me/?text=' + encodeURIComponent(T().wa(mine()) + srok.note()));
$('#copy').onclick = async () => { const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied, '#dlg-status'); } catch { say(T().manual, '#dlg-status'); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#dlg-status').append(ta); ta.select(); } };
const give = (b, name, done) => video.give(b, name, { box: $('#dlg-status'), take: T().take, done }), SPOT = { x: 60, y: 330, w: 960, h: 1180 };
/** Затемнение сверху и снизу и логотип — поверх поля 1080×1920. */
async function cover(g) {
  for (const [y0, y1, a, b] of [[0, 380, '#0009', '#0000'], [1500, 1920, '#0000', '#000a']]) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, y0, 1080, y1 - y0); }
  const im = new Image(); im.src = '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, 390, 1600, 300, 154);
}
$('#save').onclick = async () => {
  if (!view) return; view.setBox(bounds(false), true); const c = view.snapshot(1080, 1920, { ...SPOT, look: { pitch: readPitch() } }); fitMake(true); await cover(c.getContext('2d')); give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'pole.jpg', T().saved);
};
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!view || filming) return; say('', '#dlg-status'); const { card } = await import('../assets/kartochka.js?v=1'); await card({ url: mine(), name: st.word.trim(), lang, picture: async (w, h) => { view.setBox(bounds(false), true); const c = view.snapshot(w, h, { x: 40, y: 60, w: w - 80, h: h - 110, look: { pitch: readPitch() } }), o = el('canvas', { width: w, height: h }); o.getContext('2d').drawImage(c, 0, 0); fitMake(true); return o; } }); };
/* видео 720×1280: поднимаемся из травы над полем, и послание раскрывается. Кнопка видна, только если браузер умеет записывать. */
let filming = false; dlg.addEventListener('cancel', (e) => { if (filming) e.preventDefault(); });
$('#film').onclick = async () => {
  if (!view || filming) return; const W = 720, H = 1280, k = W / 1080; let shot = null, tap = null; filming = dlg.inert = true; say(T().filming, '#dlg-status'); wake(); $('#c').classList.add('filming');
  try {
    const top = el('canvas', { width: W, height: H }), o = top.getContext('2d'); o.scale(k, k); await cover(o); if (sound && ac) { tap = ac.createMediaStreamDestination(); out.connect(tap); }
    view.setBox(bounds(false), true); shot = view.film(W, H, { ...Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])), look: { pitch: readPitch() }, close: big() && !rich() ? 0.84 : 0 });
    const f = all(), t0 = view.now, span = Math.min(3.2, 1.2 + f.length * 0.006); let rung = 0; f.forEach((q, i) => { q.born = t0 + 1.6 + (i / f.length) * span; }); show();
    const b = await video.record({ w: W, h: H, seconds: 8.4, voice: tap?.stream.getAudioTracks()[0] || null, draw: (g, t, dt) => { g.globalAlpha = 1; g.drawImage(shot.next(t, dt), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 4.6) / 0.9)); g.drawImage(top, 0, 0); if (rung < 26 && t > 1.7 + (rung / 26) * span) ring(f[Math.floor((rung++ / 26) * f.length)]?.x || 0); } });
    shot.done(); shot = null; dlg.inert = false; await give(b, `pole.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm, '#dlg-status'); }
  shot?.done(); if (tap) out.disconnect(tap); $('#c').classList.remove('filming'); filming = dlg.inert = false; grown(); show(); fitMake(true); frameNow(true);
};
$('#preview').onclick = () => { dlg.close(); wake(); lowStart(); };

/* ---------- получатель ---------- */
const readPitch = () => (big() ? 0.4 : rich() ? (st.word.trim() ? 0.72 : 0.5) : top());
/** Поле вписывается в просвет над панелью, а после примера (панель спрятана) — почти во весь экран. Совсем узкий просвет расширяем: иначе поле станет крошечным. */
const frameNow = (now) => { const { left, top, width, height } = $('#frame').getBoundingClientRect(), make = html.dataset.mode === 'make'; const H = !make ? height : full ? innerHeight - top - 70 : Math.max(height, big() ? 170 : Math.min(innerHeight * 0.42, 300)), dy = big() ? H * (innerWidth < innerHeight ? 0.12 : 0.24) : 0; view?.setFrame({ left, top: top + dy, width, now: now === true, height: H - dy }); };
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'low'; $('#after').hidden = m !== 'read'; requestAnimationFrame(() => frameNow(true)); }
let timers = [];
const hush = () => { timers.forEach(clearTimeout); timers = []; };
function fill() { $('#cover-from').textContent = T().cover(st.from.trim()); $('#after-from').textContent = st.from.trim() ? T().by(st.from.trim()) : ''; }
function lowStart() { hush(); fill(); for (const f of all()) f.born = 1e6; chosen = null; view?.setRing(0, 0, 0); view?.setBox(bounds(false), true); home(readPitch(), true); view?.jump(0); show(); mode('low'); }
let high = true;
function acts() {
  const b = (textContent, onclick, ghost) => el('button', { type: 'button', className: ghost ? 'btn ghost' : 'btn', textContent, onclick }), walk = b(high ? T().down : T().upAgain, () => { high = !high; home(readPitch()); view?.travel(high ? 1 : 0, 3.4); acts(); $('#after-acts').querySelector('.walk')?.focus({ preventScroll: true }); }, true); walk.classList.add('walk');
  $('#after-acts').replaceChildren(...(base === 'letter' ? [b(T().own, reply), thanks(lang, 'btn ghost'), walk, b(T().shop, () => go(SHOP), true)] : [b(T().back, back), walk]));
}
$('#up').onclick = async () => {
  wake(); hush(); high = true; $('#cover').hidden = true; html.dataset.mode = 'fly'; const f = all(), t = view?.now || 0, span = Math.min(3.2, 1.2 + f.length * 0.006);
  // место под кнопки меряем заранее, чтобы поле не прыгнуло в конце
  acts(); const box = $('#after'); box.hidden = false; box.style.visibility = 'hidden'; frameNow();
  f.forEach((q, i) => { q.born = t + (calm ? -9 : 1.5 + (i / f.length) * span); }); show(); if (!calm) for (let i = 0; i < 26; i++) timers.push(setTimeout(() => ring(f[Math.floor((i / 26) * f.length)]?.x || 0), 1700 + (i / 26) * span * 1000));
  await view?.travel(1, 4.6); if (html.dataset.mode !== 'fly') { box.style.visibility = ''; return; } box.hidden = true; box.style.visibility = ''; mode('read'); box.focus({ preventScroll: true });
};
function grown() { const t = (view?.now || 0) - 9; for (const f of all()) f.born = t; }
function back() { hush(); $('#after').style.visibility = ''; mode('make'); view?.jump(1); home(big() ? top() : rich() ? 0.72 : 1.2, true); grown(); textUi(); show(); fitMake(true); $('#next').focus(); }
function reply() { hush(); fold(false); base = 'make'; tab = 'flowers'; wipe(); Object.assign(st, { wordBrush: 'field', from: store.get('imya-from') || '' }); $('#from').value = st.from; history = []; home(top(), true); window.history.replaceState(null, '', location.pathname); mode('make'); view?.jump(1); last = 'word'; setBrush(); show(); fitMake(); srok.mount($('#from').closest('label'), lang); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

function setLang(l) {
  lang = l; $('#place-name').textContent = T().pl[st.place]; $('#place').title = T().placeB; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#word').placeholder = T().word; for (const [id, k] of [['heart', 'heart'], ['undo', 'undo'], ['clear', 'clear'], ['dlg-x', 'close'], ['ex-x', 'close'], ['pl-x', 'close']]) { $('#' + id).title = T()[k]; $('#' + id).setAttribute('aria-label', T()[k]); } $('#brushes').setAttribute('aria-label', T().brushes); $('#times').setAttribute('aria-label', T().timesL); $('#modes').setAttribute('aria-label', T().modes); $('#tabs').setAttribute('aria-label', T().tabs); angleUi(); $('#kinds').setAttribute('aria-label', T().kinds); $('#shades').setAttribute('aria-label', T().kinds);
  soundUi(); fold($('#tools').classList.contains('folded')); drawTools(); fill(); if (!$('#after').hidden) acts();
  if (base === 'make') srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

if (!given) setBrush(); setLang(lang); if (!given && query.get('k')) say(T().broken); mode(given ? 'low' : 'make'); if (given) srok.gate({ lang, name: '', from: st.from });
try {
  const { createScene } = await import('./scene.js?v=10'); view = createScene(canvas, { calm, light: matchMedia('(pointer:coarse)').matches || innerWidth < 700 });
  view.setTime(st.time); usePlace(); home(top(), true); view.setLand(land); wordBeds = await plantWord(); frameNow(); if (given) lowStart(); else { view.setBox(bounds(true)); show(); }
  new ResizeObserver(() => { frameNow(); if (html.dataset.mode === 'make') fitMake(); }).observe($('#frame')); html.classList.add('live3d'); $('#film').hidden = !video.mime;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = false; $('#tools').hidden = $('#cover').hidden = $('#intro').hidden = true; }
