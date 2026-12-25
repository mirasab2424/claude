// «Бирки и карточки рассадки»: список имён → листы А4 с цветами. Всё рисуется в браузере, имена никуда не уходят и не сохраняются.
import { TYPES, STYLES, MAX, per, parse, sheets } from './grid.js?v=1';
import { sheet, png } from './sheet.js?v=1';
import { COLORS } from '../toi/card.js?v=3';
import { give } from '../assets/video.js?v=1';

const UI = {
  ru: { title: document.title, type: { tag: 'Бирки к подаркам', sticker: 'Круглые наклейки', place: 'Карточки на стол' }, style: { powder: 'Пионы', ivory: 'Белые розы', emerald: 'Орхидеи', wine: 'Винный', sky: 'Гортензии' },
    size: { tag: (n) => `Бирка 60 × 90 мм, ${n} на листе. Кружок сверху — место для отверстия под ленту.`, sticker: (n) => `Наклейка 58 мм, ${n} на листе. Печатайте на самоклеящейся бумаге.`, place: (n) => `Карточка 90 × 45 мм в сложенном виде, ${n} на листе. Сложите по точкам: имя видно с двух сторон.` },
    line: { tag: 'С любовью', sticker: 'Спасибо, что вы с нами', place: 'Добро пожаловать' }, sample: 'Асель\nТимур\nАружан\nДамир\nГүлназ\nАлихан',
    count: (n, all, s) => (!n ? 'Имён нет: напечатаем пустые, чтобы подписать от руки.' : `Имён: ${n}, листов: ${s}.${all > n ? ` Помещается ${MAX}, лишние строки (${all - n}) не вошли.` : ''}`), num: (i, n) => `Лист ${i} из ${n}`, prev: 'Предыдущий лист', next: 'Следующий лист', alt: (t, i, n) => `${t}: лист ${i} из ${n}`, note: 'Печатайте в масштабе 100 %, без полей',
    drawing: (i, n) => (n > 1 ? `Готовим лист ${i} из ${n}.` : 'Готовим лист.'), saved: 'Лист скачан. Печатайте его в масштабе 100 %.', savedAll: (n) => `Скачано листов: ${n}. Если пришёл только один, разрешите сайту несколько загрузок.`, take: 'Сохранить лист', fail: 'Не получилось подготовить лист. Попробуйте ещё раз.', tip: 'В окне печати выберите А4, масштаб 100 % и включите печать фона.', hello: 'Здравствуйте! Пишу с сайта, раздел «Бирки и карточки рассадки».', want: (t, n) => `Готовлю праздник${n ? `, гостей: ${n}` : ''}. Подскажите, пожалуйста, какие цветы есть и сколько это будет стоить.` },
  kz: { title: 'Белгі қағаздар мен үстел карточкалары — «Орхидея», Тараз', type: { tag: 'Сыйлық белгілері', sticker: 'Дөңгелек жапсырмалар', place: 'Үстел карточкалары' }, style: { powder: 'Пион', ivory: 'Ақ раушан', emerald: 'Орхидея', wine: 'Шарап түсті', sky: 'Гортензия' },
    size: { tag: (n) => `Белгі 60 × 90 мм, бір парақта ${n}. Жоғарғы дөңгелек — лентаға арналған тесік орны.`, sticker: (n) => `Жапсырма 58 мм, бір парақта ${n}. Өздігінен жабысатын қағазға басыңыз.`, place: (n) => `Бүктелген карточка 90 × 45 мм, бір парақта ${n}. Нүктелер бойымен бүктеңіз: есім екі жағынан да көрінеді.` },
    line: { tag: 'Сүйіспеншілікпен', sticker: 'Бізбен бірге болғаныңызға рақмет', place: 'Қош келдіңіз' }, sample: 'Әсел\nТимур\nАружан\nДамир\nГүлназ\nӘлихан',
    count: (n, all, s) => (!n ? 'Есім жоқ: қолмен жазу үшін бос күйінде басып шығарамыз.' : `Есім: ${n}, парақ: ${s}.${all > n ? ` ${MAX} есім сыяды, артық жолдар (${all - n}) кірмеді.` : ''}`), num: (i, n) => `Парақ: ${i} / ${n}`, prev: 'Алдыңғы парақ', next: 'Келесі парақ', alt: (t, i, n) => `${t}: парақ ${i} / ${n}`, note: '100 % масштабпен, жиексіз басып шығарыңыз',
    drawing: (i, n) => (n > 1 ? `Парақ дайындалуда: ${i} / ${n}.` : 'Парақ дайындалуда.'), saved: 'Парақ жүктелді. Оны 100 % масштабпен басып шығарыңыз.', savedAll: (n) => `Жүктелген парақ: ${n}. Біреуі ғана келсе, сайтқа бірнеше файл жүктеуге рұқсат беріңіз.`, take: 'Парақты сақтау', fail: 'Парақты дайындау мүмкін болмады. Қайта көріңіз.', tip: 'Басып шығару терезесінде А4, 100 % масштаб таңдап, фонды басуды қосыңыз.', hello: 'Сәлеметсіз бе! Сайттан жазып отырмын, «Белгі қағаздар мен үстел карточкалары» бөлімі.', want: (t, n) => `Мерекеге дайындалып жатырмын${n ? `, қонақ саны: ${n}` : ''}. Қандай гүлдер бар және бағасы қанша болатынын айтып жіберіңізші.` },
};
const KZ = { h1: 'Белгі қағаздар мен үстел карточкалары', lead: 'Есімдер тізімін қойып, гүлдерді таңдаңыз да, кәдімгі А4 парағына басып шығарыңыз. Үзік сызық қай жерден қию керегін көрсетеді.', type: 'Не басып шығарамыз', names: 'Есімдер, әр жолға біреуден', hint: 'Нүктелі үтірден кейін қосымша жазуға болады: «Әсел; 3-үстел».', fill: 'Парақ толғанша есімдерді қайталау', line: 'Жоғарғы ортақ жол', from: 'Төменгі жол', style: 'Гүлдер', print: 'Басып шығару', save: 'Осы парақты жүктеу, PNG', all: 'Барлық парақты жүктеу', liveT: 'Мерекеге арналған гүлдер', liveS: 'Дүкенге қанша гүлдесте немесе композиция керегін жазыңыз. Есімдер тізімі хабарламаға кірмейді.', order: 'Дүкенге жазу', others: 'Мерекеге тағы', mToi: 'Тойға шақыру', mWrd: 'Гүлдестеге арналған сөз', mCal: 'Күндері бар күнтізбе', mPan: 'Есімі бар панно', navName: 'Есімнен гүлдесте', navNebo: 'Осы күннің аспаны', navContacts: 'Байланыс', town: 'Тараз', foot: 'Есімдер осы бетте ғана қалады: біз оларды алмаймыз және сақтамаймыз.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search); let lang = query.get('lang') || store.get('lang') || 'ru'; if (!Object.hasOwn(UI, lang)) lang = 'ru'; const T = () => UI[lang];
const st = { type: TYPES.includes(query.get('type')) ? query.get('type') : 'tag', style: STYLES.includes(query.get('style')) ? query.get('style') : 'powder', line: '', from: '' };
let page = 0, ownLine = false, ownNames = false, turn = 0, timer = 0, busy = false, phone = '';
const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});
const list = () => parse($('#names').value), all = () => sheets(st.type, list().items, $('#fill').checked), data = () => ({ ...st, line: st.line.replace(/\s+/g, ' ').trim(), from: st.from.replace(/\s+/g, ' ').trim() }), say = (t) => { $('#status').textContent = t; };

