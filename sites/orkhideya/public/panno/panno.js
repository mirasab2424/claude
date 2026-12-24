// «Панно с именем»: составить, отправить ссылкой, открыть, скачать картинкой.
import { encode, decode, STYLES, FONTS, LIMIT } from './codec.js?v=1';
import { clean } from './layout.js?v=1';

const UI = {
  ru: { title: document.title, sample: 'Орхидея', st: { paper: 'Бумага', lush: 'Краски' }, th: { night: 'Ночь', emerald: 'Изумруд', powder: 'Пудра', poppy: 'Маки', berry: 'Ягоды', sunny: 'Солнце' }, fn: { italic: 'Изящный', script: 'Рукописный', serif: 'Строгий' }, styles: 'Стиль', themes: 'Цвета', fonts: 'Шрифт',
    cover: (n) => (n ? `Вам цветочное панно. От кого: ${n}` : 'Вам цветочное панно'), by: (n) => `От кого: ${n}`, wa: (n, u) => `${n}, это панно с вашим именем. Откройте: ${u}`, copied: 'Ссылка скопирована. Вставьте её в любое сообщение.', manual: 'Скопируйте ссылку отсюда:', need: 'Сначала напишите имя.', letters: 'Таких букв у нас нет. Попробуйте кириллицу или латиницу.',
    drawing: 'Готовим картинку, это займёт несколько секунд.', saved: 'Картинка скачана.', fail: 'Картинка не получилась. Попробуйте ещё раз.', back: 'Вернуться к панно', own: 'Собрать панно в ответ', again: 'Ещё раз', shop: 'Живые цветы', fold: 'Скрыть панель', unfold: 'Показать панель', close: 'Закрыть', broken: 'Ссылка повреждена, панно не открылось. Можно собрать своё.', brand: 'Цветочный магазин, Тараз' },
  kz: { title: 'Есіммен панно — «Орхидея», Тараз', sample: 'Орхидея', st: { paper: 'Қағаз', lush: 'Бояу' }, th: { night: 'Түн', emerald: 'Зүмірет', powder: 'Опа', poppy: 'Көкнәр', berry: 'Жидек', sunny: 'Күн' }, fn: { italic: 'Нәзік', script: 'Қолжазба', serif: 'Қатаң' }, styles: 'Стиль', themes: 'Түстер', fonts: 'Қаріп',
    cover: (n) => (n ? `Сізге гүлді панно. Кімнен: ${n}` : 'Сізге гүлді панно'), by: (n) => `Кімнен: ${n}`, wa: (n, u) => `${n}, бұл сіздің есіміңіз жазылған панно. Ашыңыз: ${u}`, copied: 'Сілтеме көшірілді. Оны кез келген хабарламаға қойыңыз.', manual: 'Сілтемені осы жерден көшіріңіз:', need: 'Алдымен есім жазыңыз.', letters: 'Бізде мұндай әріптер жоқ. Кириллица не латын әріптерін қолданып көріңіз.',
    drawing: 'Сурет дайындалып жатыр, бірнеше секунд күтіңіз.', saved: 'Сурет жүктелді.', fail: 'Сурет шықпады. Қайтадан көріңіз.', back: 'Панноға оралу', own: 'Жауап панно жинау', again: 'Қайтадан', shop: 'Тірі гүлдер', fold: 'Тақтаны жасыру', unfold: 'Тақтаны көрсету', close: 'Жабу', broken: 'Сілтеме бүлінген, панно ашылмады. Өзіңіздікін жинай аласыз.', brand: 'Гүл дүкені, Тараз' },
};
const KZ = { title: 'Есіммен панно', shuffle: 'Басқаша жинау', next: 'Жіберу', open: 'Панноны ашу', nogl: 'Бұл браузер 3D көрсетпейді, сондықтан панно көрінбейді. Оны бәрібір жіберуге болады.', sendT: 'Панноны жіберу', sendS: 'Алушы «Ашу» түймесін басады, сонда гүлдер оның көз алдында есімді айнала жиналады.', text: 'Бірнеше сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', preview: 'Қалай ашылатынын көру', copy: 'Сілтемені көшіру', story: 'Сториске сурет', card: 'Ашықхат сурет', fine: 'Есім мен сөздер тек сілтеменің өзінде сақталады. Сілтемесі бар кез келген адам оларды оқи алады.' };
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const DOTS = { night: ['#28303d', '#dca356'], emerald: ['#11382f', '#e9b85c'], powder: ['#e6c6bd', '#8c2348'], poppy: ['#e8121c', '#1f43e0'], berry: ['#f0308e', '#5212c4'], sunny: ['#ffa63c', '#1f43e0'] }, BG = { night: '#1b212b', emerald: '#0c2a23', powder: '#d9b6ac', poppy: '#000', berry: '#050006', sunny: '#00050a' };
const SHOP = 'https://orkhideya.loveslife.biz/';

