// «Музыкальная шкатулка»: собрать, отправить ссылкой, завести ключом. Без WebGL2 работает как письмо.
import { thanks } from '../assets/spasibo.js?v=1';
import { BODIES, ORNAMENTS, LININGS, FIGURES, TONES, FONTS, SCENES, TUNES, LIMIT, LISTS, encode, decode } from './codec.js?v=1';
import { sounds } from './sound.js?v=1';
import * as video from '../assets/video.js?v=1';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Аружан',
    figure: { rose: 'Роза', dancer: 'Балерина', heart: 'Сердце из роз', orchid: 'Орхидея', sakura: 'Сакура', tulips: 'Тюльпаны', basket: 'Корзина', arch: 'Арка с кольцами', bear: 'Мишка', spruce: 'Ёлка', yurt: 'Юрта' }, body: { walnut: 'Орех', black: 'Чёрный лак', ivory: 'Слоновая кость', wine: 'Винный', emerald: 'Изумрудный', blush: 'Пудровый', navy: 'Синий' }, lining: { wine: 'Винный', emerald: 'Изумрудный', navy: 'Синий', blush: 'Розовый', cream: 'Кремовый' }, ornament: { vine: 'Цветущая ветка', frame: 'Классика', horns: 'Қошқар мүйіз' }, tone: { red: 'Красные', blush: 'Розовые', white: 'Белые', lilac: 'Сиреневые', sunny: 'Солнечные' }, font: { script: 'От руки', italic: 'Курсив', serif: 'Классика' }, scene: { evening: 'Вечер', garden: 'Сад', night: 'Ночь', morning: 'Утро' }, tune: { elise: '«К Элизе»', canon: 'Канон Пахельбеля', spring: '«Весна» Вивальди', silent: '«Тихая ночь»', birthday: 'С днём рождения', jingle: 'Jingle Bells' },
    wish: { evening: 'Пусть эта мелодия напоминает, как вы дороги.', garden: 'Пусть в вашем доме всегда цветут цветы и звучит музыка.', night: 'Пусть вам снятся самые добрые сны.', morning: 'Пусть каждый день начинается с хорошей мелодии.' },
    cover: (n) => (n ? `Шкатулка для вас. От кого: ${n}` : 'Шкатулка для вас'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, для вас музыкальная шкатулка. Заведите ключ, и она откроется: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, оно будет внутри крышки.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, подождите 14 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    play: 'Завести', shut: 'Закрыть крышку', more: 'Завести ещё', back: 'Вернуться к шкатулке', own: 'Ответить своей шкатулкой', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравилась шкатулка с цветами:', flowers: 'цветы', ask: 'Подскажите, пожалуйста, какой букет в таких же цветах можно собрать и сколько он стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому шкатулка не открылась. Можно собрать новую.' },
  kz: { title: 'Музыкалық қобдиша — «Орхидея», Тараз', sample: 'Аружан',
    figure: { rose: 'Раушан', dancer: 'Балерина', heart: 'Раушаннан жүрек', orchid: 'Орхидея', sakura: 'Сакура', tulips: 'Қызғалдақтар', basket: 'Себет', arch: 'Сақиналы арка', bear: 'Аю', spruce: 'Шырша', yurt: 'Киіз үй' }, body: { walnut: 'Жаңғақ', black: 'Қара лак', ivory: 'Піл сүйегі', wine: 'Шарап түсті', emerald: 'Зүмірет', blush: 'Опа түсті', navy: 'Көк' }, lining: { wine: 'Шарап түсті', emerald: 'Зүмірет', navy: 'Көк', blush: 'Қызғылт', cream: 'Крем түсті' }, ornament: { vine: 'Гүлді бұтақ', frame: 'Классика', horns: 'Қошқар мүйіз' }, tone: { red: 'Қызыл', blush: 'Қызғылт', white: 'Ақ', lilac: 'Күлгін', sunny: 'Күн түсті' }, font: { script: 'Қолжазба', italic: 'Көлбеу', serif: 'Классика' }, scene: { evening: 'Кеш', garden: 'Бақ', night: 'Түн', morning: 'Таң' }, tune: { elise: '«Элизаға»', canon: 'Пахельбель каноны', spring: 'Вивальди, «Көктем»', silent: '«Тыныш түн»', birthday: 'Туған күнмен', jingle: 'Jingle Bells' },
    wish: { evening: 'Бұл әуен сіздің қаншалықты қымбат екеніңізді еске салсын.', garden: 'Үйіңізде әрдайым гүл өсіп, әуен естілсін.', night: 'Ең жақсы түстер көріңіз.', morning: 'Әр күніңіз жақсы әуеннен басталсын.' },
    cover: (n) => (n ? `Сізге қобдиша. Кімнен: ${n}` : 'Сізге қобдиша'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, сізге музыкалық қобдиша. Кілтін бұраңыз, сонда ол ашылады: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол қақпақтың ішінде тұрады.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 14 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    play: 'Кілтін бұрау', shut: 'Қақпағын жабу', more: 'Тағы бұрау', back: 'Қобдишаға оралу', own: 'Жауапқа қобдиша жіберу', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған гүлді қобдиша ұнады:', flowers: 'гүлдер', ask: 'Осындай түсті қандай гүлдесте жинауға болатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан қобдиша ашылмады. Жаңасын жинауға болады.' },
};
const KZ = { mSur: 'Тосынсый салынған қораптар', others: 'Тағы сыйлықтар', mTort: 'Шамы бар торт', mCard: 'Көлемді ашықхат', mShar: 'Шыны астындағы гүлдер', mSalut: 'Есіммен отшашу', navName: 'Есімнен гүлдесте', navSalut: 'Есіммен отшашу', navContacts: 'Байланыс', who: 'Музыкалық қобдиша', nogl: 'Бұл браузер қобдишаны 3D түрінде көрсете алмайды. Оны бәрібір жинап, жіберуге болады.', open: 'Кілтін бұрау', name: 'Қақпақ ішіндегі есім', figure: 'Кім айналады', tune: 'Әуен', body: 'Корпусы', lining: 'Барқыт', ornament: 'Өрнек', tone: 'Гүлдердің түсі', font: 'Әріптер', scene: 'Қай жерде', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Қобдишаны дүкенге көрсетіп, осындай түсті гүлдесте сұраңыз. Қобдишаның өзін дүкен сатпайды.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Қобдиша тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOT = { body: { walnut: '#5b2f19', black: '#0d0c10', ivory: '#f1e6d2', wine: '#5a0a1e', emerald: '#0c3b2c', blush: '#dfa3a9', navy: '#12204a' }, lining: { wine: '#6d0c26', emerald: '#0e4a35', navy: '#182a63', blush: '#d58c9b', cream: '#e6d5bb' }, tone: { blush: '#ea84a8', red: '#b01228', white: '#fbf6ee', lilac: '#a583cc', sunny: '#f7b13c' } };
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, month = new Date().getMonth();
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
/** К фигурке — подходящая мелодия, пока человек не выбрал свою. */
const SONG = { rose: 'elise', dancer: 'elise', heart: 'canon', orchid: 'canon', sakura: 'spring', tulips: 'spring', basket: 'spring', arch: 'canon', bear: 'birthday', spruce: 'jingle', yurt: 'spring' };
const START = { body: 'walnut', ornament: 'vine', lining: 'wine', figure: month === 11 || month === 0 ? 'spruce' : 'dancer', tone: 'red', font: 'script', scene: 'evening' };
const st = { ...START, tune: '', name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('imya-from') || '', text: T().wish.evening, ...(given || {}) };
if (!given) { for (const [k, l] of LISTS) if (l.includes(query.get(k))) st[k] = query.get(k); st.text = T().wish[st.scene]; } let ownTune = Boolean(st.tune); st.tune ||= SONG[st.figure];
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = ''; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const snd = sounds(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; snd.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); snd.on = sound; if (sound) snd.wake(); soundUi(); };
document.addEventListener('visibilitychange', () => snd.hush(document.hidden));

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('shkatulka', shown(), link()); // подарок попадает в «Мои подарки» на главной
const auto = () => !st.text.trim() || [UI.ru, UI.kz].some((u) => Object.values(u.wish).includes(st.text)); // текст ещё готовый, его можно менять вместе с местом
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id, choose = (key, k) => { const a = key === 'scene' && auto(); st[key] = k; if (a) st.text = $('#text').value = T().wish[k]; if (key === 'tune') ownTune = true; if (key === 'figure' && !ownTune) st.tune = SONG[k]; update(); if (key === 'tune') listen(); };
  const row = (key, list) => $(`#${key === 'scene' ? 'where' : key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => choose(key, k) }); if (DOT[key]) { const i = el('i'); i.style.setProperty('--c', DOT[key][k]); b.append(i); } if (key === 'figure') b.append(el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 300, height: 300, loading: 'lazy' })); b.append(T()[key][k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  row('figure', FIGURES); row('body', BODIES); row('lining', LININGS); row('ornament', ORNAMENTS); row('tone', TONES); row('font', FONTS); row('scene', SCENES); row('tune', TUNES);
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
const look = () => ({ ...Object.fromEntries(LISTS.map(([k]) => [k, st[k]])), name: shown() });
let later = 0; function update() { html.dataset.scene = st.scene; drawPanel(); clearTimeout(later); later = setTimeout(() => view?.set(look()), 20); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }

/* ---------- завод ---------- */
let turn = 0;
/** Ключ крутится, крышка открывается, мелодия играет сама, пока хватает пружины. */
async function play() { const me = ++turn; snd.wake(); view.reset(); await view.wind(3); if (me !== turn) return false; snd.wood(); view.lid(1); return true; }
/** Выбрали мелодию: даём послушать на открытой шкатулке. */
function listen() { if (!view) return; turn++; snd.wake(); view.reset(); view.lid(1); view.wind(1.2).then(foldUi); }
const foldUi = () => { const b = $('#fold'); b.textContent = view?.energy > 0 || view?.playing ? T().shut : T().play; b.dataset.on = view?.energy > 0 ? '1' : ''; };
$('#fold').onclick = async () => { const b = $('#fold'); if (b.dataset.on) { turn++; snd.wood(); view.reset(); view.lid(0); foldUi(); return; } b.hidden = true; view.lid(0); if (!calm) await nap(500); await play(); b.hidden = false; foldUi(); };

$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text; let typing = 0;
$('#others').onclick = (e) => { const a = e.target.closest('a'); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = st.name.trim() ? `?n=${encodeURIComponent(st.name.trim())}` : ''; a.href = u.href; } }; // имя переходит вместе с человеком
$('#name').addEventListener('input', (e) => { st.name = e.target.value; clearTimeout(typing); typing = setTimeout(() => { view?.lid(1); view?.set(look()); }, 250); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });

const say = (text) => { $('#status').textContent = text; }, ready = () => { if (st.name.trim()) return true; say(T().need); $('#name').focus(); return false; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(shown(), mine()) + srok.note())); } };
$('#copy').onclick = async () => { if (!ready()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/** Заявка: цвета и ссылка на вид без имени и личного текста. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = '?' + LISTS.filter(([k]) => k !== 'tune').map(([k]) => `${k}=${st[k]}`).join('&'); const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.tone[st.tone]} ${t.flowers}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await nap(40); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'shkatulka.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Подпись и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'); g.scale(k, k); await document.fonts.load('44px Golos', 'Аә');
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; if (st.scene === 'morning') g.fillStyle = '#4a0d3a'; else { g.shadowColor = '#0a0410'; g.shadowBlur = 22 * k; } g.font = '500 44px Golos'; const lines = []; for (const par of (st.text.trim() || '').split('\n')) { let l = ''; for (const w of par.split(' ')) { if (g.measureText(`${l} ${w}`).width > 860 && l) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lines.push(l); }
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 1450 + i * 60)); const im = new Image(); im.src = st.scene === 'morning' ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1690, 300, 154); return c;
}
const SPOT = { x: 30, y: 300, w: 1020, h: 1060 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(view.snapshot(1080, 1920, SPOT), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { return view ? view.snapshot(w, h, { x: 30, y: 24, w: w - 60, h: h - 40 }) : el('canvas', { width: w, height: h }); } }); };

/* видео: 14 секунд, 720×1280: ключ, крышка, танец */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming'); turn++;
  try {
    const voice = sound ? snd.track() : null, top = await words(1080, 1920, k); shot = view.film(720, 1280, spot);
    const b = await video.record({ w: 720, h: 1280, seconds: 14, voice, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 6) / 1)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `shkatulka.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; $('#fold').hidden = false; foldUi(); fit();
};

/* ---------- шкатулка у получателя: завести, послушать, прочитать ---------- */
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = true; scrollTo(0, 0); requestAnimationFrame(fit); }
function fillCard() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#card-name').textContent = shown(); $('#card-text').textContent = st.text.trim(); $('#card-text').classList.toggle('long', $('#card-text').textContent.length > 90); $('#card-from').textContent = st.from.trim() ? T().by(st.from.trim()) : '';
  $('#card-acts').replaceChildren(...(view ? [el('button', { type: 'button', className: 'btn', textContent: T().more, onclick: more })] : []), ...(base === 'letter' ? [el('button', { type: 'button', className: 'btn ghost', textContent: T().own, onclick: reply }), thanks(lang), el('button', { type: 'button', className: 'link', textContent: T().shop, onclick: order })] : [el('button', { type: 'button', className: 'btn ghost', textContent: T().back, onclick: back })]));
}
/** «Завести ещё»: мелодия продолжается с того же места. */
function more() { snd.wake(); view.wind(Math.max(0.6, 3 * (1 - view.energy))); }
function letter() { turn++; fillCard(); view?.reset(); view?.lid(0, true); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
function under(e) { e.hidden = false; html.style.setProperty('--card', Math.min(e.offsetHeight - 40, innerHeight * 0.5) + 'px'); fit(); }
async function run() {
  const card = $('#card'); fillCard(); mode('open'); card.classList.remove('rise');
  if (view) { under(card); card.hidden = true; if (!await play()) return; const me = turn; await nap(calm ? 300 : 4200); if (me !== turn || html.dataset.mode !== 'open') return; }
  under(card); card.classList.add('rise'); card.focus({ preventScroll: true });
}
const reveal = () => { if (html.dataset.mode === 'closed') run(); };
$('#open').onclick = reveal; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function rest() { turn++; view?.reset(); view?.lid(1); $('#fold').hidden = !view; foldUi(); }
function back() { rest(); mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); rest(); Object.assign(st, { name: [...to].slice(0, LIMIT.name).join(''), text: T().wish[st.scene], from: store.get('imya-from') || '' }); $('#name').value = st.name; $('#text').value = st.text; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); mode('make'); update(); srok.mount($('#from').closest('label'), lang); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (!given && auto()) { st.text = UI[l].wish[st.scene]; $('#text').value = st.text; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; soundUi(); foldUi(); update(); fillCard();
  if (!given) srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const [{ createScene }, fonts] = await Promise.all([import('./scene.js?v=2'), fetch('../panno/fonts.json?v=2').then((r) => r.json())]); view = await createScene($('#c'), fonts, { calm });
  view.onnote(snd.note); view.onclick(snd.click); view.onend(foldUi); view.onkey(() => { snd.wake(); if (html.dataset.mode === 'closed') reveal(); else setTimeout(foldUi, 400); }); view.set(look()); view.lid(html.dataset.mode === 'closed' ? 0 : 1, true); if (html.dataset.mode === 'open') run(); fillCard(); new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime || calm; $('#fold').hidden = false; foldUi();
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#qr').hidden = $('#fold').hidden = true; }
