// Каталог, карточка букета и общая корзина. Товары — data/catalog.json; свои букеты приходят из конструктора (studio).
const L = {
  ru: { cats: { all: 'Все цветы', mixed: 'Сборные букеты', roses: 'Розы', tulips: 'Тюльпаны', peonies: 'Пионы', chrys: 'Хризантемы', single: 'Поштучно', plants: 'Комнатные растения', forever: 'Искусственные и стабилизированные', gifts: 'Игрушки, шары, подарки' },
    occasion: { _: 'Любой повод', birthday: 'День рождения', love: 'Любимому человеку', march8: '8 Марта', teacher: 'Учителю', wedding: 'Свадьба' },
    color: { _: 'Любой цвет', red: 'Красный и коралловый', pink: 'Розовый', white: 'Белый', peach: 'Персиковый', yellow: 'Жёлтый', purple: 'Фиолетовый', mixed: 'Разные цвета' },
    sort: { cheap: 'Сначала дешевле', dear: 'Сначала дороже' }, sortDefault: 'Обычный порядок',
    mine: 'Фото магазина. Наличие и точный состав подтвердит магазин.', real: 'Фото из карточки магазина в 2ГИС. Наличие и точный состав подтвердит магазин.', own: 'Свой букет', similar: 'Собрать похожий в 3D', close: 'Закрыть', cats_: 'Категории', ask: 'Цена по запросу', add: 'В корзину', inCart: 'В корзине', open: 'Открыть', what: 'Состав', wrap: 'Упаковка', more: 'больше', less: 'меньше', del: 'Удалить', empty: 'Пока пусто. Добавьте букет из каталога.', eg: 'Фото для примера. Точный состав и вид букета подтвердит магазин.',
    send: 'Отправить в WhatsApp', copied: 'Заявка скопирована. Вставьте её в сообщение магазину.', failed: 'Не получилось скопировать. Выделите текст вручную:', hello: 'Здравствуйте! Хочу заказать цветы.', pcs: 'шт.', photo: 'Букет на сайте', see3d: 'Посмотреть в 3D', askEnd: 'Подскажите, пожалуйста, наличие и цену.', okEnd: 'Подтвердите, пожалуйста, заказ.', one: 'Заказать в WhatsApp', pick: 'В WhatsApp выберите чат магазина и нажмите «Отправить».', opened: 'Открываем WhatsApp с готовым текстом.', copyText: 'Скопировать текст заявки', greet: 'Здравствуйте! Пишу с сайта «Орхидея».', total: 'Итого', about: 'примерно', totalAsk: 'Сумму подтвердит магазин', name: 'Имя', phone: 'Телефон', when: 'Когда', note: 'Пожелание',
    address: 'Адрес', hours: 'Часы работы', delivery: 'Доставка', payment: 'Оплата', soon: 'уточняется', gis: 'Открыть в 2ГИС', call: 'Позвонить', view: 'Вид', off: 'Нет в наличии' },
  kz: { cats: { all: 'Барлық гүлдер', mixed: 'Аралас гүлдестелер', roses: 'Раушан', tulips: 'Қызғалдақ', peonies: 'Пион', chrys: 'Хризантема', single: 'Даналап', plants: 'Бөлме өсімдіктері', forever: 'Жасанды және тұрақтандырылған', gifts: 'Ойыншықтар, шарлар, сыйлықтар' },
    occasion: { _: 'Кез келген мереке', birthday: 'Туған күн', love: 'Сүйікті адамға', march8: '8 Наурыз', teacher: 'Ұстазға', wedding: 'Үйлену тойы' },
    color: { _: 'Кез келген түс', red: 'Қызыл және маржан түсті', pink: 'Қызғылт', white: 'Ақ', peach: 'Шабдалы түсті', yellow: 'Сары', purple: 'Күлгін', mixed: 'Түрлі түсті' },
    sort: { cheap: 'Алдымен арзаны', dear: 'Алдымен қымбаты' }, sortDefault: 'Қалыпты рет',
    mine: 'Дүкеннің өз суреті. Бар-жоғын және нақты құрамын дүкен растайды.', real: 'Сурет дүкеннің 2ГИС парақшасынан. Бар-жоғын және нақты құрамын дүкен растайды.', own: 'Өз гүлдестем', similar: 'Ұқсасын 3D-де жинау', close: 'Жабу', cats_: 'Санаттар', ask: 'Бағасы сұраныс бойынша', add: 'Себетке', inCart: 'Себетте', open: 'Ашу', what: 'Құрамы', wrap: 'Орама', more: 'көбейту', less: 'азайту', del: 'Жою', empty: 'Әзірге бос. Каталогтан гүлдесте қосыңыз.', eg: 'Фото мысал ретінде берілген. Гүлдестенің нақты құрамы мен түрін дүкен растайды.',
    send: 'WhatsApp арқылы жіберу', copied: 'Өтінім көшірілді. Оны дүкенге хабарламаға қойыңыз.', failed: 'Көшіру мүмкін болмады. Мәтінді қолмен белгілеңіз:', hello: 'Сәлеметсіз бе! Гүлге тапсырыс бергім келеді.', pcs: 'дана', photo: 'Сайттағы гүлдесте', see3d: '3D түрінде көру', askEnd: 'Бар-жоғын және бағасын айтып жіберіңізші.', okEnd: 'Тапсырысты растаңызшы.', one: 'WhatsApp арқылы тапсырыс', pick: 'WhatsApp-та дүкеннің чатын таңдап, «Жіберу» түймесін басыңыз.', opened: 'WhatsApp дайын мәтінмен ашылуда.', copyText: 'Өтінім мәтінін көшіру', greet: 'Сәлеметсіз бе! «Орхидея» сайтынан жазып отырмын.', total: 'Барлығы', about: 'шамамен', totalAsk: 'Соманы дүкен растайды', name: 'Аты', phone: 'Телефон', when: 'Қашан', note: 'Тілек',
    address: 'Мекенжай', hours: 'Жұмыс уақыты', delivery: 'Жеткізу', payment: 'Төлем', soon: 'нақтылануда', gis: '2ГИС-те ашу', call: 'Қоңырау шалу', view: 'Көрініс', off: 'Қазір жоқ' },
};
const W = { rose: ['Розы', 'Раушан'], srose: ['Кустовые розы', 'Бұталы раушан'], peony: ['Пионы', 'Пион'], tulip: ['Тюльпаны', 'Қызғалдақ'], chrys: ['Хризантемы', 'Хризантема'], lily: ['Лилии', 'Лалагүл'], orchid: ['Орхидеи', 'Орхидея'], gerbera: ['Герберы', 'Гербера'], carnation: ['Гвоздики', 'Қалампыр'], eustoma: ['Эустома', 'Эустома'], sunflower: ['Подсолнух', 'Күнбағыс'], anemone: ['Анемоны', 'Анемон'], protea: ['Протея', 'Протея'], daisy: ['Ромашки', 'Түймедақ'], field: ['Полевые цветы', 'Дала гүлдері'], eucalyptus: ['Эвкалипт', 'Эвкалипт'], greens: ['Зелень', 'Жасыл желек'], filler: ['Мелкие цветы и зелень', 'Ұсақ гүлдер мен жасыл желек'], gyps: ['Гипсофила', 'Гипсофила'], fir: ['Ель', 'Шырша'], hyper: ['Ягоды гиперикума', 'Гиперикум жидектері'], kraft: ['Крафт', 'Крафт'], paper: ['Белая или светлая бумага', 'Ақ немесе ашық қағаз'] };

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } } };
let items = [], stock = true, shop = { contacts: {} }, byId = new Map(), studio = null, wa = '', cart = {}, custom = [];
let lang = 'ru';
const t = (k) => L[lang][k], w = (k) => W[k][lang === 'kz' ? 1 : 0];

