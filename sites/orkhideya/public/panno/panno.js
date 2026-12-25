// «Панно с именем»: составить, отправить ссылкой, открыть, скачать картинкой.
import { thanks } from '../assets/spasibo.js?v=1';
import { encode, decode, STYLES, FONTS, LIMIT, RANGE, TEMPLATES, KINDS, COLOR, INK, FORMAT } from './codec.js?v=3';
import { clean, FORMATS, RADIUS } from './layout.js?v=3';
import * as video from '../assets/video.js?v=1';
import { box as musicBox } from '../shar/music.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep as keepGift } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Орхидея', st: { paper: 'Бумага', lush: 'Краски' }, th: { night: 'Ночь', emerald: 'Изумруд', powder: 'Пудра', poppy: 'Маки', berry: 'Ягоды', sunny: 'Солнце', sage: 'Шалфей', mist: 'Туман', wine: 'Вино', dusk: 'Сумерки', snow: 'Белый сад', frost: 'Иней' }, fn: { italic: 'Изящный', script: 'Рукописный', serif: 'Строгий' }, styles: 'Стиль', themes: 'Цвета', fonts: 'Шрифт',
    cover: (n) => (n ? `Вам цветочное панно. От кого: ${n}` : 'Вам цветочное панно'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, это панно с вашим именем. Откройте: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку отсюда:', need: 'Сначала напишите имя.', letters: 'Таких букв у нас нет. Попробуйте кириллицу или латиницу.',
    drawing: 'Готовим картинку, это займёт несколько секунд.', soundOn: 'Выключить звук', soundOff: 'Включить звук', filming: 'Записываем видео, это займёт несколько секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.', saved: 'Картинка скачана.', fail: 'Картинка не получилась. Попробуйте ещё раз.', back: 'Вернуться к панно', own: 'Собрать панно в ответ', again: 'Ещё раз', shop: 'Живые цветы', fold: 'Скрыть панель', unfold: 'Показать панель', close: 'Закрыть', broken: 'Ссылка повреждена, панно не открылось. Можно собрать своё.', brand: 'Цветочный магазин, Тараз',
    tab: { flowers: 'Цветы', green: 'Зелень', decor: 'Декор', name: 'Имя', back: 'Фон' }, kind: { garden: 'Роза', ranunculus: 'Ранункулюс', iris: 'Ирис', plumeria: 'Плюмерия', tulip: 'Тюльпан', calla: 'Калла', fern: 'Папоротник', olive: 'Олива', monstera: 'Монстера', ginkgo: 'Гинкго', dragonfly: 'Стрекоза', bow: 'Бант', blossom: 'Анемон', rose: 'Пион', dahlia: 'Георгин', poppy: 'Мак', daisy: 'Космея', corn: 'Василёк', orchid: 'Орхидея', lily: 'Лилия', sunflower: 'Подсолнух', hydrangea: 'Гортензия', blossom5: 'Шиповник', cosmos: 'Первоцвет', leaf: 'Лист', blade: 'Травинка', blade2: 'Стебель', eucalyptus: 'Эвкалипт', sprig: 'Веточка', spike: 'Лаванда', bud: 'Бутон', berries: 'Ягоды', butterfly: 'Бабочка', ladybird: 'Коровка', heart: 'Сердце', pearls: 'Жемчуг' },
    col: { cream: 'Кремовый', white: 'Белый', blush: 'Телесный', pink: 'Розовый', fuchsia: 'Фуксия', red: 'Красный', wine: 'Винный', coral: 'Коралловый', peach: 'Персиковый', orange: 'Оранжевый', yellow: 'Жёлтый', gold: 'Золотой', sky: 'Голубой', blue: 'Синий', violet: 'Фиолетовый', lilac: 'Сиреневый', green: 'Зелёный', leaf: 'Травяной', pine: 'Хвойный', emerald: 'Изумрудный', jade: 'Нефритовый', sage: 'Шалфейный', moss: 'Моховой', amber: 'Янтарный', honey: 'Медовый', clay: 'Глиняный', rust: 'Ржавый', steel: 'Стальной', auto: 'Как в палитре', black: 'Чёрный' },
    act: { up: 'Выше', down: 'Ниже', copy: 'Копия', flip: 'Отразить', remove: 'Убрать', done: 'Готово' }, fmt: { tall: 'Высокое', square: 'Квадрат', wide: 'Широкое' }, color: 'Цвет', undo: 'Отменить', clear: 'Убрать все цветы', kinds: 'Что поставить', nameHere: 'Имя',
    tipKind: 'Выберите цветок и коснитесь панно. Чтобы изменить то, что уже стоит, коснитесь его.', tipPut: (n) => `${n}: касайтесь панно, чтобы ставить. Нажмите ещё раз, чтобы закончить.`, tipSel: 'Тяните, чтобы двигать. Точка на рамке: размер и поворот.', tipName: 'Имя на панно можно двигать.', tipBack: 'Цвета цветов останутся вашими, изменятся фон, свет и буквы.', full: `На панно помещается ${LIMIT.items} предметов. Уберите что-нибудь.`,
    tpl: { garland: 'Золотая гирлянда', wreath: 'Маковый венок', heart: 'Алое сердце', orchids: 'Белые орхидеи', arch: 'Арка в саду', sunflowers: 'Подсолнухи', moon: 'Полумесяц', bouquet: 'Букет в бордо', meadow: 'Полевой венок', lilies: 'Лилии', frame: 'Рамка с золотом', tender: 'Нежное сердце', hydrangeas: 'Гортензии', sunset: 'Букет фуксий', golden: 'Золотой венок', forest: 'Лесной сад', roses: 'Розы и папоротник', tropic: 'Тропики', iris: 'Ирисы', olive: 'Оливковый венок' } },
  kz: { title: 'Есіммен панно — «Орхидея», Тараз', sample: 'Орхидея', st: { paper: 'Қағаз', lush: 'Бояу' }, th: { night: 'Түн', emerald: 'Зүмірет', powder: 'Опа', poppy: 'Көкнәр', berry: 'Жидек', sunny: 'Күн', sage: 'Жусан', mist: 'Тұман', wine: 'Шарап', dusk: 'Ымырт', snow: 'Ақ бақ', frost: 'Қырау' }, fn: { italic: 'Нәзік', script: 'Қолжазба', serif: 'Қатаң' }, styles: 'Стиль', themes: 'Түстер', fonts: 'Қаріп',
    cover: (n) => (n ? `Сізге гүлді панно. Кімнен: ${n}` : 'Сізге гүлді панно'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, бұл сіздің есіміңіз жазылған панно. Ашыңыз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені осы жерден көшіріңіз:', need: 'Алдымен есім жазыңыз.', letters: 'Бізде мұндай әріптер жоқ. Кириллица не латын әріптерін қолданып көріңіз.',
    drawing: 'Сурет дайындалып жатыр, бірнеше секунд күтіңіз.', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', filming: 'Бейне жазылып жатыр, бірнеше секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.', saved: 'Сурет жүктелді.', fail: 'Сурет шықпады. Қайталап көріңіз.', back: 'Панноға оралу', own: 'Жауапқа панно жинау', again: 'Қайтадан', shop: 'Тірі гүлдер', fold: 'Тақтаны жасыру', unfold: 'Тақтаны көрсету', close: 'Жабу', broken: 'Сілтеме бүлінген, панно ашылмады. Өзіңіздікін жинай аласыз.', brand: 'Гүл дүкені, Тараз',
    tab: { flowers: 'Гүлдер', green: 'Жапырақ', decor: 'Безек', name: 'Есім', back: 'Фон' }, kind: { garden: 'Раушан', ranunculus: 'Ранункулюс', iris: 'Құртқашаш', plumeria: 'Плюмерия', tulip: 'Қызғалдақ', calla: 'Калла', fern: 'Қырыққұлақ', olive: 'Зәйтүн', monstera: 'Монстера', ginkgo: 'Гинкго', dragonfly: 'Инелік', bow: 'Бантик', blossom: 'Анемон', rose: 'Пион', dahlia: 'Георгин', poppy: 'Көкнәр', daisy: 'Космея', corn: 'Көкгүл', orchid: 'Орхидея', lily: 'Лалагүл', sunflower: 'Күнбағыс', hydrangea: 'Гортензия', blossom5: 'Итмұрын', cosmos: 'Наурызгүл', leaf: 'Жапырақ', blade: 'Шөп', blade2: 'Сабақ', eucalyptus: 'Эвкалипт', sprig: 'Бұтақша', spike: 'Лаванда', bud: 'Бүршік', berries: 'Жидек', butterfly: 'Көбелек', ladybird: 'Қоңыз', heart: 'Жүрек', pearls: 'Інжу' },
    col: { cream: 'Кілегей', white: 'Ақ', blush: 'Ақшыл қызғылт', pink: 'Қызғылт', fuchsia: 'Фуксия', red: 'Қызыл', wine: 'Шарап түсті', coral: 'Маржан түсті', peach: 'Шабдалы түсті', orange: 'Қызғылт сары', yellow: 'Сары', gold: 'Алтын түсті', sky: 'Көгілдір', blue: 'Көк', violet: 'Күлгін', lilac: 'Ақшыл күлгін', green: 'Жасыл', leaf: 'Шөп түсті', pine: 'Қылқан түсті', emerald: 'Зүмірет', jade: 'Нефрит', sage: 'Жусан түсті', moss: 'Мүк түсті', amber: 'Кәріптас', honey: 'Бал түсті', clay: 'Саз түсті', rust: 'Тот түсті', steel: 'Болат түсті', auto: 'Палитрадағыдай', black: 'Қара' },
    act: { up: 'Жоғары', down: 'Төмен', copy: 'Көшірме', flip: 'Аудару', remove: 'Алып тастау', done: 'Дайын' }, fmt: { tall: 'Биік', square: 'Шаршы', wide: 'Кең' }, color: 'Түс', undo: 'Болдырмау', clear: 'Барлық гүлді алып тастау', kinds: 'Не қоямыз', nameHere: 'Есім',
    tipKind: 'Гүлді таңдап, панноны түртіңіз. Тұрған гүлді өзгерту үшін оны түртіңіз.', tipPut: (n) => `${n}: қою үшін панноны түртіңіз. Аяқтау үшін қайта басыңыз.`, tipSel: 'Жылжыту үшін сүйреңіз. Жақтаудағы нүкте: өлшемі мен бұрылуы.', tipName: 'Паннодағы есімді жылжытуға болады.', tipBack: 'Гүлдердің түсі сол күйі қалады, фон, жарық және әріптер өзгереді.', full: `Панноға ${LIMIT.items} зат сыяды. Бірдеңені алып тастаңыз.`,
    tpl: { garland: 'Алтын гирлянда', wreath: 'Көкнәр гүлтәжі', heart: 'Алқызыл жүрек', orchids: 'Ақ орхидеялар', arch: 'Бақтағы арка', sunflowers: 'Күнбағыстар', moon: 'Жарты ай', bouquet: 'Қызыл күрең гүлдесте', meadow: 'Дала гүлтәжі', lilies: 'Лалагүлдер', frame: 'Алтынды жақтау', tender: 'Нәзік жүрек', hydrangeas: 'Гортензиялар', sunset: 'Фуксия гүлдестесі', golden: 'Алтын гүлтәж', forest: 'Орман бағы', roses: 'Раушандар', tropic: 'Тропик', iris: 'Құртқашаштар', olive: 'Зәйтүн гүлтәжі' } },
};
const KZ = { film: 'Сториске бейне', easy: 'Дайын', pro: 'Кеңейтілген', tplB: 'Үлгілер', tplS: 'Үлгіні таңдаңыз, гүлдер сіздің есіміңізді айнала жиналады. «Кеңейтілген» режимде оны өзгертуге болады.', size: 'Өлшемі', turn: 'Бұру', title: 'Есіммен панно', shuffle: 'Басқаша жинау', next: 'Жіберу', open: 'Панноны ашу', nogl: 'Бұл браузер 3D көрсетпейді, сондықтан панно көрінбейді. Оны бәрібір жіберуге болады.', sendT: 'Панноны жіберу', sendS: 'Алушы «Ашу» түймесін басады, сонда гүлдер оның көз алдында есімді айнала жиналады.', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай ашылатынын көру', copy: 'Сілтемені көшіру', story: 'Сториске сурет', qr: 'Гүлдестеге карточка', card: 'Ашықхат сурет', fine: 'Есім мен сөздер тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оларды оқи алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOTS = { night: ['#28303d', '#dca356'], emerald: ['#11382f', '#e9b85c'], powder: ['#e6c6bd', '#8c2348'], poppy: ['#e8121c', '#1f43e0'], berry: ['#f0308e', '#5212c4'], sunny: ['#ffa63c', '#1f43e0'], sage: ['#b9c6ad', '#ffffff'], mist: ['#5d7792', '#f7ecd9'], wine: ['#47101f', '#efc27a'], dusk: ['#5212c4', '#dcc6f8'], snow: ['#1f6a2c', '#ffffff'], frost: ['#1f43e0', '#5ab8f2'] }, BG = { night: '#1b212b', emerald: '#0c2a23', powder: '#d9b6ac', poppy: '#000', berry: '#050006', sunny: '#00050a', sage: '#a3b197', mist: '#4a6079', wine: '#360b17', dusk: '#0a0416', snow: '#030806', frost: '#020a18' }, PALE = { powder: '#4a1428', sage: '#143320' };
const TAB = { flowers: ['blossom', 'garden', 'rose', 'ranunculus', 'tulip', 'orchid', 'iris', 'calla', 'plumeria', 'lily', 'poppy', 'dahlia', 'sunflower', 'hydrangea', 'daisy', 'corn', 'blossom5', 'cosmos'], green: ['leaf', 'eucalyptus', 'fern', 'olive', 'monstera', 'ginkgo', 'sprig', 'berries', 'spike', 'bud', 'blade', 'blade2'], decor: ['butterfly', 'dragonfly', 'bow', 'heart', 'pearls', 'ladybird'] };
const ICON = { up: 'M12 19V6M6.5 11 12 5.5 17.5 11M5 21h14', down: 'M12 5v13M6.5 13l5.5 5.5 5.5-5.5M5 3h14', copy: 'M9 9h11v11H9zM15 9V4H4v11h5', flip: 'M12 3v18M9 7 3.5 17H9zM15 7l5.5 10H15z', remove: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7', done: 'm5 12.5 4.5 4.5L19 7.5' };
const SHOP = 'https://orkhideya.loveslife.biz/';

const $ = (s) => document.querySelector(s), html = document.documentElement;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru';
const T = () => UI[lang], tpl0 = Math.max(0, TEMPLATES.findIndex((t) => t.id === query.get('t'))), style0 = tpl0 ? TEMPLATES[tpl0].style : Object.hasOwn(STYLES, query.get('style') || '') ? query.get('style') : 'paper';
const st = { name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('panno-from') || '', text: '', style: style0, theme: tpl0 ? TEMPLATES[tpl0].theme : STYLES[style0][0], font: TEMPLATES[tpl0].font, seed: 1, tpl: tpl0, own: null, ...given };
const draft = !given && !query.get('t') && !query.get('style') && decode(store.get('panno-draft') || ''); if (draft?.own) Object.assign(st, draft, query.get('n') ? { name: st.name } : {}); // недоделанное своё панно остаётся в браузере
const picked = { [st.style]: st.theme }; let view = null, fonts = null, base = given ? 'letter' : 'make';
const has = () => !!st.name.trim() && (!fonts || !!clean(fonts[st.font], st.name)), shown = () => (has() ? st.name.trim() : T().sample), say = (t, box = '#status') => { $(box).textContent = t; };

/* ---------- панель ---------- */
function press(box, list, on, label, pick, cls) {
  const keep = $(box).contains(document.activeElement); $(box).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => pick(k) }); const x = label(k); if (typeof x === 'string') b.textContent = x; else { b.append(x[0]); b.title = x[1]; b.setAttribute('aria-label', x[1]); } if (cls) b.className = cls(k); b.setAttribute('aria-pressed', String(k === on)); return b; }));
  if (keep) $(`${box} [aria-pressed=true]`)?.focus();
}
function panel() {
  press('#styles', Object.keys(STYLES), st.style, (k) => T().st[k], (k) => { if (k === st.style) return; if (pro) keep(); picked[st.style] = st.theme; st.style = k; st.theme = picked[k] || STYLES[k][0]; update(!pro); });
  press('#themes', STYLES[st.style], st.theme, (k) => { const i = el('i'); i.style.setProperty('--c', DOTS[k][0]); i.style.setProperty('--d', DOTS[k][1]); return [i, T().th[k]]; }, (k) => { if (pro) keep(); st.theme = k; update(); });
  press('#fonts', FONTS, st.font, (k) => { const f = document.createDocumentFragment(); f.append(el('span', { textContent: T().fn[k] }), el('b', { textContent: 'Аа' })); return [f, T().fn[k]]; }, (k) => { if (pro) keep(); st.font = k; update(); }, (k) => 'f-' + k);
  for (const [k, t] of [['#styles', T().styles], ['#themes', T().themes], ['#fonts', T().fonts]]) $(k).setAttribute('aria-label', t);
}
let typing = 0;
function paint(play) { if (!view) return; view.set({ ...st, name: shown() }); if (play) view.play(); }
function update(play) { html.style.setProperty('--bg', BG[st.theme]); html.classList.toggle('pale', !!PALE[st.theme]); html.style.setProperty('--pale', PALE[st.theme] || '#fff'); $('#plain').textContent = shown(); panel(); clearTimeout(typing); paint(play); if (pro) { proUi(); draftNow(); } }
$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text;
$('#name').addEventListener('input', (e) => { st.name = e.target.value; say(st.name.trim() && !has() ? T().letters : ''); $('#plain').textContent = shown(); clearTimeout(typing); typing = setTimeout(() => { paint(); ring(); draftNow(); }, 160); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('panno-from', st.from); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#shuffle').onclick = () => { st.seed = st.seed % 255 + 1; update(true); };
function fold(on) { $('#tools').classList.toggle('folded', on); const b = $('#fold'); b.setAttribute('aria-expanded', String(!on)); b.title = on ? T().unfold : T().fold; b.setAttribute('aria-label', b.title); html.classList.toggle('folded-on', on); $('#frame').style.setProperty('--th', `${$('#tools').offsetHeight}px`); fit(); }
$('#fold').onclick = () => fold(!$('#tools').classList.contains('folded'));
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); if (view) ring(); }

