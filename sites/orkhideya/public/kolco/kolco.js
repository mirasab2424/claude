// «Кольцо в розах»: предложение руки и сердца. Собрать, отправить ссылкой, открыть коробочку и ответить. Без WebGL2 работает как письмо.
import { JEWELS, METALS, STONES, CUTS, SHAPES, VELVETS, TONES, FONTS, SCENES, TUNES, LIMIT, LISTS, encode, decode, digits } from './codec.js?v=1';
import { box } from '../shar/music.js?v=5';
import * as video from '../assets/video.js?v=1';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Аружан', asks: ['Ты выйдешь за меня?', 'Поженимся?', 'Будешь моей женой?', 'Будем вместе всегда?'], wish: 'Я хочу просыпаться рядом с тобой каждый день.',
    jewel: { solitaire: 'Классика', halo: 'В ореоле', pave: 'С дорожкой', trinity: 'Три камня', flower: 'Цветок', earrings: 'Серьги' }, metal: { gold: 'Жёлтое золото', rose: 'Розовое золото', white: 'Белое золото' }, stone: { diamond: 'Бриллиант', sapphire: 'Сапфир', emerald: 'Изумруд', ruby: 'Рубин', pink: 'Розовый' }, cut: { round: 'Круглая', oval: 'Овал', cushion: 'Кушон', emerald: 'Прямоугольная' }, shape: { square: 'Квадратная', round: 'Круглая', octagon: 'Восьмигранная' }, velvet: { wine: 'Винный', navy: 'Синий', emerald: 'Изумрудный', black: 'Чёрный', blush: 'Розовый', cream: 'Кремовый' }, tone: { red: 'Красные', blush: 'Розовые', white: 'Белые', lilac: 'Сиреневые', peach: 'Персиковые' }, font: { script: 'От руки', italic: 'Курсив', serif: 'Классика' }, scene: { evening: 'Вечер', garden: 'Сад', night: 'Ночь', morning: 'Утро' }, tune: { canon: 'Канон Пахельбеля', elise: '«К Элизе»', spring: '«Весна» Вивальди', silent: '«Тихая ночь»', none: 'Без мелодии' },
    cover: (n) => (n ? `${n}, эта коробочка для вас` : 'Эта коробочка для вас'), by: (n) => n, wa: (n, u) => `${n}, для вас маленькая коробочка. Откройте её, когда будете одни: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, оно будет внутри крышки.', needAsk: 'Напишите вопрос, который увидит получатель.', badPhone: 'Проверьте номер: например, +7 700 123 45 67. Или оставьте поле пустым.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, подождите 14 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    yes: 'Да!', wait: 'Мне нужно время', won: 'Это «Да»!', wonBy: (a, b) => (b ? `${a} и ${b}` : a), tell: 'Отправить ответ', tellYes: (ask) => `Да! 💍 Мой ответ на вопрос «${ask}»: да.`, calm: 'Спешить не нужно', calmS: 'Кольцо подождёт. Ответить можно в любой день, ссылка не пропадёт.', talk: 'Написать сообщение', tellWait: () => 'Мне очень приятно. Дай мне немного времени, хорошо?', again: 'Вернуться к вопросу', toi: 'Сделать приглашение на свадьбу',
    play: 'Открыть коробочку', shut: 'Закрыть коробочку', back: 'Вернуться к кольцу', shop: 'Живые розы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Готовлю предложение и хочу букет к этому дню:', flowers: 'розы', ask: 'Подскажите, пожалуйста, какой букет можно собрать и сколько он стоит.', see: 'Посмотреть цвета', broken: 'Ссылка повреждена, поэтому коробочка не открылась. Можно собрать новую.' },
  kz: { title: 'Раушандағы сақина — «Орхидея», Тараз', sample: 'Аружан', asks: ['Маған тұрмысқа шығасың ба?', 'Үйленейік пе?', 'Жарым боласың ба?', 'Әрқашан бірге боламыз ба?'], wish: 'Мен әр таңды сенімен бірге қарсы алғым келеді.',
    jewel: { solitaire: 'Классика', halo: 'Шеңберлі', pave: 'Ұсақ тасты', trinity: 'Үш тас', flower: 'Гүл', earrings: 'Сырға' }, metal: { gold: 'Сары алтын', rose: 'Қызғылт алтын', white: 'Ақ алтын' }, stone: { diamond: 'Бриллиант', sapphire: 'Сапфир', emerald: 'Зүмірет', ruby: 'Рубин', pink: 'Қызғылт' }, cut: { round: 'Дөңгелек', oval: 'Сопақ', cushion: 'Кушон', emerald: 'Тік бұрышты' }, shape: { square: 'Шаршы', round: 'Дөңгелек', octagon: 'Сегіз қырлы' }, velvet: { wine: 'Шарап түсті', navy: 'Көк', emerald: 'Зүмірет', black: 'Қара', blush: 'Қызғылт', cream: 'Крем түсті' }, tone: { red: 'Қызыл', blush: 'Қызғылт', white: 'Ақ', lilac: 'Күлгін', peach: 'Шабдалы түсті' }, font: { script: 'Қолжазба', italic: 'Көлбеу', serif: 'Классика' }, scene: { evening: 'Кеш', garden: 'Бақ', night: 'Түн', morning: 'Таң' }, tune: { canon: 'Пахельбель каноны', elise: '«Элизаға»', spring: 'Вивальди, «Көктем»', silent: '«Тыныш түн»', none: 'Әуенсіз' },
    cover: (n) => (n ? `${n}, бұл қорапша сізге` : 'Бұл қорапша сізге'), by: (n) => n, wa: (n, u) => `${n}, сізге кішкентай қорапша бар. Оны жалғыз қалғанда ашыңыз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол қақпақтың ішінде тұрады.', needAsk: 'Алушы көретін сұрақты жазыңыз.', badPhone: 'Нөмірді тексеріңіз: мысалы, +7 700 123 45 67. Немесе өрісті бос қалдырыңыз.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 14 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    yes: 'Иә!', wait: 'Маған уақыт керек', won: 'Жауабы — «Иә»!', wonBy: (a, b) => (b ? `${a} және ${b}` : a), tell: 'Жауапты жіберу', tellYes: (ask) => `Иә! 💍 «${ask}» деген сұраққа жауабым: иә.`, calm: 'Асығудың қажеті жоқ', calmS: 'Сақина күте тұрады. Кез келген күні жауап беруге болады, сілтеме жоғалмайды.', talk: 'Хабарлама жазу', tellWait: () => 'Маған өте жағымды. Аздап уақыт берші, жақсы ма?', again: 'Сұраққа оралу', toi: 'Үйлену тойына шақыру жасау',
    play: 'Қорапшаны ашу', shut: 'Қорапшаны жабу', back: 'Сақинаға оралу', shop: 'Тірі раушандар', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Ұсыныс жасауға дайындалып жатырмын, сол күнге гүлдесте керек:', flowers: 'раушандар', ask: 'Қандай гүлдесте жинауға болатынын және бағасын айтып жіберіңізші.', see: 'Түстерін қарау', broken: 'Сілтеме бүлінген, сондықтан қорапша ашылмады. Жаңасын жинауға болады.' },
};
const KZ = { mSur: 'Тосынсый салынған қораптар', others: 'Тағы сыйлықтар', mToi: 'Тойға шақыру', mCard: 'Көлемді ашықхат', mShar: 'Шыны астындағы гүлдер', navName: 'Есімнен гүлдесте', navToi: 'Тойға шақыру', navContacts: 'Байланыс', who: 'Раушандағы сақина', nogl: 'Бұл браузер сақинаны 3D түрінде көрсете алмайды. Ұсынысты бәрібір жинап, жіберуге болады.', open: 'Қорапшаны ашу', name: 'Қақпақ ішіндегі есім', ask: 'Сұрағыңыз', jewel: 'Ішінде не бар', metal: 'Металл', stone: 'Тас', cut: 'Қырлануы', velvet: 'Барқыт', shape: 'Қорапша', tone: 'Айналасындағы раушандар', scene: 'Орны', font: 'Әріптер', tune: 'Әуен', text: 'Бірнеше сөз', from: 'Кімнен', phone: 'Жауап келетін WhatsApp нөміріңіз', phoneS: '«Иә» деген жауап сізге хабарлама болып келеді. Нөмірді сілтемесі бар әр адам көреді.', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Ұсынысқа тірі раушандар', liveS: 'Дүкенге раушан түсін көрсетіп, сол күнге гүлдесте сұраңыз. Сақинаны дүкен сатпайды.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Ұсыныс тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOT = { metal: { gold: '#e0a743', rose: '#d98d70', white: '#d8dbe2' }, stone: { diamond: '#eef3fb', sapphire: '#1d3fb8', emerald: '#0f8a4f', ruby: '#c30f35', pink: '#f59bbf' }, velvet: { wine: '#6d0c26', navy: '#152457', emerald: '#0d4633', black: '#17141b', blush: '#d3909c', cream: '#e4d6c2' }, tone: { red: '#b01228', blush: '#ea9ab4', white: '#fbf6ee', lilac: '#a583cc', peach: '#f8bd97' } };
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
const START = { jewel: 'solitaire', metal: 'gold', stone: 'diamond', cut: 'round', shape: 'square', velvet: 'wine', tone: 'red', font: 'script', scene: 'evening', tune: 'canon' };
const st = { ...START, name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('imya-from') || '', ask: T().asks[0], text: T().wish, phone: store.get('kolco-phone') || '', ...(given || {}) };
if (!given) for (const [k, l] of LISTS) if (l.includes(query.get(k))) st[k] = query.get(k);
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = ''; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const snd = box(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; snd.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const play = () => { if (sound && st.tune !== 'none') snd.play(st.tune); }, soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); snd.on = sound; if (sound && view?.info().open > 0.1 && html.dataset.mode !== 'make') play(); soundUi(); };
document.addEventListener('visibilitychange', () => snd.hush(document.hidden));

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('kolco', shown(), link()); // подарок попадает в «Мои подарки» на главной
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id, choose = (key, k) => { st[key] = k; update(); if (key === 'tune') { snd.stop(); play(); } else { over(); view?.lid(1); foldUi(); } };
  const row = (key, list) => $(`#${key === 'scene' ? 'where' : key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => choose(key, k) }); if (DOT[key]) { const i = el('i'); i.style.setProperty('--c', DOT[key][k]); b.append(i); } if (key === 'jewel') b.append(el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 300, height: 300, loading: 'lazy' })); b.append(T()[key][k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  row('jewel', JEWELS); row('metal', METALS); row('stone', STONES); row('cut', CUTS); row('shape', SHAPES); row('velvet', VELVETS); row('tone', TONES); row('font', FONTS); row('scene', SCENES); row('tune', TUNES); $('#cut-f').hidden = st.jewel === 'earrings';
  $('#asks').replaceChildren(...T().asks.map((x) => { const b = el('button', { type: 'button', textContent: x, onclick: () => { st.ask = $('#ask').value = x; drawPanel(); } }); b.setAttribute('aria-pressed', String(st.ask.trim() === x)); return b; }));
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
const look = () => ({ ...Object.fromEntries(LISTS.map(([k]) => [k, st[k]])), name: shown() });
let later = 0; function update() { html.dataset.scene = st.scene; drawPanel(); clearTimeout(later); later = setTimeout(() => view?.set(look()), 20); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }

/* ---------- крышка ---------- */
let turn = 0; const over = () => { turn++; view?.joy(false); };
const foldUi = () => { const b = $('#fold'), on = view?.isOpen; b.textContent = on ? T().shut : T().play; };
$('#fold').onclick = () => { over(); const on = view.isOpen; view.lid(on ? 0 : 1); if (on) snd.stop(); else play(); foldUi(); };

$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text; $('#ask').value = st.ask; $('#phone').value = digits(st.phone) ? `+${digits(st.phone)}` : st.phone; let typing = 0;
$('#others').onclick = (e) => { const a = e.target.closest('a'); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = st.name.trim() ? `?n=${encodeURIComponent(st.name.trim())}` : ''; a.href = u.href; } }; // имя переходит вместе с человеком
$('#name').addEventListener('input', (e) => { st.name = e.target.value; clearTimeout(typing); typing = setTimeout(() => { view?.lid(1); view?.set(look()); }, 250); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#ask').addEventListener('input', (e) => { st.ask = e.target.value; drawPanel(); });
$('#phone').addEventListener('input', (e) => { st.phone = e.target.value; store.set('kolco-phone', st.phone); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });

const say = (text) => { $('#status').textContent = text; }, ready = () => { const stop = (x, id) => { say(x); $(id).focus(); return false; }; if (!st.name.trim()) return stop(T().need, '#name'); if (!st.ask.trim()) return stop(T().needAsk, '#ask'); if (st.phone.trim() && !digits(st.phone)) return stop(T().badPhone, '#phone'); return true; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(shown(), mine()) + srok.note())); } };
$('#copy').onclick = async () => { if (!ready()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/** Заявка: цвет роз и ссылка на вид, без имени, вопроса и личного текста. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = '?' + LISTS.filter(([k]) => k !== 'tune').map(([k]) => `${k}=${st[k]}`).join('&'); const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.tone[st.tone]} ${t.flowers}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await nap(40); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'kolco.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Вопрос, слова и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'); g.scale(k, k); await Promise.all([document.fonts.load('44px Golos', 'Аә'), document.fonts.load('90px Yeseva', 'Аә')]);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; if (st.scene === 'morning') g.fillStyle = '#4a0d3a'; else { g.shadowColor = '#0a0410'; g.shadowBlur = 24 * k; }
  const wrap = (text, wide) => { const out = []; for (const par of text.split('\n')) { let l = ''; for (const w of par.split(' ')) { if (l && g.measureText(`${l} ${w}`).width > wide) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) out.push(l); } return out; };
  let px = 96, L; for (const [rows, least] of [[1, 74], [2, 44]]) { px = 100; do { px -= 4; g.font = `${px}px Yeseva`; L = wrap(st.ask.trim(), 980); } while (px > least && L.length > rows); if (L.length <= rows) break; } let y = 1440; L.forEach((l) => { g.fillText(l, W / 2, y); y += px * 1.16; }); g.font = '500 42px Golos'; wrap(st.text.trim(), 860).slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, y + 6 + i * 58));
  const im = new Image(); im.src = st.scene === 'morning' ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 130, 1740, 260, 133); return c;
}
const SPOT = { x: 20, y: 200, w: 1040, h: 1150 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(view.snapshot(1080, 1920, SPOT), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { return view ? view.snapshot(w, h, { x: 30, y: 24, w: w - 60, h: h - 40 }) : el('canvas', { width: w, height: h }); } }); };

/* видео: 14 секунд, 720×1280: крышка, кольцо, лепестки */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming'); over(); view.lid(1, true);
  try {
    const voice = sound && st.tune !== 'none' ? snd.track() : null, top = await words(1080, 1920, k); shot = view.film(720, 1280, spot);
    const b = await video.record({ w: 720, h: 1280, seconds: 14, voice, start: () => { if (voice) play(); }, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 2.6) / 1)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `kolco.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  snd.stop(); shot?.done(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; $('#fold').hidden = false; foldUi(); fit();
};

/* ---------- у получателя: открыть, прочитать вопрос, ответить ---------- */
let said = ''; function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = true; scrollTo(0, 0); requestAnimationFrame(fit); }
const tell = (text) => go(`https://wa.me/${digits(st.phone)}?text=${encodeURIComponent(text)}`), btn = (cls, text, f) => el('button', { type: 'button', className: cls, textContent: text, onclick: f });
function fillCard() {
  const t = T(), from = st.from.trim(), mineToo = base === 'make' ? [btn('link', t.back, back)] : []; $('#cover-from').textContent = t.cover(shown());
  $('#card-ask').textContent = said === 'yes' ? t.won : said === 'wait' ? t.calm : st.ask.trim() || t.asks[0]; $('#card-text').textContent = said === 'yes' ? t.wonBy(shown(), from) : said === 'wait' ? t.calmS : st.text.trim(); $('#card-from').textContent = said ? '' : from;
  $('#card-acts').replaceChildren(...(said === 'yes' ? [btn('btn', t.tell, () => tell(t.tellYes(st.ask.trim()))), btn('btn ghost', t.toi, () => { const u = new URL('../toi/', location.href); u.search = `?event=wedding${lang === 'kz' ? '&lang=kz' : ''}`; go(u.href); }), ...(base === 'letter' ? [btn('link', t.shop, order)] : [])] : said === 'wait' ? [btn('btn', t.again, () => answer('')), btn('btn ghost', t.talk, () => tell(t.tellWait()))] : [btn('btn yes', t.yes, () => answer('yes')), btn('btn ghost', t.wait, () => answer('wait'))]), ...mineToo);
}
/** Ответ: «yes» — кольцо взлетает и сыплются лепестки, «wait» — спокойное «не спешите», пусто — снова вопрос. */
function answer(x) { said = x; view?.joy(x === 'yes'); fillCard(); const c = $('#card'); c.classList.remove('rise'); void c.offsetWidth; c.classList.add('rise'); under(c); c.focus({ preventScroll: true }); if (x === 'yes') snd.chime(); }
function letter() { over(); said = ''; snd.stop(); fillCard(); view?.lid(0, true); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
function under(e) { e.hidden = false; html.style.setProperty('--card', Math.min(e.offsetHeight - 14, innerHeight * 0.6) + 'px'); fit(); }
async function run() {
  const card = $('#card'); fillCard(); mode('open'); card.classList.remove('rise');
  if (view) { under(card); card.hidden = true; const me = ++turn; play(); view.lid(1); await nap(calm ? 300 : 2900); if (me !== turn || html.dataset.mode !== 'open') return; } else play();
  under(card); card.classList.add('rise'); card.focus({ preventScroll: true });
}
const reveal = () => { if (html.dataset.mode === 'closed') run(); };
$('#open').onclick = reveal; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function back() { over(); said = ''; snd.stop(); view?.lid(1); $('#fold').hidden = !view; foldUi(); mode('make'); $('#preview').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (!given) { for (const u of [UI.ru, UI.kz]) { if (u.asks.includes(st.ask)) st.ask = $('#ask').value = UI[l].asks[u.asks.indexOf(st.ask)]; if (st.text === u.wish) st.text = $('#text').value = UI[l].wish; } } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; $('#phone').placeholder = '+7 700 123 45 67'; soundUi(); foldUi(); update(); fillCard();
  if (!given) srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const [{ createScene }, fonts] = await Promise.all([import('./scene.js?v=2'), fetch('../panno/fonts.json?v=2').then((r) => r.json())]); view = await createScene($('#c'), fonts, { calm });
  view.ontap(() => { if (html.dataset.mode === 'closed') reveal(); }); view.set(look()); view.lid(html.dataset.mode === 'closed' ? 0 : 1, true); if (html.dataset.mode === 'open') run(); fillCard(); new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime || calm; $('#fold').hidden = false; foldUi();
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#qr').hidden = $('#fold').hidden = true; }
