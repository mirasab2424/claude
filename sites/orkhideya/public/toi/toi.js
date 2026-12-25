// «Приглашение на той»: конверт с печатью, внутри приглашение с календарём, картой и ответом гостя. Всё содержание едет в ссылке.
import { STYLES, EVENTS, TUNES, LISTS, LIMIT, READY, MIN, MAX, encode, decode, digits, mapUrl } from './codec.js?v=1';
import { EVENT, KIND, SAMPLE, TEXT, UI, KZ } from './texts.js?v=5';
import { COLORS, HORN, lines, draw, film, place } from './card.js?v=3';
import { box } from '../shar/music.js?v=5';
import { fold } from '../assets/daty.js?v=1';
import * as video from '../assets/video.js?v=1';
import { keep } from '../assets/moi.js?v=1';

const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const $ = (s) => document.querySelector(s), html = document.documentElement, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, two = (n) => String(n).padStart(2, '0'), nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const query = new URLSearchParams(location.search), code = query.get('k') || '', given = code ? decode(code) : null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = query.get('lang') || store.get('lang') || 'ru'; if (!UI[lang]) lang = 'ru'; const T = () => UI[lang];
/* по умолчанию — суббота через два месяца, 18:00 */
const soon = () => { const d = new Date(); d.setDate(d.getDate() + 60); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7)); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 18) / 6e4; };
const fresh = () => ({ style: 'powder', event: 'wedding', tune: 'canon', local: soon(), name: '', text: READY, place: '', map: '', plan: '', note: '', phone: '', hosts: '' });
let draft = null; try { draft = JSON.parse(store.get('toi-draft') || 'null'); } catch { /* испорченный черновик */ }
const st = { ...fresh(), ...(given || {}) }; let guest = [...(query.get('g') || '')].slice(0, LIMIT.guest).join('').trim(), base = given ? 'letter' : 'make';
if (!given) { if (draft && typeof draft === 'object') for (const k of Object.keys(st)) if (typeof draft[k] === typeof st[k]) st[k] = draft[k]; for (const [k, l] of LISTS) { if (l.includes(query.get(k))) st[k] = query.get(k); if (!l.includes(st[k])) st[k] = l[0]; } if (query.get('n')) st.name = [...query.get('n')].slice(0, LIMIT.name).join(''); if (!(st.local >= MIN && st.local <= MAX)) st.local = soon(); }
let phone = ''; const shop = fetch('../data/shop.json').then((r) => r.json()).then((s) => { phone = String(s.contacts.whatsapp || '').replace(/\D/g, ''); }).catch(() => {});

/* ---------- слова и даты ---------- */
const shown = () => st.name.trim() || SAMPLE[lang][st.event], words = () => (st.text === READY ? TEXT[lang][st.event] : st.text).trim(), at = () => new Date(st.local * 6e4), hour = () => `${two(at().getUTCHours())}:${two(at().getUTCMinutes())}`;
const day = () => { const d = at(); return T().date(d.getUTCDate(), T().months.split(' ')[d.getUTCMonth()], d.getUTCFullYear()); }, weekday = () => T().days.split(' ')[at().getUTCDay()];
/** Казахстан с 1 марта 2024 года живёт по UTC+5: до начала считаем по этому времени, где бы ни был гость. */
const left = () => (st.local - 300) * 6e4 - Date.now(), plural = (n, f) => f[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 1 : 2];
const mapLink = () => mapUrl(st.map) || (st.place.trim() ? `https://2gis.kz/search/${encodeURIComponent(st.place.trim())}` : '');

/* ---------- звук ---------- */
const music = box(), soundBtn = $('#sound'); let sound = store.get('imya-sound') !== '0'; music.on = sound; const play = () => { if (sound && st.tune !== 'none') music.play(st.tune); };
soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
const soundUi = () => { soundBtn.hidden = st.tune === 'none' || html.dataset.mode === 'make'; soundBtn.setAttribute('aria-pressed', String(sound)); soundBtn.title = sound ? T().soundOn : T().soundOff; soundBtn.setAttribute('aria-label', soundBtn.title); };
soundBtn.onclick = () => { sound = !sound; store.set('imya-sound', sound ? '1' : '0'); music.on = sound; if (!sound) music.stop(); else if (html.dataset.mode === 'open') play(); soundUi(); }; document.addEventListener('visibilitychange', () => music.hush(document.hidden));

