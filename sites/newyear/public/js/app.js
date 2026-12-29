/* Каркас: адреса, комната, опрос сервера, таймер. */
var esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
var raw = (s) => new Raw(s);
var part = (x) => x instanceof Raw ? x.s : Array.isArray(x) ? x.map(part).join('') : esc(x);
/* Шаблон с экранированием: всё подставленное безопасно, кроме raw() и вложенных html``. */
var html = (s, ...v) => new Raw(s.reduce((a, t, i) => a + part(v[i - 1]) + t));
var plural = (n, a, b, c) => { n = Math.abs(n) % 100; const k = n % 10; return n > 10 && n < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
var fmt = (n) => String(n).length > 4 ? Number(n).toLocaleString('ru-RU') : String(n);
var left = (s) => ({ d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 });

// Без https телефон не даёт отключить засыпание экрана и копировать ссылку.
if (location.protocol === 'http:' && location.hostname === 'new-year.page.gd') location.replace(location.href.replace('http:', 'https:'));

(() => {
  const root = document.getElementById('app'), dlg = document.getElementById('dlg'), toastEl = document.getElementById('toast');
  const $ = (q, el = root) => el.querySelector(q);
  let v = null, tv = false, sess = null, offset = 0, slow = 1, timer = null, key = '', seq = null, busy = false, fails = 0, step = '', stopHome = null, moved = Date.now();
  const drafts = {}, autosent = new Set();

  const toast = (t) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('on'), 3800); };
  const save = (s) => { sess = s; try { s ? localStorage.setItem('ny.room', JSON.stringify(s)) : localStorage.removeItem('ny.room'); } catch (e) { /* приватный режим */ } };
  const saved = () => { try { return JSON.parse(localStorage.getItem('ny.room')); } catch (e) { return null; } };
  const me = () => { try { return JSON.parse(localStorage.getItem('ny.me')) || {}; } catch (e) { return {}; } };

  /* Хостинг иногда вместо ответа отдаёт свою проверку браузера: тогда страницу надо просто обновить. */
  async function api(body) {
    const r = await fetch(body.a ? '/api.php' : '/api.php?' + new URLSearchParams(body), body.a ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const text = await r.text();
    try { return JSON.parse(text); } catch (e) {
      const last = +sessionStorage.getItem('ny.reload') || 0;
      if (text.includes('__test') && Date.now() - last > 30000) { sessionStorage.setItem('ny.reload', Date.now()); location.reload(); }
      throw e;
    }
  }
  const now = () => Date.now() + offset;

  function take(r) {
    if (r.slow) slow = r.slow;
    if (r.now) offset = r.now - Date.now();
    if (r.nocode) { if (r.error) toast(r.error); leaveRoom(); return; }
    if (r.kicked && sess && !tv) { save(null); toast('Вас отключили от комнаты. Можно зайти снова.'); const c = r.code; v = null; clearTimeout(timer); go('/r/' + c); return; }
    if (r.rev && (!v || r.rev >= v.rev || r.code !== v.code)) { if (!v || r.rev !== v.rev) moved = Date.now(); v = r; room(); }
  }
  async function send(a, extra = {}, quiet = false) {
    if (busy && !quiet) return null; busy = true; root.classList.add('busy');
    try {
      const r = await api({ a, code: sess?.code, t: sess?.token, ...extra });
      if (r.error) { if (!quiet) { toast(r.error); FX.play('bad'); } if (r.nocode) leaveRoom(); return null; }
      if (r.token) save({ code: r.code, token: r.token });
      take(r); return r;
    } catch (e) { console.error(e); if (!quiet) toast('Нет связи. Проверьте интернет и нажмите ещё раз.'); return null; } finally { busy = false; root.classList.remove('busy'); plan(); }
  }
  const act = (d, quiet) => send('act', { seq: v.seq, d }, quiet);

  /* Когда спросить сервер снова. Пишущему телефону новости не нужны, поэтому он почти молчит — бережём бесплатный хостинг. */
  function plan() {
    clearTimeout(timer); if (!v || document.hidden) return;
    let ms = v.big && !tv && !isHost() ? (v.stage === 'lobby' ? 6000 : v.stage !== 'game' ? 7000 : /reveal/.test(v.phase) ? 6000 : v.mine && v.done > v.need * .7 ? 4000 : 8000) * (.85 + Math.random() * .3) * slow : (tv ? 2000 : v.stage !== 'game' ? 2600 : v.wait ? 6500 : DUELS.includes(v.game) ? 1500 : 2500) * slow;
    if (v.deadline && !v.paused) { const due = v.deadline + 1600 + Math.random() * (v.big && !tv ? 1600 : 350) - now(); if (due < ms) ms = Math.max(due, 700); }
    if (Date.now() - moved > 900000) ms = Math.max(ms, 12000); // четверть часа тишины: все за столом
    if (fails) ms = Math.min(15000, 2500 * 2 ** fails);
    timer = setTimeout(poll, ms);
  }
  async function poll() {
    if (!v) return; const code = v.code;
    try { const r = await api({ code, t: sess?.token || '', rev: v.rev }); fails = 0; if (v && v.code === code) take(r); } catch (e) { fails++; if (fails === 3) toast('Связь пропала, пробуем снова…'); }
    plan();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && v) { poll(); awake(); } });
  let lock = null;
  const awake = () => { navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {}); };

  /* ---------- экран комнаты ---------- */
  const isHost = () => v.me && v.host === v.me;
  const here = () => v.players.filter((p) => !p.gone);
  const folk = () => here().filter((p) => !v.big || p.id !== v.host); // кто играет
  const title = (g) => GAMES[g]?.t || '';

  const stepOf = () => v.phase === 'peek' ? 'turn' : v.phase; // «Пары»: показ двух карточек — часть того же хода
  function room() {
    const k = JSON.stringify([v.stage, v.seq, v.mine, v.paused > 0, isHost(), v.d, v.final, v.stage === 'game' ? 0 : [v.players, v.pace, v.host, v.played], v.stage === 'game' && v.players.map((p) => p.gone)]);
    if (k !== key) {
      const fresh = seq !== v.stage + v.seq, flow = fresh && v.stage === 'game' && step === v.game + stepOf() + v.round && /turn|peek/.test(v.phase); step = v.game + stepOf() + v.round; keep(); key = k;
      const y = scrollY;
      root.className = tv ? 'tv' : 'roomroot'; root.onclick = root.oninput = root.onsubmit = null;
      root.innerHTML = String(v.stage === 'lobby' ? lobby() : v.stage === 'evening' ? evening() : v.stage === 'final' ? final() : game());
      if (fresh) { if (flow) { scrollTo(0, y); FX.play('ok'); if (v.wait) FX.buzz(40); } else { scrollTo(0, 0); $('main')?.classList.add('enter'); if (seq !== null) cue(); } seq = v.stage + v.seq; if (dlg.open && dlg.dataset.k !== 'keep') dlg.close(); } else scrollTo(0, y);
      mount();
    }
    progress(); tick();
  }
  function cue() {
    if (v.stage === 'final' || v.stage === 'evening') { FX.play('win'); FX.salute(tv ? 14 : 6, tv); return; }
    if (v.stage !== 'game') return;
    FX.play(/reveal|liked|morning|verdict/.test(v.phase) ? 'reveal' : 'phase');
    if (v.wait) FX.buzz(60);
  }
  function mount() {
    const q = $('.qr'); if (q) { const c = qrcode(0, 'M'); c.addData(link()); c.make(); q.innerHTML = c.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    Draw.fill(root); Draw.mount(root, v.code + v.game + v.seq);
    const al = $('.album'); if (al && !tv && v.phase === 'show') { const go2 = () => al.lastElementChild.scrollIntoView({ block: 'center', behavior: FX.calm ? 'auto' : 'smooth' }); go2(); setTimeout(go2, 250); }
    restore(); fit();
  }
  /* На телевизоре прокрутки нет: если всё не влезло, уменьшаем. */
  const fit = () => { const m = tv && $('main'); if (!m) return; const over = () => m.scrollHeight > m.clientHeight + 3 || m.getBoundingClientRect().bottom > innerHeight + 3; m.style.zoom = 1; for (let z = .94; z > .4 && over(); z -= .06) m.style.zoom = z; if (over()) m.style.alignContent = 'start'; };
  addEventListener('resize', () => fit());
  /* Недописанный текст переживает перерисовку экрана. */
  const keep = () => { const f = $('form[data-send]'); if (f && seq) drafts[seq] = [...f.querySelectorAll('textarea,input')].map((x) => x.type === 'radio' ? x.checked : x.value); };
  const restore = () => { const f = $('form[data-send]'), d = drafts[seq]; if (f && d) f.querySelectorAll('textarea,input').forEach((x, i) => { if (x.type === 'radio') x.checked = d[i]; else if (d[i]) x.value = d[i]; }); };

  function progress() {
    const el = $('[data-prog]'); if (el) el.textContent = v.need ? `${v.done} из ${v.need}` : '';
    const r = $('[data-ready]'); if (r) r.textContent = `Готовы голосовать: ${v.done} из ${v.need}. Начнём, когда будет больше половины.`;
    root.querySelectorAll('[data-pid]').forEach((x) => x.classList.toggle('did', v.need > 0 && v.doneIds.includes(x.dataset.pid)));
  }

  const bar = () => html`<header class="bar"><span class="codebox" title="Код комнаты">${v.code}</span><b>${v.stage === 'game' ? title(v.game) : 'Комната'}</b>${v.stage === 'game' && v.rounds > 1 ? html`<span class="rnd">${v.round}/${v.rounds}</span>` : ''}<button type="button" class="menu" data-menu aria-label="Меню"><i></i><i></i><i></i></button></header>`;
  const link = () => location.origin + '/r/' + v.code;

  function branch() {
    const ps = here(), slots = Math.max(ps.length, tv ? 8 : 4);
    return html`<div class="branch" style="--n:${slots}"><svg class="twig" viewBox="0 0 800 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18Q400 62 800 18" stroke="#2f6b4c" stroke-width="7" fill="none"/>${raw(Array.from({ length: 54 }, (_, i) => { const x = 8 + i * 14.8, y = 18 + 22 * (1 - ((x - 400) / 400) ** 2); return `<path d="M${x} ${y}l-13 ${-13 - i % 3 * 3}M${x} ${y}l-11 ${13 + i % 4 * 2}M${x} ${y}l9 ${-12 - i % 2 * 5}M${x} ${y}l10 ${12 + i % 3 * 3}" stroke="${i % 2 ? '#3f8a5f' : '#2f6b4c'}" stroke-width="4" stroke-linecap="round"/>`; }).join(''))}</svg>
      <ul>${ps.map((p, i) => html`<li style="--i:${i}">${raw(toySvg(p.toy))}<b>${p.name}</b><small>${p.id === v.host ? 'ведущий' : ''}${p.stars ? html` ★ ${p.stars}` : ''}</small></li>`)}${Array.from({ length: Math.max(0, slots - ps.length) }, (_, i) => html`<li class="empty" style="--i:${ps.length + i}"><i></i></li>`)}</ul></div>`;
  }
  function crowd() {
    const ps = folk(), mine = v.me && ps.find((p) => p.id === v.me);
    const list = html`<ul class="crowd">${ps.map((p) => html`<li style="${v.teams ? `--c:${TEAMS[p.team || 0][1]}` : ''}">${raw(toySvg(p.toy))}<b>${p.name}</b></li>`)}</ul>`;
    return html`<section class="gather"><p class="headcount"><b>${ps.length}</b> ${plural(ps.length, 'игрок', 'игрока', 'игроков')} из 60</p>${mine ? html`<p class="lead">Вы в игре, ${mine.name}!${v.teams ? html` Ваша команда — <b style="color:${TEAMS[mine.team || 0][1]}">${TEAMS[mine.team || 0][0]}</b>.` : ''}</p>` : tv ? list : html`<details><summary>Кто в комнате</summary>${list}</details>`}</section>`;
  }
  let mood = '', opt = { topic: '', n: 10 };
  const fits = (k) => (!v.big || BIG.includes(k)) && !whyNot(GAMES[k], folk().length) && (!mood || MOODS[mood][1].includes(k)) && (k !== 'own' || Family.ready());
  function lucky(not) {
    let a = Object.keys(GAMES).filter((k) => fits(k) && k !== not); const fresh = a.filter((k) => !v.played.includes(k)); if (fresh.length) a = fresh;
    if (!a.length) return toast(folk().length < 3 ? 'Подождите, пока зайдут остальные.' : 'Здесь больше не из чего выбирать. Возьмите другую тему.');
    gameCard(a[Math.floor(Math.random() * a.length)], true);
  }
  function start(k) {
    if (k === 'quiz') return send('start', { game: k, opt });
    if (k !== 'own') return send('start', { game: k });
    if (!Family.ready()) return needPack();
    return send('start', { game: k, pack: Family.list() });
  }
  const needPack = () => ask(html`<h2>Сначала вопросы</h2><p>В этом телефоне пока нет трёх готовых вопросов для своей викторины. Комната подождёт: напишите их и возвращайтесь.</p><div class="two"><button class="btn big ghost" data-close>Потом</button><a class="btn big" href="/family" data-go>Написать</a></div>`);
  function evening() {
    const all = v.final.rows, r = topOf(v, all, (x) => x.id), win = all.filter((x) => x.place === 1);
    return html`${tv ? '' : bar()}<main class="final evening ${v.big ? 'bigfinal' : ''}"><p class="hint">${v.final.games} ${plural(v.final.games, 'игра', 'игры', 'игр')} за вечер</p><h1>${win.length > 2 ? 'Победила дружба' : 'Звезда вечера: ' + win.map((x) => P(v, x.id).name).join(' и ')}</h1>
      <ol class="podium">${r.map((x) => html`<li class="p${x.place} ${x.id === v.me ? 'me' : ''}"><i>${x.place}</i><div>${who(v, x.id)}<small>${titleOf(x, r)}</small></div><span></span><em>${x.stars} ★</em></li>`)}</ol>
      ${tv ? '' : html`<button type="button" class="btn big" data-card>Сохранить картинку на память</button>${isHost() ? html`<button type="button" class="btn big ghost" data-cmd="lobby">Играть дальше</button>` : ''}`}</main>`;
  }
  function lobby() {
    const n = folk().length, list = Object.entries(GAMES).filter(([k]) => v.big ? BIG.includes(k) : !mood || MOODS[mood][1].includes(k)).sort((a, b) => (v.big ? BIG.indexOf(a[0]) - BIG.indexOf(b[0]) : n === 2 && !mood ? DUO.includes(b[0]) - DUO.includes(a[0]) : 0) || !!whyNot(a[1], n) - !!whyNot(b[1], n));
    const invite = html`<section class="invite"><div class="qr" role="img" aria-label="QR-код для входа"></div><div><p>Заходите с телефона:</p><p class="addr">${location.host}</p><p class="code" aria-label="Код комнаты">${v.code}</p>${tv ? '' : html`<button type="button" class="btn small" data-share>Отправить ссылку</button>`}</div></section>`;
    if (tv) return html`<main class="lobby ${v.big ? 'biglobby' : ''}"><div class="tvlogo">Мандарин</div>${v.big ? '' : branch()}${invite}${v.big ? crowd() : ''}<p class="hint">${n ? (v.host ? `Игру выбирает ${P(v, v.host).name} на своём телефоне` : '') : 'Первый, кто зайдёт, станет ведущим'}</p></main>`;
    return html`${bar()}<main class="lobby">${v.big ? '' : branch()}${v.big ? (isHost() ? invite : '') : n < 4 || !v.played.length ? invite : ''}${v.big ? crowd() : ''}${v.big && isHost() ? html`<div class="bigtools"><a class="btn ghost" href="/tv/${v.code}" target="_blank" rel="noopener">Открыть экран для проектора</a><div class="moods" role="group" aria-label="Команды">${[[0, 'Каждый за себя'], [2, '2 команды'], [3, '3 команды'], [4, '4 команды']].map(([k, t]) => html`<button type="button" data-teams="${k}" aria-pressed="${v.teams === k}">${t}</button>`)}</div></div>` : ''}
      ${isHost() ? html`<h2>${v.played.length ? 'Что дальше?' : 'Выберите игру'}</h2>${v.big ? html`<p class="hint">Вы ведущий: запускаете игры, а отвечают остальные.</p>` : n < 4 ? html`<p class="hint">Сейчас ${n} ${plural(n, 'игрок', 'игрока', 'игроков')}. ${n === 2 ? 'Игры для двоих — первыми в списке.' : 'Чем больше, тем больше игр.'}</p>` : ''}
      <button type="button" class="btn big lucky" data-lucky>Выбрать за нас</button><div class="moods" role="group" aria-label="Какие игры показать">${(v.big ? [] : [['', 'Все'], ...Object.entries(MOODS).map(([k, m]) => [k, m[0]])]).map(([k, t]) => html`<button type="button" data-mood="${k}" aria-pressed="${k === mood}">${t}</button>`)}</div>
      <div class="cards">${list.map(([k, g]) => html`<button type="button" class="card" style="--c:${g.c}" data-game="${k}" ${whyNot(g, n) ? raw('aria-disabled="true"') : ''}>${raw(icon(k))}<b>${g.t}</b><span>${v.big && k === 'own' ? 'Ваши вопросы: по теме урока или про класс' : g.s}</span><small>${whyNot(g, n) || g.time}${v.played.includes(k) ? ' · уже играли' : ''}</small></button>`)}</div>${v.played.length ? html`<button type="button" class="btn big ghost" data-cmd="evening">Подвести итоги вечера</button>` : ''}`
        : html`<p class="hint big">${v.host ? `Игру выбирает ${P(v, v.host).name}. Можно подсказывать вслух.` : ''}</p>`}</main>`;
  }
  function final() {
    const f = v.final, g = GAMES[f.game], sc = v.teams ? Object.fromEntries(f.rows.map((r) => [r.id, r.score])) : null, tm = sc && teamRows(v, sc), total = here().slice().sort((a, b) => b.stars - a.stars);
    const win = f.rows.filter((r) => r.place === 1);
    return html`${tv ? '' : bar()}<main class="final ${v.big ? 'bigfinal' : ''}"><p class="hint">${g.t}${f.topic ? ': ' + THEMES[f.topic] : ''}</p>${f.win ? html`<h1>${f.win === 'grinch' ? 'Гринч победил!' : 'Праздник спасён!'}</h1><ul class="pairs">${Object.entries(f.roles).map(([id, r]) => html`<li>${who(v, id, 'mini')} <span>${ROLES[r][0]}</span></li>`)}</ul>` : html`<h1>${tm ? (tm[0].n === tm[1].n ? 'Ничья команд!' : `Победа: ${tm[0].t}!`) : f.of ? `Совпали ${f.together} из ${f.of}` : f.rows.length === 2 && win.length === 2 ? 'Ничья!' : win.length > 3 ? 'Победила дружба' : win.map((r) => P(v, r.id).name).join(' и ') + (win.length > 1 ? ' побеждают!' : ' побеждает!')}</h1>${f.of ? html`<p class="lead">${f.together > 6 ? 'Вы читаете мысли друг друга!' : f.together > 3 ? 'Отличная команда: думаете похоже.' : 'Противоположности притягиваются!'}</p>` : ''}`}
      ${tm ? teamList(v, sc) : ''}<ol class="podium">${topOf(v, f.rows, (r) => r.id).map((r) => html`<li class="p${r.place} ${r.id === v.me ? 'me' : ''}"><i>${r.place}</i>${who(v, r.id)}<span>${fmt(r.score)}</span><em>+${r.stars} ★</em></li>`)}</ol>
      ${results(f)}${f.author ? html`<p class="hint">Вопросы написал(а) ${P(v, f.author).name}: +${f.authorStars} ★</p>` : ''}${v.played.length > 1 && !v.big ? html`<h2>Звёзды за вечер</h2><p class="tally">${total.map((p) => html`<span>${p.name} <b>★ ${p.stars}</b></span>`)}</p>` : ''}
      ${tv ? '' : isHost() ? html`<div class="two"><button type="button" class="btn big ghost" data-game="${f.game}" ${whyNot(g, folk().length) ? raw('disabled') : ''}>Ещё раз</button><button type="button" class="btn big" data-cmd="lobby">Другая игра</button></div>` : html`<p class="hint">${v.host ? `Следующую игру выбирает ${P(v, v.host).name}` : ''}</p>`}</main>`;
  }
  /* Итог для учителя: самые трудные вопросы и таблица для Excel. */
  function results(f) {
    if (!f.stat || !isHost()) return '';
    const a = f.stat.filter((x) => x[3]).sort((x, y) => x[2] / x[3] - y[2] / y[3]);
    return html`<details class="results"><summary>Как справились с вопросами</summary><ol>${a.map(([q, r, ok, all]) => html`<li><b>${q}</b><span>${r}</span><em>верно ${ok} из ${all}</em></li>`)}</ol></details><button type="button" class="btn ghost" data-report>Скачать таблицу результатов</button>`;
  }
  function report() {
    const f = v.final, cell = (x) => { x = String(x ?? ''); if (/^[=+\-@\t]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; };
    const rows = [['Место', 'Имя', ...(v.teams ? ['Команда'] : []), 'Верных ответов', 'Вопросов', 'Очки'], ...f.rows.map((r) => [r.place, P(v, r.id).name, ...(v.teams ? [TEAMS[P(v, r.id).team || 0][0]] : []), f.right[r.id] || 0, f.stat.length, r.score]), [], ['Вопрос', 'Верный ответ', 'Ответили верно', 'Всего учеников'], ...f.stat];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = `rezultaty-${v.code}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  function game() {
    const inGame = v.playing || tv;
    const live = v.order.filter((id) => !P(v, id).gone), side = html`${v.big && v.teams ? raw('<div class="side">') : ''}${v.big && v.teams ? teamList(v, v.score) : ''}<ul class="${v.big && v.teams ? 'sidein' : 'side'}">${(v.big ? [...live].sort((a, b) => v.score[b] - v.score[a]).slice(0, v.teams ? 5 : 8) : live).map((id) => html`<li data-pid="${id}">${who(v, id)}<span>${v.game === 'santa' ? '' : fmt(v.score[id])}</span></li>`)}</ul>${v.big && v.teams ? raw('</div>') : ''}`;
    return html`${bar()}<div class="time" aria-hidden="true"><i data-bar></i></div><div class="stat"><span data-sec></span><span data-prog></span></div>
      ${v.paused ? html`<p class="pause">Пауза</p>` : ''}
      <main class="play ${v.big && isHost() ? 'hosted' : ''} g-${v.game} ph-${v.phase}">${!inGame && !(v.big && isHost()) && !(v.game === 'own' && v.d.author === v.me) ? html`<p class="hint">Игра уже идёт. Смотрите вместе со всеми, в следующей вы участвуете.</p>` : ''}${R[v.game](v)}${v.big && v.playing && /reveal/.test(v.phase) ? place(v) : ''}</main>
      ${tv ? side : isHost() ? html`<footer class="host">${v.phase !== 'run' ? html`<button type="button" class="btn small ghost" data-cmd="pause">${v.paused ? 'Продолжить' : 'Пауза'}</button>` : ''}${v.phase === 'turn' ? '' : html`<button type="button" class="btn small" data-cmd="next">Дальше</button>`}</footer>` : ''}`;
  }

  let lastSec = null;
  function tick() {
    if (!v || v.stage !== 'game') return;
    const b = $('[data-bar]'), s = $('[data-sec]'); if (!b) return;
    const ms = v.paused || Math.max(0, v.deadline - now());
    b.style.transform = `scaleX(${v.total ? Math.min(1, ms / v.total) : 0})`;
    const sec = Math.ceil(ms / 1000), hide = v.phase === 'run';
    s.textContent = hide ? '' : sec > 90 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : sec + ' с';
    b.parentNode.classList.toggle('hot', !v.paused && sec <= 10 && v.need > 0 && !hide); b.parentNode.style.visibility = hide ? 'hidden' : '';
    if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0 && v.need > 0 && !v.paused && !hide && (tv || v.wait)) FX.play('tick'); }
    if (hide) hands();
    const f = $('form[data-auto]');
    if (f && v.wait && !v.paused && ms < 350 && !autosent.has(seq)) { autosent.add(seq); submit(f, true); }
  }
  setInterval(tick, 200);

  /* «Внутренние часы»: три секунды видно, дальше считаем сами. */
  let raf = 0;
  function hands() {
    cancelAnimationFrame(raf);
    const face = $('[data-face]'); if (!face) return;
    const loop = () => {
      if (!v || v.phase !== 'run' || !face.isConnected) return;
      const t = now() - v.d.t0, num = $('[data-num]'), btn = $('[data-stop]');
      if (t < 0) { num.textContent = Math.min(5, Math.ceil(-t / 1000)); face.classList.remove('gone'); }
      else { num.textContent = t < 3000 ? (t / 1000).toFixed(1).replace('.', ',') : '?'; face.classList.toggle('gone', t >= 3000); if (btn && btn.disabled) { btn.disabled = false; btn.textContent = 'Стоп'; } }
      $('[data-hand]').style.transform = `rotate(${Math.max(0, t) * .006 * 5}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  /* ---------- ответы ---------- */
  function submit(f, auto = false) {
    const kind = f.dataset.send, val = [...f.querySelectorAll('textarea,input')].map((x) => x.value.trim()); let d;
    if (kind === 'pic') { const lines = Draw.lines(v.code + v.game + v.seq); if (!lines.length) { if (!auto) toast('Нарисуйте хотя бы одну линию.'); return; } d = { pic: lines }; }
    else if (kind === 'n') { const n = val[0].replace(/\s/g, ''); if (!/^\d{1,12}$/.test(n)) { if (!auto) toast('Нужно целое число без букв.'); return; } d = { n: +n }; }
    else if (kind === 'safe') { if (!/^\d{4}$/.test(val[0]) || new Set(val[0]).size < 4) { if (!auto) toast('Нужны четыре разные цифры.'); return; } d = { t: val[0] }; }
    else if (kind === 'me') { const r = f.querySelector('[name=k]:checked'), x = [...f.querySelectorAll('textarea')].map((e) => e.value.trim()); if (x.some((e) => !e)) { if (!auto) toast('Заполните правду и две выдумки.'); return; } d = { k: +r.value, t: x }; }
    else if (kind === 'qs') { if (!val.some(Boolean)) { if (!auto) toast('Напишите хоть что-нибудь.'); return; } d = { t: val, auto }; }
    else { if (!val[0]) { if (!auto) toast('Напишите хоть что-нибудь.'); return; } d = { t: val[0] }; }
    keep(); document.activeElement?.blur();
    act(d, auto).then((r) => { if (r && !auto) { FX.play('ok'); FX.buzz(); } });
  }

  // iPhone до iOS 15.4 не знает <dialog>: показываем его как обычный блок поверх страницы.
  if (!dlg.showModal) { dlg.classList.add('old'); dlg.showModal = () => { dlg.open = true; dlg.setAttribute('open', ''); }; dlg.close = () => { dlg.open = false; dlg.removeAttribute('open'); }; }
  const ask = (h, k = '') => { dlg.innerHTML = String(h); dlg.dataset.k = k; if (!dlg.open) dlg.showModal(); };
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

  function gameCard(k, dice = false) {
    const g = GAMES[k], n = folk().length;
    ask(html`<div class="rules" style="--c:${g.c}">${raw(icon(k))}<h2>${g.t}</h2><p class="meta">${v.big ? 'большая комната' : forWhom(g)} · ${g.time}</p><ol>${g.r.map((r) => html`<li>${r}</li>`)}</ol>${k === 'quiz' ? html`<div class="pickset" role="group" aria-label="Тема">${Object.entries(THEMES).map(([t, name]) => html`<button type="button" data-topic="${t}" aria-pressed="${t === opt.topic}">${name}</button>`)}</div><div class="pickset" role="group" aria-label="Сколько вопросов">${[10, 15, 20].map((c) => html`<button type="button" data-count="${c}" aria-pressed="${c === opt.n}">${c}${c === 20 ? ' вопросов' : ''}</button>`)}</div>` : ''}<div class="two"><button class="btn big ghost" data-close>Назад</button><button class="btn big" data-start="${k}" ${whyNot(g, n) ? raw('disabled') : ''}>${n < g.min ? `Нужно ${g.min}` : whyNot(g, n) ? 'Только вдвоём' : 'Играем'}</button></div>${dice ? html`<button class="btn ghost" data-lucky="${k}">Другую игру</button>` : k === 'own' ? html`<a class="btn ghost" href="/family" data-go>Мои вопросы: ${Family.list().length}</a>` : ''}</div>`, 'keep');
  }
  function menu() {
    const h = isHost();
    ask(html`<h2>Комната ${v.code}</h2><ul class="mlist">${here().map((p) => html`<li>${who(v, p.id)}${p.id === v.host ? html`<small>ведущий</small>` : ''}${h && p.id !== v.me ? html`<button class="btn small ghost" data-kick="${p.id}">Отключить</button>` : ''}</li>`)}</ul>
      <div class="mbtns">${tv ? '' : html`<button class="btn ghost" data-share>Пригласить ещё</button>`}<button class="btn ghost" data-sound>${FX.sound ? 'Выключить звук' : 'Включить звук'}</button>
      ${h ? html`<button class="btn ghost" data-pace="${v.pace > 1 ? 1 : 2}">${v.pace > 1 ? 'Обычный темп' : 'Спокойный темп: больше времени'}</button>${v.stage === 'game' ? html`<button class="btn ghost" data-cmd="lobby">Закончить игру</button>` : ''}` : tv || (v.big && v.host) ? '' : html`<button class="btn ghost" data-cmd="host">Стать ведущим</button>`}
      <button class="btn ghost" data-leave>Выйти из комнаты</button><button class="btn" data-close>Закрыть</button></div>`);
  }
  async function share() {
    const d = { title: 'Мандарин', text: `Играем! Код комнаты ${v.code}`, url: link() };
    try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); toast('Ссылка скопирована'); } } catch (e) { if (e.name !== 'AbortError') toast(d.url); }
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-go]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(a.getAttribute('href')); return; }
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.toy) { root.querySelectorAll('[data-toy]').forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
    if ('fullscreen' in d) { document.documentElement.requestFullscreen?.().catch(() => {}); b.remove(); return; }
    if (d.info) { const g = GAMES[d.info]; ask(html`<div class="rules" style="--c:${g.c}">${raw(icon(d.info))}<h2>${g.t}</h2><p class="meta">${forWhom(g)} · ${g.time}</p><ol>${g.r.map((r) => html`<li>${r}</li>`)}</ol><div class="two"><button class="btn big ghost" data-close>Закрыть</button><a class="btn big" href="/new" data-go>Создать комнату</a></div></div>`); return; }
    if (!v) return;
    if ('menu' in d) return menu(); if ('share' in d) return share();
    if ('sound' in d) { FX.sound = !FX.sound; menu(); return; }
    if ('lucky' in d) return lucky(d.lucky);
    if ('mood' in d) { mood = d.mood; key = ''; room(); return; }
    if ('card' in d) { Family.card(v).catch(() => toast('Не получилось сделать картинку. Сделайте снимок экрана.')); return; }
    if (d.game) { v.stage === 'final' ? start(d.game) : gameCard(d.game); return; }
    if ('topic' in d || d.count) { if (d.count) opt.n = +d.count; else opt.topic = d.topic; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
    if ('report' in d) { report(); return; }
    if (d.start) { dlg.close(); start(d.start); return; }
    if (d.kick) { dlg.close(); send('kick', { p: d.kick }); return; }
    if (d.pace) { dlg.close(); send('pace', { pace: +d.pace }).then((r) => r && toast(+d.pace > 1 ? 'Времени на ответы станет больше' : 'Обычный темп')); return; }
    if (d.teams) { send('teams', { n: +d.teams }); return; }
    if ('leave' in d && v.big && isHost() && !('really' in d)) { ask(html`<h2>Вы ведущий</h2><p>Если выйти, комната останется без ведущего, и им сможет стать любой ученик.</p><div class="two"><button class="btn big" data-close>Остаться</button><button class="btn big ghost" data-leave data-really>Выйти</button></div>`); return; }
    if ('leave' in d) { dlg.close(); if (!tv && sess) api({ a: 'leave', code: sess.code, t: sess.token }).catch(() => {}); leaveRoom(); return; }
    if (d.cmd) { if (dlg.open) dlg.close(); send(d.cmd, { seq: v.seq }); return; }
    if ('stop' in d) { const ms = Math.round(now() - v.d.t0); b.disabled = true; FX.buzz(80); act({ ms: Math.max(0, ms) }); return; }
    if (d.place) { if (!v.d.spy) { toast('Эта кнопка только для шпиона. А вы не шпион!'); return; } ask(html`<h2>Вы уверены, что это «${d.place}»?</h2><p>Попытка одна.</p><div class="two"><button class="btn big ghost" data-close>Нет</button><button class="btn big" data-sure="${d.place}">Да, это здесь</button></div>`); return; }
    if (d.sure) { dlg.close(); act({ place: d.sure }); return; }
    if (d.fill) { const t = $('textarea'); t.value = d.fill; return; }
    if (d.act) { FX.play('ok'); FX.buzz(); root.querySelectorAll('.opt,.person').forEach((x) => x.setAttribute('aria-pressed', x === b)); act(JSON.parse(d.act)); }
  });
  root.addEventListener('submit', (e) => { const f = e.target.closest('form[data-send]'); if (f) { e.preventDefault(); submit(f); } });
  /* Enter отправляет ответ, если поле одно. */
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches('form[data-send] textarea')) { e.preventDefault(); const f = e.target.form, a = [...f.querySelectorAll('textarea')], i = a.indexOf(e.target); a[i + 1] ? a[i + 1].focus() : submit(f); } });
  for (const [on, off] of [['pointerdown', 'pointerup'], ['keydown', 'keyup']]) {
    document.addEventListener(on, (e) => { const h = e.target.closest?.('[data-hold]'); if (h && (on === 'pointerdown' || e.key === ' ' || e.key === 'Enter')) h.classList.add('open'); });
    document.addEventListener(off, () => root.querySelectorAll('.secret.open').forEach((h) => h.classList.remove('open')));
  }
  document.addEventListener('pointercancel', () => root.querySelectorAll('.secret.open').forEach((h) => h.classList.remove('open')));
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-hold],canvas')) e.preventDefault(); });

  function leaveRoom() { clearTimeout(timer); lock?.release?.().catch(() => {}); if (!tv) save(null); else sessionStorage.removeItem('ny.tv'); v = null; tv = false; key = ''; seq = null; go('/'); }

  /* ---------- страницы без комнаты ---------- */
  const clear = (cls) => { root.onclick = root.oninput = root.onsubmit = null; root.className = cls; clearInterval(stopHome); };
  function home() {
    clear('home'); const s = saved();
    const card = (k, g, href) => html`<${raw(href ? `a href="${href}" data-go` : `button type="button" data-info="${k}"`)} class="card" style="--c:${g.c}">${raw(icon(g.i || k))}<b>${g.t}</b><span>${g.s}</span><small>${href ? g.tag : `${g.max === 2 ? 'для двоих' : `от ${g.min} игроков`} · ${g.time}`}</small></${raw(href ? 'a' : 'button')}>`;
    root.innerHTML = String(html`<section class="hero"><div class="wrap"><p class="logo">${raw(toySvg(0))}Мандарин</p>
      <h1>Новогодние игры для своих</h1><p class="lead">Для двоих, для компании и для целого класса. Каждый играет со своего телефона, ничего устанавливать не нужно.</p>
      ${s ? html`<a class="btn big" href="/r/${s.code}" data-go>Вернуться в комнату ${s.code}</a>` : ''}
      <div class="enter-row"><a class="btn big ${s ? 'ghost' : ''}" href="/new" data-go>Создать комнату</a><form class="codeform"><input inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="Код" aria-label="Код комнаты" autocomplete="off"><button class="btn big snow">Войти</button></form></div>
      <a class="cdline" href="/midnight" data-go><span data-cd></span></a></div><div class="mobile" aria-hidden="true">${[8, 1, 0, 2, 6, 5].map((i, k) => html`<i style="--h:${[70, 30, 150, 330, 190, 60][k]}px;--k:${k}">${raw(toySvg(i))}</i>`)}</div>${raw(hills)}</section>
      <div class="wrap body"><section class="how"><h2>Как играть</h2><ol><li><b>Один создаёт комнату</b> и становится ведущим.</li><li><b>Остальные заходят</b> по QR-коду или четырём цифрам.</li><li><b>Есть телевизор или ноутбук?</b> Откройте на нём <a href="/tv" data-go>${location.host}/tv</a>: там будут вопросы, рисунки и счёт. Без него тоже всё работает.</li></ol></section>
      <section><h2>Для двоих</h2><p class="hint">Каждый со своим телефоном. Вдвоём играются ещё викторина, «Снежный ком», «Смайлики», «Плюс-минус» и «Внутренние часы».</p><div class="cards">${DUO.map((k) => card(k, GAMES[k]))}</div></section>
      <section><h2>Для компании</h2><div class="cards">${Object.entries(GAMES).filter(([k]) => k !== 'own' && !DUO.includes(k)).map(([k, g]) => card(k, g))}</div></section>
      <section class="famline"><div>${raw(icon('who'))}<div><h2>Для класса: до 60 человек</h2><p>Учитель ведёт, вопросы на проекторе, ученики отвечают с телефонов. Восемь игр, девять тем викторины, команды и свои вопросы к уроку.</p></div></div><a class="btn big" href="/class" data-go>Большая комната</a></section>
      <section class="famline"><div>${raw(icon('santa'))}<div><h2>Тайный Санта</h2><p>Жеребьёвка перед праздником: кто кому готовит подарок. Каждый получает свою ссылку и видит только одно имя.</p></div></div><a class="btn big" href="/santa" data-go>Провести жеребьёвку</a></section>
      <section class="famline"><div>${raw(icon('own'))}<div><h2>Викторина про вашу семью</h2><p>Как познакомились бабушка с дедушкой? Кто боялся пылесоса? Напишите вопросы заранее, а на празднике сыграйте всей комнатой.</p></div></div><a class="btn big" href="/family" data-go>${Family.list().length ? 'Мои вопросы: ' + Family.list().length : 'Написать вопросы'}</a></section>
      <section><h2>Один телефон на всех</h2><p class="hint">Комната не нужна: откройте и передавайте по кругу.</p><div class="cards">${Object.entries(SOLO).map(([k, g]) => card(k, g, '/play/' + k))}</div></section>
      <section class="plan"><h2>Готовый план на вечер</h2><dl><div><dt>Пока все собираются</dt><dd>«Внутренние часы» и «Кто из нас?» — правила на одну минуту</dd></div><div><dt>После горячего</dt><dd>«Каляки-маляки» или «Верю — не верю»</dd></div><div><dt>Когда разошлись</dt><dd>«Похищение Деда Мороза», «Шпион», «Крокодил» командами</dd></div><div><dt>Без пяти двенадцать</dt><dd><a href="/midnight" data-go>Отсчёт с боем часов и салютом</a> на телевизоре</dd></div><div><dt>После полуночи</dt><dd>«Чей это ответ?», мандариновые предсказания и «Итоги вечера» с картинкой на память</dd></div></dl></section></div>`);
    const cd = () => { const el = $('[data-cd]'); if (!el) return; const n = Math.ceil((new Date(2027, 0, 1) - Date.now()) / 1000); if (n <= 0) { el.textContent = 'С Новым 2027 годом!'; return; } const p = left(n); el.textContent = `До Нового года ${p.d ? `${p.d} ${plural(p.d, 'день', 'дня', 'дней')} ` : ''}${[p.h, p.m, p.s].map((x) => String(x).padStart(2, '0')).join(':')}`; };
    cd(); stopHome = setInterval(cd, 1000);
    root.onsubmit = (e) => { if (!e.target.matches('.codeform')) return; e.preventDefault(); const c = $('.codeform input').value.trim(); if (/^\d{4}$/.test(c)) go('/r/' + c); else toast('Код — это четыре цифры.'); };
  }
  const tree = (x, y, s, c) => `<path d="M${x} ${y - 90 * s}l${26 * s} ${34 * s}h${-12 * s}l${22 * s} ${30 * s}h${-14 * s}l${24 * s} ${34 * s}h${-92 * s}l${24 * s} ${-34 * s}h${-14 * s}l${22 * s} ${-30 * s}h${-12 * s}Z" fill="${c}"/>`;
  const hills = `<svg class="hills" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 130Q200 60 430 120T860 100T1200 130V220H0Z" fill="#1b4a45"/>${tree(90, 150, 1, '#225a4f')}${tree(210, 140, .7, '#225a4f')}${tree(980, 150, 1.1, '#225a4f')}${tree(1100, 160, .8, '#225a4f')}${tree(700, 135, .6, '#225a4f')}<path d="M0 180Q300 120 620 172T1200 160V220H0Z" fill="#eaf4f2"/>${tree(330, 185, .9, '#2f6b4c')}${tree(860, 190, 1.05, '#2f6b4c')}${tree(560, 178, .75, '#2f6b4c')}<g fill="#ff8a1f"><circle cx="330" cy="150" r="5"/><circle cx="350" cy="172" r="5"/><circle cx="312" cy="176" r="5"/></g><g fill="#e8486a"><circle cx="560" cy="150" r="4"/><circle cx="574" cy="168" r="4"/><circle cx="544" cy="170" r="4"/></g><g fill="#ffd23f"><circle cx="860" cy="140" r="5"/><circle cx="880" cy="170" r="5"/><circle cx="838" cy="174" r="5"/></g></svg>`;

  function join(code, big = false) {
    clear('joinroot'); const m = me(), toy = m.toy ?? Math.floor(Math.random() * TOYS.length);
    root.innerHTML = String(html`<header class="bar"><a class="back" href="/" data-go aria-label="На главную">←</a><b>${code ? 'Комната ' + code : big ? 'Большая комната' : 'Новая комната'}</b></header><main class="join"><form class="joinform">
      ${big ? html`<h1>Вы — ведущий</h1><p class="lead">Вы запускаете игры, а отвечают до 60 участников со своих телефонов. Код и QR-код для входа появятся на следующем экране, там же — экран для проектора.</p><h2>Как вас зовут?</h2>` : html`<h1>Как вас зовут?</h1>`}<input name="name" maxlength="14" value="${m.name || ''}" placeholder="Имя или прозвище" aria-label="Имя" autocomplete="off" required>
      <fieldset><legend>Ваша ёлочная игрушка</legend><div class="toys">${TOYS.map((t, i) => html`<button type="button" data-toy="${i}" aria-pressed="${i === toy}" aria-label="${t[0]}">${raw(toySvg(i))}</button>`)}</div></fieldset>
      <button class="btn big">${code ? 'Войти' : 'Создать комнату'}</button>${code ? '' : html`<p class="hint">Код появится на следующем экране.</p>`}</form>${big ? html`<details class="results"><summary>Памятка ведущему</summary><ol><li><b>Заранее</b><span>Сыграйте пробную партию с двумя-тремя телефонами. Свои вопросы к уроку можно <a href="/family" data-go>вставить списком</a> в этом же браузере.</span></li><li><b>В классе</b><span>Откройте экран для проектора, ученики войдут по QR-коду. Опоздавшие попадут сразу в игру.</span></li><li><b>С чего начать</b><span>«Внутренние часы» или «Одним словом»: правила на полминуты. Потом викторина по теме.</span></li><li><b>После игры</b><span>У вас будут самые трудные вопросы и таблица результатов для Excel.</span></li><li><b>Сколько играть</b><span>Рассчитывайте на один урок в день: у сайта есть дневной лимит.</span></li></ol></details>` : ''}</main>`);
    root.onsubmit = async (e) => {
      if (!e.target.matches('.joinform')) return; e.preventDefault();
      const name = $('[name=name]').value.trim(), t = +$('[data-toy][aria-pressed=true]').dataset.toy;
      try { localStorage.setItem('ny.me', JSON.stringify({ name, toy: t })); } catch (x) { /* приватный режим */ }
      const r = await send(code ? 'join' : 'create', { code, big, name, toy: t, t: '' });
      if (r) { history.replaceState(null, '', '/r/' + r.code); awake(); }
    };
  }
  function tvPage() {
    clear('joinroot');
    root.innerHTML = String(html`<header class="bar"><a class="back" href="/" data-go aria-label="На главную">←</a><b>Экран для телевизора</b></header><main class="join"><form class="tvform"><h1>Большой экран</h1><p class="lead">Здесь будут вопросы, рисунки и счёт. Играть нужно с телефонов.</p><button type="button" class="btn big" data-tvnew>Открыть новую комнату</button><p class="hint">Комната уже есть? Введите её код:</p><div class="codeform"><input inputmode="numeric" maxlength="4" placeholder="Код" aria-label="Код комнаты" autocomplete="off"><button class="btn big snow">Подключить</button></div></form></main>`);
    root.onclick = async (e) => { if (e.target.closest('[data-tvnew]')) { tv = true; const r = await send('create', { tv: true }); if (r) save0(r.code); else tv = false; } };
    root.onsubmit = (e) => { if (!e.target.matches('.tvform')) return; e.preventDefault(); const c = $('.tvform input').value.trim(); if (/^\d{4}$/.test(c)) go('/tv/' + c); else toast('Код — это четыре цифры.'); };
  }
  const save0 = (c) => { sess = null; history.replaceState(null, '', '/tv/' + c); awake(); };
  async function watch(code, asTv, s) {
    clear('joinroot'); root.innerHTML = '<p class="boot">Заходим в комнату…</p>'; tv = asTv; sess = s;
    try { const r = await api({ code, t: s?.token || '', rev: 0 }); if (r.nocode) { toast('Комнаты с таким кодом нет. Проверьте цифры.'); if (s) save(null); sess = null; tv = false; go('/'); return; } take(r); awake(); plan(); }
    catch (e) { root.innerHTML = String(html`<main class="solo mid"><p class="lead">Нет связи с сервером.</p><button class="btn big" onclick="location.reload()">Попробовать ещё раз</button></main>`); }
  }

  function go(path) { if (path !== location.pathname + location.search) history.pushState(null, '', path); route(); }
  function route() {
    Solo.stop(); if (dlg.open) dlg.close(); clearTimeout(timer); clearInterval(stopHome); v = null; key = ''; seq = null; tv = false; sess = null; scrollTo(0, 0);
    const p = location.pathname.replace(/\/+$/, '') || '/', m = p.match(/^\/(r|tv)\/(\d{4})$/), s = saved();
    if (m && m[1] === 'tv') return watch(m[2], true, null);
    if (m) return s && s.code === m[2] ? watch(m[2], false, s) : join(m[2]);
    if (p === '/new') return join(null);
    if (p === '/class') return join(null, true);
    if (p === '/tv') return tvPage();
    const gift = p.match(/^\/santa(?:\/([0-9a-f]{16}))?$/); if (gift) { clear('joinroot'); return Gifts.page(root, { id: gift[1], api, toast, ask, dlg }); }
    const fam = p.match(/^\/family(?:\/([0-9a-f]{16}))?$/); if (fam) { clear('joinroot'); return Family.page(root, { pack: fam[1], api, toast, ask, dlg, room: s?.code }); }
    if (p === '/midnight') { clear(''); return Solo.run('midnight', root); }
    const g = p.match(/^\/play\/(\w+)$/); if (g && SOLO[g[1]]) { clear(''); return Solo.run(g[1], root); }
    if (p !== '/') history.replaceState(null, '', '/');
    home();
  }
  addEventListener('popstate', route);
  route();
})();
