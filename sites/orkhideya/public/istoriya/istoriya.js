// «Наша история»: собрать даты, посмотреть, отправить ссылкой. Ветвь растёт по мере прокрутки.
import { STYLES, MIN, MAX, LIMIT, toNum, clean, cut, daysFrom, encode, decode } from './codec.js?v=1';
import { LOOK, LEAF, VEIN, COLS, ROWS, branch, picture, wreath } from './branch.js?v=2';
import { thanks } from '../assets/spasibo.js?v=1';
import { keep } from '../assets/moi.js?v=1';
import * as srok from '../assets/srok.js?v=1';
const $ = (q) => document.querySelector(q), html = document.documentElement, el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gift = decode(query.get('k')), base = gift ? 'gift' : 'make';
const store = { get(k) { try { return localStorage.getItem('orkh-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('orkh-' + k, v); } catch { /* закрытое хранилище */ } } };
const ru = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const plural = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'дня' : 'дней'; };
const KZ = { down: 'Тарихты ашу', who: 'Біздің тарих', lead: 'Маңызды күндерді жазыңыз. Алушы гүл бұтағын парақтайды, әр күннің тұсында бір гүл ашылады.', name: 'Кімнің тарихы', dates: 'Күндер мен оқиғалар', add: 'Күн қосу', tip: 'Үштен сегізге дейін күн, реті өзі қойылады. Соңында бірінші күннен бері қанша күн өткені шығады.', text: 'Соңғы сөз', from: 'Кімнен', style: 'Безендіру', send: 'WhatsApp арқылы жіберу', try: 'Алушы қалай көреді', copy: 'Сілтемені көшіру', qr: 'Гүлдестеге салатын карточка', save: 'Суретті сақтау', navName: 'Есімнен гүлдесте', navNebo: 'Сол күнгі аспан', navContacts: 'Байланыс', others: 'Басқа сыйлықтар', mPaz: 'Сөзі бар пазл', mNebo: 'Сол күнгі аспан', mRos: 'Өсетін гүл', mWrd: 'Гүлдестеге арналған сөз', town: 'Тараз', foot: 'Есімдер, күндер мен сөздер тек сілтеменің өзінде сақталады. Сілтемені кімге жіберсеңіз, сол аша алады.' };
const UI = {
  ru: { ...ru, title: document.title, styles: { wine: 'Винный', powder: 'Пудровый', emerald: 'Изумрудный', sky: 'Небесный' }, date: 'Дата', ev: 'Событие', del: 'Убрать событие', sub: 'Наша история', days: (n) => (n > 0 ? `Вместе ${n.toLocaleString('ru-RU')} ${plural(n)}` : ''), by: (n) => `От кого: ${n}`, own: 'Сделать свою', back: 'Вернуться к сборке', again: 'Листать сначала', need: 'Напишите, чья это история.', few: 'Нужно хотя бы три даты с подписями.', copied: 'Ссылка скопирована.', broken: 'Эта ссылка повреждена. Попросите прислать её ещё раз.', manual: 'Скопируйте ссылку вручную:', saved: 'Картинка сохранена.', fail: 'Картинка не получилась. Попробуйте ещё раз.', wa: (u) => `Это наша история. Листайте вниз: ${u}`, sName: 'Дана и Алмас', sText: 'Спасибо за каждый день. Самое хорошее у нас ещё впереди.', s: ['Познакомились', 'Первая поездка вдвоём', 'Наша свадьба', 'Родился сын', 'Переехали в свой дом'] },
  kz: { ...KZ, title: 'Біздің тарих — «Орхидея», Тараз', styles: { wine: 'Шарап түсті', powder: 'Ақшыл қызғылт', emerald: 'Зүмірет', sky: 'Көгілдір' }, date: 'Күні', ev: 'Оқиға', del: 'Оқиғаны алып тастау', sub: 'Біздің тарих', days: (n) => (n > 0 ? `Бірге ${n.toLocaleString('ru-RU')} күн` : ''), by: (n) => `Кімнен: ${n}`, own: 'Өзімдікін жасау', back: 'Жинауға оралу', again: 'Басынан парақтау', need: 'Кімнің тарихы екенін жазыңыз.', few: 'Кемінде үш күн мен олардың атауы керек.', copied: 'Сілтеме көшірілді.', broken: 'Бұл сілтеме бүлінген. Қайта жіберуін сұраңыз.', manual: 'Сілтемені қолмен көшіріңіз:', saved: 'Сурет сақталды.', fail: 'Сурет шықпады. Қайталап көріңіз.', wa: (u) => `Бұл біздің тарих. Төмен қарай парақтаңыз: ${u}`, sName: 'Дана мен Алмас', sText: 'Әр күнің үшін рақмет. Ең жақсы күндер әлі алда.', s: ['Таныстық', 'Екеуіміздің алғашқы сапарымыз', 'Үйлену тойымыз', 'Ұлымыз дүниеге келді', 'Өз үйімізге көштік'] },
};
const SAMPLE = ['2015-05-16', '2016-08-20', '2018-09-08', '2020-03-14', '2023-06-03'];
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
const st = gift || { style: 'wine', name: '', from: '', text: '', list: Array.from({ length: 3 }, () => ({ date: '', line: '' })) };
const shown = () => { const l = clean(st.list); return { ...st, name: cut(st.name, LIMIT.name) || T().sName, text: cut(st.text, LIMIT.text) || (gift ? '' : T().sText), list: l.length ? l : SAMPLE.map((date, i) => ({ date, line: T().s[i] })) }; };
const MKZ = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'], MRU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const nice = (iso) => { const [y, m, d] = iso.split('-').map(Number); return lang === 'kz' ? `${y} жылғы ${d} ${MKZ[m - 1]}` : `${d} ${MRU[m - 1]} ${y}`; };
const status = (t) => { $('#status').textContent = t; }, tale = $('#tale');

let geo = null;
function draw() {
  const s = shown(), L = LOOK[s.style], n = s.list.length, W = $('#road').clientWidth, slim = W < 640, size = slim ? 92 : 128, step = slim ? 176 : 210, y0 = 110, end = y0 + step * (n - 1) + 90, x0 = slim ? 62 : W / 2;
  $('#scene').style.cssText = `--sky:radial-gradient(120% 90% at 50% 40%,${L.bg.join(',')});--ink:${L.ink};--soft:${L.soft};--veil:${L.bg[1]}`; $('meta[name=theme-color]').content = L.bg[1];
  $('#t-name').textContent = s.name; $('#t-sub').textContent = T().sub; $('#days').textContent = T().days(daysFrom(s.list[0].date)); $('#last').textContent = s.text; $('#by').textContent = s.from.trim() ? T().by(s.from.trim()) : '';
  geo = { ...branch({ x0, amp: slim ? 12 : 40, y0, step, n, end, k: slim ? 1 : 1.25 }), end }; $('#road').style.height = end + 'px';
  $('#stem').innerHTML = `<defs><linearGradient id="lf"><stop stop-color="${L.leaf[1]}"/><stop offset="1" stop-color="${L.leaf[0]}"/></linearGradient></defs><path d="${geo.d}" fill="none" stroke="${L.stem}" stroke-width="${slim ? 4 : 5.5}" stroke-linecap="round" stroke-linejoin="round"/>` + geo.leaves.map((l) => `<g transform="translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.a}) scale(${l.s.toFixed(2)} ${(l.s * l.flip).toFixed(2)})"><path d="${LEAF}" fill="url(#lf)"/><path d="${VEIN}" fill="none" stroke="#0002"/></g>`).join('');
  $('#items').replaceChildren(...s.list.map((x, i) => {
    const f = geo.flowers[i], h = L.heads[i], left = !slim && i % 2, li = el('li'), pic = el('i'), box = el('div', {}, el('time', { dateTime: x.date, textContent: nice(x.date) }), el('p', { textContent: x.line })); li.style.top = f.y + 'px'; pic.style.cssText = `--z:${size}px;left:${f.x}px;background-position:${(h % COLS) / (COLS - 1) * 100}% ${Math.floor(h / COLS) / (ROWS - 1) * 100}%`;
    box.style.cssText = left ? `right:${W - f.x + size / 2 + 22}px;left:24px;text-align:right` : `left:${slim ? 126 : f.x + size / 2 + 22}px;right:22px`; li.append(pic, box); return li;
  })); grow();
}
/** Высота, до которой ветвь выросла, зависит от прокрутки; назад она не убывает, пока идёт просмотр. */
let far = 0;
function grow() {
  if (!geo) return; const H = tale.clientHeight, atEnd = tale.scrollTop + H >= tale.scrollHeight - 40, y = calm || atEnd ? geo.end : Math.min(geo.end, tale.scrollTop + H * 0.74 - $('#road').offsetTop); far = Math.max(far, y);
  $('#stem').style.clipPath = `inset(-20px -60px ${far < 24 ? geo.end + 40 : Math.max(0, geo.end - far)}px -60px)`; [...$('#items').children].forEach((li, i) => li.classList.toggle('on', far >= geo.flowers[i].y - 6)); $('#down').classList.toggle('gone', tale.scrollTop > 60);
}
tale.addEventListener('scroll', grow, { passive: true }); new ResizeObserver(() => draw()).observe($('#scene'));
$('#down').onclick = () => { tale.focus({ preventScroll: true }); tale.scrollTo({ top: $('#road').offsetTop - tale.clientHeight * 0.25, behavior: calm ? 'auto' : 'smooth' }); };

function start() { far = 0; tale.scrollTop = 0; draw(); }
function mode(m) { html.dataset.mode = m; $('#others').hidden = m !== 'make'; start(); }
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, text: shown().text })}${lang === 'kz' ? '&lang=kz' : ''}${srok.param()}`; return keep('istoriya', st.name.trim(), u.href); };
const ready = () => { if (!st.name.trim()) { status(T().need); $('#name').focus(); return false; } if (clean(st.list).length < MIN) { status(T().few); [...document.querySelectorAll('.ev input')].find((i) => !i.value)?.focus(); return false; } status(''); return true; };
async function save(b) {
  b.disabled = true; try {
    const s = shown(), c = await picture(s.style, { title: s.name, sub: T().sub, days: T().days(daysFrom(s.list[0].date)), text: s.text, from: s.from.trim() ? T().by(s.from.trim()) : '', items: s.list.map((x) => ({ date: nice(x.date), line: x.line })) }), blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), f = new File([blob], 'nasha-istoriya.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    const u = URL.createObjectURL(blob), a = el('a', { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9e3); status(T().saved);
  } catch (e) { console.warn('картинка:', e); status(T().fail); if (html.dataset.mode !== 'make') b.textContent = T().fail; } finally { b.disabled = false; }
}
$('#send').onclick = () => { if (ready()) go('https://wa.me/?text=' + encodeURIComponent(T().wa(link()) + srok.note())); };
$('#copy').onclick = async () => { if (!ready()) return; const u = link(); try { await navigator.clipboard.writeText(u); status(T().copied); } catch { status(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px'; $('#status').append(ta); ta.select(); } };
$('#qr').onclick = async () => { if (!ready()) return; status(''); const { card } = await import('../assets/kartochka.js?v=1'), s = shown(); card({ url: link(), name: s.name, lang, picture: (w, h) => wreath(s.style, s.list.length, w, h) }); };
$('#save').onclick = (e) => { if (ready()) save(e.currentTarget); }; $('#try').onclick = () => { mode('open'); $('#down').focus({ preventScroll: true }); };

const edit = () => { status(''); far = 1e6; draw(); };
function rows() {
  $('#evs').replaceChildren(...st.list.map((x, i) => { const d = el('input', { type: 'date', min: '1900-01-01', max: '2079-06-06', value: x.date, ariaLabel: `${T().date} ${i + 1}`, oninput() { x.date = toNum(this.value) >= 0 ? this.value : ''; edit(); } }), t = el('input', { type: 'text', maxLength: LIMIT.line, value: x.line, placeholder: T().s[i] || '', ariaLabel: `${T().ev} ${i + 1}`, oninput() { x.line = this.value; edit(); } }), b = el('button', { type: 'button', textContent: '×', ariaLabel: `${T().del} ${i + 1}`, disabled: st.list.length <= MIN, onclick() { st.list.splice(i, 1); rows(); edit(); $('#add').focus(); } }); return el('div', { className: 'ev' }, d, b, t); })); $('#add').hidden = st.list.length >= MAX;
}
$('#add').onclick = () => { st.list.push({ date: '', line: '' }); rows(); $('#evs').lastChild.querySelector('input').focus(); };
for (const k of ['name', 'text', 'from']) { $('#' + k).value = st[k]; $('#' + k).oninput = (e) => { st[k] = e.target.value; edit(); }; }
function chips() { $('#style').replaceChildren(...STYLES.map((k) => { const i = el('i'); i.style.setProperty('--c', LOOK[k].bg[1]); return el('button', { type: 'button', ariaPressed: String(st.style === k), onclick() { st.style = k; chips(); edit(); $('#style').children[STYLES.indexOf(k)].focus(); } }, i, T().styles[k]); })); }
function setLang(l) {
  lang = l; html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T()[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#name').placeholder = T().sName; $('#text').placeholder = T().sText; chips(); rows(); if (base === 'make') srok.mount($('#style').closest('fieldset'), l); const b = (t, f, c = 'btn ghost') => el('button', { type: 'button', textContent: t, onclick: f, className: c });
  $('#end-acts').replaceChildren(...(base === 'gift' ? [thanks(l, 'btn')] : [b(T().back, () => { mode('make'); far = 1e6; draw(); $('#try').focus(); }, 'btn')]), b(T().save, (e) => save(e.currentTarget)), b(T().again, start, 'link'), ...(base === 'gift' ? [b(T().own, () => { location.href = './' + (l === 'kz' ? '?lang=kz' : ''); }, 'link')] : [])); draw();
}
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { store.set('lang', b.dataset.lang); setLang(b.dataset.lang); }; });
far = gift ? 0 : 1e6; html.dataset.mode = gift ? 'open' : 'make'; $('#others').hidden = !!gift; setLang(lang); if (gift) srok.gate({ lang, name: st.name, from: st.from.trim() }); if (!gift && query.get('k')) status(T().broken); document.fonts.ready.then(draw);
