// «Слова к букету»: готовый текст по поводу, своя правка, открытка А6 и заявка в магазин. Без сервера.
import { WHY, WORDS, STYLE_OF } from './words.js?v=1';
import { leaf } from './leaf.js?v=1';
import { give } from '../assets/video.js?v=1';

const STYLES = ['powder', 'ivory', 'emerald', 'wine', 'sky'], LIMIT = 260;
const UI = {
  ru: { title: document.title, why: { birthday: 'День рождения', love: 'Любимому человеку', mother: 'Маме', thanks: 'Спасибо', wedding: 'Свадьба', baby: 'Рождение ребёнка', march8: '8 Марта', newyear: 'Новый год', sorry: 'Извинение', just: 'Без повода' }, style: { powder: 'Пионы', ivory: 'Белые розы', emerald: 'Орхидеи', wine: 'Винный', sky: 'Гортензии' }, alt: (t) => `Открытка с цветами: ${t}`, copied: 'Текст скопирован.', manual: 'Скопируйте текст вручную:', drawing: 'Готовим картинку.', saved: 'Картинка сохранена.', take: 'Готово, сохранить', popup: 'Браузер не дал открыть окно печати. Сохраните картинку и напечатайте её.', empty: 'Сначала напишите текст.', name: 'Аружан', from: 'Дана', hello: 'Здравствуйте! Хочу заказать букет с открыткой.', card: 'Текст открытки:', ask: 'Подскажите, пожалуйста, какой букет можно собрать и сколько это стоит.' },
  kz: { title: 'Гүлдестеге арналған сөз — «Орхидея», Тараз', why: { birthday: 'Туған күн', love: 'Сүйікті жанға', mother: 'Анаға', thanks: 'Алғыс', wedding: 'Үйлену тойы', baby: 'Сәби туғанда', march8: '8 Наурыз', newyear: 'Жаңа жыл', sorry: 'Кешірім', just: 'Себепсіз' }, style: { powder: 'Пион', ivory: 'Ақ раушан', emerald: 'Орхидея', wine: 'Шарап түсті', sky: 'Гортензия' }, alt: (t) => `Гүлдері бар ашықхат: ${t}`, copied: 'Мәтін көшірілді.', manual: 'Мәтінді қолмен көшіріңіз:', drawing: 'Сурет дайындалып жатыр.', saved: 'Сурет сақталды.', take: 'Дайын, сақтау', popup: 'Браузер басып шығару терезесін ашпады. Суретті сақтап, содан кейін басып шығарыңыз.', empty: 'Алдымен мәтін жазыңыз.', name: 'Аружан', from: 'Дана', hello: 'Сәлеметсіз бе! Ашықхаты бар гүлдестеге тапсырыс бергім келеді.', card: 'Ашықхат мәтіні:', ask: 'Қандай гүлдесте жинауға болатынын және бағасын айтып жіберіңізші.' },
};
const KZ = { who: 'Гүлдестеге арналған сөз', lead: 'Себепті таңдаңыз да, жүрегіңізге жақын мәтінді алыңыз. Оны өзгертуге, ашықхат етіп басып шығаруға немесе гүлмен бірге жіберуге болады.', why: 'Не үшін', pick: 'Дайын сөздер', text: 'Ашықхат мәтіні', name: 'Кімге', from: 'Қолы', style: 'Гүлдер', order: 'Ашықхатпен гүлдестеге тапсырыс', build: 'Гүлдестені өзім жинаймын', save: 'Суретті сақтау', print: 'А6 ашықхатты басып шығару', copy: 'Мәтінді көшіру', others: 'Тағы сыйлықтар', mBuild: '3D гүлдесте құрастыру', mImya: 'Есімнен гүлдесте', mPaz: 'Сөзі бар пазл', mCal: 'Маңызды күндер күнтізбесі', navName: 'Есімнен гүлдесте', navNebo: 'Сол күнгі аспан', navContacts: 'Байланыс', town: 'Тараз', foot: 'Мәтін дүкенге тек тапсырысты өзіңіз жібергенде ғана барады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search); let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
let why = WHY.includes(query.get('for')) ? query.get('for') : 'birthday', own = false, styled = false, phone = ''; const st = { style: STYLE_OF[why], name: '', text: WORDS[lang][why][2], from: store.get('imya-from') || '' };
const wa = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- открытка ---------- */
let turn = 0, timer = 0;
async function draw() { const me = ++turn, c = await leaf(Math.round(560 * Math.min(2, devicePixelRatio || 1)), st); if (me !== turn) return; const v = $('#c'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); v.setAttribute('aria-label', T().alt(st.text)); html.classList.add('ready'); }
const soon = () => { clearTimeout(timer); timer = setTimeout(draw, 160); };

/* ---------- выбор ---------- */
/** Ряд кнопок с одной нажатой; фокус после перерисовки остаётся на месте. */
function row(id, list, now, label, click) { const box = $(id), had = box.contains(document.activeElement); box.replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', textContent: label(k), onclick: () => click(k) }); b.setAttribute('aria-pressed', String(k === now)); return b; })); if (had) box.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
function ui() {
  html.dataset.style = st.style;
  row('#why', WHY, why, (k) => T().why[k], (k) => { why = k; if (!styled) st.style = STYLE_OF[k]; if (!own) { st.text = WORDS[lang][k][2]; $('#text').value = st.text; } ui(); draw(); });
  row('#pick', WORDS[lang][why], st.text, (t) => t, (t) => { st.text = $('#text').value = t; own = false; ui(); draw(); });
  row('#style', STYLES, st.style, (k) => T().style[k], (k) => { st.style = k; styled = true; ui(); draw(); });
}
$('#text').maxLength = LIMIT; for (const k of ['text', 'name', 'from']) { $('#' + k).value = st[k]; $('#' + k).oninput = (e) => { st[k] = e.target.value; if (k === 'from') store.set('imya-from', st.from); if (k === 'text') { own = !!st.text.trim(); ui(); } soon(); }; }

/* ---------- отправить, сохранить, напечатать ---------- */
const say = (t) => { $('#status').textContent = t; }, whole = () => [st.name.trim() && st.name.trim().replace(/[^.!?,…]$/u, '$&!'), st.text.trim(), st.from.trim()].filter(Boolean).join('\n'), ready = () => { if (st.text.trim()) return true; say(T().empty); $('#text').focus(); return false; };
const blob = async () => { const c = await leaf(1240, st); return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.94)); };
$('#order').onclick = async () => { if (!ready()) return; say(''); await wa; const a = el('a', { href: `https://wa.me/${phone}?text=${encodeURIComponent([T().hello, '', T().card, whole(), '', T().ask].join('\n'))}`, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#build').onclick = () => { if (!ready()) return; store.set('orkh-note', whole()); location.href = '../#builder'; };
$('#save').onclick = async (e) => { if (!ready()) return; const b = e.currentTarget; b.disabled = true; say(T().drawing); try { await give(await blob(), 'otkrytka-a6.jpg', { box: $('#status'), take: T().take, done: T().saved }); } finally { b.disabled = false; } };
$('#print').onclick = async () => { if (!ready()) return; const w = open('', '_blank'); if (!w) return say(T().popup); say(T().drawing); const u = URL.createObjectURL(await blob()); w.document.title = 'А6'; w.document.head.append(Object.assign(w.document.createElement('style'), { textContent: '@page{size:105mm 148mm;margin:0}body{margin:0}img{display:block;width:105mm;height:147.8mm}' })); const im = Object.assign(w.document.createElement('img'), { src: u, alt: '' }); w.document.body.append(im); await im.decode().catch(() => {}); say(''); w.focus(); w.print(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
$('#copy').onclick = async () => { if (!ready()) return; try { await navigator.clipboard.writeText(whole()); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: whole(), rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };

function setLang(l) {
  const at = WORDS[lang][why].indexOf(st.text); if (at >= 0) { st.text = WORDS[l][why][at]; $('#text').value = st.text; } lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().name; $('#from').placeholder = T().from; ui(); draw();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang))); setLang(lang);