const pics = (x) => (x.photos.length ? x.photos : ['img/branch.webp']);
const mine = (x) => x.photos.length > 0 && x.photos.every((p) => p.startsWith('uploads/')); // загружены магазином в админке
const made = (x) => x.flowers.map((k, i) => (i ? w(k).toLowerCase() : w(k))).join(', ');
const money = (n) => `${n.toLocaleString('ru-RU')} ₸`;
const price = (x) => el('span', { className: 'price' + (x.price ? '' : ' ask'), textContent: x.price ? money(x.price) : t('ask') });

/* ---------- фильтры ---------- */
const F = { cat: 'all', occasion: '', color: '', sort: '', q: '' };
const norm = (s) => s.toLowerCase().replaceAll('ё', 'е');
function found() {
  const words = norm(F.q).split(/\s+/).filter(Boolean);
  const r = items.filter((x) => (F.cat === 'all' || x.cats.includes(F.cat)) && (!F.occasion || x.occasions.includes(F.occasion)) && (!F.color || x.color === F.color)
    && words.every((q) => norm([x.name.ru, x.name.kz, x.desc?.ru || '', x.desc?.kz || '', ...x.flowers.flatMap((f) => W[f])].join(' ')).includes(q)));
  const by = { cheap: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0, dear: (a, b) => (b.price ?? 0) - (a.price ?? 0) }[F.sort];
  return by ? r.sort(by) : r;
}
function controls() {
  $('#cats').replaceChildren(...Object.entries(t('cats')).filter(([k]) => k === 'all' || items.some((x) => x.cats.includes(k))).map(([k, v]) => { const b = el('button', { type: 'button', textContent: v, onclick: () => { F.cat = k; controls(); list(); $(`#cats [data-k="${k}"]`).focus({ preventScroll: true }); } }); b.dataset.k = k; b.setAttribute('aria-pressed', String(F.cat === k)); return b; }));
  const priced = items.some((x) => x.price);
  const has = { occasion: (k) => items.some((x) => x.occasions.includes(k)), color: (k) => items.some((x) => x.color === k), sort: () => priced };
  $('#filters').replaceChildren(...['occasion', 'color', ...(priced ? ['sort'] : [])].map((key) => {
    const first = key === 'sort' ? t('sortDefault') : t(key)._;
    const s = el('select', { className: F[key] ? 'on' : '', onchange: (e) => { F[key] = e.target.value; e.target.className = e.target.value ? 'on' : ''; list(); } }, el('option', { value: '', textContent: first }), ...Object.entries(t(key)).filter(([k]) => k !== '_' && has[key](k)).map(([k, v]) => el('option', { value: k, textContent: v, selected: F[key] === k })));
    s.setAttribute('aria-label', first); return s;
  }));
}
const plural = (n) => (lang === 'kz' ? `${n} тауар` : `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'товар' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'товара' : 'товаров'}`);

