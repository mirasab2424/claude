// Каталог «Орхидеи». Товары — data/catalog.json, контакты — data/shop.json (общий с orkhideya.likesyou.org).
const KZ = {
  skip: 'Каталогқа', search: 'Каталогтан іздеу', navCat: 'Каталог', navInfo: 'Жеткізу және төлем', navCon: 'Байланыс', cart: 'Себет', h1: 'Тараздағы гүлдестелер',
  lead: 'Гүлдестені таңдап, өтінім жіберіңіз. Дүкен бар-жоғын, бағасын және уақытын растайды.', none: 'Бұл шарттар бойынша гүлдесте жоқ.', reset: 'Сүзгілерді тазалау',
  ownT: 'Өз гүлдестеңізді таппадыңыз ба?', ownP: 'Оны 3D түрінде өзіңіз жинаңыз: гүлдерді, санын және орамасын таңдаңыз.', ownB: 'Гүлдесте жинау', city: 'Тараз',
  demo: 'Демо-нұсқа. Гүлдестелер мысал ретінде көрсетілген: бұл 3D-суреттер, дүкен жұмыстарының фотосы емес. Ассортиментті, бағаны және байланыс деректерін дүкен әлі растаған жоқ.',
  fName: 'Атыңыз', fPhone: 'Телефон', fWhen: 'Гүлдесте қашан керек', fNote: 'Ашықхат мәтіні, мекенжай немесе тілек',
};
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const L = {
  ru: { title: document.title, cats: { all: 'Все букеты', roses: 'Розы', tulips: 'Тюльпаны', mono: 'Из одного вида цветов', mixed: 'Сборные', big: 'От 51 цветка' },
    occasion: { _: 'Любой повод', birthday: 'День рождения', love: 'Любимому человеку', march8: '8 Марта', teacher: 'Учителю', wedding: 'Свадьба' },
    color: { _: 'Любой цвет', red: 'Красный', pink: 'Розовый', white: 'Белый', peach: 'Персиковый', yellow: 'Жёлтый', purple: 'Фиолетовый', mixed: 'Разные цвета' },
    size: { _: 'Любой размер', s: 'До 11 цветов', m: '12–25 цветов', l: 'Больше 25' }, sort: { up: 'Сначала маленькие', down: 'Сначала большие', cheap: 'Сначала дешевле', dear: 'Сначала дороже' }, sortDefault: 'Обычный порядок',
    ask: 'Цена по запросу', add: 'В корзину', inCart: 'В корзине', open: 'Открыть', what: 'Состав', wrap: 'Упаковка', more: 'больше', less: 'меньше', del: 'Удалить', empty: 'Пока пусто. Добавьте букет из каталога.', eg: 'Изображение для примера. Живые цветы могут отличаться оттенком и размером.',
    send: 'Отправить в WhatsApp', copy: 'Скопировать заявку', copied: 'Заявка скопирована. Вставьте её в сообщение магазину.', failed: 'Не получилось скопировать. Выделите текст вручную:', hello: 'Здравствуйте! Хочу заказать:', total: 'Итого', totalAsk: 'Сумму подтвердит магазин', name: 'Имя', phone: 'Телефон', when: 'Когда', note: 'Пожелание',
    address: 'Адрес', hours: 'Часы работы', delivery: 'Доставка', payment: 'Оплата', soon: 'уточняется', gis: 'Открыть в 2ГИС', call: 'Позвонить', view: 'Вид', off: 'Нет в наличии' },
  kz: { title: 'Орхидея — гүлдестелер каталогы, Тараз', cats: { all: 'Барлық гүлдесте', roses: 'Раушан', tulips: 'Қызғалдақ', mono: 'Бір түрлі гүлден', mixed: 'Аралас', big: '51 гүлден бастап' },
    occasion: { _: 'Кез келген мереке', birthday: 'Туған күн', love: 'Сүйікті адамға', march8: '8 Наурыз', teacher: 'Ұстазға', wedding: 'Үйлену тойы' },
    color: { _: 'Кез келген түс', red: 'Қызыл', pink: 'Қызғылт', white: 'Ақ', peach: 'Шабдалы түсті', yellow: 'Сары', purple: 'Күлгін', mixed: 'Түрлі түсті' },
    size: { _: 'Кез келген көлем', s: '11 гүлге дейін', m: '12–25 гүл', l: '25-тен көп' }, sort: { up: 'Алдымен кішілері', down: 'Алдымен үлкендері', cheap: 'Алдымен арзаны', dear: 'Алдымен қымбаты' }, sortDefault: 'Қалыпты рет',
    ask: 'Бағасы сұраныс бойынша', add: 'Себетке', inCart: 'Себетте', open: 'Ашу', what: 'Құрамы', wrap: 'Орама', more: 'көбейту', less: 'азайту', del: 'Жою', empty: 'Әзірге бос. Каталогтан гүлдесте қосыңыз.', eg: 'Сурет мысал ретінде берілген. Тірі гүлдердің реңкі мен көлемі өзгеше болуы мүмкін.',
    send: 'WhatsApp арқылы жіберу', copy: 'Өтінімді көшіру', copied: 'Өтінім көшірілді. Оны дүкенге хабарламаға қойыңыз.', failed: 'Көшіру мүмкін болмады. Мәтінді қолмен белгілеңіз:', hello: 'Сәлеметсіз бе! Тапсырыс бергім келеді:', total: 'Барлығы', totalAsk: 'Соманы дүкен растайды', name: 'Аты', phone: 'Телефон', when: 'Қашан', note: 'Тілек',
    address: 'Мекенжай', hours: 'Жұмыс уақыты', delivery: 'Жеткізу', payment: 'Төлем', soon: 'нақтылануда', gis: '2ГИС-те ашу', call: 'Қоңырау шалу', view: 'Көрініс', off: 'Қазір жоқ' },
};
const W = { rose: ['Розы', 'Раушан'], peony: ['Пионы', 'Пион'], tulip: ['Тюльпаны', 'Қызғалдақ'], chrys: ['Хризантемы', 'Хризантема'], gerbera: ['Герберы', 'Гербера'], lily: ['Лилии', 'Лалагүл'], orchid: ['Орхидеи', 'Орхидея'], eucalyptus: ['Эвкалипт', 'Эвкалипт'], gypsophila: ['Гипсофила', 'Гипсофила'], fern: ['Папоротник', 'Папоротник'], kraft: ['Крафт', 'Крафт'], white: ['Белая бумага', 'Ақ қағаз'], lilac: ['Сиреневая бумага', 'Ақшыл күлгін қағаз'], green: ['Зелёная бумага', 'Жасыл қағаз'], black: ['Чёрная бумага', 'Қара қағаз'] };

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } } };
const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const [{ items }, shop] = await Promise.all([json('data/catalog.json'), json('data/shop.json')]);
const byId = new Map(items.map((x) => [x.id, x]));
let lang = new URLSearchParams(location.search).get('lang') || store.get('ork-lang', 'ru'); if (!L[lang]) lang = 'ru';
const t = (k) => L[lang][k], w = (k) => W[k][lang === 'kz' ? 1 : 0];
let cart = Object.fromEntries(Object.entries(store.get('ork-cart', {})).filter(([id, n]) => byId.has(id) && Number.isInteger(n) && n > 0 && n < 100));

