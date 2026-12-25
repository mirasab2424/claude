// «Мелодия имени»: буквы → ноты → цветы. Собрать, послушать, отправить ссылкой.
import { STYLES, VOICES, TEMPOS, LIMIT, nameOf, notesOf, cut, encode, decode } from './codec.js?v=1';
import { LOOK, COLS, ROWS, layout, marks, picture } from './sheet.js?v=1';
import { SCALE, tune, hit, room } from './music.js?v=1';
import { thanks } from '../assets/spasibo.js?v=1';
import { keep } from '../assets/moi.js?v=1';
const $ = (q) => document.querySelector(q), html = document.documentElement, el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gift = decode(query.get('k')), base = gift ? 'gift' : 'make';
const store = { get(k) { try { return localStorage.getItem('orkh-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('orkh-' + k, v); } catch { /* закрытое хранилище */ } } };
const ru = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const KZ = { who: 'Есім әуені', lead: 'Әр әріп нотаға, әр нота гүлге айналады. Алушы өз есімін тыңдайды және гүлдерді басып, өзі де ойнай алады.', name: 'Есім', tip: 'Бір есімнің әуені әрқашан бірдей. Дауысты дыбыстар ұзағырақ естіледі, сондықтан олардың гүлдері ірірек.', voice: 'Аспап', tempo: 'Қарқын', style: 'Парақ түсі', text: 'Әуеннен кейінгі сөз', from: 'Кімнен', send: 'WhatsApp арқылы жіберу', try: 'Алушы қалай көреді', copy: 'Сілтемені көшіру', save: 'Сториске сурет', a4: 'А4 нота парағы', navName: 'Есімнен гүл шоғы', navNebo: 'Осы күннің аспаны', navContacts: 'Байланыс', others: 'Басқа сыйлықтар', mBox: 'Музыкалық қобдиша', mNebo: 'Осы күннің аспаны', mRos: 'Өсетін гүл', mWrd: 'Гүлге арналған сөздер', town: 'Тараз', foot: 'Есім мен сөздер тек сілтеменің өзінде сақталады. Сілтемені кімге жіберсеңіз, сол аша алады.' };
const UI = {
  ru: { ...ru, title: document.title, styles: { cream: 'Кремовый', wine: 'Винный', sky: 'Небесный', sage: 'Изумрудный' }, voices: { piano: 'Фортепиано', harp: 'Арфа', box: 'Музыкальная шкатулка' }, tempos: { slow: 'Медленно', calm: 'Спокойно', light: 'Легко' }, listen: 'Слушать', again: 'Ещё раз', sub: 'Так звучит это имя', hello: 'Так звучит ваше имя', play: 'Нажимайте на цветы, чтобы сыграть самим.', note: (c) => `Нота буквы ${c}`, by: (n) => `От кого: ${n}`, own: 'Сделать свою', back: 'Вернуться к сборке', need: 'Напишите имя буквами.', bad: 'Эта ссылка повреждена. Попросите прислать её ещё раз или соберите свою мелодию.', copied: 'Ссылка скопирована.', manual: 'Скопируйте ссылку вручную:', saved: 'Картинка сохранена.', fail: 'Картинка не получилась. Попробуйте ещё раз.', mute: 'Звук на этом устройстве недоступен, но цветы раскроются.', wa: (n, u) => `${n}, послушайте, как звучит ваше имя: ${u}`, sName: 'Аружан', sText: 'Имя, которое хочется повторять.' },
  kz: { ...KZ, title: 'Есім әуені — «Орхидея», Тараз', styles: { cream: 'Кілегей түсті', wine: 'Шарап түсті', sky: 'Көгілдір', sage: 'Зүмірет' }, voices: { piano: 'Фортепиано', harp: 'Арфа', box: 'Музыкалық қобдиша' }, tempos: { slow: 'Баяу', calm: 'Байсалды', light: 'Жеңіл' }, listen: 'Тыңдау', again: 'Тағы бір рет', sub: 'Бұл есім осылай естіледі', hello: 'Сіздің есіміңіз осылай естіледі', play: 'Өзіңіз ойнау үшін гүлдерді басыңыз.', note: (c) => `${c} әрпінің нотасы`, by: (n) => `Кімнен: ${n}`, own: 'Өзімдікін жасау', back: 'Жинауға оралу', need: 'Есімді әріппен жазыңыз.', bad: 'Бұл сілтеме бүлінген. Қайта жіберуін сұраңыз немесе өз әуеніңізді жинаңыз.', copied: 'Сілтеме көшірілді.', manual: 'Сілтемені қолмен көшіріңіз:', saved: 'Сурет сақталды.', fail: 'Сурет шықпады. Қайталап көріңіз.', mute: 'Бұл құрылғыда дыбыс жоқ, бірақ гүлдер ашылады.', wa: (n, u) => `${n}, есіміңіз қалай естілетінін тыңдаңыз: ${u}`, sName: 'Аружан', sText: 'Қайталай бергің келетін есім.' },
};
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!Object.hasOwn(UI, lang)) lang = 'ru'; const T = () => UI[lang];
const st = gift || { style: 'cream', voice: 'piano', tempo: 'calm', name: nameOf(query.get('n')), from: '', text: '' };
const name = () => { const n = nameOf(st.name); return notesOf(n).some(Boolean) ? n : ''; }, shown = () => ({ ...st, name: name() || T().sName, text: cut(st.text, LIMIT.text) || (gift ? '' : T().sText), from: cut(st.from, LIMIT.from) });
const status = (t, both) => { $('#status').textContent = t; $('#g-status').textContent = both || html.dataset.mode !== 'make' ? t : ''; }, staff = $('#staff');

function draw() {
  const s = shown(), L = LOOK[s.style], w = staff.clientWidth, h = staff.clientHeight; $('#scene').style.cssText = `--sky:radial-gradient(120% 90% at 50% 42%,${L.bg.join(',')});--ink:${L.ink};--soft:${L.soft};--veil:${L.bg[1]}`; $('meta[name=theme-color]').content = L.bg[1];
  $('#m-name').textContent = s.name; $('#m-sub').textContent = html.classList.contains('done') ? T().play : html.dataset.mode === 'make' ? T().sub : T().hello; $('#words').textContent = s.text; $('#by').textContent = s.from ? T().by(s.from) : ''; $('#listen').textContent = html.classList.contains('done') ? T().again : T().listen; if (w < 40 || h < 40) return;
  const g = layout(s.name, w, h, 30), on = new Set([...staff.querySelectorAll('.note1.on')].map((b) => +b.dataset.i)), had = document.activeElement?.dataset?.i, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('fill', 'none'); svg.innerHTML = marks(g, L);
  staff.replaceChildren(svg, ...g.notes.map((n) => { const q = L.heads[n.step], bw = Math.max(n.size, g.s * 3.4), top = n.y - n.size * 0.62, b = el('button', { type: 'button', className: 'note1', ariaLabel: T().note(n.ch), onpointerdown: (e) => { e.preventDefault(); tap(n.i); }, onclick: (e) => { if (!e.detail) tap(n.i); } }, el('i'), el('span', { textContent: n.ch })); b.dataset.i = n.i; b.dataset.m = SCALE[n.step]; b.classList.toggle('on', calm || html.dataset.mode === 'make' || on.has(n.i));
    b.style.cssText = `left:${n.x - bw / 2}px;top:${top}px;--w:${bw}px;--h:${n.label + g.s * 0.45 - top}px;--z:${n.size}px;--y:${n.y - top}px;--f:${g.s * 1.7}px`; b.firstChild.style.backgroundPosition = `${(q % COLS) / (COLS - 1) * 100}% ${Math.floor(q / COLS) / (ROWS - 1) * 100}%`; return b; })); if (had) staff.querySelector(`[data-i="${had}"]`)?.focus({ preventScroll: true });
}
const flash = (i) => { const b = staff.querySelector(`[data-i="${i}"].note1`); if (!b) return; b.classList.add('on', 'hit'); setTimeout(() => b.classList.remove('hit'), 190); };

/* звук: один контекст, каждая игра на своём выходе, чтобы её можно было мягко оборвать */
let ctx = null, now = null, hand = null;
function audio() { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx; } catch (e) { console.warn('звук:', e); return null; } }
function tap(i) { const b = staff.querySelector(`[data-i="${i}"].note1`), c = audio(); if (!b) return; if (c) { hand ??= room(c); hit(c, hand.inp, shown().voice, +b.dataset.m, c.currentTime + 0.01, 0.9, 0.6); } flash(i); }
function stop() { if (!now) return; cancelAnimationFrame(now.raf); clearTimeout(now.tm); const o = now.out; now = null; html.classList.remove('playing'); if (o && ctx) { o.out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => o.out.disconnect(), 400); } }
async function play() {
  stop(); const s = shown(), t = tune(s.name, s.tempo), c = audio(), me = (now = { out: null }); status(''); html.classList.add('playing'); html.classList.remove('done'); if (html.dataset.mode !== 'make' && !calm) staff.querySelectorAll('.note1').forEach((b) => b.classList.remove('on')); requestAnimationFrame(draw);
  if (c) await Promise.race([c.resume().catch(() => {}), new Promise((ok) => setTimeout(ok, 500))]); if (now !== me) return; const loud = c?.state === 'running'; if (loud) { me.out = room(c); for (const n of t.notes) hit(c, me.out.inp, s.voice, n.m, c.currentTime + 0.15 + n.t, n.v, n.d); } else status(T().mute);
  const zero = loud ? c.currentTime + 0.15 : performance.now() / 1000 + 0.15, time = () => (loud ? c.currentTime : performance.now() / 1000) - zero, list = t.notes.filter((n) => n.i !== undefined); let k = 0;
  const end = () => { if (now !== me) return; cancelAnimationFrame(me.raf); clearTimeout(me.tm); if (me.out) setTimeout(() => me.out.out.disconnect(), 6000); now = null; staff.querySelectorAll('.note1').forEach((b) => b.classList.add('on')); html.classList.remove('playing'); html.classList.add('done'); draw(); $('#listen').focus({ preventScroll: true }); };
  const step = () => { if (now !== me) return; const q = time(); while (k < list.length && list[k].t <= q) flash(list[k++].i); if (q >= t.end) return end(); me.raf = requestAnimationFrame(step); }; me.raf = requestAnimationFrame(step); me.tm = setTimeout(end, (t.end + 4) * 1000);
}
$('#listen').onclick = play; document.addEventListener('visibilitychange', () => { if (document.hidden && now) { stop(); draw(); } }); new ResizeObserver(draw).observe(staff);

function mode(m) { stop(); html.classList.remove('done'); html.dataset.mode = m; $('#others').hidden = m !== 'make'; staff.replaceChildren(); draw(); }
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
const link = () => { const u = new URL('./', location.href); u.search = `?k=${encode(shown())}${lang === 'kz' ? '&lang=kz' : ''}`; return keep('melodiya', name(), u.href); };
const ready = () => { if (name()) { status(''); return true; } status(T().need); $('#name').focus(); return false; };
async function save(b, a4) {
  b.disabled = true; try {
    const s = shown(), c = await picture(s.style, a4 ? 2480 : 1080, a4 ? 3508 : 1920, { name: s.name, sub: T().who, text: s.text, from: s.from ? T().by(s.from) : '' }), blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92)), f = new File([blob], a4 ? 'melodiya-a4.jpg' : 'melodiya.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    const u = URL.createObjectURL(blob), a = el('a', { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9e3); status(T().saved);
  } catch (e) { console.warn('картинка:', e); status(T().fail); } finally { b.disabled = false; }
}
$('#send').onclick = () => { if (ready()) go('https://wa.me/?text=' + encodeURIComponent(T().wa(name(), link()))); };
$('#copy').onclick = async () => { if (!ready()) return; const u = link(); try { await navigator.clipboard.writeText(u); status(T().copied); } catch { status(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true, ariaLabel: T().copy }); ta.style.cssText = 'display:block;width:100%;margin-top:8px'; $('#status').append(ta); ta.select(); } };
$('#save').onclick = (e) => { if (ready()) save(e.currentTarget); }; $('#a4').onclick = (e) => { if (ready()) save(e.currentTarget, true); }; $('#try').onclick = () => { mode('open'); $('#listen').focus({ preventScroll: true }); };

