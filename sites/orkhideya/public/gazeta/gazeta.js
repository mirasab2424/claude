// «Газета в честь человека»: сборка и чтение. Полоса на холсте — page.js, у получателя после разворота — обычная страница.
import { LISTS, MIN, MAX, encode, decode, cut, toDay, LIMIT } from './codec.js?v=1';
import { NOTES, TITLES, issue } from './texts.js?v=1';
import { LOOK, W, H, page, print, story, src } from './page.js?v=1';
import { thanks } from '../assets/spasibo.js?v=1';
import { keep } from '../assets/moi.js?v=1';
const $ = (s) => document.querySelector(s), el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c.filter(Boolean)); return e; };
const html = document.documentElement, query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)'), store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* закрытый режим */ } } };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const KZ = { navName: 'Есімнен гүл шоғы', navNebo: 'Осы күннің аспаны', navContacts: 'Байланыс', coverS: 'Жаңа шығарылым, бүгінгі басты жаңалық сіз туралы.', open: 'Газетті ашу', keep: 'Суретті сақтау', again: 'Бүктеп, қайта ашу', own: 'Өзімдікін жасау', back: 'Құрастыруға оралу', h1: 'Адам құрметіне газет', lead: 'Басты жаңалығы жақын адамыңыз болатын мерекелік шығарылым. Дайын жазбаларды алыңыз немесе өзіңіз жазыңыз.', name: 'Газет кім туралы', topic: 'Мереке', title: 'Атауы', date: 'Шығарылым күні', more: 'Жазба қосу', from: 'Кімнен', style: 'Қағаз', pic: 'Беттегі гүл шоғы', send: 'WhatsApp-қа жіберу', try: 'Қалай көрінетінін қарау', copy: 'Сілтемені көшіру', story: 'Сторис суреті', printT: 'Қағазға басып шығару', printS: 'Басып шығаруға және суретке гүл шоғының орнына өз фотоңызды алуға болады. Ол құрылғыңызда қалады, сілтемеге түспейді.', photo: 'Фото таңдау', nophoto: 'Гүл шоғын қайтару', a4: 'А4 парағы', a3: 'А3 парағы', liveT: 'Газетке тірі гүлдер', liveS: 'Басып шығарылған газетті гүл шоғына салыңыз. Қандай гүлдер ұнайтынын дүкенге жазыңыз.', order: 'Дүкенге жазу', others: 'Тағы сыйлықтар', mPaz: 'Хаты бар пазл', mNebo: 'Осы күннің аспаны', mRom: 'Себептер гүлі', mWrd: 'Гүлдестеге арналған сөз', town: 'Тараз', foot: 'Есім мен сөздер тек сілтеменің өзінде сақталады. Сілтемені жіберген кез келген адам аша алады.' };
const UI = {
  ru: { doc: 'Газета в честь человека — «Орхидея», Тараз', sample: 'Аружан', scene: 'Газета', cover: (n) => `${n}, о вас написали в газете`, note: (i) => (i ? `Заметка ${i + 1}` : 'Главная новость'), h: 'Заголовок', b: 'Текст', reset: 'Вернуть готовый текст', drop: 'Убрать заметку', noName: 'Напишите, о ком газета.', noDate: 'Укажите дату выпуска.', copied: 'Ссылка скопирована.', manual: 'Скопируйте ссылку сами:', making: 'Готовим файл.', saved: 'Файл сохранён.', noSave: 'Не получилось сделать файл. Попробуйте ещё раз.', badPhoto: 'Это фото не открылось. Выберите другое, в формате JPG или PNG.', gotPhoto: 'Фото на полосе. Оно попадёт только в печать и картинку.', broken: 'Эта ссылка повреждена. Попросите прислать её ещё раз.', wa: (n, u) => `${n}, о вас написали в газете. Разверните свежий выпуск:\n${u}`, hello: 'Здравствуйте! Хочу букет к газете.\nПодскажите, что есть в наличии и сколько стоит.', topic: { birthday: 'День рождения', wedding: 'Свадьба', love: 'Признание', mother: 'Маме', success: 'Успех' }, style: { cream: 'Кремовая', rose: 'Розовая', mint: 'Мятная', sky: 'Голубая', wine: 'Винная' }, pic: { blush: 'Нежный', white: 'Белый', red: 'Красный', sun: 'Солнечный', spring: 'Весенний', sky: 'Голубой', wine: 'Винный', orchid: 'С орхидеями' } },
  kz: { doc: 'Адам құрметіне газет — «Орхидея», Тараз', sample: 'Аружан', scene: 'Газет', cover: (n) => `${n}, сіз туралы газетте жазылды`, note: (i) => (i ? `${i + 1}-жазба` : 'Басты жаңалық'), h: 'Тақырып', b: 'Мәтін', reset: 'Дайын мәтінді қайтару', drop: 'Жазбаны алып тастау', noName: 'Газет кім туралы екенін жазыңыз.', noDate: 'Шығарылым күнін көрсетіңіз.', copied: 'Сілтеме көшірілді.', manual: 'Сілтемені өзіңіз көшіріңіз:', making: 'Файл дайындалуда.', saved: 'Файл сақталды.', noSave: 'Файл жасалмады. Қайталап көріңіз.', badPhoto: 'Бұл фото ашылмады. JPG немесе PNG форматындағы басқасын таңдаңыз.', gotPhoto: 'Фото бетке қойылды. Ол тек басып шығаруға және суретке түседі.', broken: 'Бұл сілтеме бүлінген. Қайта жіберуін сұраңыз.', wa: (n, u) => `${n}, сіз туралы газетте жазылды. Жаңа шығарылымды ашыңыз:\n${u}`, hello: 'Сәлеметсіз бе! Газетке гүл шоғын алғым келеді.\nҚандай гүлдер бар және бағасы қанша екенін айтыңызшы.', topic: { birthday: 'Туған күн', wedding: 'Үйлену тойы', love: 'Сезім білдіру', mother: 'Анаға', success: 'Жетістік' }, style: { cream: 'Кілегей түсті', rose: 'Қызғылт', mint: 'Жалбыз түсті', sky: 'Көгілдір', wine: 'Шарап түсті' }, pic: { blush: 'Нәзік', white: 'Ақ', red: 'Қызыл', sun: 'Күн шуақты', spring: 'Көктемгі', sky: 'Көгілдір', wine: 'Шарап түсті', orchid: 'Орхидеялы' } } };
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!Object.hasOwn(UI, lang)) lang = 'ru'; const T = () => UI[lang];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fresh = () => ({ style: 'cream', topic: 'birthday', title: 'today', pic: 'blush', date: today(), name: '', from: store.get('imya-from') || '', notes: [null, null, null] });
const given = decode(query.get('k')); let base = given ? 'gift' : 'make', photo = null; const st = given || fresh();
if (!given) { const t = query.get('for'); if (LISTS.topic.includes(t)) st.topic = t; for (const k of ['style', 'pic']) if (LISTS[k].includes(query.get(k))) st[k] = query.get(k); }
const shown = () => ({ ...st, name: cut(st.name, LIMIT.name) || T().sample, from: cut(st.from, LIMIT.from), date: toDay(st.date) < 0 ? today() : st.date }), text = () => issue(shown(), lang);
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }, box = () => $(html.dataset.mode === 'make' ? '#status' : '#said'), say = (t) => { box().textContent = t; };
let phone = ''; const shop = fetch('../data/shop.json').then((r) => r.json()).then((d) => { phone = String(d.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- полоса ---------- */
let turn = 0, wait = 0;
async function paint() { const me = ++turn, s = shown(), p = text(), w = Math.min(1240, Math.ceil(Math.min(innerWidth, 720) * Math.min(2, devicePixelRatio || 1))), c = el('canvas', { width: w, height: Math.round(w * H / W) }); try { await page(c.getContext('2d'), 0, 0, w, s, p, base === 'make' && html.dataset.mode === 'make' ? photo : null); } catch (e) { console.warn('полоса:', e.message); return null; } return me === turn ? c : null; }
const copyTo = (c, to) => { to.width = c.width; to.height = c.height; to.getContext('2d').drawImage(c, 0, 0); };
function tint() { const [paper, type, gold, t] = LOOK[st.style]; html.dataset.style = st.style; for (const [k, v] of Object.entries({ paper, type, gold, tint: t })) html.style.setProperty('--' + k, v); }
async function draw() { tint(); const p = text(); $('#c').setAttribute('aria-label', `${p.title}. ${p.notes.flat().join('. ')}`); const c = await paint(); if (c) { copyTo(c, $('#c')); html.classList.add('ready'); } }
const later = () => { clearTimeout(wait); wait = setTimeout(draw, 160); };
function sheet() {
  const p = text(), [first, ...rest] = p.notes, s = el('div', { className: 'cols' }, ...rest.map(([h, b]) => el('section', {}, h && el('h3', { textContent: h }), b && el('p', { textContent: b })))), h2 = el('h2', { textContent: p.title }); s.style.setProperty('--n', rest.length); h2.style.setProperty('--fs', `${Math.min(13, 150 / [...p.title].length)}vw`);
  $('#sheet').replaceChildren(el('div', { className: 'line' }, el('span', { textContent: p.date }), el('span', { textContent: p.copies })), h2, el('p', { className: 'kind', textContent: p.issue }), el('section', { className: 'lead1' }, el('h3', { textContent: first[0] }), el('img', { src: src(st.pic), alt: '', width: 720, height: 720 }), el('p', { textContent: first[1] })), s, el('p', { className: 'by', textContent: p.by }));
}

/* ---------- получатель ---------- */
const size = () => { $('#fold').style.setProperty('--w', Math.floor(Math.min(innerWidth - 32, (innerHeight - 24) / 1.414, 620)) + 'px'); };
let show = 0;
async function closed() {
  const me = ++show; html.dataset.mode = 'play'; tint(); size(); sheet(); say(''); const f = $('#fold'); f.classList.remove('open'); f.style.opacity = ''; $('#cover').hidden = false; $('#cover-h').textContent = T().cover(shown().name); $('#open').disabled = true; const c = await paint(); if (me !== show) return; if (c) { const [a, b] = f.querySelectorAll('canvas'); for (const [i, q] of [a, b].entries()) { q.width = c.width; q.height = c.height / 2 | 0; q.getContext('2d').drawImage(c, 0, i ? -(c.height / 2 | 0) : 0); } } $('#open').disabled = false; html.classList.add('ready'); if (base === 'make') $('#open').focus({ preventScroll: true });
}
function read() { html.dataset.mode = 'read'; $('#own').hidden = $('#thanks').hidden = base !== 'gift'; $('#back').hidden = base === 'gift'; $('#read').scrollTop = 0; $('#read').focus({ preventScroll: true }); }
$('#open').onclick = () => { const me = ++show; $('#cover').hidden = true; if (calm.matches) return read(); $('#fold').classList.add('open'); setTimeout(() => { if (me === show) read(); }, 1700); };
$('#again').onclick = closed; $('#back').onclick = () => make('#try');
function make(focus) { show++; html.dataset.mode = 'make'; say(''); fields(); ui(); draw(); $(focus).focus(); }
$('#own').onclick = () => { base = 'make'; Object.assign(st, fresh()); history.replaceState(null, '', location.pathname); make('#name'); };
addEventListener('resize', () => { if (html.dataset.mode === 'play') size(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.dataset.mode !== 'make' && base === 'make') make('#try'); });

/* ---------- сборка ---------- */
const row = (id, keys, now, label, pick) => { const r = $(id); r.replaceChildren(...keys.map((k, i) => { const b = el('button', { type: 'button', onclick: () => { pick(k); ui(); draw(); r.children[i].focus({ preventScroll: true }); } }, ...label(k)); b.setAttribute('aria-pressed', String(k === now)); return b; })); };
const fields = () => { for (const k of ['name', 'from', 'date']) $('#' + k).value = st[k]; notes(); };
function notes() {
  const t = T(), ready = text().notes; $('#more').hidden = st.notes.length >= MAX;
  $('#notes').replaceChildren(...st.notes.map((_, i) => {
    const h = el('input', { type: 'text', maxLength: LIMIT.h, value: ready[i][0], id: `h${i}` }), b = el('textarea', { maxLength: LIMIT.b, value: ready[i][1], rows: 3 }), undo = el('button', { type: 'button', className: 'link', textContent: t.reset, hidden: !st.notes[i], onclick: () => { st.notes[i] = null; notes(); draw(); $(`#h${i}`).focus(); } });
    h.setAttribute('aria-label', t.h); b.setAttribute('aria-label', t.b); h.oninput = b.oninput = () => { st.notes[i] = { h: h.value, b: b.value }; undo.hidden = false; later(); };
    return el('fieldset', {}, el('legend', { textContent: t.note(i) }), h, b, undo, i && st.notes.length > MIN ? el('button', { type: 'button', className: 'link', textContent: t.drop, onclick: () => { drop(i); } }) : null);
  }));
}
// готовый текст привязан к месту: при удалении следующие готовые заметки закрепляем как свои
function drop(i) { const now = text().notes; st.notes = st.notes.map((x, j) => (j > i && !x ? { h: now[j][0], b: now[j][1] } : x)).filter((_, j) => j !== i); notes(); draw(); $('#more').focus(); }
$('#more').onclick = () => { st.notes.push(null); notes(); draw(); $(`#h${st.notes.length - 1}`).focus(); };
function ui() {
  row('#topic', LISTS.topic, st.topic, (k) => [T().topic[k]], (k) => { st.topic = k; notes(); }); const s = shown(); row('#title', LISTS.title, st.title, (k) => [TITLES[lang][k](s.name)], (k) => { st.title = k; });
  row('#look', LISTS.style, st.style, (k) => { const i = el('i'); i.style.setProperty('--c', LOOK[k][0]); return [i, T().style[k]]; }, (k) => { st.style = k; }); row('#pic', LISTS.pic, st.pic, (k) => [el('img', { src: src(k), alt: T().pic[k], width: 60, height: 60, loading: 'lazy' })], (k) => { st.pic = k; });
}
for (const k of ['name', 'from', 'date']) $('#' + k).oninput = (e) => { st[k] = e.target.value; if (k === 'from') store.set('imya-from', st.from); if (k === 'name') { ui(); if (st.notes.some((x) => !x)) { const r = text().notes; st.notes.forEach((x, i) => { if (!x) { const f = $('#notes').children[i]; f.querySelector('input').value = r[i][0]; f.querySelector('textarea').value = r[i][1]; } }); } } later(); };
const ready = () => { if (!cut(st.name, 24)) { say(T().noName); $('#name').focus(); return false; } if (toDay(st.date) < 0) { say(T().noDate); $('#date').focus(); return false; } st.notes = st.notes.map((x) => (x && !x.h.trim() && !x.b.trim() ? null : x)); say(''); return true; };
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode(st)}${lang === 'kz' ? '&lang=kz' : ''}`; return keep('gazeta', cut(st.name, 24), u.href); };
$('#send').onclick = () => { if (ready()) go('https://wa.me/?text=' + encodeURIComponent(T().wa(cut(st.name, 24), link()))); };
$('#copy').onclick = async () => { if (!ready()) return; const u = link(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.setAttribute('aria-label', T().manual); ta.style.cssText = 'display:block;width:100%;margin-top:8px'; $('#status').append(ta); ta.select(); } };
async function save(b, name, work, type = 'image/jpeg') { b.disabled = true; say(T().making); try { const blob = await new Promise((ok, no) => work().then((c) => c.toBlob((x) => (x ? ok(x) : no(new Error('пустой файл'))), type, 0.94), no)), file = new File([blob], name, { type }); if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [file] }); say(''); b.disabled = false; return; } catch (e) { if (e.name === 'AbortError') { say(''); b.disabled = false; return; } } } const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); say(T().saved); } catch (e) { console.warn('файл:', e.message); say(T().noSave); } b.disabled = false; }
document.querySelectorAll('[data-print]').forEach((b) => { b.onclick = () => { if (ready()) save(b, `gazeta-${b.dataset.print}.jpg`, () => print(b.dataset.print, shown(), text(), photo)); }; });
$('#story').onclick = () => { if (ready()) save($('#story'), 'gazeta.jpg', () => story(shown(), text(), photo)); }; $('#keep').onclick = () => save($('#keep'), 'gazeta.jpg', () => story(shown(), text(), null));
$('#photo').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const im = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(im.width, im.height)), c = el('canvas', { width: Math.max(1, im.width * k | 0), height: Math.max(1, im.height * k | 0) }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close(); photo = c; $('#nophoto').hidden = false; say(T().gotPhoto); draw(); } catch { say(T().badPhoto); } };
$('#nophoto').onclick = () => { photo = null; $('#nophoto').hidden = true; say(''); draw(); $('#photo').focus(); };
$('#order').onclick = async () => { await shop; go(`https://wa.me/${phone}?text=${encodeURIComponent(T().hello)}`); };
$('#try').onclick = () => { if (ready()) closed(); };
function setLang(l) {
  lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().doc; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#name').placeholder = T().sample; $('#scene').setAttribute('aria-label', T().scene); $('#thanks').replaceChildren(thanks(l, 'btn')); fields(); ui(); if (html.dataset.mode === 'make') draw();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (!given) html.dataset.mode = 'make'; setLang(lang); if (given) closed(); else if (query.get('k')) say(T().broken);