const stems = (x) => x.spec.flowers.reduce((a, f) => a + f.count, 0);
const pics = (x) => (x.photos.length ? x.photos : [`img/${x.id}.webp`, `img/${x.id}-2.webp`]);
const comp = (x) => { const m = new Map(); x.spec.flowers.forEach((f) => m.set(f.type, (m.get(f.type) || 0) + f.count)); return [...m].map(([k, n]) => [w(k), n]); };
const money = (n) => `${n.toLocaleString('ru-RU')} ₸`;
const price = (x) => el('span', { className: 'price' + (x.price ? '' : ' ask'), textContent: x.price ? money(x.price) : t('ask') });

/* ---------- фильтры ---------- */
const F = { cat: 'all', occasion: '', color: '', size: '', sort: '', q: '' };
const sizeOf = (x) => { const n = stems(x); return n <= 11 ? 's' : n <= 25 ? 'm' : 'l'; };
const norm = (s) => s.toLowerCase().replaceAll('ё', 'е');
function found() {
  const words = norm(F.q).split(/\s+/).filter(Boolean);
  const r = items.filter((x) => (F.cat === 'all' || x.cats.includes(F.cat)) && (!F.occasion || x.occasions.includes(F.occasion)) && (!F.color || x.color === F.color) && (!F.size || sizeOf(x) === F.size)
    && words.every((q) => norm([x.name.ru, x.name.kz, ...x.spec.flowers.flatMap((f) => W[f.type]), ...x.spec.greens.flatMap((g) => W[g])].join(' ')).includes(q)));
  const by = { up: (a, b) => stems(a) - stems(b), down: (a, b) => stems(b) - stems(a), cheap: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0, dear: (a, b) => (b.price ?? 0) - (a.price ?? 0) }[F.sort];
  return by ? r.sort(by) : r;
}
function controls() {
  $('#catalog').replaceChildren(...Object.entries(t('cats')).filter(([k]) => k === 'all' || items.some((x) => x.cats.includes(k))).map(([k, v]) => { const b = el('button', { type: 'button', textContent: v, onclick: () => { F.cat = k; controls(); list(); $(`#catalog [data-k="${k}"]`).focus({ preventScroll: true }); } }); b.dataset.k = k; b.setAttribute('aria-pressed', String(F.cat === k)); return b; }));
  const priced = items.some((x) => x.price);
  const has = { occasion: (k) => items.some((x) => x.occasions.includes(k)), color: (k) => items.some((x) => x.color === k), size: (k) => items.some((x) => sizeOf(x) === k), sort: (k) => priced || !['cheap', 'dear'].includes(k) };
  $('#filters').replaceChildren(...['occasion', 'color', 'size', 'sort'].map((key) => {
    const first = key === 'sort' ? t('sortDefault') : t(key)._;
    const s = el('select', { className: F[key] ? 'on' : '', onchange: (e) => { F[key] = e.target.value; e.target.className = e.target.value ? 'on' : ''; list(); } }, el('option', { value: '', textContent: first }), ...Object.entries(t(key)).filter(([k]) => k !== '_' && has[key](k)).map(([k, v]) => el('option', { value: k, textContent: v, selected: F[key] === k })));
    s.setAttribute('aria-label', first); return s;
  }));
}
const plural = (n) => (lang === 'kz' ? `${n} гүлдесте` : `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'букет' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'букета' : 'букетов'}`);