function list() {
  const r = found();
  $('#count').textContent = plural(r.length); $('#none').hidden = r.length > 0;
  $('#grid').replaceChildren(...r.map((x, i) => {
    const [a, b] = pics(x), open = () => { location.hash = 'p=' + x.id; };
    const ph = el('button', { type: 'button', className: 'ph', onclick: open, tabIndex: -1 }, el('img', { src: a, alt: '', width: 900, height: 1080, loading: i < 4 ? 'eager' : 'lazy' }), b && el('img', { src: b, alt: '', width: 900, height: 1080, loading: 'lazy' }));
    ph.setAttribute('aria-hidden', 'true');
    const add = el('button', { type: 'button', className: 'add', onclick: () => { cart[x.id] ? openCart() : put(x.id, 1); } }); add.dataset.add = x.id;
    return el('article', { className: 'card' }, ph, el('h3', {}, el('button', { type: 'button', textContent: x.name[lang], onclick: open })), el('p', { className: 'what', textContent: made(x) || x.desc?.[lang] || '' }),
      el('div', { className: 'row' }, price(x), x.available ? add : el('span', { textContent: t('off') })));
  }));
  marks();
}
function marks() {
  document.querySelectorAll('[data-add]').forEach((b) => { const on = !!cart[b.dataset.add]; b.classList.toggle('in', on); b.textContent = t(on ? 'inCart' : 'add'); });
  const n = Object.values(cart).reduce((a, b) => a + b, 0) + custom.reduce((a, c) => a + c.n, 0); $('#cart-n').hidden = !n; $('#cart-n').textContent = n; $('#cart-open').setAttribute('aria-label', `${$('#cart-h').textContent}: ${n}`);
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
  const src = pics(x), big = el('img', { src: src[0], alt: x.name[lang], width: 900, height: 1080 });
  const thumbs = el('div', { className: 'thumbs' }, ...src.map((s, i) => { const b = el('button', { type: 'button', onclick: () => { big.src = s; thumbs.querySelectorAll('button').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); } }, el('img', { src: s, alt: '' })); b.setAttribute('aria-label', `${t('view')} ${i + 1}`); b.setAttribute('aria-pressed', String(!i)); return b; }));
  let n = cart[x.id] || 1;
  const go = el('button', { type: 'button', className: 'btn', textContent: t('add'), disabled: !x.available, onclick: () => { put(x.id, n); $('#product').close(); openCart(); } });
  $('#p').replaceChildren(el('div', { className: 'pics' }, big, src.length > 1 ? thumbs : null), el('div', { className: 'pi' }, el('h2', { id: 'p-name', textContent: x.name[lang] }), el('div', {}, price(x)), x.desc?.[lang] ? el('p', { textContent: x.desc[lang], style: 'white-space:pre-line' }) : null,
    ...(x.flowers.length || W[x.pack] ? [el('h3', { textContent: t('what') }), el('ul', {}, ...x.flowers.map((k) => el('li', {}, w(k))), W[x.pack] ? el('li', {}, t('wrap'), el('span', { textContent: w(x.pack) })) : null)] : []),
    el('div', { className: 'buy' }, qty(() => n, (v) => { n = v; }), go, x.available ? el('button', { type: 'button', className: 'btn ghost', textContent: t('one'), onclick: () => openWa(compose([[x, n]], [])) }) : null), x.spec && studio?.open && studio.known(x.spec) ? el('button', { type: 'button', className: 'link', textContent: t('similar'), onclick: () => { $('#product').close(); studio.load(x.spec); } }) : null, mine(x) ? el('p', { className: 'eg', textContent: t('mine') }) : x.own ? el('p', { className: 'eg', textContent: t('real') }) : !stock ? null : el('p', { className: 'eg', textContent: t('eg') })));
}
function route() {
  const x = location.hash.startsWith('#p=') && byId.get(location.hash.slice(3)), d = $('#product');
  if (x) { product(x); if (!d.open) d.showModal(); d.scrollTop = 0; } else if (d.open) d.close();
}
const saveCustom = () => { store.set('ork-custom', custom); marks(); };
$('#product').addEventListener('close', () => { if (location.hash.startsWith('#p=')) history.replaceState(null, '', location.pathname + location.search); });
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d && (e.clientX || e.clientY)) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } if (e.target.closest('[data-close]')) d.close(); }));

