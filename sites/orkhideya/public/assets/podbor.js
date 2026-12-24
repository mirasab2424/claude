// Главная: «Подарок по поводу» и «Мои подарки».
import { GIFTS, today, picture } from './povod.js?v=1';
import { all, drop } from './moi.js?v=1';
const T = {
  ru: { why: { newyear: 'Новый год', birthday: 'День рождения', love: 'Признание', wedding: 'Свадьба', mother: 'Маме', march8: '8 Марта', baby: 'Рождение ребёнка', nauryz: 'Наурыз', thanks: 'Спасибо' }, kind: { imya: 'Букет из имени', panno: 'Панно с именем', pole: 'Поле с посланием', shar: 'Цветы под стеклом', otkrytka: 'Объёмная открытка', salut: 'Салют с именем', tort: 'Торт со свечами' }, open: 'Открыть', copy: 'Скопировать ссылку', copied: 'Скопировано', del: 'Убрать', delFor: (k, n) => `Убрать из списка: ${k}${n ? `, ${n}` : ''}`, months: 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря' },
  kz: { why: { newyear: 'Жаңа жыл', birthday: 'Туған күн', love: 'Сезім білдіру', wedding: 'Үйлену тойы', mother: 'Анаға', march8: '8 Наурыз', baby: 'Бала туғанда', nauryz: 'Наурыз мейрамы', thanks: 'Рақмет' }, kind: { imya: 'Есімнен гүлдесте', panno: 'Есіммен панно', pole: 'Жазуы бар алқап', shar: 'Шыны астындағы гүлдер', otkrytka: 'Көлемді ашықхат', salut: 'Есіммен отшашу', tort: 'Шамы бар торт' }, open: 'Ашу', copy: 'Сілтемені көшіру', copied: 'Көшірілді', del: 'Алып тастау', delFor: (k, n) => `Тізімнен алып тастау: ${k}${n ? `, ${n}` : ''}`, months: 'қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан' },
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
const draw = () => { occasions(); mine(); }; draw(); document.addEventListener('lang', draw); addEventListener('pageshow', mine); addEventListener('storage', mine);
