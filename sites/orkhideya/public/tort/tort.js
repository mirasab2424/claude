// «Торт со свечами»: собрать, отправить ссылкой, загадать желание и задуть. Без WebGL2 работает как письмо.
import { thanks } from '../assets/spasibo.js?v=1';
import { TIERS, FINISH, CREAMS, DECOR, TONES, CANDLES, FONTS, SCENES, TUNES, LIMIT, LISTS, years, encode, decode } from './codec.js?v=1';
import { sounds, breath, micReady } from './sound.js?v=1';
import * as video from '../assets/video.js?v=1';
import { box } from '../shar/music.js?v=5';
import * as srok from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Аружан',
    tiers: { one: 'Один', two: 'Два', three: 'Три' }, finish: { smooth: 'Гладкий', drip: 'С глазурью', ribs: 'Рифлёный', vintage: 'Винтаж', naked: 'Открытый', ombre: 'Омбре' }, cream: { ivory: 'Ваниль', blush: 'Клубника', lilac: 'Черника', mint: 'Фисташка', sky: 'Голубой', cocoa: 'Шоколад' }, decor: { flowers: 'Розы и пионы', berries: 'Ягоды', orchids: 'Орхидеи' }, tone: { blush: 'Розовые', red: 'Красные', white: 'Белые', lilac: 'Сиреневые', sunny: 'Солнечные' }, candles: { n3: '3', n5: '5', n7: '7', n9: '9', n12: '12' }, font: { script: 'От руки', italic: 'Курсив', serif: 'Классика' }, scene: { evening: 'Вечер', garden: 'Сад', night: 'Ночь', morning: 'Утро' }, tune: { birthday: 'С днём рождения', elise: '«К Элизе»', silent: '«Тихая ночь»', jingle: 'Jingle Bells', spring: '«Весна» Вивальди', canon: 'Канон Пахельбеля', none: 'Без мелодии' },
    wish: { evening: 'С днём рождения! Пусть загаданное сбудется.', garden: 'С праздником! Пусть этот год будет цветущим.', night: 'Пусть сбудется то, о чём вы сейчас подумали.', morning: 'Доброе утро! Сегодня ваш день.' },
    cover: (n) => (n ? `Торт для вас. От кого: ${n}` : 'Торт для вас'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, для вас торт со свечами. Загадайте желание и задуйте их: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, оно будет на торте.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, подождите 12 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    run: 'Задуть свечи', wishNow: 'Загадайте желание', how: 'Проведите пальцем по огонькам или нажмите «Подуть».', blow: 'Подуть', mic: 'Дуть в микрофон', micOn: 'Дуйте в телефон. Звук никуда не отправляется.', micNo: 'Микрофон недоступен. Проведите пальцем по огонькам или нажмите «Подуть».', back: 'Вернуться к торту', own: 'Ответить своим тортом', again: 'Зажечь снова', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравился торт с цветами:', ask: 'Подскажите, пожалуйста, какой букет в таких же цветах можно собрать и сколько он стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому торт не открылся. Можно собрать новый.' },
  kz: { title: 'Шамы бар торт — «Орхидея», Тараз', sample: 'Аружан',
    tiers: { one: 'Бір', two: 'Екі', three: 'Үш' }, finish: { smooth: 'Тегіс', drip: 'Глазурьмен', ribs: 'Жолақты', vintage: 'Винтаж', naked: 'Ашық', ombre: 'Омбре' }, cream: { ivory: 'Ваниль', blush: 'Құлпынай', lilac: 'Қаражидек', mint: 'Пісте', sky: 'Көгілдір', cocoa: 'Шоколад' }, decor: { flowers: 'Раушан мен пион', berries: 'Жидектер', orchids: 'Орхидея' }, tone: { blush: 'Қызғылт', red: 'Қызыл', white: 'Ақ', lilac: 'Күлгін', sunny: 'Күн түсті' }, candles: { n3: '3', n5: '5', n7: '7', n9: '9', n12: '12' }, font: { script: 'Қолжазба', italic: 'Көлбеу', serif: 'Классика' }, scene: { evening: 'Кеш', garden: 'Бақ', night: 'Түн', morning: 'Таң' }, tune: { birthday: 'Туған күнмен', elise: '«Элизаға»', silent: '«Тыныш түн»', jingle: 'Jingle Bells', spring: 'Вивальди, «Көктем»', canon: 'Пахельбель каноны', none: 'Әуенсіз' },
    wish: { evening: 'Туған күніңізбен! Тілегіңіз орындалсын.', garden: 'Мерекеңізбен! Бұл жыл гүлденген жыл болсын.', night: 'Қазір ойлаған арманыңыз орындалсын.', morning: 'Қайырлы таң! Бүгін сіздің күніңіз.' },
    cover: (n) => (n ? `Сізге торт. Кімнен: ${n}` : 'Сізге торт'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, сізге шамы бар торт. Тілек тілеп, шамдарды үрлеңіз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол тортта тұрады.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 12 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    run: 'Шамдарды үрлеу', wishNow: 'Тілек тілеңіз', how: 'Оттардың үстінен саусағыңызды жүргізіңіз немесе «Үрлеу» түймесін басыңыз.', blow: 'Үрлеу', mic: 'Микрофонға үрлеу', micOn: 'Телефонға үрлеңіз. Дыбыс ешқайда жіберілмейді.', micNo: 'Микрофон қолжетімсіз. Оттардың үстінен саусағыңызды жүргізіңіз немесе «Үрлеу» түймесін басыңыз.', back: 'Тортқа оралу', own: 'Жауап торт жіберу', again: 'Қайта жағу', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған гүлді торт ұнады:', ask: 'Осындай түсті қандай гүлдесте жинауға болатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан торт ашылмады. Жаңасын жинауға болады.' },
};
const KZ = { mBox: 'Музыкалық қобдиша', wishNow: 'Тілек тілеңіз', blow: 'Үрлеу', mic: 'Микрофонға үрлеу', others: 'Тағы сыйлықтар', mName: 'Есімнен гүлдесте', mPanno: 'Есіммен панно', mCard: 'Көлемді ашықхат', mShar: 'Шыны астындағы гүлдер', mSalut: 'Есіммен отшашу', navName: 'Есімнен гүлдесте', navSalut: 'Есіммен отшашу', navContacts: 'Байланыс', who: 'Шамы бар торт', nogl: 'Бұл браузер тортты 3D түрінде көрсете алмайды. Оны бәрібір жинап, жіберуге болады.', open: 'Шамдарды жағу', name: 'Торттағы есім', age: 'Неше жас (жазбаса да болады)', candles: 'Шамдар', tiers: 'Қабаттар', finish: 'Безендіру', cream: 'Крем', decor: 'Не қоямыз', tone: 'Гүлдердің түсі', font: 'Әріптер', scene: 'Қай жерде', tune: 'Әуен', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Тортты дүкенге көрсетіп, осындай түсті гүлдесте сұраңыз. Дүкен торт пісірмейді.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Торт тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOT = { ivory: '#f6e3bf', blush: '#eeb3bb', lilac: '#c4b1e0', mint: '#afd0b4', sky: '#aec6e2', cocoa: '#55301e' }, PETAL = { blush: '#ea84a8', red: '#b01228', white: '#fbf6ee', lilac: '#a583cc', sunny: '#f7b13c' };
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, month = new Date().getMonth();
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
const START = { tiers: 'two', finish: 'drip', cream: 'blush', decor: 'flowers', tone: 'blush', candles: 'n5', font: 'script', scene: 'evening', tune: 'birthday' };
const st = { ...START, name: (query.get('n') || '').slice(0, LIMIT.name), from: store.get('imya-from') || '', age: 0, text: T().wish.evening, ...(given || {}) };
if (!given) for (const [k, l] of LISTS) if (l.includes(query.get(k))) st[k] = query.get(k);
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = ''; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- звук ---------- */
const music = box(), sky = sounds(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; music.on = sky.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sky.on = sound; if (sound && html.dataset.mode === 'open' && !stopMic && st.tune !== 'none') music.play(st.tune); soundUi(); };
let stopMic = null; document.addEventListener('visibilitychange', () => { music.hush(document.hidden); sky.hush(document.hidden); });

/* ---------- составление ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return u.href; };
const mine = () => keep('tort', shown(), link()); // подарок попадает в «Мои подарки» на главной
const auto = () => !st.text.trim() || [UI.ru, UI.kz].some((u) => Object.values(u.wish).includes(st.text)); // текст ещё готовый, его можно менять вместе с местом
function drawPanel() {
  const focus = document.activeElement?.closest?.('.chips,.things')?.id;
  const row = (key, list, dots) => $(`#${key === 'scene' ? 'where' : key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => { const a = key === 'scene' && auto(); st[key] = k; if (a) st.text = $('#text').value = T().wish[k]; update(); if (key === 'tune') { if (k === 'none') music.stop(); else music.play(k); } } }); if (dots) { const i = el('i'); i.style.setProperty('--c', dots[k]); b.append(i); } b.append(T()[key][k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  $('#finish').replaceChildren(...FINISH.map((k) => { const b = el('button', { type: 'button', onclick: () => { st.finish = k; update(); } }, el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 300, height: 300, loading: 'lazy' }), T().finish[k]); b.setAttribute('aria-pressed', String(st.finish === k)); return b; }));
  row('tiers', ['one', 'two', 'three']); row('cream', CREAMS, DOT); row('decor', DECOR); row('tone', TONES, PETAL); row('candles', ['n3', 'n5', 'n7', 'n9', 'n12']); row('font', FONTS); row('scene', SCENES); row('tune', [...TUNES.filter((x) => x !== 'none'), 'none']);
  if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
const look = () => ({ ...Object.fromEntries(LISTS.map(([k]) => [k, st[k]])), age: years(st.age), name: shown() });
let later = 0; function update() { html.dataset.scene = st.scene; drawPanel(); clearTimeout(later); later = setTimeout(() => view?.set(look()), 20); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }

/* ---------- свечи ---------- */
let turn = 0, blown = null, hold = 0;
/** Ждём, пока погаснет последняя свеча. */
const wait = () => new Promise((ok) => { blown = ok; view.wait(); });
/** Кнопка «Подуть»: дуновение на полторы секунды. */
function gust() { sky.breath(); clearInterval(hold); const t = performance.now(); hold = setInterval(() => { if (!view.lit || performance.now() - t > 9000) clearInterval(hold); else view.blow(1); }, 40); }
/** Погасли все: звон, свет, лепестки. */
async function party() { micOff(); sky.chime(); view.room(1); view.petals(); }
function micOff() { stopMic?.(); stopMic = null; clearInterval(hold); }
$('#fold').onclick = async () => { const b = $('#fold'), me = ++turn; sky.wake(); b.hidden = true; view.room(0.12); const w = wait(); await new Promise((ok) => setTimeout(ok, calm ? 100 : 900)); if (me !== turn) return; gust(); await w; if (me !== turn) return; await party(); await new Promise((ok) => setTimeout(ok, 6500)); if (me !== turn) return; view.room(0.45); await view.ignite(sky.light); b.hidden = false; };
$('#blow').onclick = () => gust();
$('#mic').onclick = async () => { const b = $('#mic'); b.disabled = true; try { music.stop(); const off = await breath((p) => view.blow(p)); if (!blown) return off(); stopMic = off; $('#how').textContent = T().micOn; b.hidden = true; } catch { $('#how').textContent = T().micNo; b.hidden = true; if (st.tune !== 'none') music.play(st.tune); } finally { b.disabled = false; } };

$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text; let typing = 0;
$('#others').onclick = (e) => { const a = e.target.closest('a'); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = st.name.trim() ? `?n=${encodeURIComponent(st.name.trim())}` : ''; a.href = u.href; } }; // имя переходит вместе с человеком
$('#age').value = st.age || ''; $('#age').addEventListener('input', (e) => { st.age = years(e.target.value); clearTimeout(typing); typing = setTimeout(() => view?.set(look()), 250); });
$('#name').addEventListener('input', (e) => { st.name = e.target.value; clearTimeout(typing); typing = setTimeout(() => view?.set(look()), 250); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });

const say = (text) => { $('#status').textContent = text; }, ready = () => { if (st.name.trim()) return true; say(T().need); $('#name').focus(); return false; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(shown(), mine()) + srok.note())); } };
$('#copy').onclick = async () => { if (!ready()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/** Заявка: цвета и ссылка на вид без имени, возраста и личного текста. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = '?' + LISTS.filter(([k]) => k !== 'tune' && k !== 'candles').map(([k]) => `${k}=${st[k]}`).join('&'); const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.decor[st.decor]}, ${t.tone[st.tone].toLowerCase()}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); };
$('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await new Promise((ok) => setTimeout(ok, 40)); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'tort.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Подпись и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'); g.scale(k, k); await document.fonts.load('44px Golos', 'Аә');
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; if (st.scene === 'morning') g.fillStyle = '#4a0d3a'; else { g.shadowColor = '#0a0410'; g.shadowBlur = 22 * k; } g.font = '500 44px Golos'; const lines = []; for (const par of (st.text.trim() || '').split('\n')) { let l = ''; for (const w of par.split(' ')) { if (g.measureText(`${l} ${w}`).width > 860 && l) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lines.push(l); }
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 1500 + i * 60)); const im = new Image(); im.src = st.scene === 'morning' ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1690, 300, 154); return c;
}
const SPOT = { x: 40, y: 250, w: 1000, h: 1130 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(view.snapshot(1080, 1920, SPOT, { fall: 4.2, light: 0.5 }), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
/* карточка с QR в живой букет */
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => { return view ? view.snapshot(w, h, { x: 30, y: 24, w: w - 60, h: h - 40 }) : el('canvas', { width: w, height: h }); } }); };