/* ---------- корзина и заявка ---------- */
const lines = () => Object.entries(cart).map(([id, n]) => [byId.get(id), n]);
/** Сумма { sum, about } — about, если есть свои букеты (их цена примерная); null, когда хоть одна цена неизвестна. */
function amount(goods, own) {
  const own2 = own.map((c) => [studio.describe(c.code).price, c.n]);
  if (goods.some(([x]) => !x.price) || own2.some(([p]) => !p)) return null;
  return { sum: goods.reduce((a, [x, n]) => a + x.price * n, 0) + own2.reduce((a, [p, n]) => a + p * n, 0), about: own.length > 0 };
}
const sumText = (a) => `${t('total')}: ${a.about ? t('about') + ' ' : ''}${money(a.sum)}`;
function total() { const a = amount(lines(), custom); return a ? sumText(a) : t('totalAsk'); }
function cartView() {
  const l = lines(), any = l.length || custom.length; $('#order').hidden = !any; $('#cart-status').textContent = '';
  $('#cart-list').replaceChildren(...(any ? [...l.map(([x]) => el('div', { className: 'line' }, el('img', { src: pics(x)[0], alt: '' }), el('b', { textContent: x.name[lang] }), qty(() => cart[x.id], (v) => { put(x.id, v); $('#total').textContent = total(); }), el('button', { type: 'button', className: 'link', textContent: t('del'), onclick: () => { put(x.id, 0); cartView(); $('#cart .x').focus(); } }))),
    ...custom.map((c) => { const d = studio.describe(c.code); return el('div', { className: 'line' }, c.pic ? el('img', { src: c.pic, alt: '' }) : el('span', { className: 'nopic' }), el('b', {}, t('own'), el('small', { textContent: d.lines.join(', ') })), qty(() => c.n, (v) => { c.n = Math.max(1, Math.min(99, v)); saveCustom(); $('#total').textContent = total(); }), el('button', { type: 'button', className: 'link', textContent: t('del'), onclick: () => { custom = custom.filter((o) => o !== c); saveCustom(); cartView(); $('#cart .x').focus(); } })); })] : [el('p', { className: 'empty', textContent: t('empty') })]));
  $('#total').textContent = total(); $('#send').textContent = t('send'); $('#copy').textContent = t('copyText');
}
function openCart() { cartView(); if (!$('#cart').open) $('#cart').showModal(); }
$('#cart-open').onclick = openCart;
/** Ссылка WhatsApp. Без номера в shop.json он сам предложит выбрать чат. */
const waLink = (text) => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
function openWa(text) { const a = el('a', { href: waLink(text), target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }
/** Текст заявки: goods — [[товар, шт]], own — [{ code, n }], who — [[ключ подписи, значение]]. */
function compose(goods, own, who = []) {
  const here = location.origin + location.pathname, out = [t('hello'), '']; let i = 0;
  for (const [x, n] of goods) out.push(`${++i}. ${x.name[lang]}, ${n} ${t('pcs')}${x.price ? `, ${money(x.price * n)}` : ''}`, `${t('photo')}: ${here}#p=${x.id}`, '');
  for (const c of own) { const d = studio.describe(c.code); out.push(`${++i}. ${t('own')}, ${c.n} ${t('pcs')}${d.price ? `, ${t('about')} ${money(d.price * c.n)}` : ''}`, ...d.lines, `${t('see3d')}: ${d.url}`, ''); }
  const info = who.filter((r) => r[1]).map(([k, v]) => `${t(k)}: ${v}`); if (info.length) out.push(...info, '');
  const a = amount(goods, own);
  if (a) out.push(sumText(a));
  out.push(t(a && !a.about ? 'okEnd' : 'askEnd'));
  return out.join('\n');
}
const cartText = () => {
  const d = new FormData($('#order')), v = (k) => String(d.get(k) || '').trim(), w = v('when').match(/^(\d+)-(\d+)-(\d+)T(\d+:\d+)/);
  return compose(lines(), custom, [['when', w ? `${w[3]}.${w[2]}.${w[1]}, ${w[4]}` : ''], ['name', v('name')], ['phone', v('phone')], ['note', v('note')]]);
};
$('#order').addEventListener('submit', (e) => { e.preventDefault(); openWa(cartText()); $('#cart-status').textContent = t(wa ? 'opened' : 'pick'); });
$('#copy').onclick = async () => {
  const text = cartText();
  try { await navigator.clipboard.writeText(text); $('#cart-status').textContent = t('copied'); }
  catch { const ta = el('textarea', { value: text, rows: 6, readOnly: true }); $('#cart-status').replaceChildren(t('failed'), ta); ta.select(); }
};
export const orderCustom = (code) => openWa(compose([], [{ code, n: 1 }]));
export const waContact = () => waLink(t('greet'));

/** Корзина из браузера: только то, что есть в продаже и читается. */
function readCart() {
  cart = Object.fromEntries(Object.entries(store.get('ork-cart', {})).filter(([id, n]) => byId.get(id)?.available && Number.isInteger(n) && n > 0 && n < 100));
  const saved = store.get('ork-custom', []);
  custom = (Array.isArray(saved) ? saved : []).filter((c) => c && typeof c.code === 'string' && Number.isInteger(c.n) && c.n > 0 && c.n < 100 && !studio.describe(c.code).empty).slice(0, 20).map((c) => ({ code: c.code, n: c.n, pic: /^data:image\/jpeg;base64,/.test(c.pic) ? c.pic : '' }));
}
/** studio: { load(spec), describe(code) → { lines, url } } — конструктор из app.js */
export function initShop(data, shopData, studioApi) {
  ({ items, stock } = data); shop = shopData; studio = studioApi;
  byId = new Map(items.map((x) => [x.id, x])); wa = String(shop.contacts.whatsapp || '').replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7');
  readCart();
  // корзину поменяли в другой вкладке: берём её состояние, иначе следующая запись отсюда сотрёт чужой товар
  const sync = () => { readCart(); marks(); if ($('#cart').open) cartView(); };
  addEventListener('storage', (e) => { if (e.key === null || e.key === 'ork-cart' || e.key === 'ork-custom') sync(); });
  addEventListener('pageshow', (e) => { if (e.persisted && (store.get('ork-cart') || store.get('ork-custom'))) sync(); });
  $('#q').addEventListener('input', (e) => { F.q = e.target.value; list(); });
  $('#reset').onclick = () => { Object.assign(F, { cat: 'all', occasion: '', color: '', q: '' }); $('#q').value = ''; controls(); list(); };
  addEventListener('hashchange', route);
}
export function addCustom(code, pic) {
  const same = custom.find((c) => c.code === code);
  if (same) same.n = Math.min(99, same.n + 1); else { custom.push({ code, n: 1, pic }); custom = custom.slice(-20); }
  saveCustom(); openCart();
}
export function shopLang(l) {
  lang = l; $('#q').placeholder = $('.search .vh').textContent; $('#cats').setAttribute('role', 'group'); $('#cats').setAttribute('aria-label', t('cats_'));
  document.querySelectorAll('[data-close]').forEach((b) => b.setAttribute('aria-label', t('close')));
  controls(); list(); route();
}
