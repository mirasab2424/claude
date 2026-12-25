// «Цветок, который растёт»: посадить, отправить ссылкой, поливать по дням. Без WebGL2 работает как календарь записок.
import { PLANTS, TONES, POTS, SCENES, DAYS, LIMIT, LISTS, READY, encode, decode, dayOf, dateOf, stage } from './codec.js?v=1';
import { thanks } from '../assets/spasibo.js?v=1';
import { box } from '../shar/music.js?v=5';
import * as video from '../assets/video.js?v=1';
import { ics } from '../assets/srok.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Аружан',
    plant: { rose: 'Роза', orchid: 'Орхидея', tulip: 'Тюльпаны', sunflower: 'Подсолнух', lily: 'Лилия', peony: 'Пион', camomile: 'Ромашки' }, tone: { red: 'Красный', blush: 'Розовый', white: 'Белый', lilac: 'Сиреневый', sunny: 'Солнечный' }, pot: { terracotta: 'Глина', white: 'Белый', emerald: 'Изумрудный', navy: 'Синий', wine: 'Винный', stone: 'Каменный' }, scene: { morning: 'Утро', day: 'Ясный день', evening: 'Вечер', snow: 'Снег' },
    months: 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря', date: (d, m) => `${d} ${m}`, n: (n) => (n === 3 ? '3 дня' : `${n} дней`),
    wish: ['Этот цветок посажен для вас. Поливайте его каждый день, и он вырастет.', 'Росток уже тянется к свету. Хорошего вам дня.', 'Пусть сегодня случится что-то приятное.', 'Сделайте небольшой перерыв и выпейте чаю.', 'Вы справляетесь лучше, чем вам кажется.', 'Уже виден бутон. Осталось совсем немного.', 'Он распустился, и он для вас.'],
    plan: (a, b) => `Первая записка: ${a}. Цветок распустится: ${b}.`, late: 'Эта дата уже прошла, цветок будет сразу распустившимся.', begun: (n) => `Рост уже идёт: сегодня день ${n}. Предыдущие записки получатель увидит сразу.`,
    cover: (n) => (n ? `Для вас росток. От кого: ${n}` : 'Для вас росток'), soon: (d) => `Пока здесь только земля. Росток появится ${d}.`, today: 'Сегодня цветок ещё не полит', by: (n) => `От кого: ${n}`, day: (i, n) => `День ${i} из ${n}`, dayBtn: (i) => `День ${i}`, next: (d) => `Новая записка будет завтра. Цветок распустится ${d}.`, bloom: 'Цветок распустился.', wa: (n, u) => `${n}, для вас росток. Поливайте его каждый день, и он расцветёт: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', need: 'Напишите имя, оно будет на горшке.', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', filming: 'Записываем видео, подождите 13 секунд. Не закрывайте страницу.', take: 'Готово, сохранить', filmed: 'Видео сохранено.', noFilm: 'Видео не получилось. Попробуйте ещё раз или сохраните картинку.',
    play: 'Показать, как растёт', remind: 'Напоминать каждый день', event: 'Полить цветок и прочитать записку', back: 'Вернуться к цветку', own: 'Вырастить в ответ', shop: 'Живые цветы', soundOn: 'Выключить звук', soundOff: 'Включить звук', hello: 'Здравствуйте! Мне понравился цветок:', ask: 'Подскажите, пожалуйста, какой букет из таких цветов можно собрать и сколько он стоит.', see: 'Посмотреть', broken: 'Ссылка повреждена, поэтому цветок не открылся. Можно посадить новый.' },
  kz: { title: 'Өсетін гүл — «Орхидея», Тараз', sample: 'Аружан',
    plant: { rose: 'Раушан', orchid: 'Орхидея', tulip: 'Қызғалдақтар', sunflower: 'Күнбағыс', lily: 'Лалагүл', peony: 'Пион', camomile: 'Түймедақ' }, tone: { red: 'Қызыл', blush: 'Қызғылт', white: 'Ақ', lilac: 'Күлгін', sunny: 'Күн түсті' }, pot: { terracotta: 'Саз', white: 'Ақ', emerald: 'Зүмірет', navy: 'Көк', wine: 'Шарап түсті', stone: 'Тас' }, scene: { morning: 'Таң', day: 'Ашық күн', evening: 'Кеш', snow: 'Қар' },
    months: 'қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан', date: (d, m) => `${d} ${m}`, n: (n) => `${n} күн`,
    wish: ['Бұл гүл сізге арнап отырғызылды. Күн сайын суарсаңыз, ол өседі.', 'Өскін жарыққа ұмтылып тұр. Күніңіз жақсы өтсін.', 'Бүгін жағымды бір нәрсе болсын.', 'Аздап дем алып, шай ішіп алыңыз.', 'Сіз өзіңіз ойлағаннан да жақсы үлгеріп жүрсіз.', 'Бүршігі көрінді. Аз ғана қалды.', 'Ол гүлдеді, ол сізге арналған.'],
    plan: (a, b) => `Бірінші хат: ${a}. Гүлдейтін күні: ${b}.`, late: 'Бұл күн өтіп кетті, гүл бірден ашылып тұрады.', begun: (n) => `Гүл өсіп жатыр: бүгін ${n}-күн. Алдыңғы хаттарды алушы бірден көреді.`,
    cover: (n) => (n ? `Сізге өскін. Кімнен: ${n}` : 'Сізге өскін'), soon: (d) => `Әзірге мұнда топырақ қана бар. Өскін шығатын күн: ${d}.`, today: 'Гүл бүгін әлі суарылмады', by: (n) => `Кімнен: ${n}`, day: (i, n) => `${i}-күн, барлығы ${n}`, dayBtn: (i) => `${i}-күн`, next: (d) => `Жаңа хат ертең болады. Гүлдейтін күні: ${d}.`, bloom: 'Гүл ашылды.', wa: (n, u) => `${n}, сізге өскін. Күн сайын суарсаңыз, ол гүлдейді: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', need: 'Есімді жазыңыз, ол құмырада тұрады.', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', filming: 'Бейне жазылып жатыр, 13 секунд күтіңіз. Бетті жаппаңыз.', take: 'Дайын, сақтау', filmed: 'Бейне сақталды.', noFilm: 'Бейне шықпады. Қайталап көріңіз немесе суретті сақтаңыз.',
    play: 'Қалай өсетінін көрсету', remind: 'Күн сайын еске салу', event: 'Гүлді суарып, хатты оқу', back: 'Гүлге оралу', own: 'Жауапқа гүл өсіру', shop: 'Тірі гүлдер', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу', hello: 'Сәлеметсіз бе! Маған мына гүл ұнады:', ask: 'Осындай гүлдерден қандай гүлдесте жинауға болатынын және бағасын айтып жіберіңізші.', see: 'Қарау', broken: 'Сілтеме бүлінген, сондықтан гүл ашылмады. Жаңасын отырғызуға болады.' },
};
const KZ = { mNebo: 'Сол күнгі аспан', others: 'Тағы сыйлықтар', mSur: 'Тосынсый салынған қораптар', mTort: 'Шамы бар торт', mBox: 'Музыкалық қобдиша', mShar: 'Шыны астындағы гүлдер', navName: 'Есімнен гүлдесте', navSalut: 'Есіммен отшашу', navContacts: 'Байланыс', who: 'Өсетін гүл', nogl: 'Бұл браузер гүлді 3D түрінде көрсете алмайды. Оны бәрібір отырғызып, жіберуге болады.', open: 'Суару', name: 'Құмырадағы есім', plant: 'Не өседі', tone: 'Түсі', pot: 'Құмыра', scene: 'Терезенің сыртында', days: 'Неше күн өседі', bloom: 'Қашан гүлдейді', notes: 'Әр күнге хат', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', qr: 'Гүлдестеге карточка', film: 'Сториске бейне', liveT: 'Тірі гүл сыйлау', liveS: 'Қай гүлді таңдағаныңызды дүкенге көрсетіп, сондай гүлден гүлдесте сұраңыз. Экрандағы өскінді дүкен сатпайды.', order: 'Дүкенге жазу', city: 'Тараз', foot: 'Гүл мен хаттар тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны аша алады. Күн телефон күнтізбесімен тексеріледі, гүлдің суарылғанын алушының браузері есте сақтайды.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOT = { tone: { blush: '#ea84a8', red: '#b01228', white: '#fbf6ee', lilac: '#a583cc', sunny: '#f7b13c' }, pot: { terracotta: '#b4623c', white: '#f4eee4', emerald: '#0f4a38', navy: '#18285a', wine: '#6a1230', stone: '#a9a39a' } };
/** Какие цвета есть у вида: без повторов, чтобы кнопка всегда что-то меняла. */
const HUES = { rose: TONES, orchid: ['red', 'blush', 'white', 'sunny'], tulip: TONES, sunflower: ['sunny'], lily: ['blush', 'white', 'sunny'], peony: TONES, camomile: ['white'] };
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), code = query.get('k') || '', given = code ? decode(code) : null, month = new Date().getMonth();
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
const st = { plant: 'orchid', tone: 'white', pot: 'white', scene: month === 11 || month < 2 ? 'snow' : 'day', days: 7, day: dayOf() + 6, notes: Array(7).fill(READY), name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('imya-from') || '', ...(given || {}) };
if (!given) { for (const [k, l] of LISTS) if (l.map(String).includes(query.get(k))) st[k] = k === 'days' ? +query.get(k) : query.get(k); if (!HUES[st.plant].includes(st.tone)) st.tone = HUES[st.plant][0]; st.day = dayOf() + st.days - 1; }
const shown = () => st.name.trim() || T().sample; let view = null, base = 'make', phone = '', cur = 0, ownDay = false; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});
/** Готовая записка дня i: последняя всегда про распустившийся цветок. */
const ready7 = (i, l = lang) => UI[l].wish[i === st.days - 1 ? 6 : i], note = (i) => (st.notes[i] === READY || st.notes[i] === undefined ? ready7(i) : st.notes[i]), human = (n) => { const d = dateOf(n); return T().date(d.getDate(), T().months.split(' ')[d.getMonth()]); }, grown = (d) => (d <= 0 ? 0 : d >= st.days ? 1 : (d / st.days) ** 0.72 * 0.9);