function list() {
  const r = found();
  $('#count').textContent = plural(r.length); $('#none').hidden = r.length > 0;
  $('#grid').replaceChildren(...r.map((x, i) => {
    const [a, b] = pics(x), open = () => { location.hash = 'p=' + x.id; };
    const ph = el('button', { type: 'button', className: 'ph', onclick: open, tabIndex: -1 }, el('img', { src: a, alt: '', width: 800, height: 960, loading: i < 4 ? 'eager' : 'lazy' }), b && el('img', { src: b, alt: '', width: 800, height: 960, loading: 'lazy' }));
    ph.setAttribute('aria-hidden', 'true');
    const add = el('button', { type: 'button', className: 'add', onclick: () => { cart[x.id] ? openCart() : put(x.id, 1); } }); add.dataset.add = x.id;
    return el('article', { className: 'card' }, ph, el('h3', {}, el('button', { type: 'button', textContent: x.name[lang], onclick: open })), el('p', { className: 'what', textContent: comp(x).map(([k, n]) => `${k.toLowerCase()} ${n}`).join(', ') }),
      el('div', { className: 'row' }, price(x), x.available ? add : el('span', { textContent: t('off') })));
  }));
  marks();
}
function marks() {
  document.querySelectorAll('[data-add]').forEach((b) => { const on = !!cart[b.dataset.add]; b.classList.toggle('in', on); b.textContent = t(on ? 'inCart' : 'add'); });
  const n = Object.values(cart).reduce((a, b) => a + b, 0); $('#cart-n').hidden = !n; $('#cart-n').textContent = n; $('#cart-open').setAttribute('aria-label', `${lang === 'kz' ? KZ.cart : RU.cart}: ${n}`);
}
function put(id, n) { if (n > 0) cart[id] = Math.min(99, n); else delete cart[id]; store.set('ork-cart', cart); marks(); }
function qty(get, set) {
  const out = el('output', { textContent: get() }), less = el('button', { type: 'button', textContent: '−' }), more = el('button', { type: 'button', textContent: '+' });
  less.setAttribute('aria-label', t('less')); more.setAttribute('aria-label', t('more'));
  const step = (d) => { set(get() + d); out.textContent = get(); less.disabled = get() <= 1; more.disabled = get() >= 99; };
  less.onclick = () => step(-1); more.onclick = () => step(1); less.disabled = get() <= 1;
  return el('div', { className: 'qty' }, less, out, more);
}

/* ---------- карточка товара (адрес #p=id) ---------- */
function product(x) {
  const src = pics(x), big = el('img', { src: src[0], alt: x.name[lang], width: 800, height: 960 });
  const thumbs = el('div', { className: 'thumbs' }, ...src.map((s, i) => { const b = el('button', { type: 'button', onclick: () => { big.src = s; thumbs.querySelectorAll('button').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); } }, el('img', { src: s, alt: '' })); b.setAttribute('aria-label', `${t('view')} ${i + 1}`); b.setAttribute('aria-pressed', String(!i)); return b; }));
  let n = cart[x.id] || 1;
  const go = el('button', { type: 'button', className: 'btn', textContent: t('add'), disabled: !x.available, onclick: () => { put(x.id, n); $('#product').close(); openCart(); } });
  $('#p').replaceChildren(el('div', { className: 'pics' }, big, src.length > 1 ? thumbs : null), el('div', { className: 'pi' }, el('h2', { id: 'p-name', textContent: x.name[lang] }), el('div', {}, price(x)),
    el('h3', { textContent: t('what') }), el('ul', {}, ...comp(x).map(([k, c]) => el('li', {}, k, el('span', { textContent: c }))), ...x.spec.greens.map((g) => el('li', {}, w(g))), W[x.spec.wrap] ? el('li', {}, t('wrap'), el('span', { textContent: w(x.spec.wrap) })) : null),
    el('div', { className: 'buy' }, qty(() => n, (v) => { n = v; }), go), x.photos.length ? null : el('p', { className: 'eg', textContent: t('eg') })));
}
function route() {
  const x = location.hash.startsWith('#p=') && byId.get(location.hash.slice(3)), d = $('#product');
  if (x) { product(x); if (!d.open) d.showModal(); d.scrollTop = 0; } else if (d.open) d.close();
}
$('#product').addEventListener('close', () => { if (location.hash.startsWith('#p=')) history.replaceState(null, '', location.pathname + location.search); });
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d && (e.clientX || e.clientY)) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } if (e.target.closest('[data-close]')) d.close(); }));