/* ---------- «Продвинутый»: цветы по одному ---------- */
let pro = !!st.own, tab = 'flowers', brush = null, chosen = null, history = [], tints = null, left = ''; const canvas = $('#c'), tone = {}, hand = { s: {}, r: null }, SIZE = { ladybird: 0.2, butterfly: 0.7, heart: 0.5, pearls: 0.7 };
const kind = () => (typeof chosen === 'number' ? st.own?.items[chosen]?.k : brush), item = () => (typeof chosen === 'number' ? st.own?.items[chosen] : null), making = () => pro && html.dataset.mode === 'make' && !!view;
const colorOf = (k) => tone[k] || tints?.(st.theme, k, 0) || 'white', sizeOf = (k) => hand.s[k] || SIZE[k] || 0.75, near = (v, [a, b]) => Math.max(a, Math.min(b, v)), simple = () => JSON.stringify([st.style, st.theme, st.seed, st.tpl]);
const keep = () => { const o = JSON.stringify({ own: st.own, style: st.style, theme: st.theme, font: st.font }); if (history.at(-1) !== o) history.push(o); if (history.length > 80) history.shift(); };
let saving = 0; function draftNow() { clearTimeout(saving); saving = setTimeout(() => { if (base === 'make' && pro && st.own) store.set('panno-draft', encode({ ...st, name: st.name.trim() || T().sample })); }, 400); }
function changed(rebuild = true) { if (rebuild) paint(); proUi(); draftNow(); }
function choose(w) { chosen = w; if (w !== null) brush = null; if (w === 'text') tab = 'name'; else if (w !== null) tab = Object.keys(TAB).find((t) => TAB[t].includes(st.own.items[w].k)); proUi(); }
function ring() {
  const e = $('#ring'), on = making() && chosen !== null && !(chosen !== 'text' && !item()); e.hidden = !on; if (!on) return; const b = view.frame(chosen), t = chosen === 'text';
  e.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;transform:translate(-50%,-50%) rotate(${-b.r}rad)`; e.classList.toggle('box', t);
}
/** Кнопки и ползунки под то, что выбрано. */
function proUi() {
  const t = $('#tools'), o = item(), k = kind(), side = innerWidth > 640 && innerHeight <= 480 || pro && innerWidth > 900; t.classList.toggle('is-pro', pro); t.dataset.tab = pro ? tab : ''; t.classList.toggle('picked', !!o); html.classList.toggle('side', side); html.classList.toggle('pro-on', pro);
  document.querySelectorAll('[data-pro]').forEach((b) => b.setAttribute('aria-pressed', String(!!b.dataset.pro === pro))); $('#undo').disabled = !history.length; $('#clear').disabled = !st.own?.items.length; canvas.classList.toggle('put', pro && !!brush); if (!pro) { ring(); return; }
  press('#tabs', Object.keys(T().tab), tab, (x) => T().tab[x], (x) => { chosen = x === 'name' ? 'text' : null; brush = null; tab = x; proUi(); });
  const pic = (x) => { const i = el('i'), n = KINDS.indexOf(x); i.style.backgroundPosition = `${n % 6 * 20}% ${Math.floor(n / 6) * 20}%`; const f = document.createDocumentFragment(); f.append(i, el('span', { textContent: T().kind[x] })); return [f, T().kind[x]]; };
  if (TAB[tab] && !o) { const at = $('#kinds').scrollLeft; press('#kinds', TAB[tab], brush, pic, (x) => { if (keyed) { putAt(x, 0, 0); return; } brush = brush === x ? null : x; proUi(); }); $('#kinds').scrollLeft = at; }
  if (o) { const svg = (x) => { const f = document.createDocumentFragment(), i = el('i'); i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[x]}"/></svg>`; f.append(i, el('span', { textContent: T().act[x] })); return [f, T().act[x]]; }; press('#acts', Object.keys(ICON), '', svg, act); document.querySelectorAll('#acts button').forEach((b) => b.removeAttribute('aria-pressed')); }
  $('#kinds').setAttribute('aria-label', T().kinds); $('#acts').setAttribute('aria-label', o ? T().kind[o.k] : ''); $('#colors').setAttribute('aria-label', T().color); $('#inks').setAttribute('aria-label', T().color);
  const dot = (c) => { const i = el('i'), p = swatch(c); i.style.setProperty('--c', p[0]); i.style.setProperty('--d', p[1]); return [i, T().col[c]]; };
  const noColor = k === 'ladybird'; $('#tune').classList.toggle('idle', tab !== 'name' && !k); $('#colors').hidden = tab === 'name'; $('#colors').style.visibility = noColor ? 'hidden' : '';
  if (!$('#colors').hidden) { const now = o ? o.c : k ? colorOf(k) : '', at = $('#colors').scrollLeft; press('#colors', COLOR, now, dot, (c) => { tone[k] = c; const q = item(); if (q) { keep(); q.c = c; changed(); } else proUi(); }); if (left !== k + chosen) { left = k + chosen; const b = $('#colors [aria-pressed=true]'); $('#colors').scrollLeft = (b?.offsetLeft || 0) - $('#colors').offsetWidth / 2 + 22; } else $('#colors').scrollLeft = at; }
  if (tab === 'name') press('#inks', INK, st.own.ink, dot, (c) => { keep(); st.own.ink = c; changed(); });
  if (tab === 'back') press('#formats', FORMAT, st.own.format, (f) => T().fmt[f], (f) => { if (f === st.own.format) return; keep(); const [w, h] = FORMATS[st.own.format], [W, H] = FORMATS[f]; for (const q of st.own.items) { q.x = near(q.x * W / w, [-6, 6]); q.y = near(q.y * H / h, [-6, 6]); } st.own.tx *= W / w; st.own.ty *= H / h; st.own.format = f; changed(); });
  if (tab === 'name') Object.assign($('#size'), { min: RANGE.size[0], max: RANGE.size[1], step: 2, value: st.own.size }); else if (k) { Object.assign($('#size'), { min: k === 'ladybird' ? 15 : 20, max: k === 'ladybird' ? 60 : 200, step: 1 }); $('#size').value = (o ? o.s : sizeOf(k)) * 100; const g = (o ? o.r : hand.r || 0) * -180 / Math.PI; $('#rot').value = ((g + 180) % 360 + 360) % 360 - 180; }
  $('#rot').closest('label').hidden = tab === 'name'; $('#tip').textContent = tab === 'back' ? T().tipBack : tab === 'name' ? T().tipName : o ? `${T().kind[o.k]}. ${T().tipSel}` : brush ? T().tipPut(T().kind[brush]) : T().tipKind; ring();
}
const INKC = { auto: ['#f7ecd9', '#dca356'], black: ['#15171c', '#15171c'], gold: ['#f2cb8c', '#c08a30'], green: ['#24452f', '#24452f'], wine: ['#8c2348', '#8c2348'], blue: ['#2b55d8', '#2b55d8'] }; let palette = {};
const swatch = (c) => (tab === 'name' && INKC[c]) || (palette[c] ? [palette[c][2], palette[c][1]] : ['#fff', '#fff']);
let keyed = false; addEventListener('click', (e) => { keyed = e.detail === 0 && e.isTrusted; }, true);
function over(o) { const m = view.middle(o); let z = 0.12 + o.s * 0.3; for (const q of st.own.items) if (q !== o) { const n = view.middle(q); if (Math.hypot(n.x - m.x, n.y - m.y) < (n.r + m.r) * 0.6) z = Math.max(z, q.z + 0.1 + (RADIUS[q.k] ? q.s * 0.36 : 0.06)); } return near(z, RANGE.z); }
function putAt(k, x, y) {
  if (st.own.items.length >= LIMIT.items) { say(T().full); return -1; } keep(); const o = { k, c: colorOf(k), x, y, s: sizeOf(k), r: hand.r ?? (RADIUS[k] && !['orchid', 'lily', 'iris'].includes(k) ? Math.random() * 6.28 : (Math.random() - 0.5) * 0.7), z: 0, flip: Math.random() > 0.5 };
  const m = view.middle(o); o.x += x - m.x; o.y += y - m.y; o.z = over(o); st.own.items.push(o); if (keyed) choose(st.own.items.length - 1); changed(); return st.own.items.length - 1;
}
function act(a) {
  const o = item(), l = st.own.items; if (!o) return; if (a === 'done') { choose(null); return; } if (a === 'copy' && l.length >= LIMIT.items) { say(T().full); return; } keep();
  if (a === 'remove') { l.splice(chosen, 1); chosen = null; } if (a === 'flip') o.flip = !o.flip; if (a === 'up' || a === 'down') o.z = near(o.z + (a === 'up' ? 0.3 : -0.3), st.style === 'paper' ? [-0.2, RANGE.z[1]] : RANGE.z);
  if (a === 'copy') { const [W] = view.size, d = view.middle(o).r * 1.1, q = { ...o, x: o.x + (o.x + d * 2 > W / 2 ? -d : d), y: near(o.y - d * 0.5, [-6, 6]) }; l.push(q); q.z = near(o.z + 0.05, RANGE.z); chosen = l.length - 1; } changed();
}
$('#undo').onclick = () => { if (!history.length) return; Object.assign(st, JSON.parse(history.pop())); chosen = tab === 'name' ? 'text' : null; say(''); if (!st.own) { pro = false; } update(); proUi(); draftNow(); };
$('#clear').onclick = () => { keep(); st.own.items = []; chosen = null; if (!TAB[tab]) tab = 'flowers'; changed(); };
let held = false; const once = () => { if (!held) { held = true; keep(); } };
$('#size').addEventListener('input', (e) => { const v = +e.target.value; if (tab === 'name') { once(); st.own.size = v; clearTimeout(typing); typing = setTimeout(() => { paint(); ring(); }, 30); return; } const o = item(), k = kind(); if (!k) return; hand.s[k] = v / 100; if (o) { once(); const m = view.middle(o); o.s = v / 100; const n = view.middle(o); o.x += m.x - n.x; o.y += m.y - n.y; view.nudge(chosen); ring(); } });
$('#rot').addEventListener('input', (e) => { const v = +e.target.value * -Math.PI / 180, o = item(); if (o) { once(); const m = view.middle(o); o.r = v; const n = view.middle(o); o.x += m.x - n.x; o.y += m.y - n.y; view.nudge(chosen); ring(); } else hand.r = v; });
for (const id of ['#size', '#rot']) $(id).addEventListener('change', () => { held = false; proUi(); draftNow(); });
function setPro(on) {
  if (on === pro || !view) return; brush = chosen = null; say('');
  if (on) { if (!has()) { say(st.name.trim() ? T().letters : T().need); $('#name').focus(); return; } const from = { style: st.style, theme: st.theme, seed: st.seed, tpl: st.tpl }; if (setPro.own && setPro.was === simple()) Object.assign(st, setPro.look, { own: setPro.own }); else { if (setPro.own) history.push(JSON.stringify({ ...setPro.look, font: st.font, own: setPro.own })); st.own = view.unpack(); } setPro.back = from; tab = 'flowers'; view.still(); }
  else { setPro.own = st.own; setPro.look = { style: st.style, theme: st.theme }; if (setPro.back) Object.assign(st, setPro.back); st.own = null; store.set('panno-draft', ''); setPro.was = simple(); }
  pro = on; view.turn(0, 0); update(); proUi(); fold(false);
}
document.querySelectorAll('[data-pro]').forEach((b) => { b.onclick = () => setPro(!!b.dataset.pro); });
/** Картинки шаблонов. */
function cards() { $('#cards').replaceChildren(...TEMPLATES.map((t, i) => { const b = el('button', { type: 'button', onclick: () => useTpl(i) }, el('img', { src: `img/t-${t.id}.webp?v=2`, alt: '', width: 400, height: 500, loading: 'lazy' }), T().tpl[t.id]); if (!st.own && i === (st.tpl || 0)) b.setAttribute('aria-current', 'true'); return b; })); }
function useTpl(i) {
  const t = TEMPLATES[i]; $('#tpl-dlg').close(); if (pro) keep(); chosen = brush = null; Object.assign(st, { tpl: i, style: t.style, theme: t.theme, font: t.font, seed: 1, own: null }); picked[t.style] = t.theme; update();
  if (pro) { setPro.back = { style: st.style, theme: st.theme, seed: 1, tpl: i }; st.own = view.unpack(); changed(); } view?.play().then(ring);
}
$('#tplb').onclick = () => { cards(); $('#tpl-dlg').showModal(); }; $('#tpl-dlg').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