const $ = (s) => document.querySelector(s), html = document.documentElement;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), given = query.get('k') ? decode(query.get('k')) : null;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru';
const T = () => UI[lang], style0 = Object.hasOwn(STYLES, query.get('style') || '') ? query.get('style') : 'paper';
const st = { name: [...(query.get('n') || '')].slice(0, LIMIT.name).join(''), from: store.get('panno-from') || '', text: '', style: style0, theme: STYLES[style0][0], font: 'italic', seed: 1, ...given };
const picked = { [st.style]: st.theme }; let view = null, fonts = null, base = given ? 'letter' : 'make';
const has = () => !!st.name.trim() && (!fonts || !!clean(fonts[st.font], st.name)), shown = () => (has() ? st.name.trim() : T().sample), say = (t, box = '#status') => { $(box).textContent = t; };

/* ---------- панель ---------- */
function press(box, list, on, label, pick, cls) {
  const keep = $(box).contains(document.activeElement); $(box).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => pick(k) }); const x = label(k); if (typeof x === 'string') b.textContent = x; else { b.append(x[0]); b.title = x[1]; b.setAttribute('aria-label', x[1]); } if (cls) b.className = cls(k); b.setAttribute('aria-pressed', String(k === on)); return b; }));
  if (keep) $(`${box} [aria-pressed=true]`)?.focus();
}
function panel() {
  press('#styles', Object.keys(STYLES), st.style, (k) => T().st[k], (k) => { if (k === st.style) return; picked[st.style] = st.theme; st.style = k; st.theme = picked[k] || STYLES[k][0]; update(true); });
  press('#themes', STYLES[st.style], st.theme, (k) => { const i = el('i'); i.style.setProperty('--c', DOTS[k][0]); i.style.setProperty('--d', DOTS[k][1]); return [i, T().th[k]]; }, (k) => { st.theme = k; update(); });
  press('#fonts', FONTS, st.font, (k) => { const f = document.createDocumentFragment(); f.append(el('span', { textContent: T().fn[k] }), el('b', { textContent: 'Аа' })); return [f, T().fn[k]]; }, (k) => { st.font = k; update(); }, (k) => 'f-' + k);
  for (const [k, t] of [['#styles', T().styles], ['#themes', T().themes], ['#fonts', T().fonts]]) $(k).setAttribute('aria-label', t);
}
let typing = 0;
function paint(play) { if (!view) return; view.set({ ...st, name: shown() }); if (play) view.play(); }
function update(play) { html.style.setProperty('--bg', BG[st.theme]); html.classList.toggle('pale', st.theme === 'powder'); $('#plain').textContent = shown(); panel(); clearTimeout(typing); paint(play); }
$('#name').value = st.name; $('#from').value = st.from; $('#text').value = st.text;
$('#name').addEventListener('input', (e) => { st.name = e.target.value; say(st.name.trim() && !has() ? T().letters : ''); $('#plain').textContent = shown(); clearTimeout(typing); typing = setTimeout(paint, 160); });
$('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#from').addEventListener('input', (e) => { st.from = e.target.value; store.set('panno-from', st.from); });
$('#text').addEventListener('input', (e) => { st.text = e.target.value; });
$('#shuffle').onclick = () => { st.seed = st.seed % 255 + 1; update(true); };
function fold(on) { $('#tools').classList.toggle('folded', on); const b = $('#fold'); b.setAttribute('aria-expanded', String(!on)); b.title = on ? T().unfold : T().fold; b.setAttribute('aria-label', b.title); $('#frame').style.marginBottom = on ? `${40 - $('#tools').offsetHeight}px` : ''; fit(); }
$('#fold').onclick = () => fold(!$('#tools').classList.contains('folded'));
function fit() { view?.setFrame($('#frame').getBoundingClientRect()); }

