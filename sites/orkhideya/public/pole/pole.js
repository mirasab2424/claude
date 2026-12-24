// «Поле с посланием»: рисуем и пишем цветами, отправляем ссылкой, читаем с высоты.
import { BRUSHES, FLOWERS, SIZES, brushOf, TIMES, LIMIT, HEART, encode, decode, simplify, along, flower, lines } from './codec.js?v=2';

const UI = {
  ru: { title: document.title, word: 'Напишите слово', heart: 'Сердце', undo: 'Отменить', clear: 'Очистить поле', fold: 'Скрыть панель', unfold: 'Показать панель', close: 'Закрыть', brushes: 'Цветы', timesL: 'Время суток', br: { field: 'Полевые', pink: 'Розовые', red: 'Красные', white: 'Белые', sun: 'Жёлтые', orchid: 'Орхидеи' }, tm: { dawn: 'Рассвет', day: 'День', night: 'Ночь' },
    modes: 'Режим', kinds: 'Вид цветка', shade: (c) => `Оттенок: ${c}`, fl: { rose: 'Роза', tulip: 'Тюльпан', peony: 'Пион', lily: 'Лилия', gerbera: 'Гербера', chrys: 'Хризантема', orchid: 'Орхидея', daisy: 'Ромашка', poppy: 'Мак', corn: 'Василёк', sunflower: 'Подсолнух', lavender: 'Лаванда' }, sizes: ['Крошечный', 'Маленький', 'Обычный', 'Крупный', 'Огромный'],
    col: { red: 'красный', wine: 'бордовый', hot: 'малиновый', pink: 'розовый', blush: 'нежно-розовый', white: 'белый', cream: 'кремовый', yellow: 'жёлтый', lemon: 'лимонный', orange: 'оранжевый', coral: 'коралловый', lilac: 'сиреневый', violet: 'фиолетовый', blue: 'синий', sky: 'голубой', green: 'зеленоватый', bronze: 'бронзовый', dark: 'почти чёрный' },
    cover: (n) => (n ? `Вам послание в поле. От кого: ${n}` : 'Вам послание в поле'), by: (n) => `От кого: ${n}`, down: 'Спуститься к цветам', upAgain: 'Подняться над полем', own: 'Вырастить поле в ответ', shop: 'Живые цветы', back: 'Вернуться к полю',
    wa: (u) => `Вам послание в поле. Откройте и поднимитесь повыше: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку вручную:', empty: 'Поле пустое. Напишите слово или нарисуйте что-нибудь.', full: 'Поле заполнено. Можно отменить последнюю линию или очистить.', saved: 'Картинка сохранена.', broken: 'Ссылка повреждена, поэтому послание не открылось. Можно вырастить своё поле.', soundOn: 'Выключить звук', soundOff: 'Включить звук' },
  kz: { title: 'Даладағы хат — «Орхидея», Тараз', word: 'Сөз жазыңыз', heart: 'Жүрек', undo: 'Болдырмау', clear: 'Даланы тазалау', fold: 'Панельді жасыру', unfold: 'Панельді көрсету', close: 'Жабу', brushes: 'Гүлдер', timesL: 'Тәулік мезгілі', br: { field: 'Дала гүлдері', pink: 'Қызғылт', red: 'Қызыл', white: 'Ақ', sun: 'Сары', orchid: 'Орхидеялар' }, tm: { dawn: 'Таң', day: 'Күндіз', night: 'Түн' },
    modes: 'Режим', kinds: 'Гүл түрі', shade: (c) => `Реңі: ${c}`, fl: { rose: 'Раушан', tulip: 'Қызғалдақ', peony: 'Пион', lily: 'Лалагүл', gerbera: 'Гербера', chrys: 'Хризантема', orchid: 'Орхидея', daisy: 'Түймедақ', poppy: 'Көкнәр', corn: 'Гүлкекіре', sunflower: 'Күнбағыс', lavender: 'Лаванда' }, sizes: ['Өте кішкентай', 'Кішкентай', 'Қалыпты', 'Үлкен', 'Өте үлкен'],
    col: { red: 'қызыл', wine: 'қою қызыл', hot: 'таңқурай түсті', pink: 'қызғылт', blush: 'ақшыл қызғылт', white: 'ақ', cream: 'кілегей түсті', yellow: 'сары', lemon: 'лимон түсті', orange: 'қызғылт сары', coral: 'маржан түсті', lilac: 'ақшыл күлгін', violet: 'күлгін', blue: 'көк', sky: 'көгілдір', green: 'жасылдау', bronze: 'қола түсті', dark: 'қара дерлік' },
    cover: (n) => (n ? `Сізге далада хат бар. Кімнен: ${n}` : 'Сізге далада хат бар'), by: (n) => `Кімнен: ${n}`, down: 'Гүлдерге түсу', upAgain: 'Даланың үстіне көтерілу', own: 'Жауап ретінде дала өсіру', shop: 'Тірі гүлдер', back: 'Далаға оралу',
    wa: (u) => `Сізге далада хат бар. Ашып, жоғары көтеріліңіз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені қолмен көшіріңіз:', empty: 'Дала бос. Сөз жазыңыз немесе бірдеңе салыңыз.', full: 'Дала толды. Соңғы сызықты болдырмауға немесе тазалауға болады.', saved: 'Сурет сақталды.', broken: 'Сілтеме бүлінген, сондықтан хат ашылмады. Өз далаңызды өсіре аласыз.', soundOn: 'Дыбысты өшіру', soundOff: 'Дыбысты қосу' },
};
const KZ = { nogl: 'Бұл браузер 3D көрсетпейді, сондықтан дала ашылмады. Басқа браузерді қолданып көріңіз.', title: 'Даладағы хат', lead: 'Шөптің үстіне сурет салыңыз немесе сөз жазыңыз. Сол жерде гүлдер өседі.', wordL: 'Даладағы сөз', simple: 'Қарапайым', pro: 'Кеңейтілген', size: 'Өлшемі', next: 'Жіберу', up: 'Даланың үстіне көтерілу', sendT: 'Даланы жіберу', sendS: 'Алушы шөптің арасында тұрады, ал жоғары көтерілгенде хатыңызды оқиды.', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', save: 'Сториске сурет', fine: 'Хат тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оны оқи алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const SHOP = 'https://orkhideya.loveslife.biz/';

const $ = (s) => document.querySelector(s), html = document.documentElement, canvas = $('#c');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru';
const T = () => UI[lang], ICON = { heart: 'M12 20S4 15 4 9.2C4 6.3 6.2 4.5 8.4 4.5c1.7 0 3 1 3.6 2.3.6-1.3 1.9-2.3 3.6-2.3 2.2 0 4.4 1.8 4.4 4.7C20 15 12 20 12 20z', undo: 'M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5 5 0 0 1 0 10h-3', clear: 'M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5', x: 'M6 6l12 12M18 6 6 18' };
for (const [id, d] of [['heart', ICON.heart], ['undo', ICON.undo], ['clear', ICON.clear], ['dlg-x', ICON.x]]) $('#' + id).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
$('#sound').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';

const st = { word: '', from: store.get('imya-from') || '', brush: 'field', time: 'dawn', strokes: [], ...(given || {}) }; st.wordBrush = st.brush;
// что трогали последним: новая кисть перекрашивает слово, только пока занимаемся словом
let last = 'word', easy = BRUSHES[st.brush] ? st.brush : 'field', pro = store.get('pole-pro') === '1', pick = { kind: 'rose', size: 2, shade: {} };
let view = null, base = given ? 'letter' : 'make', wordBeds = [], strokeBeds = st.strokes.map((s, i) => along(s.points, s.brush, i + 1)), history = [];

/* ---------- звук: ветер и ноты ---------- */
let ac = null, bus = null, sound = store.get('imya-sound') !== '0', lastNote = 0;
function wake() {
  if (!sound || ac) { ac?.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); bus = ac.createGain(); bus.gain.value = 0.2; const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = 0.33; fb.gain.value = 0.42; bus.connect(ac.destination); bus.connect(d); d.connect(fb); fb.connect(d); fb.connect(ac.destination);
  const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), a = n.getChannelData(0); let q = 0; for (let i = 0; i < a.length; i++) { q = q * 0.985 + (Math.random() * 2 - 1) * 0.015; a[i] = q; } const f = Math.floor(ac.sampleRate * 0.4); for (let i = 0; i < f; i++) { const t = i / f; a[i] = a[i] * t + a[a.length - f + i] * (1 - t); }
  const s = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(); s.buffer = n; s.loop = true; s.loopEnd = 3.6; lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.value = 0.28; lfo.frequency.value = 0.13; lg.gain.value = 0.14; lfo.connect(lg).connect(g.gain); s.connect(lp).connect(g).connect(ac.destination); s.start(); lfo.start();
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function ring(x) { if (!sound || !ac) return; const t = ac.currentTime; if (t - lastNote < 0.075) return; lastNote = t; const f = 330 * 2 ** (SCALE[Math.max(0, Math.min(10, Math.round((x + 6) / 1.2)))] / 12); for (const [m, v, l] of [[1, 0.5, 1.6], [3, 0.08, 0.5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + l); o.connect(g).connect(bus); o.start(t); o.stop(t + l + 0.05); } }
const soundUi = () => { const b = $('#sound'); b.setAttribute('aria-pressed', String(sound)); b.title = sound ? T().soundOn : T().soundOff; b.setAttribute('aria-label', b.title); };
$('#sound').onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); if (sound) wake(); else ac?.suspend?.(); soundUi(); };

/* ---------- слово → цветы ---------- */
async function plantWord() {
  const { size, scale, room } = brushOf(st.wordBrush), own = Math.max(0.72, Math.min(1.18, size));
  const ls = lines(st.word); if (!ls.length) return []; const font = '700 100px Golos, sans-serif'; await document.fonts.load(font, st.word).catch(() => {});
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), GAP = 9; g.font = font; // буквы вразрядку: цветы шире линий, и вплотную они слипаются
  const chars = (l) => (globalThis.Intl?.Segmenter ? [...new Intl.Segmenter().segment(l)].map((x) => x.segment) : [...l]), width = (l) => chars(l).reduce((a, x) => a + g.measureText(x).width + GAP, -GAP), wide = Math.max(...ls.map(width)), LH = 116; c.width = Math.ceil(wide) + 20; c.height = LH * ls.length + 30; g.font = font; g.textBaseline = 'middle'; ls.forEach((l, i) => { let x = (c.width - width(l)) / 2; for (const q of chars(l)) { g.fillText(q, x, LH * (i + 0.5) + 15); x += g.measureText(q).width + GAP; } });
  const a = g.getImageData(0, 0, c.width, c.height).data, k = Math.min(9.6 / wide, 3.6 / 100, 7.4 / (LH * ls.length)); // метров в пикселе
  let d = Math.max(0.12, Math.min(0.25, k * 100 * 0.07)) * own, out;
  do { out = []; const px = d / k; let i = 0; for (let r = 0, y = px / 2; y < c.height; y += px * 0.87, r++) for (let x = (r % 2) * px * 0.5; x < c.width; x += px, i++) { const j = Math.sin(i * 91.7) * px * 0.16, X = Math.round(x + j), Y = Math.round(y - j * 0.7); if (X >= 0 && Y >= 0 && X < c.width && Y < c.height && a[(Y * c.width + X) * 4 + 3] > 120) out.push(flower(st.wordBrush, 99, i, (X - c.width / 2) * k, (Y - c.height / 2) * k * 1.12, (d * 1.16 * scale) / room)); } d *= 1.12; } while (out.length > 900);
  return out.sort((p, q) => p.x - q.x);
}
const all = () => [...wordBeds, ...strokeBeds.flat()];
/** Что должно попасть в кадр. При составлении рамка постоянная, чтобы поле не прыгало под пальцем. */
function bounds(make) {
  const f = all(), tall = innerWidth < innerHeight, b = make || !f.length ? (tall ? { x0: -4.6, x1: 4.6, z0: -4.4, z1: 4.4 } : { x0: -6, x1: 6, z0: -3.4, z1: 3.4 }) : { x0: 99, x1: -99, z0: 99, z1: -99 };
  for (const q of make ? wordBeds : f) { b.x0 = Math.min(b.x0, q.x - 0.4); b.x1 = Math.max(b.x1, q.x + 0.4); b.z0 = Math.min(b.z0, q.z - 0.5); b.z1 = Math.max(b.z1, q.z + 0.4); }
  const pad = Math.max(0, 5 - (b.x1 - b.x0)) / 2; b.x0 -= pad; b.x1 += pad; return b;
}
function show() { view?.setFlowers(all()); const n = !!(st.word.trim() || st.strokes.length); $('#undo').disabled = !history.length; $('#clear').disabled = !n; $('#intro').classList.toggle('gone', n || !!pen); }
let turn = 0;
async function setWord(stagger = 0.9) { const me = ++turn, next = await plantWord(); if (me !== turn) return; const t = view?.now || 0; wordBeds = next.map((f, i) => ({ ...f, born: t + (calm ? -9 : (i / next.length) * stagger) })); if (html.dataset.mode === 'make') view?.setBox(bounds(true)); show(); }