/* ---------- приглашение ---------- */
const go = (url) => { const a = el('a', { href: url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }, button = (cls, text, f) => el('button', { type: 'button', className: cls, textContent: text, onclick: f });
const horn = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-1.55 -.5 3.1 1.02'); s.setAttribute('class', 'horn'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${HORN}"/>`; return s; };
const names = (cls) => { const L = lines(shown()); return el('div', { className: cls }, ...L.map((x, i) => el('span', { textContent: x, className: L.length === 3 && i === 1 ? 'and' : '' }))); };
/** Кегль имени: чтобы самая длинная строка влезла в лист. */
function size() { const w = $('#sheet').clientWidth || 390, g = document.createElement('canvas').getContext('2d'); g.font = 'italic 500 100px Corm'; const L = lines(shown()), m = Math.max(...L.filter((x, i) => L.length < 3 || i !== 1).map((x) => g.measureText(x).width)); $('#scene').style.setProperty('--fs', `${Math.min(w > 700 ? 118 : 86, Math.max(44, $('#sheet').clientHeight * 0.17), (Math.min(w, 1100) - 44) / m * 96).toFixed(1)}px`); $('#sheet').style.setProperty('--h', `${$('#sheet').clientHeight}px`); }
function month() {
  const t = T(), d = at(), y = d.getUTCFullYear(), m = d.getUTCMonth(), first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), c = el('div', { className: 'cal' }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${day()}, ${weekday()}`);
  c.append(...t.week.split(' ').map((x) => el('i', { textContent: x })), ...Array.from({ length: first }, () => el('span')), ...Array.from({ length: n }, (_, i) => el(i + 1 === d.getUTCDate() ? 'b' : 'span', { textContent: i + 1 }))); return el('section', {}, horn(), el('h2', { textContent: `${t.month.split(' ')[m]} ${y}` }), c, el('p', { className: 'hour', textContent: `${weekday()[0].toUpperCase()}${weekday().slice(1)}. ${t.start(hour())}` }), el('div', { className: 'pair-l' }, button('link', t.cal, calendar), button('link', t.google, google)));
}
const title = () => `${EVENT[lang][st.event]}: ${shown()}`, stamp = (min) => new Date(min * 6e4).toISOString().slice(0, 19).replace(/[-:]/g, ''), esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** Событие календаря: 5 часов, напоминания за сутки и за три часа. Время местное, без пояса. */
export function ics() { const a = (t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title())}`, `TRIGGER:${t}`, 'END:VALARM']; return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orkhideya//Toi//RU', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:toi-${st.local}-${Date.now().toString(36)}@orkhideya`, `DTSTAMP:${stamp(Date.now() / 6e4)}Z`, `DTSTART:${stamp(st.local)}`, `DTEND:${stamp(st.local + 300)}`, `SUMMARY:${esc(title())}`, `LOCATION:${esc(st.place)}`, `URL:${link(guest)}`, ...a('-P1D'), ...a('-PT3H'), 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n'); }
function calendar() { const u = URL.createObjectURL(new Blob([ics()], { type: 'text/calendar' })), a = el('a', { href: u, download: 'toi.ics' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
const google = () => go('https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title(), dates: `${stamp(st.local)}/${stamp(st.local + 300)}`, ctz: 'Asia/Almaty', location: st.place, details: link(guest) }));
let ticking = 0; function count() {
  const s = el('section', { className: 'left' }), h = el('h2'), c = el('div', { className: 'count' }), tick = () => { const ms = left(), t = T(); s.hidden = ms < -864e5 / 2; if (ms <= 0) { h.textContent = t.today; c.replaceChildren(); return; } h.textContent = t.left; const m = Math.floor(ms / 6e4), v = [Math.floor(m / 1440), Math.floor(m / 60) % 24, m % 60]; c.replaceChildren(...['d', 'h', 'm'].map((k, i) => el('div', {}, el('b', { textContent: v[i] }), el('span', { textContent: plural(v[i], t[k]) })))); };
  tick(); clearInterval(ticking); ticking = setInterval(tick, 2e4); s.append(horn(), h, c); return s;
}
function plan() { return el('section', {}, horn(), el('h2', { textContent: T().plan }), el('ul', { className: 'plan' }, ...st.plan.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12).map((x) => { const m = x.match(/^(\d{1,2}[:.]\d{2})\s*[-–—]?\s*(.+)$/); return m ? el('li', {}, el('b', { textContent: m[1].replace('.', ':') }), el('span', { textContent: m[2] })) : el('li', {}, el('span', { className: 'solo', textContent: x })); }))); }
function rsvp() {
  const t = T(); let yes = true, n = 1; const who = el('input', { type: 'text', maxLength: 40, value: guest, autocomplete: 'name' }), out = el('output', { textContent: 1 }), status = el('p', { className: 'status' }), a = button('', t.yes, () => set(true)), b = button('', t.no, () => set(false)), less = button('', '−', () => step(-1)), more = button('', '+', () => step(1)), many = el('div', {}, el('span', { className: 'many', textContent: t.many }), el('div', { className: 'people' }, less, out, more)); status.setAttribute('role', 'status'); less.setAttribute('aria-label', t.less); more.setAttribute('aria-label', t.plus); out.setAttribute('aria-live', 'polite');
  const step = (d) => { n = Math.min(20, Math.max(1, n + d)); out.textContent = n; }, set = (v) => { yes = v; a.setAttribute('aria-pressed', String(v)); b.setAttribute('aria-pressed', String(!v)); many.hidden = !v; }; set(true); const f = el('form', { noValidate: true }, el('label', {}, el('span', { textContent: t.you }), who), el('div', { className: 'yes' }, a, b), many, el('button', { type: 'submit', className: 'btn', textContent: t.reply }), status);
  f.onsubmit = (e) => { e.preventDefault(); const w = who.value.trim(); if (!w) { status.textContent = t.needName; who.focus(); return; } status.textContent = ''; go(`https://wa.me/${st.phone}?text=${encodeURIComponent(yes ? t.ansYes(w, n, title(), day()) : t.ansNo(w, title(), day()))}`); }; return el('section', { className: 'rsvp' }, horn(), el('h2', { textContent: t.rsvp }), f);
}
function render() {
  const t = T(), s = $('#sheet'), y = s.scrollTop, img = (k, cls, w, h) => el('img', { className: cls, src: `img/${k}-${st.style}.webp?v=1`, alt: '', width: w, height: h }); $('#scene').dataset.style = st.style; $('meta[name=theme-color]').content = COLORS[st.style][0]; size();
  const parts = [el('section', { className: 'face' }, img('t', 'top-f', 1600, 1000), el('p', { className: 'kind', textContent: KIND[lang][st.event] }), names('names'), el('p', { className: 'day', textContent: day() }), el('p', { className: 'where', textContent: st.place.trim() ? `${hour()}, ${st.place.trim()}` : hour() })), ...(words() ? [el('section', { className: 'words' }, horn(), el('p', { textContent: words() }))] : []), month(), count()];
  if (st.place.trim()) parts.push(el('section', {}, horn(), el('h2', { textContent: t.where }), el('p', { className: 'where-t', textContent: st.place.trim() }), button('btn', t.map, () => go(mapLink())))); if (st.plan.trim()) parts.push(plan()); if (st.note.trim()) parts.push(el('section', { className: 'words' }, horn(), el('h2', { textContent: t.note }), el('p', { textContent: st.note.trim() }))); st.phone = digits(st.phone) || st.phone; if (digits(st.phone)) parts.push(rsvp());
  parts.push(el('section', { className: 'end' }, img('b', 'bot-f', 1600, 900), ...(st.hosts.trim() ? [horn(), el('p', { textContent: t.byWho }), el('p', { className: 'who-h', textContent: st.hosts.trim() })] : [horn()]), el('div', { className: 'acts' }, button('link', t.own, own), button('link', t.shop, order)))); s.replaceChildren(...parts); s.scrollTop = y;
}
/** Конверт: задняя стенка, карточка, карман, клапан с узором и печать. */
function envelope() {
  const t = T(), rows = []; for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) rows.push(`<path transform="translate(${260 + i * 66 + (j % 2) * 33} ${26 + j * 46}) scale(27)" d="${HORN.split('M.8')[0]}"/>`);
  $('#env').innerHTML = `<span class="e-bk"></span><span class="e-crd"></span><svg class="e-fr" viewBox="0 0 520 360" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0 8Q0 2 5 5L262 200L515 5Q520 2 520 8V352Q520 360 512 360H8Q0 360 0 352Z"/><path class="b" d="M3 357L246 176Q260 166 274 176L517 357Q515 360 510 360H10Q5 360 3 357Z"/></svg><span class="e-fl"><span class="out"><svg viewBox="0 0 520 223" preserveAspectRatio="none" aria-hidden="true"><path d="M8 0H512Q520 0 516 5L276 214Q260 228 244 214L4 5Q0 0 8 0Z"/></svg></span><span class="in"><svg viewBox="0 0 520 223" preserveAspectRatio="none" aria-hidden="true"><g transform="matrix(1 0 0 -1 0 223)" style="stroke:none"><path class="l" d="M8 0H512Q520 0 516 5L276 214Q260 228 244 214L4 5Q0 0 8 0Z"/></g><clipPath id="cp"><path d="M260 16L498 223H22Z"/></clipPath><path class="m" d="M260 16L498 223H22Z"/><g clip-path="url(#cp)">${rows.join('')}</g></svg></span></span><img class="e-sl" src="img/s-${st.style}.webp?v=1" alt="" width="420" height="420">`;
  const L = lines(shown()); $('#env .e-crd').append(...L.map((x, i) => el('span', { textContent: x, className: L.length === 3 && i === 1 ? 'and' : '' }))); $('#env').setAttribute('aria-label', t.envelope); $('#cover-to').textContent = given || base !== 'letter' || !code ? t.to(guest) : t.broken;
}

/* ---------- мастерская ---------- */
const link = (g = '') => { const u = new URL('./', location.href); u.search = `?k=${encode({ ...st, name: shown() })}${g.trim() ? `&g=${encodeURIComponent(g.trim())}` : ''}${lang === 'kz' ? '&lang=kz' : ''}`; return u.href; }, mine = () => { keep('toi', shown(), link()); return link(guest); };
function panel() {
  const t = T(), focus = document.activeElement?.closest?.('.chips')?.id, row = (key, list, name) => $(`#${key}`).replaceChildren(...list.map((k) => { const b = el('button', { type: 'button', onclick: () => { st[key] = k; if (key === 'tune') { music.stop(); play(); } update(); } }); if (key === 'style') { const i = el('i'); i.style.setProperty('--c', `linear-gradient(90deg,${COLORS[k][0]} 50%,${COLORS[k][2]} 50%)`); b.append(i); } b.append(name[k]); b.setAttribute('aria-pressed', String(st[key] === k)); return b; }));
  row('event', EVENTS, EVENT[lang]); row('style', STYLES, t.style); row('tune', TUNES, t.tune); const d = at(), put = (id, v) => { const e = $(id); if (document.activeElement !== e) e.value = v; }; put('#date', d.toISOString().slice(0, 10)); put('#time', hour()); put('#text', words()); for (const k of ['name', 'place', 'map', 'plan', 'note', 'phone', 'hosts']) put(`#${k}`, k === 'phone' && digits(st.phone) ? `+${st.phone}` : st[k]); put('#guest', guest); crowdUi();
  for (const [k, v] of Object.entries(t.ph)) $(`#${k}`).placeholder = v; $('#name').placeholder = SAMPLE[lang][st.event]; $('#map-hint').textContent = !st.map.trim() ? t.mapNo : mapUrl(st.map) ? t.mapOk : t.mapBad; if (focus) $(`#${focus} [aria-pressed=true]`)?.focus({ preventScroll: true });
}
let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(update, 220); };
function update() { if (base === 'make') { panel(); store.set('toi-draft', JSON.stringify(st)); } render(); envelope(); soundUi(); }
for (const k of ['name', 'place', 'map', 'plan', 'note', 'phone', 'hosts']) $(`#${k}`).addEventListener('input', (e) => { st[k] = e.target.value; later(); });
$('#text').addEventListener('input', (e) => { st.text = Object.values(TEXT[lang]).includes(e.target.value) ? READY : e.target.value; later(); }); $('#guest').addEventListener('input', (e) => { guest = e.target.value; later(); });
$('#date').oninput = $('#time').oninput = () => { const d = $('#date').value.split('-').map(Number), t = ($('#time').value || '18:00').split(':').map(Number); if (d.length !== 3 || !(d[0] >= 2020 && d[0] <= 2060)) return; st.local = Date.UTC(d[0], d[1] - 1, d[2], t[0], t[1]) / 6e4; later(); };
const say = (x) => { $('#status').textContent = x; }; function named() { const t = T(), stop = (x, id) => { say(x); $(id).focus(); return false; }; if (!st.name.trim()) return stop(t.need, '#name'); if (left() < -864e5) return stop(t.past, '#date'); if (!st.place.trim()) return stop(t.needPlace, '#place'); if (st.map.trim() && !mapUrl(st.map)) return stop(t.mapBad, '#map'); if (st.phone.trim() && !digits(st.phone)) return stop(t.badPhone, '#phone'); say(''); return true; }
$('#send').onclick = () => { if (named()) go('https://wa.me/?text=' + encodeURIComponent(T().wa(guest.trim(), mine()))); };
$('#copy').onclick = async () => { if (!named()) return; const u = mine(); try { await navigator.clipboard.writeText(u); say(T().copied); } catch { say(T().manual); const ta = el('textarea', { value: u, rows: 3, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; $('#status').append(ta); ta.select(); } };
/* список гостей: у каждого своя ссылка и отметка об отправке; хранится только в браузере */
let crowd = { text: '', sent: [], ans: {} }; try { const x = JSON.parse(store.get('toi-guests') || 'null'); if (x && typeof x.text === 'string' && Array.isArray(x.sent)) crowd = { ans: {}, ...x }; if (!crowd.ans || typeof crowd.ans !== 'object') crowd.ans = {}; } catch { /* испорченный список */ }
const people = () => [...new Set(crowd.text.split('\n').map((x) => [...x.trim()].slice(0, LIMIT.guest).join('').trim()).filter(Boolean))].slice(0, 300);
const reply = (n) => (Object.hasOwn(crowd.ans, n) ? Math.min(20, Math.max(0, Math.floor(+crowd.ans[n]) || 0)) : -1);
function crowdSum() { const P = people(), said = P.map(reply).filter((x) => x >= 0); $('#guests-n').textContent = T().sent(P.filter((n) => crowd.sent.includes(n)).length, P.length, said.length, said.reduce((a, b) => a + b, 0)); $('#cards').hidden = !P.length; store.set('toi-guests', JSON.stringify(crowd)); }
/** Что ответил гость: отмечает хозяин праздника. */
function answer(n) { const t = T(), now = reply(n), s = el('select', { onchange: () => { if (s.value === '-1') delete crowd.ans[n]; else crowd.ans[n] = +s.value; crowdSum(); } }, ...[-1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0].concat(now > 10 ? [now] : []).map((v) => el('option', { value: v, textContent: v < 0 ? t.wait : v ? t.will(v) : t.wont, selected: v === now }))); s.setAttribute('aria-label', t.answer(n)); return s; }
function crowdUi() {
  const t = T(), P = people(); crowdSum(); if (document.activeElement !== $('#guests')) $('#guests').value = crowd.text; $('#guests').placeholder = lang === 'kz' ? 'Айгүл Серікқызы\nМарат ағай\nДана' : 'Айгуль Сериковна\nМарат агай\nДана';
  $('#guests-list').replaceChildren(...P.map((n) => { const was = crowd.sent.includes(n), mark = () => { if (!crowd.sent.includes(n)) crowd.sent.push(n); }, a = button(was ? 'link' : 'btn ghost', was ? t.again : t.give, () => { if (!named()) return; keep('toi', shown(), link()); go('https://wa.me/?text=' + encodeURIComponent(t.wa(n, link(n)))); mark(); crowdUi(); [...document.querySelectorAll('#guests-list .btn')][0]?.focus({ preventScroll: true }); }), b = button('link', t.copyOne, async () => { if (!named()) return; keep('toi', shown(), link()); try { await navigator.clipboard.writeText(t.wa(n, link(n))); b.textContent = t.copiedOne; mark(); setTimeout(crowdUi, 1200); } catch { prompt(t.copyOne, link(n)); } }); for (const [e, x] of [[a, a.textContent], [b, b.textContent]]) e.setAttribute('aria-label', `${x}. ${t.forWho(n)}`); return el('li', { className: was ? 'ok' : '' }, el('span', { textContent: n }), ...(was || reply(n) >= 0 ? [answer(n)] : []), b, a); }));
}
$('#guests').addEventListener('input', (e) => { crowd.text = e.target.value; crowdUi(); });
/* карточки на стол: складываются домиком 90×45 мм, имя с обеих сторон */
$('#names').onclick = async () => {
  const P = people().filter((n) => reply(n) !== 0), b = $('#names'); if (!P.length) return; b.disabled = true; try {
    const c = await place(1240, st.style), src = c.toDataURL('image/jpeg', 0.92), g = document.createElement('canvas').getContext('2d'); await document.fonts.load('italic 500 40px Corm', P.join('')); g.font = 'italic 500 100px Corm';
    /* имя в одну или две строки: выбираем ту разбивку, где буквы крупнее */
    const fit = (n) => { const W = n.split(/\s+/), opt = [[n]]; for (let i = 1; i < W.length; i++) opt.push([W.slice(0, i).join(' '), W.slice(i).join(' ')]); return opt.map((r) => [Math.min(r.length > 1 ? 11.5 : 14, 52 / Math.max(...r.map((x) => g.measureText(x).width)) * 100), r]).sort((a, z) => z[0] - a[0])[0]; };
    const side = (n, cls) => { const [mm, rows] = fit(n); const d = el('div', { className: cls }, el('img', { src, alt: '' }), el('p', {}, ...rows.map((x) => el('span', { textContent: x })))); d.style.color = COLORS[st.style][2]; d.lastChild.style.fontSize = `${mm.toFixed(2)}mm`; return d; }, pages = []; for (let i = 0; i < P.length; i += 6) pages.push(el('section', {}, ...P.slice(i, i + 6).map((n) => el('div', { className: 'tent' }, side(n, 'turned'), side(n, '')))));
    document.querySelector('.tents')?.remove(); const box = el('div', { className: 'tents' }, ...pages); document.body.append(box); await Promise.all([...box.querySelectorAll('img')].slice(0, 1).map((i) => i.decode())); document.body.classList.add('tents-on'); print();
  } finally { b.disabled = false; }
}; addEventListener('afterprint', () => { document.body.classList.remove('tents-on'); document.querySelector('.tents')?.remove(); });
const picture = (id, w, h, name, done, more) => { $(id).onclick = async () => { const b = $(id); if (!named()) return; b.disabled = true; say(T().drawing); await nap(40); try { const c = await draw(w, h, { style: st.style, kind: KIND[lang][st.event], name: shown(), day: `${day()}, ${hour()}`, place: st.place.trim(), text: words(), ...more() }); const f = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.93)); await video.give(f, name, { box: $('#status'), take: T().take, done: T()[done] }); } finally { b.disabled = false; } }; };
picture('#save', 1080, 1920, 'toi.jpg', 'saved', () => ({})); picture('#print', 1748, 2480, 'toi-a5.jpg', 'printed', () => ({ url: link(), scan: T().scan }));
/* видео: 14 секунд, 720×1280 */
$('#film').hidden = !video.mime; $('#film').onclick = async () => {
  if (!named()) return; const b = $('#film'); b.disabled = $('#save').disabled = true; say(T().filming); const voice = sound && st.tune !== 'none' ? music.track() : null;
  try { const next = await film(720, 1280, { style: st.style, kind: KIND[lang][st.event], name: shown(), day: `${day()}, ${hour()}`, place: st.place.trim(), text: words(), to: T().to(guest.trim()) }), f = await video.record({ w: 720, h: 1280, seconds: 14, voice, start: () => { if (voice) music.play(st.tune); }, draw: (g, t) => g.drawImage(next(t), 0, 0) }); await video.give(f, `toi.${video.ext}`, { box: $('#status'), take: T().take, done: T().filmed }); } catch (e) { console.warn('видео:', e); say(T().noFilm); }
  music.stop(); b.disabled = $('#save').disabled = false;
};
/** Заявка в магазин: повод, дата и оформление, без имён и адреса. */
const order = async () => { await shop; const t = T(), u = new URL('./', location.href); u.search = `?style=${st.style}&event=${st.event}`; go(`https://wa.me/${phone}?text=${encodeURIComponent([t.hello, `• ${EVENT[lang][st.event]}`, `• ${t.day}: ${day()}`, `• ${t.like}: ${t.style[st.style]}, ${u.href}`, '', t.ask].join('\n'))}`); }; $('#order').onclick = order;

/* ---------- конверт и гость ---------- */
let me = 0; const cover = $('#cover');
function mode(m) { html.dataset.mode = m; cover.classList.remove('gone', 'on'); $('#env').classList.remove('go'); $('#exit').hidden = base !== 'make' || m === 'make'; $('#sheet').classList.remove('fresh'); $('#sheet').inert = m === 'closed'; soundUi(); scrollTo(0, 0); $('#sheet').scrollTop = 0; size(); }
async function open() { if (html.dataset.mode !== 'closed') return; const id = ++me; play(); cover.classList.add('on'); $('#env').classList.add('go'); await nap(calm ? 60 : 2150); if (id !== me) return; mode('open'); cover.classList.add('gone'); $('#sheet').classList.add('fresh'); $('#sheet').focus({ preventScroll: true }); await nap(1000); if (id === me) { cover.classList.remove('gone'); await nap(2200); $('#sheet').classList.remove('fresh'); } }
$('#open').onclick = $('#env').onclick = open; $('#preview').onclick = () => { if (named()) { me++; mode('closed'); $('#open').focus({ preventScroll: true }); } };
const back = () => { me++; music.stop(); mode('make'); render(); $('#preview').focus(); }; $('#exit').onclick = back; addEventListener('keydown', (e) => { if (e.key === 'Escape' && base === 'make' && html.dataset.mode !== 'make') back(); });
function own() { me++; music.stop(); if (base === 'letter') { Object.assign(st, fresh(), draft && typeof draft === 'object' ? draft : {}); guest = ''; } base = 'make'; history.replaceState(null, '', location.pathname); mode('make'); update(); }

/* ---------- язык и запуск ---------- */
function setLang(l) { lang = l; store.set('lang', l); html.lang = l === 'kz' ? 'kk' : 'ru'; document.title = T().title; document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; }); document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l))); update(); }
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(lang); mode(given ? 'closed' : 'make'); if (code && !given) say(T().broken); document.fonts.load('italic 500 60px Corm', shown() + 'Аә').then(size); new ResizeObserver(size).observe($('#scene')); html.classList.add('ready');