/* ---------- лист на экране ---------- */
async function draw() {
  clearTimeout(timer); const me = ++turn, s = all(), l = list(); page = Math.min(page, s.length - 1);
  $('#count').textContent = T().count(l.items.length, l.all, s.length); $('#nav').hidden = $('#all').hidden = s.length < 2; $('#num').textContent = T().num(page + 1, s.length); $('#prev').disabled = !page; $('#next').disabled = page === s.length - 1;
  try {
    const c = await sheet(Math.round(620 * Math.min(2, Math.max(1.5, devicePixelRatio || 1))), data(), s[page], T().note); if (me !== turn) return;
    const v = $('#c'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); v.setAttribute('aria-label', T().alt(T().type[st.type], page + 1, s.length)); html.classList.add('ready');
  } catch (e) { console.warn('лист:', e); if (me === turn) say(T().fail); }
}
const soon = () => { clearTimeout(timer); timer = setTimeout(draw, 180); };

/* ---------- выбор ---------- */
/** Ряд кнопок с одной нажатой; фокус после перерисовки остаётся на месте. */
function row(id, keys, now, label, click, dot) { const box = $(id), had = box.contains(document.activeElement); box.replaceChildren(...keys.map((k) => { const b = el('button', { type: 'button', onclick: () => click(k) }); if (dot) { const i = el('i'); i.style.setProperty('--c', dot(k)); b.append(i); } b.append(label(k)); b.setAttribute('aria-pressed', String(k === now)); return b; })); if (had) box.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
function address() { const u = new URL(location.href); u.searchParams.set('type', st.type); u.searchParams.set('style', st.style); if (lang === 'kz' || u.searchParams.has('lang')) u.searchParams.set('lang', lang); history.replaceState(null, '', u); }
function ui() {
  html.dataset.style = st.style; if (!ownLine) $('#line').value = st.line = T().line[st.type]; $('#size').textContent = T().size[st.type](per(st.type));
  row('#type', TYPES, st.type, (k) => T().type[k], (k) => { st.type = k; page = 0; say(''); ui(); address(); draw(); });
  row('#style', STYLES, st.style, (k) => T().style[k], (k) => { st.style = k; ui(); address(); draw(); }, (k) => COLORS[k][0]);
}
$('#names').oninput = () => { ownNames = true; soon(); }; $('#fill').onchange = draw;
$('#line').oninput = (e) => { st.line = e.target.value; ownLine = true; soon(); }; $('#from').oninput = (e) => { st.from = e.target.value; soon(); };
$('#prev').onclick = () => { page = Math.max(0, page - 1); draw(); }; $('#next').onclick = () => { page += 1; draw(); };

/* ---------- печать и файлы ---------- */
const file = (i) => `${{ tag: 'birki', sticker: 'nakleyki', place: 'kartochki' }[st.type]}-a4-${i + 1}.png`;
async function work(fn) { if (busy) return; busy = true; const b = ['#print', '#save', '#all'].map($); b.forEach((x) => { x.disabled = true; }); try { await fn(); } catch (e) { console.warn('лист:', e); say(T().fail); } finally { busy = false; b.forEach((x) => { x.disabled = false; }); } }
const big = async (s, i) => { const c = await sheet(2480, data(), s[i]), b = await png(c); c.width = c.height = 0; /* сразу освобождаем память */ return b; };
$('#save').onclick = () => work(async () => { say(T().drawing(1, 1)); const i = page; await give(await big(all(), i), file(i), { box: $('#status'), take: T().take, done: T().saved }); });
$('#all').onclick = () => work(async () => { const s = all(); for (let i = 0; i < s.length; i++) { say(T().drawing(i + 1, s.length)); const a = el('a', { href: URL.createObjectURL(await big(s, i)), download: file(i) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); await new Promise((ok) => setTimeout(ok, 350)); } say(T().savedAll(s.length)); });
let urls = [];
const clear = () => { $('#print-area').replaceChildren(); urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
$('#print').onclick = () => work(async () => { clear(); const s = all(); for (let i = 0; i < s.length; i++) { say(T().drawing(i + 1, s.length)); const u = URL.createObjectURL(await big(s, i)), im = el('img', { src: u, alt: '' }); urls.push(u); $('#print-area').append(im); await im.decode(); } say(T().tip); print(); });
$('#order').onclick = async () => { await wa; const a = el('a', { href: `https://wa.me/${phone}?text=${encodeURIComponent([T().hello, '', T().want(T().type[st.type], ownNames ? list().items.length : 0)].join('\n'))}`, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };

function setLang(l) {
  lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; if (!ownNames) $('#names').value = T().sample;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#prev').setAttribute('aria-label', T().prev); $('#next').setAttribute('aria-label', T().next); say(''); ui(); draw();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { setLang(b.dataset.lang); address(); })); setLang(lang);
