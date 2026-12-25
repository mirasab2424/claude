// Главная: «Подарок по поводу» и «Мои подарки».
import { GIFTS, today, picture } from './povod.js?v=11';
import { all, drop } from './moi.js?v=1';
import { DAYS, next, ics, google } from './daty.js?v=1';
const T = {
  ru: { why: { newyear: 'Новый год', birthday: 'День рождения', love: 'Признание', wedding: 'Свадьба', mother: 'Маме', march8: '8 Марта', baby: 'Рождение ребёнка', nauryz: 'Наурыз', thanks: 'Спасибо' }, kind: { derevo: 'Семейное дерево', gazeta: 'Газета в честь человека', gramota: 'Благодарность в рамке', bilet: 'Билет на свидание', kupony: 'Книжка обещаний', istoriya: 'Наша история', melodiya: 'Мелодия имени', pismo: 'Письмо в бутылке', romashka: 'Ромашка с причинами', pazl: 'Пазл с посланием', kalendar: 'Календарь с датами', yolka: 'Ёлка с именами', imya: 'Букет из имени', panno: 'Панно с именем', pole: 'Поле с посланием', shar: 'Цветы под стеклом', otkrytka: 'Объёмная открытка', salut: 'Салют с именем', tort: 'Торт со свечами', shkatulka: 'Музыкальная шкатулка', syurpriz: 'Коробки с сюрпризами', rostok: 'Цветок, который растёт', nebo: 'Небо этого дня', toi: 'Приглашение на той', kolco: 'Кольцо в розах', portret: 'Портрет из цветов' }, open: 'Открыть', copy: 'Скопировать ссылку', copied: 'Скопировано', del: 'Убрать', delFor: (k, n) => `Убрать из списка: ${k}${n ? `, ${n}` : ''}`, months: 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря', what: { birthday: 'День рождения', love: 'Годовщина', thanks: 'Другой день' }, event: { birthday: (n) => `День рождения: ${n}`, love: (n) => `Годовщина: ${n}`, thanks: (n) => `Поздравить: ${n}` }, note: (u) => `Подарок с именем за минуту: ${u}`, need: 'Напишите, кого поздравить.', soon: (d, k) => (k === 0 ? 'Это сегодня!' : k === 1 ? `Ближайший раз завтра, ${d}.` : `Ближайший раз ${d}, осталось дней: ${k}.`), saved: 'Файл готов. Откройте его, и телефон предложит добавить событие.' },
  kz: { why: { newyear: 'Жаңа жыл', birthday: 'Туған күн', love: 'Сезім білдіру', wedding: 'Үйлену тойы', mother: 'Анаға', march8: '8 Наурыз', baby: 'Бала туғанда', nauryz: 'Наурыз мейрамы', thanks: 'Рақмет' }, kind: { derevo: 'Шаңырақ ағашы', gazeta: 'Адам құрметіне газет', gramota: 'Гүл жиектегі алғыс', bilet: 'Кездесуге билет', kupony: 'Уәделер кітапшасы', istoriya: 'Біздің тарих', melodiya: 'Есім әуені', pismo: 'Бөтелкедегі хат', romashka: 'Себептер гүлі', pazl: 'Сөзі бар пазл', kalendar: 'Маңызды күндер күнтізбесі', yolka: 'Есімдері бар шырша', imya: 'Есімнен гүлдесте', panno: 'Есіммен панно', pole: 'Даладағы хат', shar: 'Шыны астындағы гүлдер', otkrytka: 'Көлемді ашықхат', salut: 'Есіммен отшашу', tort: 'Шамы бар торт', shkatulka: 'Музыкалық қобдиша', syurpriz: 'Тосынсый салынған қораптар', rostok: 'Өсетін гүл', nebo: 'Сол күнгі аспан', toi: 'Тойға шақыру', kolco: 'Раушандағы сақина', portret: 'Гүлден жасалған портрет' }, open: 'Ашу', copy: 'Сілтемені көшіру', copied: 'Көшірілді', del: 'Алып тастау', delFor: (k, n) => `Тізімнен алып тастау: ${k}${n ? `, ${n}` : ''}`, months: 'қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан', what: { birthday: 'Туған күн', love: 'Мерейлі күн', thanks: 'Басқа күн' }, event: { birthday: (n) => `Туған күн: ${n}`, love: (n) => `Мерейлі күн: ${n}`, thanks: (n) => `Құттықтау: ${n}` }, note: (u) => `Есімі бар сыйлық бір минутта: ${u}`, need: 'Кімді құттықтайтыныңызды жазыңыз.', soon: (d, k) => (k === 0 ? 'Бұл бүгін!' : k === 1 ? `Ең жақыны ертең, ${d}.` : `Ең жақыны ${d}, ${k} күн қалды.`), saved: 'Файл дайын. Оны ашыңыз, телефон оқиғаны қосуды ұсынады.' },
};
const $ = (s) => document.querySelector(s), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, t = () => T[document.documentElement.lang === 'kk' ? 'kz' : 'ru'];
let why = today();

/** Имя из поля на первом экране переходит в подарок. */
const named = (section, query) => { const n = $('#n')?.value.trim(); return `${section}/?${query}${n ? `&n=${encodeURIComponent(n)}` : ''}`; };
function occasions(focus) {
  const L = t(), x = $('#why').scrollLeft; $('#why').replaceChildren(...Object.keys(GIFTS).map((k) => { const b = el('button', { type: 'button', textContent: L.why[k], onclick: () => { why = k; occasions(true); } }); b.setAttribute('aria-pressed', String(k === why)); return b; })); $('#why').scrollLeft = x;
  $('#gifts-for').replaceChildren(...GIFTS[why].map((g) => el('a', { href: named(g[0], g[1]), onclick: (e) => { e.currentTarget.href = named(g[0], g[1]); } }, el('img', { src: picture(g), alt: '', width: 400, height: 500, loading: 'lazy' }), el('span', { textContent: L.kind[g[0]] }))));
  if (focus) $('#why [aria-pressed=true]').focus({ preventScroll: true });
}
function mine() {
  const L = t(), a = all().filter((x) => L.kind[x.s] && /^https?:/.test(x.u)); $('#mine').hidden = !a.length;
  $('#mine-list').replaceChildren(...a.map((x) => { const when = new Date(x.t), copy = el('button', { type: 'button', className: 'link', textContent: L.copy, onclick: async () => { try { await navigator.clipboard.writeText(x.u); copy.textContent = L.copied; } catch { prompt(L.copy, x.u); } setTimeout(() => { copy.textContent = L.copy; }, 2500); } }), del = el('button', { type: 'button', className: 'link', textContent: L.del, onclick: () => { drop(x.u); mine(); } }); del.setAttribute('aria-label', L.delFor(L.kind[x.s], x.n));
    return el('li', {}, el('div', {}, el('b', { textContent: x.n || L.kind[x.s] }), el('span', { textContent: `${x.n ? `${L.kind[x.s]}, ` : ''}${isNaN(when) ? '' : `${when.getDate()} ${L.months.split(' ')[when.getMonth()]}`}` })), el('div', { className: 'do' }, el('a', { href: x.u, target: '_blank', rel: 'noopener', textContent: L.open }), copy, del)); }));
}
/* ---------- не забыть дату ---------- */
const now = new Date(), date = { what: 'birthday', day: now.getDate(), month: now.getMonth() + 1 };
function dates() {
  const L = t(), months = L.months.split(' '), option = (v, text, on) => el('option', { value: v, textContent: text, selected: on });
  date.day = Math.min(date.day, DAYS[date.month - 1]); $('#d-what').replaceChildren(...Object.entries(L.what).map(([k, v]) => option(k, v, k === date.what)));
  $('#d-day').replaceChildren(...Array.from({ length: DAYS[date.month - 1] }, (_, i) => option(i + 1, i + 1, i + 1 === date.day))); $('#d-month').replaceChildren(...months.map((m, i) => option(i + 1, m, i + 1 === date.month)));
  const d = next(date.day, date.month), n = new Date(); $('#d-soon').textContent = L.soon(`${d.getDate()} ${months[d.getMonth()]}`, Math.round((d - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5));
}
function plan() {
  const L = t(), name = $('#d-name').value.trim(); if (!name) { $('#d-status').textContent = L.need; $('#d-name').focus(); return null; } $('#d-status').textContent = '';
  const url = new URL(`${{ birthday: 'tort/?', love: 'shar/?for=love&', thanks: 'imya/?' }[date.what]}n=${encodeURIComponent(name)}`, location.href.split(/[?#]/)[0]).href; return { title: L.event[date.what](name), text: L.note(url), url, day: date.day, month: date.month };
}
$('#d-what').onchange = (e) => { date.what = e.target.value; }; for (const k of ['day', 'month']) $(`#d-${k}`).onchange = (e) => { date[k] = +e.target.value; dates(); };
$('#dates').onsubmit = (e) => { e.preventDefault(); const p = plan(); if (!p) return; const u = URL.createObjectURL(new Blob([ics(p)], { type: 'text/calendar;charset=utf-8' })), a = el('a', { href: u, download: 'orkhideya.ics' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); $('#d-status').textContent = t().saved; };
$('#d-google').onclick = () => { const p = plan(); if (p) open(google(p), '_blank', 'noopener'); };

const draw = () => { occasions(); mine(); dates(); }; draw(); document.addEventListener('lang', draw); addEventListener('pageshow', mine); addEventListener('storage', mine);
/* остальные подарки — карточками, подробно по кнопке */
$('#tell').onclick = () => { $('#later').classList.add('on'); $('#tell').hidden = true; const h = $('#later .gift h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); $('#later').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