/* ---------- рисование ---------- */
const points = () => st.strokes.reduce((a, s) => a + s.points.length, 0), say = (t, b = '#status') => { $(b).textContent = t; if (t && b === '#status') fold(false); };
/** Панель уезжает вниз, остаётся язычок со стрелкой. Кадр не меняется, поэтому поле не прыгает. */
function fold(on) { const b = $('#fold'); $('#tools').classList.toggle('folded', on); b.setAttribute('aria-expanded', String(!on)); b.title = on ? T().unfold : T().fold; b.setAttribute('aria-label', b.title); }
$('#fold').onclick = () => fold(!$('#tools').classList.contains('folded'));
let pen = null;
const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function addPoint(e) {
  const p = view.pick(...local(e)); if (!p || Math.abs(p[0]) > 12 || Math.abs(p[1]) > 12) return; const q = p.map((v) => Math.round(v * 10) / 10), l = pen.points.at(-1); if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) < 0.14) return;
  if (all().length >= LIMIT.flowers || points() + pen.points.length >= LIMIT.points) { say(T().full); return; }
  pen.points.push(q); const bed = strokeBeds[pen.i], next = along(pen.points, st.brush, pen.i + 1), t = view.now; for (let i = bed.length; i < next.length; i++) { bed.push({ ...next[i], born: calm ? t - 9 : t }); ring(next[i].x); } show();
}
canvas.addEventListener('pointerdown', (e) => { if (e.button || !view) return; wake(); view.wind(...local(e)); if (html.dataset.mode !== 'make' || pen) return; $('#word').blur(); say(''); canvas.setPointerCapture(e.pointerId); pen = { id: e.pointerId, points: [], i: st.strokes.length }; strokeBeds[pen.i] = []; $('#tools').classList.add('drawing'); addPoint(e); });
canvas.addEventListener('pointermove', (e) => { if (!view) return; view.wind(...local(e)); if (pen?.id === e.pointerId) for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) addPoint(x); });
const lift = (e) => { if (pen?.id !== e.pointerId) return; $('#tools').classList.remove('drawing'); if (pen.points.length) { st.strokes.push({ brush: st.brush, points: simplify(pen.points) }); last = 'stroke'; history.push('stroke'); } else strokeBeds.length = pen.i; pen = null; show(); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
$('#heart').onclick = () => {
  wake(); say(''); if (points() + 41 > LIMIT.points) { say(T().full); return; }
  // сердце вокруг пустого места: под словом или по центру
  const low = wordBeds.length ? Math.max(...wordBeds.map((f) => f.z)) + 1.9 : 0, k = wordBeds.length ? 1.15 : 2.6, n = st.strokes.filter((s) => s.heart).length, dx = [0, -2.9, 2.9][n % 3], raw = HEART.map(([x, z]) => [Math.round((x * k + (wordBeds.length ? dx : dx * 1.2)) * 10) / 10, Math.round((z * k + low) * 10) / 10]), i = st.strokes.length, t = view?.now || 0;
  st.strokes.push({ brush: st.brush, points: simplify(raw), heart: true }); last = 'stroke'; const bed = along(st.strokes[i].points, st.brush, i + 1); strokeBeds[i] = bed.map((f, j) => ({ ...f, born: t + (calm ? -9 : j * 0.025) })); if (!calm) bed.forEach((f, j) => j % 4 === 0 && setTimeout(() => ring(f.x), j * 25)); history.push('stroke'); show(); fitMake();
};
function fitMake() { if (html.dataset.mode !== 'make') return; const b = bounds(true); for (const q of strokeBeds.flat()) b.z1 = Math.max(b.z1, Math.min(9, q.z + 0.4)); view?.setBox(b); }
$('#undo').onclick = () => { if (!history.length || pen) return; history.pop(); st.strokes.pop(); strokeBeds.pop(); say(''); show(); fitMake(); };
$('#clear').onclick = () => { st.word = $('#word').value = ''; st.strokes = []; strokeBeds = []; history = []; turn++; wordBeds = []; say(''); show(); fitMake(); };
$('#word').addEventListener('input', (e) => { st.word = e.target.value; st.wordBrush = st.brush; last = 'word'; say(''); setWord(); });
$('#word').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

function setBrush() { st.brush = pro ? `${pick.kind}:${pick.shade[pick.kind] || 0}:${pick.size}` : easy; drawTools(); if (st.word.trim() && st.wordBrush !== st.brush && (last === 'word' || !st.strokes.length)) { st.wordBrush = st.brush; setWord(0.5); } }
const face = (b, kind, c) => { b.style.backgroundPosition = `${(c / 9) * 100}% ${(Object.keys(FLOWERS).indexOf(kind) / 11) * 100}%`; };
/** Продвинутый режим: вид, оттенок, размер. */
function drawPro(press) {
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', String(!!b.dataset.pro === pro))); $('#tools').classList.toggle('is-pro', pro); if (!pro) return;
  const box = $('#kinds'), at = box.scrollLeft; box.replaceChildren(...Object.keys(FLOWERS).map((k) => { const i = el('i'); face(i, k, pick.shade[k] || 0); return press(el('button', { type: 'button', onclick: () => { pick.kind = k; setBrush(); } }, i, el('span', { textContent: T().fl[k] })), pick.kind === k, `k-${k}`); })); box.scrollLeft = at;
  const now = pick.shade[pick.kind] || 0, colors = FLOWERS[pick.kind].colors; $('#shades').replaceChildren(...colors.map(([name], c) => { const b = el('button', { type: 'button', title: T().col[name], onclick: () => { pick.shade[pick.kind] = c; setBrush(); } }); b.setAttribute('aria-label', T().col[name]); const i = el('i'); face(i, pick.kind, c); b.append(i); return press(b, now === c, `c-${c}`); }));
  $('#shade-name').textContent = T().shade(T().col[colors[now][0]]); const z = $('#size'); z.value = pick.size; z.setAttribute('aria-valuetext', T().sizes[pick.size]);
}
$('#size').max = SIZES.length - 1; $('#size').addEventListener('input', (e) => { pick.size = +e.target.value; setBrush(); });
document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => { pro = !!b.dataset.pro; store.set('pole-pro', pro ? '1' : '0'); last = st.strokes.length ? 'stroke' : last; const keep = st.wordBrush; if (st.word.trim()) { st.brush = pro ? `${pick.kind}:${pick.shade[pick.kind] || 0}:${pick.size}` : easy; st.wordBrush = keep; drawTools(); } else setBrush(); $('#kinds').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }));
function drawTools() {
  const keep = document.activeElement?.dataset?.k, press = (b, on, k) => { b.setAttribute('aria-pressed', String(on)); b.dataset.k = k; return b; };
  $('#brushes').replaceChildren(...Object.entries(BRUSHES).map(([k, v]) => { const i = el('i'); i.style.setProperty('--c', v.dot); const b = el('button', { type: 'button', title: T().br[k], className: k === 'field' ? 'mix' : '', onclick: () => { easy = k; setBrush(); } }, i); b.setAttribute('aria-label', T().br[k]); return press(b, easy === k, k); }));
  $('#times').replaceChildren(...TIMES.map((k) => press(el('button', { type: 'button', textContent: T().tm[k], onclick: () => { st.time = k; drawTools(); view?.setTime(k); } }), st.time === k, k))); drawPro(press);
  if (keep) document.querySelector(`[data-k=${keep}]`)?.focus();
}