/* ---------- корзина и заявка ---------- */
const wa = String(shop.contacts.whatsapp || '').replace(/\D/g, '');
const lines = () => Object.entries(cart).map(([id, n]) => [byId.get(id), n]);
function total() { const l = lines(); return l.every(([x]) => x.price) ? `${t('total')}: ${money(l.reduce((a, [x, n]) => a + x.price * n, 0))}` : t('totalAsk'); }
function cartView() {
  const l = lines(); $('#order').hidden = !l.length; $('#status').textContent = '';
  $('#cart-list').replaceChildren(...(l.length ? l.map(([x]) => el('div', { className: 'line' }, el('img', { src: pics(x)[0], alt: '' }), el('b', { textContent: x.name[lang] }), qty(() => cart[x.id], (v) => { put(x.id, v); $('#total').textContent = total(); }), el('button', { type: 'button', className: 'link', textContent: t('del'), onclick: () => { put(x.id, 0); cartView(); $('#cart .x').focus(); } }))) : [el('p', { className: 'empty', textContent: t('empty') })]));
  $('#total').textContent = total(); $('#send').textContent = t(wa ? 'send' : 'copy');
}
function openCart() { cartView(); if (!$('#cart').open) $('#cart').showModal(); }
$('#cart-open').onclick = openCart;
$('#order').addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = new FormData(e.target), v = (k) => String(d.get(k) || '').trim();
  const text = [t('hello'), ...lines().map(([x, n]) => `• ${x.name[lang]} × ${n}${x.price ? `, ${money(x.price * n)}` : ''}\n  ${location.origin}${location.pathname}#p=${x.id}`), total(), ...[['name', v('name')], ['phone', v('phone')], ['when', v('when').replace('T', ' ')], ['note', v('note')]].filter((r) => r[1]).map(([k, s]) => `${t(k)}: ${s}`)].join('\n');
  if (wa) { window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); return; }
  try { await navigator.clipboard.writeText(text); $('#status').textContent = t('copied'); }
  catch { const ta = el('textarea', { value: text, rows: 6, readOnly: true }); $('#status').replaceChildren(t('failed'), ta); ta.select(); }
});

/* ---------- сведения о магазине и язык ---------- */
function info() {
  const c = shop.contacts, rows = (o) => o.filter(([, v]) => v || shop.demo).map(([k, v]) => el('div', { className: v ? '' : 'soon' }, el('dt', { textContent: t(k) }), el('dd', { textContent: v || t('soon') })));
  $('#info-list').replaceChildren(...rows([['delivery', c.delivery?.[lang]], ['payment', c.payment?.[lang]]]));
  $('#con-list').replaceChildren(...rows([['address', c.address?.[lang]], ['hours', c.hours?.[lang]], ['phone', c.phone]]));
  const a = (href, text) => el('a', { className: 'btn ghost', href, textContent: text, target: '_blank', rel: 'noopener' });
  $('#con-links').replaceChildren(a(c.gis, t('gis')), ...(c.phone ? [a('tel:+' + c.phone.replace(/\D/g, ''), t('call'))] : []), ...(wa ? [a('https://wa.me/' + wa, 'WhatsApp')] : []), ...(c.instagram ? [a('https://instagram.com/' + encodeURIComponent(c.instagram.replace(/^@/, '')), 'Instagram')] : []));
  $('#demo').hidden = !shop.demo;
}
function setLang(l) {
  lang = l; store.set('ork-lang', l); document.documentElement.lang = l === 'kz' ? 'kk' : 'ru'; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#q').placeholder = l === 'kz' ? KZ.search : RU.search;
  controls(); list(); info();
}
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => setLang(b.dataset.lang); });
$('#q').addEventListener('input', (e) => { F.q = e.target.value; list(); });
$('#reset').onclick = () => { Object.assign(F, { cat: 'all', occasion: '', color: '', size: '', q: '' }); $('#q').value = ''; controls(); list(); };
setLang(lang); addEventListener('hashchange', route); route();