/* ---------- звук ---------- */
const music = box(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0', ac = null; music.on = sound;
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sound; if (!sound) music.stop(); soundUi(); }; document.addEventListener('visibilitychange', () => music.hush(document.hidden));
const wake = () => { if (!sound) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { ac = null; } };
/** Вода из лейки: журчание из шума с быстро меняющимся фильтром. */
function splash() { if (!sound || !ac) return; const t = ac.currentTime + 0.02, n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), a = n.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; for (const [f, q, v] of [[1500, 0.8, 0.05], [3800, 1.2, 0.028]]) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; b.type = 'bandpass'; b.Q.value = q; for (let i = 0; i < 40; i++) b.frequency.setValueAtTime(f * (0.7 + Math.random() * 0.8), t + i * 0.045); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.12); g.gain.setValueAtTime(v, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 1.85); s.connect(b).connect(g).connect(ac.destination); s.start(t); s.stop(t + 1.95); } }

/* ---------- составление ---------- */
const link = () => { if (!ownDay) st.day = dayOf() + st.days - 1; /* страница могла пролежать открытой до завтра */ const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown(), notes: Array.from({ length: st.days }, (_, i) => (note(i) === ready7(i) ? READY : st.notes[i])) })}${lang === 'kz' ? '&lang=kz' : ''}`; return u.href; }, mine = () => keep('rostok', shown(), link());
function drawPanel() {
  const t = T(), focus = document.activeElement?.closest?.('.chips,.things')?.id, choose = (key, k) => { st[key] = k; if (key === 'plant' && !HUES[k].includes(st.tone)) st.tone = HUES[k][0]; if (key === 'days') { cur = Math.min(cur, k - 1); if (!ownDay) st.day = dayOf() + k - 1; } update(); };
  const row = (key, list, text = (k) => t[key][k]) => $(`#${key === 'scene' ? 'where' : key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => choose(key, k) }); if (DOT[key]) { const i = el('i'); i.style.setProperty('--c', DOT[key][k]); b.append(i); } if (key === 'plant') b.append(el('img', { src: `img/${k}.webp?v=1`, alt: '', width: 300, height: 300, loading: 'lazy' })); b.append(text(k)); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  row('plant', PLANTS); row('tone', HUES[st.plant]); $('#tones').hidden = HUES[st.plant].length < 2; row('pot', POTS); row('scene', SCENES); row('days', DAYS, t.n);
  $('#which').replaceChildren(...Array.from({ length: st.days }, (_, i) => { const b = el('button', { type: 'button', textContent: String(i + 1), ariaLabel: t.dayBtn(i + 1), onclick: () => { cur = i; update(); view?.growTo(grown(i + 1), 1.6); } }); b.setAttribute('aria-pressed', String(i === cur)); return b; })); $('#text').value = note(cur); $('#text').setAttribute('aria-label', t.dayBtn(cur + 1));
  const iso = (n) => { const d = dateOf(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, i = $('#at'); if (document.activeElement !== i) i.value = iso(st.day); i.min = iso(dayOf()); i.max = iso(dayOf() + 365); plan(); if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
function plan() { const t = T(), s = stage(st); $('#plan').textContent = [st.day < dayOf() ? t.late : t.plan(human(st.day - st.days + 1), human(st.day)), ...(s > 1 && st.day >= dayOf() ? [t.begun(s)] : [])].join('\n'); }
$('#at').oninput = (e) => { const [y, m, d] = e.target.value.split('-').map(Number); if (!y) return; st.day = Math.min(dayOf() + 365, Math.round(Date.UTC(y, m - 1, d) / 864e5)); ownDay = true; plan(); };
const look = () => ({ plant: st.plant, tone: st.tone, pot: st.pot, scene: st.scene, name: shown() });
let later = 0; function update() { html.dataset.scene = st.scene; if (!given || base === 'make') drawPanel(); clearTimeout(later); later = setTimeout(() => view?.set(look()), 20); }
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }
$('#fold').onclick = async () => { const b = $('#fold'); b.hidden = true; wake(); view.show(0); view.water(); view.growTo(1, 5.5); await nap(calm ? 6500 : 8200); b.hidden = false; };

$('#name').value = st.name; $('#from').value = st.from; let typing = 0;
$('#others').onclick = (e) => { const a = e.target.closest('a'); if (a) { const u = new URL(a.getAttribute('href'), location.href); u.search = st.name.trim() ? `?n=${encodeURIComponent(st.name.trim())}` : ''; a.href = u.href; } };
$('#name').addEventListener('input', (e) => { st.name = e.target.value; clearTimeout(typing); typing = setTimeout(() => view?.set(look()), 250); }); $('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#text').addEventListener('input', (e) => { st.notes[cur] = e.target.value; }); $('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });
const say = (text) => { $('#status').textContent = text; }, ready = () => { if (st.name.trim()) return true; say(T().need); $('#name').focus(); return false; }, go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#send').onclick = () => { if (ready()) { say(''); go('https://wa.me/?text=' + encodeURIComponent(T().wa(shown(), mine()))); } };
$('#copy').onclick = async () => { if (!ready()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/** Заявка: вид и цвет, без имени и записок. */
const order = async () => { await wa; const u = new URL('./', location.href); u.search = '?' + LISTS.map(([k]) => `${k}=${st[k]}`).join('&'); const t = T(); go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${t.plant[st.plant]}${HUES[st.plant].length > 1 ? `, ${t.tone[st.tone].toLowerCase()}` : ''}`, `${t.see}: ${u.href}`, '', t.ask].join('\n'))}`); }; $('#order').onclick = order;
$('#save').onclick = async () => { const b = $('#save'); b.disabled = true; say(T().drawing); await nap(40); try { const c = await poster(); await give(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), 'rostok.jpg', T().saved); } finally { b.disabled = false; } };
const give = (b, name, done) => video.give(b, name, { box: $('#status'), take: T().take, done });
/** Подпись и логотип для картинки и видео 1080×1920. */
async function words(W, H, k = 1) {
  const c = el('canvas', { width: W * k, height: H * k }), g = c.getContext('2d'), dark = st.scene === 'evening'; g.scale(k, k); await document.fonts.load('44px Golos', 'Аә'); const f = g.createLinearGradient(0, 1300, 0, 1920); f.addColorStop(0, dark ? '#14060f00' : '#fffaf600'); f.addColorStop(0.35, dark ? '#14060fcc' : '#fffaf6d9'); f.addColorStop(1, dark ? '#14060fe6' : '#fffaf6f5'); g.fillStyle = f; g.fillRect(0, 1300, W, 620);
  g.fillStyle = dark ? '#fff' : '#4a0d3a'; g.textAlign = 'center'; g.font = '500 44px Golos'; const lines = []; let l = ''; for (const w of note(st.days - 1).trim().split(/\s+/)) { if (l && g.measureText(`${l} ${w}`).width > 860) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lines.push(l); lines.slice(0, 3).forEach((x, i) => g.fillText(x, W / 2, 1530 + i * 60));
  const im = new Image(); im.src = dark ? '../img/logo-white.svg?v=3' : '../img/logo.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1715, 300, 154); return c;
}
const SPOT = { x: 40, y: 190, w: 1000, h: 1200 };
async function poster() { const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'); g.drawImage(view.snapshot(1080, 1920, SPOT), 0, 0); g.drawImage(await words(1080, 1920), 0, 0); return c; }
$('#qr').onclick = async () => { if (!ready()) return; say(''); const { card } = await import('../assets/kartochka.js?v=1'); card({ url: mine(), name: shown(), lang, picture: async (w, h) => (view ? view.snapshot(w, h, { x: 30, y: 30, w: w - 60, h: h - 50 }) : el('canvas', { width: w, height: h })) }); };
/* видео: 13 секунд, 720×1280: лейка, росток, цветок */
$('#film').onclick = async () => {
  const btn = $('#film'), k = 720 / 1080, spot = Object.fromEntries(Object.entries(SPOT).map(([n, v]) => [n, v * k])); let shot = null; btn.disabled = $('#save').disabled = true; say(T().filming); $('#c').classList.add('filming');
  try { const voice = sound ? music.track() : null, top = await words(1080, 1920, k); shot = view.film(720, 1280, spot); const b = await video.record({ w: 720, h: 1280, seconds: 13, voice, start: () => { if (voice) music.play('spring'); }, draw: (g, t) => { g.globalAlpha = 1; g.drawImage(shot.next(t), 0, 0); g.globalAlpha = Math.min(1, Math.max(0, t - 9.4)); g.drawImage(top, 0, 0); } }); shot.done(); shot = null; await give(b, `rostok.${video.ext}`, T().filmed); } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  shot?.done(); music.stop(); $('#c').classList.remove('filming'); btn.disabled = $('#save').disabled = false; fit();
};

/* ---------- получатель: полить, прочитать записку дня ---------- */
const mark = `rostok:${[...code].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}`; let now = 1, seen = 0, page = 1, turn = 0;
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#card').hidden = m !== 'open'; scrollTo(0, 0); requestAnimationFrame(fit); }
function under(e) { html.style.setProperty('--card', Math.min(e.offsetHeight - 24, innerHeight * 0.58) + 'px'); fit(); }
function remind() { const first = new Date(); first.setDate(first.getDate() + 1); if (stage(st) < 1) first.setTime(+dateOf(st.day - st.days + 1)); first.setHours(9, 0, 0, 0); const n = st.day - dayOf(first) + 1, z = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, ''), text = ics(z(first), z(+first + 9e5), T().event, location.href, z(Date.now())).replace('BEGIN:VALARM', `RRULE:FREQ=DAILY;COUNT=${Math.max(1, n)}\r\nBEGIN:VALARM`), a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: 'rostok.ics' }); document.body.append(a); a.click(); a.remove(); }
const button = (cls, text, f) => el('button', { type: 'button', className: cls, textContent: text, onclick: f });
function fillCover() { const t = T(), wait = base === 'letter' && now < 1; $('#cover-from').textContent = wait ? `${t.cover(st.from.trim())}. ${t.soon(human(st.day - st.days + 1))}` : seen ? t.today : t.cover(st.from.trim()); const b = $('#open'); b.textContent = wait ? t.remind : (lang === 'kz' ? KZ : RU).open; }
function fillCard() {
  const t = T(), last = page >= st.days, had = $('#dots').contains(document.activeElement); $('#card-name').textContent = shown(); $('#card-day').textContent = t.day(page, st.days); $('#card-text').textContent = note(page - 1).trim(); $('#card-text').classList.toggle('long', $('#card-text').textContent.length > 90); $('#card-from').textContent = st.from.trim() ? t.by(st.from.trim()) : '';
  $('#dots').replaceChildren(...Array.from({ length: st.days }, (_, i) => { const b = button('', String(i + 1), () => turnTo(i + 1)); b.setAttribute('aria-label', t.dayBtn(i + 1)); b.disabled = i + 1 > now; if (i + 1 === page) b.setAttribute('aria-current', 'true'); return el('li', {}, b); }));
  $('#card-next').textContent = last ? '' : page === now && base === 'letter' ? t.next(human(st.day)) : '';
  $('#card-acts').replaceChildren(...(base === 'make' ? [button('btn ghost', t.back, back)] : [...(now < st.days ? [button('btn', t.remind, remind)] : []), ...(now >= st.days ? [button('btn ghost', t.own, reply), thanks(lang), button('link', t.shop, order)] : [])])); if (had) $('#dots [aria-current]')?.focus({ preventScroll: true });
}
/** Записка другого дня: цветок возвращается к тому росту. */
function turnTo(i) { page = i; fillCard(); view?.growTo(grown(i), 1.6); if (i === st.days && sound) music.play('spring'); else music.stop(); requestAnimationFrame(() => under($('#card'))); }
function letter() {
  turn++; const real = base === 'letter'; now = real ? stage(st) : st.days; seen = real ? Math.min(now, +store.get(mark) || 0) : 0; page = Math.max(1, real ? now : 1); fillCover();
  if (real && now >= 1 && seen === now) { fillCard(); mode('open'); $('#card').classList.add('rise'); view?.show(grown(now)); requestAnimationFrame(() => under($('#card'))); return; }
  view?.show(grown(real ? seen : 0)); mode('closed'); if (!real) $('#open').focus({ preventScroll: true });
}
async function run() {
  if (base === 'letter' && now < 1) { remind(); return; } const me = ++turn, card = $('#card'); wake(); fillCard(); mode('open'); card.classList.remove('rise'); if (base === 'letter') store.set(mark, String(now)); under(card);
  if (view) { card.hidden = true; view.water(); view.growTo(grown(page), 2.6); await new Promise((ok) => { view.ongrow(ok); setTimeout(ok, 9000); }); if (me !== turn || html.dataset.mode !== 'open') return; if (sound) { if (page >= st.days) music.play('spring'); else music.chime(); } await nap(calm ? 100 : 500); if (me !== turn) return; card.hidden = false; }
  under(card); card.classList.add('rise'); card.focus({ preventScroll: true });
}
$('#open').onclick = run; $('#preview').onclick = () => { if (ready()) { say(''); letter(); } };
function rest() { turn++; music.stop(); view?.show(1); $('#fold').hidden = !view; }
function back() { rest(); mode('make'); $('#preview').focus(); }
function reply() { const to = st.from.trim(); rest(); Object.assign(st, { name: [...to].slice(0, LIMIT.name).join(''), from: store.get('imya-from') || '', notes: Array(7).fill(READY), days: 7, day: dayOf() + 6 }); cur = 0; $('#name').value = st.name; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', location.pathname); mode('make'); update(); if (!st.name) $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });
/* страница могла пролежать открытой до утра */
document.addEventListener('visibilitychange', () => { if (!document.hidden && base === 'letter' && stage(st) !== now) letter(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  for (let i = 0; i < 7; i++) if (st.notes[i] !== undefined && [UI.ru, UI.kz].some((u) => u.wish.includes(st.notes[i]))) st.notes[i] = READY; lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; $('#fold').textContent = T().play; soundUi(); update();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (given) base = 'letter'; else if (code) say(UI[lang].broken); $('#fold').hidden = true;
setLang(lang); if (given) letter(); else mode('make');
try {
  const { createScene } = await import('./scene.js?v=2'); await document.fonts.load('80px Yeseva', 'Аә').catch(() => {}); view = await createScene($('#c'), { calm }); view.onpour(splash); view.set(look()); const m = html.dataset.mode; view.show(m === 'make' ? 1 : grown(m === 'closed' ? seen : page)); new ResizeObserver(fit).observe($('#scene')); fit(); html.classList.add('live3d'); $('#film').hidden = !video.mime || calm; $('#fold').hidden = false;
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = html.dataset.mode !== 'make'; $('#save').hidden = $('#film').hidden = $('#qr').hidden = $('#fold').hidden = true; }
