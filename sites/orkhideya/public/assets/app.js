// «Орхидея»: язык, конструктор букета, заявка. 3D грузится отдельно, без него страница работает.
const KZ = {
  pTitle: 'Қалаған жеріңізге гүлмен жазыңыз', p_meadow: 'Жазғы дала', p_park: 'Ескі саябақ', p_mountain: 'Тау көлі', p_north: 'Солтүстік шұғыла', p_city: 'Жарық қала', pText: 'Саусағыңызбен сызыңыз, сол жерде гүлдер өседі. Далада, ескі саябақта, тау көлінің жағасында, солтүстік шұғыласының астында немесе қала шамдарының арасында. Әшекейлер орынға қарай өзгереді: плюш аю саябақта қырқылған бұтаға, ал Солтүстікте мұзға айналады. Сілтемеңізді ашқан адам дәл сол жерге түсіп, хатыңызды оқиды.', pBtn: 'Дала өсіру',
  navPanno: 'Есіммен панно', nTitle: 'Есіммен панно', nText: 'Есімді жазып, он алты үлгінің бірін таңдаңыз: жүрек, арка, гүлтәж, орхидеялар, күнбағыстар. Немесе гүлдерді өзіңіз қойыңыз: әрқайсысының түрін, түсін, өлшемін және орнын. Дайын панноны сілтемемен жіберуге немесе сториске сурет етіп жүктеуге болады.', nBtn2: 'Панно жинау',
  navName: 'Есімнен гүлдесте', nLead: 'Есімді жазыңыз, әр әріп гүлге айналады', nBtn: 'Гүлдесте өсіру', gTitle: 'Сілтемемен келетін гүлдесте', gText: 'Есім мен бірнеше сөз жазыңыз. Алушы мөрі бар конвертті ашады, сонда гүлдер экранда бірінен соң бірі ашылады, әр әріпке бір гүл. Ұнаса, дәл сондай тірі гүлдестені дүкенде жинап береді.', gBtn: 'Хат жазу',
  skip: 'Бірден гүлдестеге', navAbout: 'Дүкен туралы', aTitle: '«Орхидея» гүл дүкені', aLead: 'Тараздағы гүл дүкені.', navBuilder: 'Гүлдесте жинау', navIdeas: 'Идеялар', navCare: 'Күтім', navContacts: 'Байланыс',
  lead: 'Тараздағы гүл дүкені. Гүлдестені осы жерде 3D түрінде жинаңыз, содан кейін флористке көрсетіңіз.', cta: 'Гүлдесте жинау',
  drag: 'Гүлдестені кез келген жаққа айналдырыңыз', topView: 'Үстінен қарау', nogl: 'Бұл браузер 3D көрсетпейді. Гүлдерді таңдап, өтінім жіберуге бәрібір болады.',
  bTitle: 'Сіздің гүлдестеңіз', greens: 'Жасыл желек', wrap: 'Орама', noteLabel: 'Ашықхатқа мәтін немесе тілек',
  even: 'Қазір гүл саны жұп. Мерекеге әдетте тақ сан алады.', priceNote: 'Гүлдердің бар-жоғын және бағасын дүкен растайды.',
  iTitle: 'Неден бастау керек', iSub: 'Гүлдестені басыңыз, ол конструкторда ашылады. Әрі қарай қалағаныңызша өзгертіңіз.',
  cTitle: 'Гүлдер ұзақ тұруы үшін', c1: 'Құмырадағы гүлдесте', c11: 'Сабақтарын өткір пышақпен қиғаштап 2–3 см кесіңіз.', c12: 'Суға батып тұратын жапырақтарды алып тастаңыз.', c13: 'Суды күн сайын немесе күнара ауыстырып, құмыраны жуыңыз.', c14: 'Гүлдестені батареяның жанына, күн астына және жемістердің қасына қоймаңыз.',
  c2: 'Құмыра топырағындағы орхидея', c21: 'Тамырлары жасылдан күміс түске өзгергенде суарыңыз, әдетте 7–10 күнде бір рет.', c22: 'Суарғаннан кейін 15–20 минуттан соң сыртқы ыдыстағы суды төгіңіз.', c23: 'Түскі күн тікелей түспейтін жарық терезеге қойыңыз.', c24: 'Жасыл гүл сабағын кеспеңіз: ол қайта гүлдеуі мүмкін.',
  kTitle: 'Гүлге келіңіз', city: 'Тараз', demo: 'Демо-нұсқа: ассортимент пен байланыс деректерін дүкен әлі растаған жоқ. Конструктордағы гүлдестелер — 3D-модельдер. Дүкен суреттері 2ГИС-тен алынған.',
};
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const UI = {
  ru: { title: document.title, send: 'Отправить в WhatsApp', copy: 'Скопировать заявку', link: 'Скопировать ссылку на букет', gis: 'Открыть в 2ГИС', call: 'Позвонить', insta: 'Instagram', address: 'Адрес', hours: 'Часы работы', phone: 'Телефон', cityFact: 'Город', delivery: 'Доставка', payment: 'Оплата', soon: 'уточняется', slots: ['Фото: витрина или вход', 'Фото: букет крупно', 'Фото: флорист за работой', 'Фото: букет у покупателя', 'Видео: 10–15 секунд'], photo: 'Фото магазина «Орхидея»',
    copied: 'Заявка скопирована. Вставьте её в сообщение магазину.', linked: 'Ссылка скопирована.', failed: 'Не получилось скопировать. Выделите текст вручную:', empty: 'Добавьте хотя бы один цветок.', pick: 'В WhatsApp выберите чат магазина и нажмите «Отправить».', end: 'Подскажите, пожалуйста, наличие и цену.', hello: 'Здравствуйте! Хочу такой букет:', green: 'Зелень', wrap: 'Упаковка', note: 'Пожелание', see: 'Посмотреть в 3D', less: 'меньше', more: 'больше', max: 'Это максимум для одной заявки: 999 цветов.', shown: 'В 3D показан 101 цветок, в заявке будет всё количество.', qty: 'количество' },
  kz: { title: 'Орхидея — Тараздағы гүл дүкені', send: 'WhatsApp арқылы жіберу', copy: 'Өтінімді көшіру', link: 'Гүлдесте сілтемесін көшіру', gis: '2ГИС-те ашу', call: 'Қоңырау шалу', insta: 'Instagram', address: 'Мекенжай', hours: 'Жұмыс уақыты', phone: 'Телефон', cityFact: 'Қала', delivery: 'Жеткізу', payment: 'Төлем', soon: 'нақтылануда', slots: ['Фото: витрина немесе кіреберіс', 'Фото: гүлдесте жақыннан', 'Фото: флорист жұмыста', 'Фото: сатып алушының гүлдестесі', 'Видео: 10–15 секунд'], photo: '«Орхидея» дүкенінің фотосы',
    copied: 'Өтінім көшірілді. Оны дүкенге хабарламаға қойыңыз.', linked: 'Сілтеме көшірілді.', failed: 'Көшіру мүмкін болмады. Мәтінді қолмен белгілеңіз:', empty: 'Кемінде бір гүл қосыңыз.', pick: 'WhatsApp-та дүкеннің чатын таңдап, «Жіберу» түймесін басыңыз.', end: 'Бар-жоғын және бағасын айтып жіберіңізші.', hello: 'Сәлеметсіз бе! Осындай гүлдесте алғым келеді:', green: 'Жасыл желек', wrap: 'Орама', note: 'Тілек', see: '3D түрінде көру', less: 'азайту', more: 'көбейту', max: 'Бір өтінімдегі ең көп сан — 999 гүл.', shown: '3D-де 101 гүл көрсетілген, өтінімде толық саны болады.', qty: 'саны' },
};
const N = {
  rose: ['Розы', 'Раушан'], peony: ['Пионы', 'Пион'], tulip: ['Тюльпаны', 'Қызғалдақ'], chrys: ['Хризантемы', 'Хризантема'], gerbera: ['Герберы', 'Гербера'], lily: ['Лилии', 'Лалагүл'], orchid: ['Орхидеи', 'Орхидея'],
  red: ['красные', 'қызыл'], pink: ['розовые', 'қызғылт'], white: ['белые', 'ақ'], peach: ['персиковые', 'шабдалы түсті'], crimson: ['малиновые', 'таңқурай түсті'], yellow: ['жёлтые', 'сары'], purple: ['фиолетовые', 'күлгін'], lilac: ['сиреневые', 'ақшыл күлгін'], orange: ['оранжевые', 'қызғылт сары'], magenta: ['пурпурные', 'қызылкүрең'], lemon: ['лимонные', 'лимон түсті'],
  eucalyptus: ['Эвкалипт', 'Эвкалипт'], gypsophila: ['Гипсофила', 'Гипсофила'], fern: ['Папоротник', 'Папоротник'],
  'w-kraft': ['Крафт', 'Крафт'], 'w-white': ['Белая', 'Ақ'], 'w-lilac': ['Сиреневая', 'Ақшыл күлгін'], 'w-green': ['Зелёная', 'Жасыл'], 'w-black': ['Чёрная', 'Қара'], 'w-none': ['Без упаковки', 'Орамасыз'],
};
const COLORS = {
  rose: { red: '#b8142c', pink: '#ef94b3', white: '#f8f1e2', peach: '#f3ac82' }, peony: { pink: '#ee82a9', white: '#f8eee6', crimson: '#a8164f' },
  tulip: { yellow: '#f6c42c', red: '#cf2323', purple: '#7a3796', white: '#f5f4ea' }, chrys: { white: '#f4f4e8', yellow: '#f2b91f', lilac: '#cf90d2' },
  gerbera: { orange: '#f36a1d', pink: '#ee4f8f', yellow: '#fcc419' }, lily: { pink: '#f3a3c0', white: '#fbfaf2' }, orchid: { white: '#fff5fa', magenta: '#cf3f9c', lemon: '#f1ec9c' },
};
const GREENS = ['eucalyptus', 'gypsophila', 'fern'];
const WRAPS = { kraft: '#b98f63', white: '#f4f0ee', lilac: '#c9a6d8', green: '#3f6b54', black: '#2b2430', none: '' };
const MAX = 999;   // предел заявки
const SHOWN = 101; // столько цветов рисуем в 3D, больше — пропорционально

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
let lang = new URLSearchParams(location.search).get('lang') || store.get('lang') || 'ru';
if (!UI[lang]) lang = 'ru';
const name = (k) => N[k][lang === 'kz' ? 1 : 0];
const t = (k) => UI[lang][k];