/* ---------- поворот пальцем или мышью ---------- */
const canvas = $('#c'); let grab = null;
canvas.addEventListener('pointerdown', (e) => { if (document.activeElement !== document.body) document.activeElement?.blur?.(); if (!view) return; grab = { x: e.clientX, y: e.clientY, a: view.angle }; try { canvas.setPointerCapture(e.pointerId); } catch { /* указатель уже отпущен */ } });
canvas.addEventListener('pointermove', (e) => {
  if (!view) return; const s = Math.min(innerWidth, 900) * 0.5;
  if (grab) view.turn(grab.a[0] - (e.clientX - grab.x) / s, grab.a[1] + (e.clientY - grab.y) / s); else if (e.pointerType === 'mouse') view.turn(-(e.clientX / innerWidth - 0.5) * 1.3, (e.clientY / innerHeight - 0.45) * 1.2);
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
canvas.addEventListener('pointerleave', () => { if (!grab) view?.turn(0, 0); });

/* ---------- отправка ---------- */
const dlg = $('#dlg'), link = () => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: st.name.trim() })}${lang === 'kz' ? '&lang=kz' : ''}`; return u.href; };
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
$('#next').onclick = () => { if (!has()) { say(st.name.trim() ? T().letters : T().need); $('#name').focus(); return; } say(''); say('', '#dlg-status'); dlg.showModal(); };
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
$('#send').onclick = () => go('https://wa.me/?text=' + encodeURIComponent(T().wa(st.name.trim(), link())));
$('#copy').onclick = async () => { const u = link(); try { await navigator.clipboard.writeText(u); say(T().copied, '#dlg-status'); } catch { say(T().manual, '#dlg-status'); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#dlg-status').append(ta); ta.select(); } };
/** Картинка: панно, слова и логотип магазина. */
async function picture(W, H, area, f) {
  const c = await view.snapshot(W, H, area, f), g = c.getContext('2d'), pale = st.theme === 'powder', words = st.text.trim(); g.fillStyle = pale ? '#4a1428' : '#fff'; g.textAlign = 'center';
  if (H > W && words) {
    await document.fonts.load('46px Yeseva', words); let size = 54, lines; do { g.font = `${size}px Yeseva`; lines = ['']; for (const w of words.split(/\s+/)) { const t = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > W * 0.84 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; } size -= 4; } while (lines.length > 3 && size > 30);
    lines.slice(0, 4).forEach((t, i) => g.fillText(t, W / 2, area.y + area.h + 74 + i * (size + 4) * 1.25));
  }
  const im = new Image(); im.src = pale ? '../img/logo.svg?v=3' : '../img/logo-white.svg?v=3'; await im.decode().catch(() => {}); if (im.naturalWidth) { const w = H > W ? 230 : 170; g.drawImage(im, W > H ? W - w - 34 : (W - w) / 2, H - w * 0.5125 - (H > W ? 70 : 26), w, w * 0.5125); }
  return c;
}
let busy = false;
async function save(name, ...size) {
  if (busy || !view) return; busy = true; $('#story').disabled = $('#card').disabled = true; say(T().drawing, '#dlg-status'); await new Promise((ok) => setTimeout(ok, 60));
  try {
    const c = await picture(...size), b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)); if (!b) throw new Error('blob'); const f = new File([b], name, { type: 'image/jpeg' }); let sent = false;
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); sent = true; } catch (e) { sent = e.name === 'AbortError'; } }
    if (!sent) { const a = el('a', { href: URL.createObjectURL(b), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } say(sent ? '' : T().saved, '#dlg-status');
  } catch (e) { console.warn(e); say(T().fail, '#dlg-status'); }
  busy = false; $('#story').disabled = $('#card').disabled = false;
}
$('#story').onclick = () => save('panno-story.jpg', 1080, 1920, { x: 30, y: 110, w: 1020, h: 1400 }, 'tall');
$('#card').onclick = () => save('panno.jpg', 1800, 1300, { x: 30, y: 30, w: 1740, h: 1160 }, 'wide');

/* ---------- получатель ---------- */
function mode(m) { html.dataset.mode = m; $('#cover').hidden = m !== 'closed'; $('#after').hidden = m !== 'read'; requestAnimationFrame(fit); }
function fill() {
  $('#cover-from').textContent = T().cover(st.from.trim()); $('#after-text').textContent = st.text.trim(); $('#after-from').textContent = st.from.trim() ? T().by(st.from.trim()) : '';
  const b = (textContent, onclick, ghost) => el('button', { type: 'button', className: ghost ? 'btn ghost' : 'btn', textContent, onclick }), again = b(T().again, () => view?.play(), true);
  $('#after-acts').replaceChildren(...(base === 'letter' ? [b(T().own, reply), again, b(T().shop, () => go(SHOP), true)] : [b(T().back, back), again]));
}
function closed() { dlg.close(); fill(); view?.hide(); mode('closed'); $('#open').focus({ preventScroll: true }); }
$('#open').onclick = async () => { mode('read'); $('#after').style.visibility = 'hidden'; fit(); await view?.play(); if (html.dataset.mode !== 'read') return; const a = $('#after'); a.hidden = true; a.style.visibility = ''; void a.offsetWidth; a.hidden = false; a.focus({ preventScroll: true }); };
$('#preview').onclick = closed;
function back() { $('#after').style.visibility = ''; view?.still(); mode('make'); $('#next').focus(); }
function reply() { const to = [...st.from.trim()].slice(0, LIMIT.name).join(''); Object.assign(st, { name: to, text: '', from: store.get('panno-from') || '', seed: st.seed % 255 + 1 }); $('#name').value = st.name; $('#text').value = ''; $('#from').value = st.from; base = 'make'; history.replaceState(null, '', './'); mode('make'); update(); view?.still(); $('#name').focus(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });

/* ---------- язык и запуск ---------- */
function setLang(l) {
  lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#name').placeholder = T().sample; $('#dlg-x').title = T().close; $('#dlg-x').setAttribute('aria-label', T().close);
  say(''); fold($('#tools').classList.contains('folded')); panel(); fill();
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(lang); if (!given && query.get('k')) say(T().broken); mode(given ? 'closed' : 'make'); update();
try {
  const [{ createScene }, data] = await Promise.all([import('./scene.js?v=1'), fetch('fonts.json?v=1').then((r) => r.json())]);
  fonts = data; view = await createScene(canvas, fonts, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches }); window.panno = view;
  if (html.dataset.mode === 'closed') view.hide(); fit(); view.set({ ...st, name: shown() }); if (html.dataset.mode === 'make') view.play(); new ResizeObserver(fit).observe($('#frame')); html.classList.add('live3d');
} catch (e) { console.warn('3D недоступно:', e); view = null; $('#nogl').hidden = $('#plain').hidden = false; $('#story').hidden = $('#card').hidden = true; html.classList.add('no3d'); }