/* ---------- указатель: в «Готовых» поворачивает, в «Продвинутом» ставит и двигает ---------- */
let grab = null; const inside = (g) => { const [W, H] = view.size; return Math.abs(g.x) < W / 2 + 0.5 && Math.abs(g.y) < H / 2 + 0.5; };
canvas.addEventListener('pointerdown', (e) => {
  if (document.activeElement !== document.body) document.activeElement?.blur?.(); if (!view || grab || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* указатель уже отпущен */ }
  if (!making()) { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, a: view.angle }; return; }
  const g = view.point(e.clientX, e.clientY); say(''); if (!g) return;
  if (brush) { if (!inside(g)) return; const i = putAt(brush, g.x, g.y); if (i < 0) return; const o = st.own.items[i]; grab = { id: e.pointerId, i, dx: o.x - g.x, dy: o.y - g.y, kept: true, fresh: true, x: e.clientX, y: e.clientY }; return; }
  let i = view.pick(e.clientX, e.clientY); if (chosen !== null && i !== null && chosen !== i) { const f = view.frame(chosen); if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < Math.min(f.w, f.h) * 0.36) i = chosen; } // выбранное держим, даже если его закрыли соседи
  if (i !== chosen) choose(i); if (i === null) return; const o = i === 'text' ? { x: st.own.tx, y: st.own.ty } : st.own.items[i]; grab = { id: e.pointerId, i, dx: o.x - g.x, dy: o.y - g.y, x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', (e) => {
  if (!view) return; const s = Math.min(innerWidth, 900) * 0.5;
  if (pro && html.dataset.mode === 'make') {
    if (!grab || grab.id !== e.pointerId) return; if (!grab.moved && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 5) return; const g = view.point(e.clientX, e.clientY), [W, H] = view.size; if (!g) return; if (!grab.kept) { keep(); grab.kept = true; } grab.moved = true;
    const x = near(g.x + grab.dx, [-W / 2 - 0.3, W / 2 + 0.3]), y = near(g.y + grab.dy, [-H / 2 - 0.3, H / 2 + 0.3]); if (grab.i === 'text') { st.own.tx = x; st.own.ty = y; } else { const o = st.own.items[grab.i]; o.x = x; o.y = y; if (grab.fresh) o.z = over(o); } view.nudge(grab.i); ring(); return;
  }
  if (grab) view.turn(grab.a[0] - (e.clientX - grab.x) / s, grab.a[1] + (e.clientY - grab.y) / s); else if (e.pointerType === 'mouse') view.turn(-(e.clientX / innerWidth - 0.5) * 1.3, (e.clientY / innerHeight - 0.45) * 1.2);
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (grab && grab.id !== e.pointerId) return; if (grab?.moved && pro) { proUi(); draftNow(); } grab = null; });
canvas.addEventListener('pointerleave', () => { if (!grab && !pro) view?.turn(0, 0); });
/* точка на рамке: размер и поворот сразу */
let twist = null; const knob = $('#knob');
knob.addEventListener('pointerdown', (e) => { const f = view.frame(chosen), o = item(); knob.setPointerCapture(e.pointerId); keep(); twist = { x: f.x, y: f.y, d: Math.hypot(e.clientX - f.x, e.clientY - f.y), a: Math.atan2(e.clientY - f.y, e.clientX - f.x), s: o ? o.s : st.own.size, r: o?.r }; });
knob.addEventListener('pointermove', (e) => {
  if (!twist) return; const q = Math.hypot(e.clientX - twist.x, e.clientY - twist.y) / Math.max(10, twist.d), o = item(); if (!o) { st.own.size = Math.round(near(twist.s * q, RANGE.size)); paint(); ring(); $('#size').value = st.own.size; return; }
  const m = view.middle(o); o.s = near(twist.s * q, o.k === 'ladybird' ? [0.15, 0.6] : [0.2, 2]); o.r = twist.r - (Math.atan2(e.clientY - twist.y, e.clientX - twist.x) - twist.a); const n = view.middle(o); o.x += m.x - n.x; o.y += m.y - n.y; hand.s[o.k] = o.s; view.nudge(chosen); ring();
});
for (const n of ['pointerup', 'pointercancel']) knob.addEventListener(n, () => { if (twist) { twist = null; proUi(); draftNow(); } });
addEventListener('keydown', (e) => {
  if (!making() || document.querySelector('dialog[open]') || e.target.matches?.('input,textarea')) return; if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); $('#undo').click(); return; }
  if (e.key === 'Escape') { brush = null; choose(null); return; } const o = item(), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (chosen === null) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { if (o) { e.preventDefault(); act('remove'); } } else if (d) { e.preventDefault(); if (!e.repeat) keep(); const q = e.shiftKey ? 0.4 : 0.08; if (o) { o.x = near(o.x + d[0] * q, [-6, 6]); o.y = near(o.y + d[1] * q, [-6, 6]); } else { st.own.tx = near(st.own.tx + d[0] * q, [-6, 6]); st.own.ty = near(st.own.ty + d[1] * q, [-6, 6]); } view.nudge(chosen); ring(); draftNow(); }
});