const shop = await fetch('data/shop.json').then((r) => r.json()).catch(() => ({ demo: true, contacts: { gis: 'https://2gis.kz/taraz/firm/70000001051984600' }, ideas: [] }));
const contacts = shop.contacts;

/* ---------- состояние букета ---------- */
const state = { count: {}, color: {}, greens: new Set(), wrap: 'kraft' };
for (const k in COLORS) { state.count[k] = 0; state.color[k] = Object.keys(COLORS[k])[0]; }
const total = () => Object.values(state.count).reduce((a, b) => a + b, 0);
const spec = () => ({ flowers: Object.keys(COLORS).filter((k) => state.count[k]).map((k) => ({ type: k, color: state.color[k], count: state.count[k] })), greens: GREENS.filter((g) => state.greens.has(g)), wrap: state.wrap });

/** Принимает только известные виды, цвета и разумные количества — спецификация может прийти из ссылки.
 *  Если одного вида два цвета (идея с тюльпанами), лишний цвет хранится в extra. */
let extra = [];
function load(s) {
  extra = [];
  for (const k in COLORS) state.count[k] = 0;
  const seen = new Set(); let left = MAX;
  for (const f of s.flowers || []) {
    if (!Object.hasOwn(COLORS, f.type) || !Object.hasOwn(COLORS[f.type], f.color)) continue;
    const n = Math.min(left, Math.max(0, Math.floor(+f.count) || 0)); if (!n) continue; left -= n;
    if (seen.has(f.type)) { extra.push({ type: f.type, color: f.color, count: n }); continue; }
    seen.add(f.type); state.count[f.type] = n; state.color[f.type] = f.color;
  }
  state.greens = new Set((s.greens || []).filter((g) => GREENS.includes(g)));
  state.wrap = Object.hasOwn(WRAPS, s.wrap) ? s.wrap : 'kraft';
}
const fullSpec = () => { const s = spec(); s.flowers.push(...extra.filter((f) => f.count)); return s; };
const fullTotal = () => total() + extra.reduce((a, f) => a + f.count, 0);
const encode = () => { const s = fullSpec(); return [s.flowers.map((f) => `${f.type}.${f.color}.${f.count}`).join('~'), s.greens.join('~'), s.wrap].join('!'); };
const decode = (h) => { const [f = '', g = '', w] = h.split('!'); return { flowers: f.split('~').map((x) => { const [type, color, count] = x.split('.'); return { type, color, count }; }), greens: g.split('~'), wrap: w }; };
const shareUrl = () => `${location.origin}${location.pathname}${lang === 'kz' ? '?lang=kz' : ''}#b=${encode()}`;

