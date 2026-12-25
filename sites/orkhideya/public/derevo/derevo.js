// «Семейное дерево»: вписать имена, посмотреть, отправить ссылкой. Дерево рисуется один раз, поверх него раскрываются цветы.
import { STYLES, GENS, MIN, MAX, LIMIT, names, clean, count, cut, encode, decode } from './codec.js?v=1';
import { LOOK, W, H, layout, bare, bloom, load, sheet } from './tree.js?v=1';
import { thanks } from '../assets/spasibo.js?v=1';
import { keep } from '../assets/moi.js?v=1';
const $ = (q) => document.querySelector(q), html = document.documentElement, el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gift = decode(query.get('k')), base = gift ? 'gift' : 'make';
const store = { get(k) { try { return localStorage.getItem('orkh-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('orkh-' + k, v); } catch { /* закрытое хранилище */ } } };
const ru = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const KZ = { open: 'Гүлдесін', who: 'Шаңырақ ағашы', lead: 'Жақындарыңыздың есімдерін жазыңыз. Ағашта әрқайсысына арналған гүл бірінен соң бірі ашылады.', title: 'Ағаштың атауы', fam: 'Есімдер, үтір арқылы', g0: 'Ата-әжелер', g1: 'Ата-ана', g2: 'Балалар', g3: 'Немерелер', text: 'Ағаш астындағы сөз', from: 'Кімнен', style: 'Безендіру', send: 'WhatsApp арқылы жіберу', try: 'Алушы қалай көреді', mix: 'Басқа гүлдер', copy: 'Сілтемені көшіру', save: 'Сториске арналған сурет', print: 'Басып шығаруға А4 парағы', navName: 'Есімнен гүл шоғы', navNebo: 'Осы күннің аспаны', navContacts: 'Байланыс', others: 'Басқа сыйлықтар', mPaz: 'Сөзі бар пазл', mNebo: 'Осы күннің аспаны', mRos: 'Өсетін гүл', mWrd: 'Гүлге арналған сөздер', town: 'Тараз', foot: 'Есімдер мен сөздер тек сілтеменің өзінде сақталады. Сілтемені кімге жіберсеңіз, сол аша алады.' };
const UI = {
  ru: { ...ru, doc: document.title, styles: { cream: 'Старая бумага', powder: 'Пудровый', emerald: 'Изумрудный', wine: 'Винный' }, count: (n) => (n > MAX ? `Имён: ${n}. На дереве поместятся первые ${MAX}.` : n ? `Имён: ${n} из ${MAX}. Пустые поколения можно пропустить.` : `От ${MIN} до ${MAX} имён. Пустые поколения можно пропустить.`), by: (n) => `От кого: ${n}`, own: 'Посадить своё', back: 'Вернуться к сборке', again: 'Ещё раз', need: 'Дайте дереву название.', few: 'Впишите хотя бы два имени.', copied: 'Ссылка скопирована.', manual: 'Скопируйте ссылку вручную:', making: 'Рисуем лист.', saved: 'Картинка сохранена.', printed: 'Лист сохранён. Печатайте на А4 в полный размер.', fail: 'Картинка не получилась. Попробуйте ещё раз.', broken: 'Эта ссылка повреждена. Попросите прислать её ещё раз или посадите своё дерево.', aria: (t, n) => `${t}: цветущее дерево, имён — ${n}`, wa: (u) => `Для вас цветёт семейное дерево: ${u}`, sTitle: 'Наша семья', sText: 'Одно дерево, и у каждого на нём свой цветок.', s: ['Роза, Серик', 'Айгуль, Данияр', 'Алия, Тимур, Аружан', 'Амир, Сафия'] },
  kz: { ...KZ, doc: 'Шаңырақ ағашы — «Орхидея», Тараз', styles: { cream: 'Ескі қағаз', powder: 'Ақшыл қызғылт', emerald: 'Зүмірет', wine: 'Шарап түсті' }, count: (n) => (n > MAX ? `Есім саны: ${n}. Ағашқа алғашқы ${MAX} есім сыяды.` : n ? `Есім саны: ${n}, ең көбі ${MAX}. Бос қатарды қалдыруға болады.` : `${MIN}–${MAX} есім. Бос қатарды қалдыруға болады.`), by: (n) => `Кімнен: ${n}`, own: 'Өз ағашымды жасау', back: 'Құрастыруға оралу', again: 'Тағы бір рет', need: 'Ағашқа атау беріңіз.', few: 'Кемінде екі есім жазыңыз.', copied: 'Сілтеме көшірілді.', manual: 'Сілтемені қолмен көшіріңіз:', making: 'Парақ салынып жатыр.', saved: 'Сурет сақталды.', printed: 'Парақ сақталды. А4 қағазына толық өлшемде басып шығарыңыз.', fail: 'Сурет шықпады. Қайталап көріңіз.', broken: 'Бұл сілтеме бүлінген. Қайта жіберуін сұраңыз немесе өз ағашыңызды жасаңыз.', aria: (t, n) => `${t}: гүлдеген ағаш, есім саны — ${n}`, wa: (u) => `Сіз үшін шаңырақ ағашы гүлдеп тұр: ${u}`, sTitle: 'Біздің отбасы', sText: 'Ағаш біреу, ал ондағы әр гүл бір жақынымыз.', s: ['Роза, Серік', 'Айгүл, Данияр', 'Әлия, Тимур, Аружан', 'Әмір, Сафия'] },
};
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!Object.hasOwn(UI, lang)) lang = 'ru'; const T = () => UI[lang];
const st = gift || { style: 'cream', shift: 0, title: '', from: '', text: '', gens: GENS.map(() => []) }; let typed = 0;
const shown = () => { const g = clean(st.gens); return { ...st, title: cut(st.title, LIMIT.title) || T().sTitle, text: cut(st.text, LIMIT.text) || (gift ? '' : T().sText), gens: count(g) ? g : T().s.map(names) }; };
const status = (t) => { $('#status').textContent = t; }, cv = $('#c'), g = cv.getContext('2d'), tree = document.createElement('canvas');
let cur = null, done = gift ? 0 : 99, raf = 0, ready3 = false;
/** Перерисовать основу: размер, оформление или имена поменялись. */
function build() {
  const s = shown(), L = LOOK[s.style], r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); $('#scene').style.cssText = `--sky:radial-gradient(120% 90% at 50% 40%,${L.bg.join(',')});--ink:${L.ink};--soft:${L.soft};--veil:${L.bg[1]};color:${L.ink}`; $('meta[name=theme-color]').content = L.bg[1];
  $('#t-name').textContent = $('#b-title').textContent = s.title; $('#last').textContent = s.text; $('#by').textContent = s.from.trim() ? T().by(s.from.trim()) : ''; cv.setAttribute('aria-label', T().aria(s.title, count(s.gens))); $('#names').replaceChildren(...s.gens.flatMap((a, i) => (a.length ? [el('li', { textContent: `${T()['g' + i]}: ${a.join(', ')}` })] : [])));
  if (!r.width || !r.height) return; const lay = layout(s.gens), pad = 10, k = Math.min((r.width - 4) / W, (r.height - pad) / H) * dpr, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr), x = (w - W * k) / 2, y = (h - H * k) / 2; if (cv.width !== w || cv.height !== h) { cv.width = tree.width = w; cv.height = tree.height = h; }
  const q = tree.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(k, 0, 0, k, x, y); cur = { s, lay, k, x, y, buds: bare(q, s.style, lay) }; paint();
}
function paint() { if (!cur) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(tree, 0, 0); if (!ready3) return; g.setTransform(cur.k, 0, 0, cur.k, cur.x, cur.y); bloom(g, cur.s.style, cur.lay, cur.buds, cur.s.shift, done, cur.k); }
function play() {
  cancelAnimationFrame(raf); const all = cur?.lay.nodes.length || 0; if (calm || !cur) { finish(); return; } html.dataset.mode = 'grow'; done = 0; let last = performance.now(), gen = -1;
  const frame = (now) => { done += Math.min(0.1, (now - last) / 1000) / (all > 9 ? 0.75 : 1); last = now; const n = cur.lay.nodes[Math.min(all - 1, Math.floor(done))]; if (n.gen !== gen) { gen = n.gen; $('#gen').textContent = T()['g' + gen]; } paint(); if (done < all + 0.9) raf = requestAnimationFrame(frame); else finish(); }; raf = requestAnimationFrame(frame);
}
function finish() { done = 99; html.dataset.mode = 'open'; paint(); $('#end-acts').firstElementChild?.focus({ preventScroll: true }); }
function mode(m) { cancelAnimationFrame(raf); html.dataset.mode = m; $('#others').hidden = m !== 'make'; done = m === 'closed' ? 0 : 99; build(); scrollTo(0, 0); }
$('#open').onclick = play; let wait = 0; new ResizeObserver(() => { cancelAnimationFrame(wait); wait = requestAnimationFrame(build); }).observe($('.wood'));

const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, text: shown().text })}${lang === 'kz' ? '&lang=kz' : ''}`; return keep('derevo', st.title.trim(), u.href); };
const ready = () => { if (!st.title.trim()) { status(T().need); $('#title').focus(); return false; } if (count(clean(st.gens)) < MIN) { status(T().few); $('#g0').focus(); return false; } status(''); return true; };
async function save(b, a4) {
  b.disabled = true; status(T().making); try {
    const s = shown(), c = await sheet(...(a4 ? [2480, 3508] : [1080, 1920]), { ...s, from: s.from.trim() ? T().by(s.from.trim()) : '' }, { paper: a4 }), blob = await new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('пустой файл'))), 'image/jpeg', a4 ? 0.95 : 0.92)), f = new File([blob], a4 ? 'semeinoe-derevo-a4.jpg' : 'semeinoe-derevo.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ files: [f] }); status(''); return; } catch (e) { if (e.name === 'AbortError') { status(''); return; } }
    const u = URL.createObjectURL(blob), a = el('a', { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); status(a4 ? T().printed : T().saved);
  } catch (e) { console.warn('картинка:', e); status(T().fail); if (html.dataset.mode !== 'make') b.textContent = T().fail; } finally { b.disabled = false; }
}
$('#send').onclick = () => { if (ready()) go('https://wa.me/?text=' + encodeURIComponent(T().wa(link()))); };
$('#copy').onclick = async () => { if (!ready()) return; const u = link(); try { await navigator.clipboard.writeText(u); status(T().copied); } catch { status(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true, ariaLabel: T().manual }); ta.style.cssText = 'display:block;width:100%;margin-top:8px'; $('#status').append(ta); ta.select(); } };
$('#save').onclick = (e) => { if (ready()) save(e.currentTarget, false); }; $('#print').onclick = (e) => { if (ready()) save(e.currentTarget, true); }; $('#mix').onclick = () => { st.shift = (st.shift + 1) & 15; build(); };
$('#try').onclick = () => { mode('closed'); $('#open').focus({ preventScroll: true }); };
const edit = () => { status(''); clearTimeout(typed); typed = setTimeout(build, 120); };
for (const k of ['title', 'text', 'from']) { $('#' + k).value = st[k]; $('#' + k).oninput = (e) => { st[k] = e.target.value; edit(); }; }
const tally = () => { $('#count').textContent = T().count(count(st.gens)); };
GENS.forEach((_, i) => { const f = $('#g' + i); f.value = st.gens[i].join(', '); f.oninput = () => { st.gens[i] = names(f.value); tally(); edit(); }; });
function chips() { $('#style').replaceChildren(...STYLES.map((k) => { const i = el('i'); i.style.setProperty('--c', LOOK[k].bg[1]); return el('button', { type: 'button', ariaPressed: String(st.style === k), onclick() { st.style = k; chips(); build(); $('#style').children[STYLES.indexOf(k)].focus(); } }, i, T().styles[k]); })); }
function setLang(l) {
  lang = l; html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().doc; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T()[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $('#title').placeholder = T().sTitle; $('#text').placeholder = T().sText; GENS.forEach((_, i) => { $('#g' + i).placeholder = T().s[i]; }); chips(); tally(); const b = (t, f, c = 'btn ghost') => el('button', { type: 'button', textContent: t, onclick: f, className: c });
  $('#end-acts').replaceChildren(...(base === 'gift' ? [thanks(l, 'btn')] : [b(T().back, () => { mode('make'); $('#try').focus(); }, 'btn')]), b(T().save, (e) => save(e.currentTarget, false)), b(T().again, play, 'link'), ...(base === 'gift' ? [b(T().own, () => { location.href = './' + (l === 'kz' ? '?lang=kz' : ''); }, 'link')] : [])); build();
}
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { store.set('lang', b.dataset.lang); setLang(b.dataset.lang); }; });
html.dataset.mode = gift ? 'closed' : 'make'; $('#others').hidden = !!gift; setLang(lang); if (query.has('k') && !gift) status(T().broken);
Promise.all([load(), document.fonts.load('38px Yeseva', 'Аәя')]).catch((e) => console.warn('цветы:', e)).then(() => { ready3 = true; build(); html.classList.add('ready'); }); if (query.has('dev')) window.__tree = { sheet };
