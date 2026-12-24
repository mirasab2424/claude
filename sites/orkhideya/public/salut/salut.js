// «Салют с именем»: собрать, отправить ссылкой, зажечь. Без WebGL2 работает как письмо.
import { thanks } from '../assets/spasibo.js?v=1';
import { PLACES, COLORS, SHOTS, FONTS, TUNES, LIMIT, encode, decode } from './codec.js?v=1';
import { blasts } from './sound.js?v=1';
import * as video from '../assets/video.js?v=1';
import { box } from '../shar/music.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Орхидея',
    place: { lake: 'Горное озеро', city: 'Город у воды', snow: 'Зимняя деревня', steppe: 'Степь в тюльпанах' }, colors: { gold: 'Золото', rose: 'Розовый', ice: 'Лёд', garden: 'Разноцветный', tulip: 'Тюльпаны' }, shots: { classic: 'Классика', flowers: 'Цветы', hearts: 'Сердца' }, font: { italic: 'Курсив', script: 'От руки', serif: 'Классика' }, tune: { elise: '«К Элизе»', silent: '«Тихая ночь»', jingle: 'Jingle Bells', birthday: 'С днём рождения', spring: '«Весна» Вивальди', canon: 'Канон Пахельбеля', none: 'Только салют' },
    wish: { lake: 'Пусть всё, о чём вы думаете сейчас, сбудется.', city: 'Этот праздник сегодня в вашу честь.', snow: 'С Новым годом! Пусть он будет добрым и ярким.', steppe: 'С праздником! Счастья вам и вашему дому.' },
    cover: (n) => (n ? `В вашу честь салют. От кого: ${n}` : 'В вашу честь салют'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, в вашу честь салют. Откройте и включите звук: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, оно загорится в небе.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, подождите 12 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    run: 'Запустить салют', tap: 'Нажмите на небо, и там раскроется ещё залп.', back: 'Вернуться к салюту', own: 'Ответить своим салютом', again: 'Ещё раз', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравился салют:', ask: 'Подскажите, пожалуйста, какой букет к нему подойдёт и сколько он стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому салют не открылся. Можно собрать новый.' },
  kz: { title: 'Есіммен отшашу — «Орхидея», Тараз', sample: 'Орхидея',
    place: { lake: 'Таудағы көл', city: 'Су жағасындағы қала', snow: 'Қысқы ауыл', steppe: 'Қызғалдақты дала' }, colors: { gold: 'Алтын', rose: 'Қызғылт', ice: 'Мұз', garden: 'Түрлі түсті', tulip: 'Қызғалдақ' }, shots: { classic: 'Классика', flowers: 'Гүлдер', hearts: 'Жүректер' }, font: { italic: 'Көлбеу', script: 'Қолжазба', serif: 'Классика' }, tune: { elise: '«Элизаға»', silent: '«Тыныш түн»', jingle: 'Jingle Bells', birthday: 'Туған күнмен', spring: 'Вивальди, «Көктем»', canon: 'Пахельбель каноны', none: 'Тек отшашу' },
    wish: { lake: 'Қазір ойлап тұрғаныңыздың бәрі орындалсын.', city: 'Бұл мереке бүгін сіздің құрметіңізге.', snow: 'Жаңа жылыңызбен! Ол жақсылық пен жарыққа толы болсын.', steppe: 'Мерекеңізбен! Сізге және үйіңізге бақыт тілейміз.' },
    cover: (n) => (n ? `Сіздің құрметіңізге отшашу. Кімнен: ${n}` : 'Сіздің құрметіңізге отшашу'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, сіздің құрметіңізге отшашу. Ашып, дыбысын қосыңыз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол аспанда жанады.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 12 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    run: 'Отшашуды бастау', tap: 'Аспанды түртіңіз, сол жерде тағы бір отшашу ашылады.', back: 'Отшашуға оралу', own: 'Жауап отшашу жіберу', again: 'Тағы бір рет', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған мына отшашу ұнады:', ask: 'Оған қандай гүлдесте жарасатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан отшашу ашылмады. Жаңасын жинауға болады.' },
};
const KZ = { mBox: 'Музыкалық қобдиша', mTort: 'Шамы бар торт', others: 'Тағы сыйлықтар', mName: 'Есімнен гүлдесте', mPanno: 'Есіммен панно', mCard: 'Көлемді ашықхат', mShar: 'Шыны астындағы гүлдер', navName: 'Есімнен гүлдесте', navCard: 'Көлемді ашықхат', navContacts: 'Байланыс', who: 'Есіммен отшашу', nogl: 'Бұл браузер отшашуды көрсете алмайды. Оны бәрібір жинап, жіберуге болады.', open: 'Жағу', name: 'Аспандағы есім', place: 'Қай жерде', colors: 'Түсі', shots: 'Отшашу түрі', font: 'Әріптер', tune: 'Есім жанғанда', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Отшашуды дүкенге көрсетіп, оған қандай гүлдесте жарасатынын сұраңыз.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Отшашу тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOT = { gold: '#ffc04a', rose: '#ff6f9f', ice: '#8fc6ff', garden: 'conic-gradient(#ff5f86,#ffb14d,#58d6a4,#5fa8ff,#9b7bff,#ff5f86)', tulip: '#ff5a3c' };

const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, month = new Date().getMonth();
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
/** К месту подобраны цвета и мелодия, их потом можно сменить. */
const FIT = { lake: { colors: 'gold', shots: 'classic', tune: 'elise' }, city: { colors: 'garden', shots: 'flowers', tune: 'canon' }, snow: { colors: 'gold', shots: 'classic', tune: 'silent' }, steppe: { colors: 'tulip', shots: 'flowers', tune: 'spring' } };
const START = month === 11 || month === 0 ? 'snow' : month === 2 ? 'steppe' : 'lake', pick = PLACES.includes(query.get('place')) ? query.get('place') : START;
const st = { name: (query.get('n') || '').slice(0, LIMIT.name), from: store.get('imya-from') || '', place: pick, font: 'italic', ...FIT[pick], text: T().wish[pick], ...(given || {}) }; const own = new Set();
for (const [k, l] of [['colors', COLORS], ['shots', SHOTS], ['font', FONTS]]) if (!given && l.includes(query.get(k))) { st[k] = query.get(k); own.add(k); }
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = ''; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const music = box(), sky = blasts(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; music.on = sky.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sky.on = sound; if (sound && lit && st.tune !== 'none') music.play(st.tune); soundUi(); };
let lit = false; document.addEventListener('visibilitychange', () => { music.hush(document.hidden); sky.hush(document.hidden); });

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('salut', shown(), link()); // подарок попадает в «Мои подарки» на главной
const auto = () => !st.text.trim() || [UI.ru, UI.kz].some((u) => Object.values(u.wish).includes(st.text)); // текст ещё готовый, его можно менять вместе с сюжетом
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id;
  const row = (key, list, dots) => $(`#${key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => { st[key] = k; own.add(key); update(); if (key === 'tune') { if (k === 'none') music.stop(); else music.play(k); } } }); if (dots) { const i = el('i'); i.style.setProperty('--c', dots[k]); b.append(i); } b.append(T()[key][k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  $('#place').replaceChildren(...PLACES.map((k) => { const b = el('button', { type: 'button', onclick: () => { const a = auto(), keep = Object.fromEntries([...own].map((x) => [x, st[x]])); Object.assign(st, { place: k }, FIT[k], keep); if (a) st.text = $('#text').value = T().wish[k]; update(); } }, el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 360, height: 270, loading: 'lazy' }), T().place[k]); b.setAttribute('aria-pressed', String(st.place === k)); return b; }));
  row('colors', COLORS, DOT); row('shots', SHOTS); row('font', FONTS); row('tune', [...TUNES.filter((x) => x !== 'none'), 'none']);
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
const look = () => ({ place: st.place, colors: st.colors, shots: st.shots, font: st.font, name: shown() });
function update() { html.dataset.place = st.place; drawPanel(); view?.set(look()); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }
$('#fold').onclick = async () => { const b = $('#fold'); sky.wake(); b.hidden = true; await fire(); b.hidden = false; };
/** Вся программа: хлопки, в конце имя и мелодия. */
async function fire() { music.stop(); lit = false; await view?.show(); }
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
/** Заявка: место, цвет и ссылка на вид без имени и личного текста. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = `?place=${st.place}&colors=${st.colors}&shots=${st.shots}&font=${st.font}`; const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.place[st.place]}, ${t.colors[st.colors].toLowerCase()}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await new Promise((ok) => setTimeout(ok, 40)); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'salut.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Подпись и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'); g.scale(k, k); await document.fonts.load('44px Golos', 'Аә');
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.shadowColor = '#030512'; g.shadowBlur = 26 * k; g.font = '500 44px Golos'; const lines = []; for (const par of (st.text.trim() || '').split('\n')) { let l = ''; for (const w of par.split(' ')) { if (g.measureText(`${l} ${w}`).width > 860 && l) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lines.push(l); }
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 1500 + i * 60)); const im = new Image(); im.src = '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1690, 300, 154); return c;
}
const SPOT = { x: 40, y: 260, w: 1000, h: 1000 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(view.snapshot(1080, 1920, SPOT), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { return view ? view.snapshot(w, h, { x: 40, y: 90, w: w - 80, h: h * 0.72 }) : el('canvas', { width: w, height: h }); } }); };


/* видео: 12 секунд, 720×1280: залпы, имя, подпись */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming');
  try {
    const song = st.tune !== 'none' && sound, voice = sound ? sky.track(song ? music.track() : null) : null, top = await words(1080, 1920, k); taping = true; shot = view.film(720, 1280, spot); let sung = false;
    const b = await video.record({ w: 720, h: 1280, seconds: 12, voice, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); if (song && !sung && t > shot.name + 0.6) { sung = true; music.play(st.tune); } g.globalAlpha = Math.min(1, Math.max(0, (t - shot.name - 1.3) / 0.9)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `salut.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  taping = false; shot?.done(); music.stop(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; fit();
};
let taping = false;
/** Хлопки: в программе громко, после неё тише, в конструкторе звучат только залпы от нажатия. */
function hear(what, s) {
  const loud = taping ? 1 : html.dataset.mode === 'make' && !s.wx && view.info().mode !== 'show' ? 0 : lit && !s.wx ? 0.45 : 1; if (!loud || !sound) return; const pan = s.wx === undefined ? (s.x || 0) * 0.8 : 0;
  if (what === 'lift') sky.lift(pan, s.up, loud); else if (what === 'boom') sky.boom(s.r, pan, s.kind, loud); else { sky.name(); lit = true; if (!taping && st.tune !== 'none') setTimeout(() => { if (lit) music.play(st.tune); }, 900); }
}
{ const c = $('#c'); let p = null; c.addEventListener('pointerdown', (e) => { p = [e.clientX, e.clientY]; }); c.addEventListener('pointerup', (e) => { if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 14) { if (html.dataset.mode === 'closed') reveal(); else { sky.wake(); view?.tap(e.clientX, e.clientY); } } p = null; }); }

/* ---------- салют у получателя ---------- */
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = m !== 'open'; scrollTo(0, 0); requestAnimationFrame(fit); }
function fillCard() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#card-name').textContent = shown(); $('#card-text').textContent = st.text.trim(); $('#card-from').textContent = st.from.trim() ? T().by(st.from.trim()) : ''; $('#card-tap').textContent = view && !calm ? T().tap : '';
  const again = el('button', { type: 'button', className: 'btn', textContent: T().again, onclick: run });
  $('#card-acts').replaceChildren(...(view && !calm ? [again] : []), ...(base === 'letter' ? [el('button', { type: 'button', className: 'btn ghost', textContent: T().own, onclick: reply }), thanks(lang), el('button', { type: 'button', className: 'link', textContent: T().shop, onclick: order })] : [el('button', { type: 'button', className: 'btn ghost', textContent: T().back, onclick: back })]));
}
function letter() { fillCard(); music.stop(); lit = false; view?.dark(); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
let turn = 0;
/** Салют с начала; подпись появляется, когда имя загорелось. */
async function run() {
  const me = ++turn, card = $('#card'); sky.wake(); fillCard(); mode('open'); card.classList.remove('rise'); card.style.visibility = 'hidden'; html.style.setProperty('--card', Math.min(card.offsetHeight, innerHeight * 0.5) + 'px'); fit();
  await fire(); if (me !== turn || html.dataset.mode !== 'open') return; if (!view || calm) { lit = true; if (st.tune !== 'none') music.play(st.tune); } card.style.visibility = ''; card.classList.add('rise'); card.focus({ preventScroll: true });
}
const reveal = () => { if (html.dataset.mode === 'closed') run(); };
$('#open').onclick = reveal; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function rest() { turn++; lit = false; music.stop(); $('#card').style.visibility = ''; $('#fold').hidden = !view || calm; view?.loop(); }
function back() { rest(); mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); rest(); Object.assign(st, { name: to.slice(0, LIMIT.name), text: T().wish[st.place], from: store.get('imya-from') || '' }); $('#name').value = st.name; $('#text').value = st.text; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); mode('make'); update(); srok.mount($('#from').closest('label'), lang); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (!given && auto()) { st.text = UI[l].wish[st.place]; $('#text').value = st.text; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; soundUi(); $('#fold').textContent = T().run; update(); fillCard();
  if (!given) srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const [{ createScene }, fonts] = await Promise.all([import('./scene.js?v=1'), fetch('../panno/fonts.json?v=2').then((r) => r.json())]); view = await createScene($('#c'), fonts, { calm });
  view.onsound(hear); view.set(look()); if (html.dataset.mode === 'closed') view.dark(); else if (html.dataset.mode === 'make') view.loop(); else run(); fillCard(); new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime || calm; $('#fold').hidden = calm;
} catch (e) { console.warn('салют недоступен:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#qr').hidden = $('#fold').hidden = true; }