/* ---------- отправка ---------- */
const dlg = $('#dlg'), link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: st.name.trim() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keepGift('panno', st.name, link()); // подарок попадает в «Мои подарки» на главной
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#next').onclick = () => { if (!has()) { say(st.name.trim() ? T().letters : T().need); $('#name').focus(); return; } say(''); say('', '#dlg-status'); dlg.showModal(); };
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
$('#send').onclick = () => go('https://wa.me/?text=' + encodeURIComponent(T().wa(st.name.trim(), mine()) + srok.note()));
$('#copy').onclick = async () => { const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied, '#dlg-status'); } catch { say(T().manual, '#dlg-status'); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#dlg-status').append(ta); ta.select(); } };
/** Картинка: панно, слова и логотип магазина. */
async function picture(W, H, area, f) {
  const c = await view.snapshot(W, H, area, f); await sign(c.getContext('2d'), W, H, area); return c;
}
/** Слова и логотип поверх панно. */
async function sign(g, W, H, area) {
  const pale = PALE[st.theme], words = st.text.trim(); g.fillStyle = pale || '#fff'; g.textAlign = 'center';
  if (H > W && words) {
    await document.fonts.load('46px Yeseva', words); let size = 54, lines; do { g.font = `${size}px Yeseva`; lines = ['']; for (const w of words.split(/\s+/)) { const t = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > W * 0.84 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; } size -= 4; } while (lines.length > 3 && size > 30);
    lines.slice(0, 4).forEach((t, i) => g.fillText(t, W / 2, area.y + area.h + 74 + i * (size + 4) * 1.25));
  }
  const im = new Image(); im.src = pale ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) { const w = H > W ? 230 : 170; g.drawImage(im, W > H ? W - w - 34 : (W - w) / 2, H - w * 0.5125 - (H > W ? 70 : 26), w, w * 0.5125); }
}
const give = (b, name, done) => video.give(b, name, { box: $('#dlg-status'), take: T().take, done });
let busy = false;
async function save(name, ...size) {
  if (busy || !view) return; busy = true; $('#story').disabled = $('#card').disabled = true; say(T().drawing, '#dlg-status'); await new Promise((ok) => setTimeout(ok, 60));
  try {
    const c = await picture(...size), b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)); if (!b) throw new Error('blob'); await give(b, name, T().saved);
  } catch (e) { console.warn(e); say(T().fail, '#dlg-status'); }
  busy = false; $('#story').disabled = $('#card').disabled = false;
}
/* карточка с QR в живой букет: панно кадрируется под неё */
$('#qr').onclick = async () => { if (busy || !view) return; say('', '#dlg-status'); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: st.name.trim(), lang, picture: (w, h) => view.snapshot(w, h, { x: 20, y: 12, w: w - 40, h: h - 24 }, 'wide') }); };
$('#story').onclick = () => save('panno-story.jpg', 1080, 1920, { x: 30, y: 110, w: 1020, h: 1400 }, 'tall');
/* видео 720×1280: цветы слетаются вокруг имени под музыкальную шкатулку. Кнопка видна, только если браузер умеет записывать. */
dlg.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
$('#film').onclick = async () => {
  if (busy || !view) return; const W = 720, H = 1280, area = { x: 20, y: 73, w: 680, h: 933 }; let shot = null, tune = null; busy = dlg.inert = true; say(T().filming, '#dlg-status'); $('#c').classList.add('filming');
  try {
    if (sound) tune = music; const voice = tune?.track() || null;
    const top = el('canvas', { width: W, height: H }), o = top.getContext('2d'); o.scale(W / 1080, W / 1080); await sign(o, 1080, 1920, { x: 30, y: 110, w: 1020, h: 1400 }); shot = view.film(W, H, area, 'tall');
    const b = await video.record({ w: W, h: H, seconds: 8, voice, start: () => tune?.play('canon'), draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 2.8) / 0.9)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; dlg.inert = false; await give(b, `panno.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm, '#dlg-status'); }
  shot?.done(); tune?.stop(); $('#c').classList.remove('filming'); busy = dlg.inert = false; fit();
};
$('#card').onclick = () => save('panno.jpg', 1800, 1300, { x: 30, y: 30, w: 1740, h: 1160 }, 'wide');

/* ---------- получатель ---------- */
let sound = store.get('imya-sound') !== '0'; const music = musicBox(), play = () => { music.play('canon'); return view?.play(); }; music.on = sound;
const soundUi = () => { const b = $('#sound'); b.setAttribute('aria-pressed', String(sound)); b.title = sound ? T().soundOn : T().soundOff; b.setAttribute('aria-label', b.title); };
$('#sound').onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sound; if (sound && html.dataset.mode === 'read') music.play('canon'); soundUi(); };
document.addEventListener('visibilitychange', () => music.hush(document.hidden));
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#after').hidden = m !== 'read'; if (view && m !== 'make') view.turn(0, 0); ring(); requestAnimationFrame(fit); }
function fill() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#after-text').textContent = st.text.trim(); $('#after-from').textContent = st.from.trim() ? T().by(st.from.trim()) : '';
  const b = (textContent, onclick, ghost) => el('button', { type: 'button', className: ghost ? 'btn ghost' : 'btn', textContent, onclick }), again = b(T().again, play, true);
  $('#after-acts').replaceChildren(...(base === 'letter' ? [b(T().own, reply), thanks(lang, 'btn ghost'), again, b(T().shop, () => go(SHOP), true)] : [b(T().back, back), again]));
}
function closed() { dlg.close(); fill(); view?.hide(); mode('closed'); $('#open').focus({ preventScroll: true }); }
$('#open').onclick = async () => { mode('read'); $('#after').style.visibility = 'hidden'; fit(); await play(); if (html.dataset.mode !== 'read') return; const a = $('#after'); a.hidden = true; a.style.visibility = ''; void a.offsetWidth; a.hidden = false; a.focus({ preventScroll: true }); };
$('#preview').onclick = closed;
function back() { music.stop(); $('#after').style.visibility = ''; view?.still(); mode('make'); $('#next').focus(); }
function reply() { music.stop(); const to = [...st.from.trim()].slice(0, LIMIT.name).join(''); Object.assign(st, { name: to, text: '', from: store.get('panno-from') || '', seed: st.seed % 255 + 1 }); $('#name').value = st.name; $('#text').value = ''; $('#from').value = st.from; base = 'make'; pro = !!st.own; if (pro) setPro.back = { style: st.style, theme: st.theme, seed: st.seed, tpl: 0 }; window.history.replaceState(null, '', './'); mode('make'); update(); proUi(); view?.still(); srok.mount($('#from').closest('label'), lang); $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; for (const [id, t] of [['#dlg-x', T().close], ['#tpl-x', T().close], ['#undo', T().undo], ['#clear', T().clear]]) { $(id).title = t; $(id).setAttribute('aria-label', t); }
  soundUi(); say(''); proUi(); fold($('#tools').classList.contains('folded')); panel(); fill();
  if (base === 'make') srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(lang); if (!given && query.get('k')) say(T().broken); mode(given ? 'closed' : 'make'); update(); if (given) srok.gate({ lang, name: st.name.trim(), from: st.from });
try {
  const [{ createScene, COLORS, tint }, data] = await Promise.all([import('./scene.js?v=6'), fetch('fonts.json?v=2').then((r) => r.json())]);
  palette = COLORS; tints = tint; fonts = data; view = await createScene(canvas, fonts, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches }); window.panno = view;
  if (html.dataset.mode === 'closed') view.hide(); fit(); view.set({ ...st, name: shown() }); if (html.dataset.mode === 'make') view.play(); proUi(); addEventListener('resize', () => { proUi(); fold($('#tools').classList.contains('folded')); }); new ResizeObserver(fit).observe($('#frame')); html.classList.add('live3d'); $('#film').hidden = !video.mime;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = $('#plain').hidden = false; $('#story').hidden = $('#card').hidden = $('#qr').hidden = true; html.classList.add('no3d'); if (!given) st.own = null; pro = false; proUi(); }