const edit = () => { stop(); status(''); html.classList.remove('done'); draw(); };
for (const k of ['name', 'text', 'from']) { $('#' + k).value = st[k]; $('#' + k).oninput = (e) => { st[k] = e.target.value; edit(); }; }
function chips() {
  for (const [k, list, names] of [['voice', VOICES, 'voices'], ['tempo', TEMPOS, 'tempos'], ['style', STYLES, 'styles']]) $('#' + k).replaceChildren(...list.map((v) => { const b = el('button', { type: 'button', ariaPressed: String(st[k] === v), onclick() { st[k] = v; chips(); edit(); $('#' + k).children[list.indexOf(v)].focus(); if (k !== 'style') play(); } }); if (k === 'style') { const i = el('i'); i.style.setProperty('--c', LOOK[v].bg[1]); b.append(i); } b.append(T()[names][v]); return b; }));
}
function setLang(l) {
  lang = l; html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T()[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); $('#scene').setAttribute('aria-label', T().who);
  $('#name').placeholder = T().sName; $('#text').placeholder = T().sText; chips(); const b = (id, t, f, c = 'link') => el('button', { type: 'button', id, textContent: t, onclick: f, className: c });
  $('#end-acts').replaceChildren(...(base === 'gift' ? [thanks(l, 'btn ghost')] : [b('g-back', T().back, () => { mode('make'); $('#try').focus(); }, 'btn ghost')]), b('g-save', T().save, (e) => save(e.currentTarget)), ...(base === 'gift' ? [b('g-own', T().own, () => { location.href = './' + (l === 'kz' ? '?lang=kz' : ''); })] : [])); draw();
}
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { store.set('lang', b.dataset.lang); setLang(b.dataset.lang); if (!gift && query.has('lang')) { query.set('lang', lang); history.replaceState(null, '', '?' + query); } }; });
mode(gift ? 'open' : 'make'); setLang(lang); if (query.has('k') && !gift) status(T().bad, true); document.fonts.ready.then(draw); html.classList.add('ready');