/* ---------- панель ---------- */
let syncers = []; // обновляют строки на месте, не пересоздавая поле, в котором печатают
function rows() {
  extra = extra.filter((f) => f.count);
  syncers = [];
  const list = Object.keys(COLORS).flatMap((k) => [{ type: k, main: true }, ...extra.filter((f) => f.type === k).map((f) => ({ type: k, ex: f }))]);
  $('#flowers').replaceChildren(...list.map(({ type, ex }) => {
    const color = ex ? ex.color : state.color[type], get = () => (ex ? ex.count : state.count[type]);
    const setN = (d) => { if (ex) ex.count += d; else state.count[type] += d; };
    const id = `${type}${ex ? '-' + extra.indexOf(ex) : ''}`;
    const sw = el('div', { className: 'sw', role: 'group' });
    sw.setAttribute('aria-label', name(type));
    for (const [c, hex] of Object.entries(COLORS[type])) {
      const dot = el('i'); dot.style.setProperty('--c', hex);
      const b = el('button', { type: 'button', title: name(c), onclick: () => { if (ex) ex.color = c; else state.color[type] = c; if (!get() && fullTotal() < MAX) setN(1); changed(`${id}-${c}`); } }, dot);
      b.dataset.f = `${id}-${c}`; b.setAttribute('aria-label', `${name(type)}: ${name(c)}`); b.setAttribute('aria-pressed', String(c === color)); sw.append(b);
    }
    const btn = (txt, d, label) => { const b = el('button', { type: 'button', textContent: txt, onclick: () => { setN(d); changed(`${id}${d}`); } }); b.dataset.f = `${id}${d}`; b.setAttribute('aria-label', `${name(type)}: ${label}`); return b; };
    const less = btn('−', -1, t('less')), more = btn('+', 1, t('more'));
    const field = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 3, value: get() });
    field.setAttribute('aria-label', `${name(type)}: ${t('qty')}`);
    const typed = () => { const want = parseInt(field.value.replace(/\D/g, ''), 10) || 0; setN(Math.min(want, MAX - fullTotal() + get()) - get()); refresh(); };
    field.addEventListener('focus', () => field.select());
    field.addEventListener('input', typed);
    field.addEventListener('blur', () => { field.value = get(); });
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') field.blur();
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); if (d > 0 ? fullTotal() < MAX : get() > 0) { setN(d); field.value = get(); refresh(); }
    });
    const sync = () => { less.disabled = get() < 1; more.disabled = fullTotal() >= MAX; if (document.activeElement !== field) field.value = get(); };
    syncers.push(sync); sync();
    return el('div', { className: 'fl' }, el('b', { textContent: name(type) }), sw, el('div', { className: 'step' }, less, field, more));
  }));
}
function chips() {
  $('#greens').replaceChildren(...GREENS.map((g) => { const b = el('button', { type: 'button', textContent: name(g), onclick: () => { state.greens.has(g) ? state.greens.delete(g) : state.greens.add(g); changed(g); } }); b.dataset.f = g; b.setAttribute('aria-pressed', String(state.greens.has(g))); return b; }));
  $('#wraps').replaceChildren(...Object.entries(WRAPS).map(([w, hex]) => { const b = el('button', { type: 'button', onclick: () => { state.wrap = w; changed('w-' + w); } }); if (hex) { const i = el('i'); i.style.setProperty('--c', hex); b.append(i); } b.append(name('w-' + w)); b.dataset.f = 'w-' + w; b.setAttribute('aria-pressed', String(state.wrap === w)); return b; }));
}
const plural = (n) => { if (lang === 'kz') return `${n} гүл`; const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? 'цветок' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'цветка' : 'цветков'}`; };
const lines = () => fullSpec().flowers.map((f) => `${name(f.type)} (${name(f.color)}): ${f.count}`);
function message() {
  const s = fullSpec(), out = [t('hello'), ...lines().map((l) => '• ' + l)];
  if (s.greens.length) out.push(`${t('green')}: ${s.greens.map(name).join(', ')}`);
  out.push(`${t('wrap')}: ${name('w-' + s.wrap)}`);
  const note = $('#note').value.trim(); if (note) out.push(`${t('note')}: ${note}`);
  out.push(`${t('see')}: ${shareUrl()}`, '', t('end'));
  return out.join('\n');
}
async function copy(text, ok) {
  const st = $('#status');
  try { await navigator.clipboard.writeText(text); st.textContent = ok; }
  catch { st.textContent = t('failed'); const ta = el('textarea', { value: text, rows: 6, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; st.append(ta); ta.select(); }
}
const digits = (s) => String(s || '').replace(/\D/g, '');
function summary() {
  const n = fullTotal(), wa = digits(contacts.whatsapp).replace(/^8(?=\d{10}$)/, '7');
  $('#sum').textContent = n ? `${plural(n)}: ${lines().map((l) => l.toLowerCase()).join('; ')}` : t('empty');
  $('#even').hidden = !(n && n % 2 === 0);
  $('#status').textContent = n >= MAX ? t('max') : n > SHOWN ? t('shown') : '';
  const send = el('button', { className: 'btn', type: 'button', textContent: t('send'), onclick: () => { const a = el('a', { href: `https://wa.me/${wa}?text=${encodeURIComponent(message())}`, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); $('#status').textContent = wa ? '' : t('pick'); } });
  const plain = el('button', { className: 'btn ghost', type: 'button', textContent: t('copy'), disabled: !n, onclick: () => copy(message(), t('copied')) });
  send.disabled = !n;
  const share = el('button', { className: 'btn ghost', type: 'button', textContent: t('link'), disabled: !n, onclick: () => copy(shareUrl(), t('linked')) });
  $('#acts').replaceChildren(send, plain, share);
}
function changed(focus) {
  rows(); chips(); summary();
  if (focus) { const b = document.querySelector(`[data-f="${focus}"]`); (b && !b.disabled ? b : b?.parentElement.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); }
  if (focus !== undefined) history.replaceState(null, '', '#b=' + encode());
  draw();
}
/** После ввода с клавиатуры: всё, кроме пересоздания строк. */
function refresh() { syncers.forEach((f) => f()); summary(); history.replaceState(null, '', '#b=' + encode()); draw(); }
function draw() {
  const s = fullSpec(), n = fullTotal();
  if (n > SHOWN) s.flowers = s.flowers.map((f) => ({ ...f, count: Math.max(1, Math.round((f.count * SHOWN) / n)) }));
  view?.update(s);
}