/* ---------- отправка ---------- */
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, brush: st.wordBrush })}${lang === 'kz' ? '&lang=kz' : ''}`; return u.href; }, dlg = $('#dlg');
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#next').onclick = () => { if (!st.word.trim() && !st.strokes.length) { say(T().empty); return; } say(''); say('', '#dlg-status'); dlg.showModal(); };
$('#from').value = st.from; $('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('imya-from', st.from); });
$('#send').onclick = () => go('https://wa.me/?text=' + encodeURIComponent(T().wa(link())));
$('#copy').onclick = async () => { const u = link(); try { await navigator.clipboard.writeText(u); say(T().copied, '#dlg-status'); } catch { say(T().manual, '#dlg-status'); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#dlg-status').append(ta); ta.select(); } };
$('#save').onclick = async () => {
  if (!view) return; const W = 1080, H = 1920; view.setBox(bounds(false)); const c = view.snapshot(W, H, { x: 60, y: 330, w: 960, h: 1180 }), g = c.getContext('2d'); view.setBox(bounds(true)); fitMake();
  for (const [y0, y1, a, b] of [[0, 380, '#0009', '#0000'], [1500, H, '#0000', '#000a']]) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, y0, W, y1 - y0); }
  const im = new Image(); im.src = '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) g.drawImage(im, W / 2 - 150, 1600, 300, 154);
  const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), f = new File([b], 'pole.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); } catch { /* отменили */ } return; }
  const a = el('a', { href: URL.createObjectURL(b), download: 'pole.jpg' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say(T().saved, '#dlg-status');
};
$('#preview').onclick = () => { dlg.close(); wake(); lowStart(); };

/* ---------- получатель ---------- */
const frameNow = () => view?.setFrame($('#frame').getBoundingClientRect());
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'low'; $('#after').hidden = m !== 'read'; requestAnimationFrame(frameNow); }
let timers = [];
const hush = () => { timers.forEach(clearTimeout); timers = []; };
function fill() { $('#cover-from').textContent = T().cover(st.from.trim()); $('#after-from').textContent = st.from.trim() ? T().by(st.from.trim()) : ''; }
function lowStart() { hush(); fill(); for (const f of all()) f.born = 1e6; view?.setBox(bounds(false)); view?.jump(0); show(); mode('low'); }
let high = true;
function acts() {
  const b = (textContent, onclick, ghost) => el('button', { type: 'button', className: ghost ? 'btn ghost' : 'btn', textContent, onclick }), walk = b(high ? T().down : T().upAgain, () => { high = !high; view?.travel(high ? 1 : 0, 3.4); acts(); $('#after-acts').querySelector('.walk')?.focus({ preventScroll: true }); }, true); walk.classList.add('walk');
  $('#after-acts').replaceChildren(...(base === 'letter' ? [b(T().own, reply), walk, b(T().shop, () => go(SHOP), true)] : [b(T().back, back), walk]));
}
$('#up').onclick = async () => {
  wake(); hush(); high = true; $('#cover').hidden = true; html.dataset.mode = 'fly'; const f = all(), t = view?.now || 0, span = Math.min(3.2, 1.2 + f.length * 0.006);
  // место под кнопки меряем заранее, чтобы поле не прыгнуло в конце
  acts(); const box = $('#after'); box.hidden = false; box.style.visibility = 'hidden'; frameNow();
  f.forEach((q, i) => { q.born = t + (calm ? -9 : 1.5 + (i / f.length) * span); }); show(); if (!calm) for (let i = 0; i < 26; i++) timers.push(setTimeout(() => ring(f[Math.floor((i / 26) * f.length)].x), 1700 + (i / 26) * span * 1000));
  await view?.travel(1, 4.6); if (html.dataset.mode !== 'fly') { box.style.visibility = ''; return; } box.hidden = true; box.style.visibility = ''; mode('read'); box.focus({ preventScroll: true });
};
function grown() { const t = (view?.now || 0) - 9; for (const f of all()) f.born = t; }
function back() { hush(); $('#after').style.visibility = ''; mode('make'); view?.jump(1); grown(); show(); fitMake(); $('#next').focus(); }
function reply() { hush(); fold(false); base = 'make'; Object.assign(st, { word: '', strokes: [], wordBrush: 'field', from: store.get('imya-from') || '' }); $('#word').value = ''; $('#from').value = st.from; strokeBeds = []; wordBeds = []; history = []; window.history.replaceState(null, '', location.pathname); mode('make'); view?.jump(1); last = 'word'; setBrush(); show(); fitMake(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

function setLang(l) {
  lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#word').placeholder = T().word; for (const [id, k] of [['heart', 'heart'], ['undo', 'undo'], ['clear', 'clear'], ['dlg-x', 'close']]) { $('#' + id).title = T()[k]; $('#' + id).setAttribute('aria-label', T()[k]); } $('#brushes').setAttribute('aria-label', T().brushes); $('#times').setAttribute('aria-label', T().timesL); $('#modes').setAttribute('aria-label', T().modes); $('#kinds').setAttribute('aria-label', T().kinds); $('#shades').setAttribute('aria-label', T().kinds);
  soundUi(); fold($('#tools').classList.contains('folded')); drawTools(); fill(); if (!$('#after').hidden) acts();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

if (!given) setBrush(); setLang(lang); if (!given && query.get('k')) say(T().broken); mode(given ? 'low' : 'make');
try {
  const { createScene } = await import('./scene.js?v=3'); view = createScene(canvas, { calm, light: matchMedia('(pointer:coarse)').matches || innerWidth < 700 });
  view.setTime(st.time); wordBeds = await plantWord(); frameNow(); if (given) lowStart(); else { view.setBox(bounds(true)); show(); }
  new ResizeObserver(() => { frameNow(); if (html.dataset.mode === 'make') fitMake(); }).observe($('#frame')); html.classList.add('live3d');
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = false; $('#tools').hidden = $('#cover').hidden = $('#intro').hidden = true; }