/* видео: 12 секунд, 720×1280: свечи горят, их задувают, летят лепестки */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming'); turn++;
  try {
    const song = st.tune !== 'none' && sound, voice = sound ? sky.track(song ? music.track() : null) : null, top = await words(1080, 1920, k); shot = view.film(720, 1280, spot); if (song) music.play(st.tune); let puffed = false, rung = false;
    const b = await video.record({ w: 720, h: 1280, seconds: 12, voice, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); if (!puffed && t > shot.blowAt - 0.2) { puffed = true; sky.breath(); } if (!rung && puffed && !view.lit) { rung = true; sky.chime(); } g.globalAlpha = Math.min(1, Math.max(0, (t - shot.blowAt - 1.6) / 0.9)); g.drawImage(top, 0, 0); } });
    shot.done(); shot = null; await give(b, `tort.${video.ext}`, T().filmed);
  } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); music.stop(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; $('#fold').hidden = false; fit();
};

/* ---------- торт у получателя: зажечь, загадать, задуть, прочитать ---------- */
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = $('#wish').hidden = true; scrollTo(0, 0); requestAnimationFrame(fit); }
function fillCard() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#card-name').textContent = shown(); $('#card-text').textContent = st.text.trim(); $('#card-from').textContent = st.from.trim() ? T().by(st.from.trim()) : ''; $('#how').textContent = T().how;
  $('#card-acts').replaceChildren(...(view ? [el('button', { type: 'button', className: 'btn', textContent: T().again, onclick: run })] : []), ...(base === 'letter' ? [el('button', { type: 'button', className: 'btn ghost', textContent: T().own, onclick: reply }), thanks(lang), el('button', { type: 'button', className: 'link', textContent: T().shop, onclick: order })] : [el('button', { type: 'button', className: 'btn ghost', textContent: T().back, onclick: back })]));
}
function letter() { turn++; fillCard(); music.stop(); micOff(); view?.all(false); view?.room(0.2, true); mode('closed'); if (base === 'make') $('#open').focus({ preventScroll: true }); }
function under(e) { e.hidden = false; html.style.setProperty('--card', Math.min(e.offsetHeight - 40, innerHeight * 0.5) + 'px'); fit(); }
/** Свечи загораются, человек загадывает желание и задувает их; потом слова. */
async function run() {
  const me = ++turn, card = $('#card'), gone = () => me !== turn || html.dataset.mode !== 'open'; sky.wake(); fillCard(); mode('open'); card.classList.remove('rise');
  if (view) { view.all(false); view.room(0.1); under($('#wish')); $('#blow').disabled = true; $('#mic').hidden = !micReady(); await new Promise((ok) => setTimeout(ok, calm ? 0 : 500)); if (gone()) return; await view.ignite(sky.light); if (gone()) return; if (st.tune !== 'none') music.play(st.tune); $('#blow').disabled = false; $('#blow').focus({ preventScroll: true }); await wait(); if (gone()) return; await party(); $('#wish').hidden = true; if (st.tune !== 'none') music.play(st.tune); await new Promise((ok) => setTimeout(ok, calm ? 0 : 1500)); if (gone()) return; } else if (st.tune !== 'none') music.play(st.tune);
  under(card); card.classList.add('rise'); card.focus({ preventScroll: true });
}
const reveal = () => { if (html.dataset.mode === 'closed') run(); };
$('#open').onclick = reveal; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function rest() { turn++; blown = null; micOff(); music.stop(); $('#fold').hidden = !view; view?.stop(); view?.all(true); view?.room(0.45); }
function back() { rest(); mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); rest(); Object.assign(st, { name: to.slice(0, LIMIT.name), age: 0, text: T().wish[st.scene], from: store.get('imya-from') || '' }); $('#name').value = st.name; $('#age').value = ''; $('#text').value = st.text; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); mode('make'); update(); srok.mount($('#from').closest('label'), lang); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  if (!given && auto()) { st.text = UI[l].wish[st.scene]; $('#text').value = st.text; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; soundUi(); $('#fold').textContent = T().run; update(); fillCard();
  if (!given) srok.mount($('#from').closest('label'), l);
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (query.get('k')) say(UI[lang].broken);
setLang(lang); if (given) letter(); else mode('make'); if (given) srok.gate({ lang, name: shown(), from: st.from });
try {
  const [{ createScene }, fonts] = await Promise.all([import('./scene.js?v=1'), fetch('../panno/fonts.json?v=2').then((r) => r.json())]); view = await createScene($('#c'), fonts, { calm });
  view.onpuff(sky.puff); view.onout(() => { const f = blown; blown = null; f?.(); }); view.set(look()); if (html.dataset.mode === 'closed') { view.all(false); view.room(0.2, true); } else if (html.dataset.mode === 'open') run(); fillCard(); new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime || calm; $('#fold').hidden = false;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#qr').hidden = $('#fold').hidden = true; }