/* ---------- остальное ---------- */
function ideas() {
  $('#grid').replaceChildren(...shop.ideas.map((x) => {
    const pic = el('span', { className: 'pic' }, el('img', { src: `img/idea-${x.id}.webp`, alt: '', width: 720, height: 720, loading: 'lazy' })); pic.style.setProperty('--g', x.ground);
    return el('button', { type: 'button', className: 'idea', onclick: () => { load(x.spec); changed(null); $('#builder').scrollIntoView(); } }, pic, el('b', { textContent: x.name[lang] }));
  }));
}
/** Блок о компании: факты и фото. В демо-режиме пустые места подписаны, иначе просто не показываются. */
function about() {
  const c = contacts, facts = [['address', c.address?.[lang]], ['hours', c.hours?.[lang]], ['phone', c.phone], ['delivery', c.delivery?.[lang]], ['payment', c.payment?.[lang]]].filter((f) => f[1] || shop.demo);
  $('#about-facts').replaceChildren(...facts.map(([k, v]) => el('div', { className: v ? '' : 'soon' }, el('dt', { textContent: t(k) }), el('dd', { textContent: v || t('soon') }))));
  if (shop.about?.[lang]) $('#about-text').textContent = shop.about[lang];
  const media = (shop.photos || []).map((p) => el('figure', {}, el('img', { src: p.src, alt: p.alt?.[lang] || t('photo'), loading: 'lazy' })));
  if (shop.video?.src) media.push(el('figure', {}, el('video', { src: shop.video.src, poster: shop.video.poster || '', controls: true, muted: true, playsInline: true, preload: 'none' })));
  if (shop.demo) t('slots').forEach((text, i) => { if (i === 4 ? !shop.video?.src : i >= (shop.photos || []).length) media.push(el('figure', { className: 'slot' }, el('figcaption', { textContent: text }))); });
  $('#photos').replaceChildren(...media); $('#photos').hidden = !media.length;
}
function contactBlock() {
  const facts = [[t('cityFact'), lang === 'kz' ? KZ.city : RU.city], [t('address'), contacts.address?.[lang]], [t('hours'), contacts.hours?.[lang]], [t('phone'), contacts.phone]].filter((f) => f[1]);
  $('#facts').replaceChildren(...facts.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
  const a = (href, text, ghost) => el('a', { className: 'btn' + (ghost ? ' ghost' : ''), href, textContent: text, target: '_blank', rel: 'noopener' });
  const out = [a(contacts.gis, t('gis'))];
  if (contacts.phone) out.push(a('tel:+' + digits(contacts.phone), t('call'), true));
  if (contacts.instagram) out.push(a('https://instagram.com/' + encodeURIComponent(contacts.instagram.replace(/^@/, '')), t('insta'), true));
  $('#links').replaceChildren(...out);
}
function setLang(l) {
  lang = l; store.set('lang', l); document.documentElement.lang = l === 'kz' ? 'kk' : 'ru'; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  $('#n').placeholder = l === 'kz' ? 'Есім' : 'Имя';
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  rows(); chips(); summary(); ideas(); contactBlock(); about();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
$('#demo').hidden = !shop.demo;

let view = null;
const start = { flowers: [{ type: 'rose', color: 'pink', count: 5 }, { type: 'peony', color: 'white', count: 3 }, { type: 'orchid', color: 'magenta', count: 1 }], greens: ['eucalyptus'], wrap: 'kraft' };
const fromHash = () => (location.hash.startsWith('#b=') ? decode(decodeURIComponent(location.hash.slice(3))) : null);
load(fromHash() || start); if (!fullTotal()) load(start);
setLang(lang);
if (fromHash()) $('#builder').scrollIntoView();
addEventListener('hashchange', () => { const s = fromHash(); if (s) { load(s); changed(); } });

try {
  const { startHero, startBouquet } = await import('./scenes.js?v=10');
  startHero($('#hero'), () => $('.hero').classList.add('live')).catch((e) => { console.warn('3D-логотип недоступен:', e); $('.hero').classList.add('flat'); });
  view = startBouquet($('#bouquet'));
  draw();
} catch (e) {
  console.warn('3D недоступно:', e); view = null;
  $('.hero').classList.add('flat'); $('.nogl').hidden = false; $('.hint').hidden = true;
}

/* одна сцена в пяти местах: полоса под курсором раскрывается, остальные сжимаются */
{ const list = [...document.querySelectorAll('#strips a')], cut = (on) => { let x = 0; list.forEach((a, i) => { const w = on < 0 ? 20 : i === on ? 60 : 10, l = i ? x + 0.25 : -9, r = i === list.length - 1 ? 109 : x + w - 0.25, s = 3.5; a.style.clipPath = `polygon(${l + s}% 0, ${r + s}% 0, ${r - s}% 100%, ${l - s}% 100%)`; a.style.setProperty('--at', `${x + w / 2}%`); a.classList.toggle('on', i === on); x += w; }); };
  cut(-1); list.forEach((a, i) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') cut(i); }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) cut(i); }); a.addEventListener('blur', () => cut(-1)); }); document.querySelector('#strips')?.addEventListener('pointerleave', () => cut(-1)); }
