/* Описания игр и отрисовка каждой фазы. Сервер присылает v (состояние комнаты) и v.d (то, что можно видеть этому экрану). */
const GAMES = {
  who: { t: 'Кто из нас?', min: 3, time: '8 мин', tag: 'Разогрев', c: '#e8486a', s: 'Голосуем, кто первым уснёт в новогоднюю ночь', r: ['На экране фраза: «Кто из нас…»', 'Каждый тайно голосует за любого, можно и за себя', 'Совпали с большинством — очко'] },
  bluff: { t: 'Верю — не верю', min: 3, time: '15 мин', tag: 'Хитрость', c: '#2aa6a0', s: 'Придумайте выдумку, в которую поверят', r: ['Читаем странный, но настоящий факт с пропуском', 'Каждый придумывает правдоподобную выдумку', 'Находим правду: 2 очка. За каждого, кто поверил вам, ещё 1'] },
  doodle: { t: 'Каляки-маляки', min: 3, time: '15 мин', tag: 'Рисование', c: '#ff8a1f', s: 'Нарисуйте пальцем «пингвина-повара»', r: ['Все рисуют на телефонах своё секретное задание', 'К каждому рисунку остальные придумывают обманные названия', 'Угадали настоящее — 2 очка вам и 1 художнику. Обманули — 1 вам'] },
  phone: { t: 'Сломанный телефон', min: 4, time: '15 мин', tag: 'Рисование', c: '#8a63d2', s: 'Фраза, рисунок, догадка — и всё перепуталось', r: ['Напишите смешную фразу', 'Следующий её рисует, другой описывает рисунок, и так по кругу', 'В конце листаем альбомы и выбираем лучшие страницы'] },
  quip: { t: 'Кто смешнее', min: 3, time: '12 мин', tag: 'Юмор', c: '#d99a00', s: 'Дуэли ответов: побеждает самый смешной', r: ['Каждый отвечает на две фразы', 'Ответы встречаются парами, остальные выбирают смешной', 'Голос — очко, а в финале два'] },
  spy: { t: 'Шпион', min: 4, time: '20 мин', tag: 'Разговор', c: '#3d7ea6', s: 'Все знают, где мы. Кроме одного', r: ['Телефоны показывают всем одно место, а шпиону — что он шпион', 'По очереди задаём друг другу вопросы: «Тут холодно?»', 'Ищем шпиона, а он пытается понять, где находится'] },
  santa: { t: 'Похищение Деда Мороза', min: 5, time: '20 мин', tag: 'Тайные роли', c: '#b3243a', s: 'Новогодняя мафия без ведущего', r: ['Со второй ночи Гринч уводит по одному гостю', 'Снегурочка проверяет, Снеговик охраняет, остальные рассуждают', 'Днём все вместе решают, кто Гринч'] },
  year: { t: 'Чей это ответ?', min: 3, time: '15 мин', tag: 'По душам', c: '#4b9e5f', s: 'Угадайте, кто что написал о своём годе', r: ['Все честно отвечают на один вопрос', 'Ответы читаем без имён', 'Угадали автора — очко вам, нет — очко автору'] },
  quiz: { t: 'Новогодняя викторина', min: 2, time: '6 мин', tag: 'Знания', c: '#c8542b', s: '10 вопросов про праздник, кино и сказки', r: ['Четыре варианта, один верный', 'Чем быстрее ответ, тем больше очков', 'Удобно играть с ребёнком вдвоём с одного телефона'] },
  number: { t: 'Плюс-минус', min: 2, time: '7 мин', tag: 'Знания', c: '#38768f', s: 'Сколько весил новогодний шар? Кто ближе?', r: ['Ответ — всегда число', 'Точно знать не нужно: очки получают трое ближайших', 'Попали в точку — ещё 2 очка'] },
  me: { t: 'Знаете ли вы меня?', min: 3, time: '12 мин', tag: 'По душам', c: '#c2557a', s: 'Одна правда о себе и две выдумки', r: ['Выберите тему, напишите правду о себе и две выдумки', 'Остальные ищут, где правда', 'Угадали — очко и вам, и автору: хорошо, когда вас знают'] },
  emoji: { t: 'Смайлики', min: 2, time: '5 мин', tag: 'Для всех возрастов', c: '#6f8f2f', s: 'Угадайте сказку или фильм по картинкам', r: ['На экране ряд смайликов', 'Выберите, какая сказка, фильм или блюдо зашифрованы', 'Чем быстрее, тем больше очков'] },
  count: { t: 'Сколько игрушек?', min: 2, time: '5 мин', tag: 'Для всех возрастов', c: '#2f8fd0', s: 'Картинка мелькнёт на четыре секунды. Считайте!', r: ['Телефон скажет, какую игрушку считать', 'Картинка видна всего четыре секунды', 'Чем ближе ваше число, тем больше очков. Подойдёт всем, кто умеет считать'] },
  grab: { t: 'Поймай мандарин', min: 2, time: '3 мин', tag: 'Для всех возрастов', c: '#e07a14', s: 'Кто быстрее? Читать не нужно, подойдёт малышам', r: ['На всех телефонах разом выскакивают игрушки', 'Нажимайте только на мандарины', 'Чем быстрее, тем больше очков. За другую игрушку минус три'] },
  own: { t: 'Своя викторина', min: 3, time: '1 мин на вопрос', tag: 'По душам', c: '#a8553a', s: 'Вопросы про вашу семью, которые вы напишете сами', r: ['Ведущий заранее пишет вопросы и варианты ответов', 'На игре он читает их вслух и рассказывает истории, а остальные отвечают', 'Чем быстрее верный ответ, тем больше очков. Ведущему — три звезды за труд'] },
  clock: { t: 'Внутренние часы', min: 2, time: '3 мин', tag: 'Для всех возрастов', c: '#7c6a2e', s: 'Нажмите «Стоп» ровно на двенадцатой секунде', r: ['Часы идут три секунды, потом прячутся', 'Считайте про себя и жмите «Стоп»', 'Очки получают трое самых точных. Читать не нужно, играют и малыши'] },
};
const SOLO = {
  krokodil: { t: 'Крокодил', time: 'сколько захотите', tag: 'Команды', c: '#4b9e5f', i: 'words', s: 'Показываем или объясняем слова на время' },
  ktoya: { t: 'Кто я?', time: '1 минута на ход', tag: 'Команды', c: '#d99a00', i: 'head', s: 'Телефон на лбу, остальные подсказывают' },
  fanty: { t: 'Фанты', time: 'сколько захотите', tag: 'Весёлые задания', c: '#e8486a', i: 'fanty', s: 'Телефон выбирает, кому и что выполнить' },
  hlopushka: { t: 'Хлопушка', time: '1 минута', tag: 'По кругу', c: '#c8542b', i: 'pop', s: 'Назвали слово — передали телефон. У кого бахнет?' },
  tri: { t: 'Назови три', time: '10 мин', tag: 'По кругу', c: '#38768f', i: 'three', s: 'Три салата за семь секунд. Время пошло!' },
  ili: { t: 'Или — или', time: 'сколько захотите', tag: 'Поговорить', c: '#8a63d2', i: 'either', s: 'Уметь летать или стать невидимкой?' },
  luck: { t: 'Предсказания', time: '5 мин', tag: 'Под конец вечера', c: '#ff8a1f', i: 'luck', s: 'Почистите мандарин, узнайте свой 2027-й' },
};
const ROLES = {
  grinch: ['Гринч', 'Ночью выберите, кого увести с праздника. Днём притворяйтесь обычным гостем.'],
  snegurka: ['Снегурочка', 'Каждую ночь проверяйте одного гостя: Гринч он или нет.'],
  snowman: ['Снеговик', 'Каждую ночь охраняйте одного гостя, можно себя. Одного и того же две ночи подряд нельзя.'],
  guest: ['Гость', 'Слушайте, рассуждайте и голосуйте. Ночью отметьте, кого подозреваете: так никто не поймёт вашу роль.'],
};

const P = (v, id) => v.players.find((p) => p.id === id) || { name: '?', toy: 0 };
const who = (v, id, cls = '') => html`<span class="who ${cls}" style="--c:${toyColor(P(v, id).toy)}">${raw(toySvg(P(v, id).toy))}<b>${P(v, id).name}</b></span>`;
const minis = (v, ids) => html`<span class="minis">${ids.map((id) => who(v, id, 'mini'))}</span>`;
const by = (votes, x) => Object.keys(votes).filter((id) => votes[id] === x);
const plus = (n) => n ? html`<em class="plus">+${n}</em>` : '';
const sent = (v, t = 'Принято', edit = '') => v.mine ? html`<p class="sent">${t}. ${v.done < v.need ? 'Ждём остальных' : ''} ${raw(edit)}</p>` : '';
const pic = (id, cls = '') => id ? html`<canvas class="pic ${cls}" data-pic="${id}"></canvas>` : html`<div class="pic lost">Рисунок потерялся</div>`;
const area = (name, ph, max, val = '') => html`<textarea name="${name}" rows="2" maxlength="${max}" placeholder="${ph}" aria-label="${ph}" enterkeyhint="done">${val}</textarea>`;
const pickList = (v, ids, my, off = []) => html`<div class="people">${ids.map((id) => html`<button type="button" class="person" data-act="${JSON.stringify({ p: id })}" aria-pressed="${my === id}" ${off.includes(id) ? raw('disabled') : ''} style="--c:${toyColor(P(v, id).toy)}">${raw(toySvg(P(v, id).toy))}<b>${P(v, id).name}</b></button>`)}</div>`;
const waitTv = (v, t) => html`<p class="hint">${t}</p>`;
const secs = (ms) => (ms / 1000).toFixed(2).replace('.', ',');

/* Каждая функция возвращает разметку главной части экрана. v.me === null — телевизор. */
/* Быстрый выбор в комнате: каким играм подходит какое настроение. */
const MOODS = {
  fast: ['Быстрые', ['grab', 'clock', 'count', 'emoji', 'who', 'quiz', 'number']],
  kids: ['С малышами', ['grab', 'clock', 'count', 'emoji', 'doodle', 'who']],
  draw: ['Рисуем', ['doodle', 'phone']],
  sly: ['Хитрим', ['bluff', 'spy', 'santa', 'me']],
  soul: ['По душам', ['year', 'me', 'who', 'own']],
  mind: ['Знания', ['quiz', 'number', 'emoji', 'own']],
};
/* Звания для итогов вечера. */
const TITLES = { who: 'Знаток своих', bluff: 'Король выдумок', doodle: 'Художник года', phone: 'Мастер связи', quip: 'Главный шутник', spy: 'Агент 00-Мандарин', santa: 'Гроза Гринчей', year: 'Чтец душ', quiz: 'Ходячая энциклопедия', number: 'Точный глаз', me: 'Человек-загадка', emoji: 'Переводчик со смайликов', count: 'Быстрый взгляд', own: 'Хранитель семейных историй', clock: 'Живые куранты', grab: 'Самые быстрые руки' };
const SPARE = ['Душа компании', 'Мастер хорошего настроения', 'Главный по мандаринам', 'Лучший болельщик', 'Хранитель оливье', 'Повелитель гирлянд', 'Самый загадочный гость', 'Капитан хлопушек'];
const titleOf = (r, rows) => TITLES[r.title] || SPARE[rows.filter((x) => !x.title).indexOf(r) % SPARE.length];

const R = {
  own: (v) => html`${v.d.author === v.me ? html`<p class="hint">Вы автор: читайте вслух. ${v.phase === 'reveal' ? 'Самое время для истории!' : 'Ответ не выдавайте.'}</p>` : ''}${R.quiz(v)}`,
  emoji: (v) => R.quiz(v),
  count(v) {
    const d = v.d, end = v.phase === 'reveal', toy = raw(toySvg(d.kind));
    const field = (cls = '') => html`<div class="field ${cls}" data-field aria-hidden="true">${d.items.map(([k, x, y, dx, dy, a]) => html`<i class="${k === d.kind ? 'hit' : ''}" style="left:${(x + .5) / 7 * 100}%;top:${(y + .5) / 5 * 100}%;transform:translate(-50%,-50%) translate(${dx}%,${dy}%) rotate(${a}deg)">${raw(toySvg(k))}</i>`)}</div>`;
    if (end) return html`<h1 class="q sm">Правильно: <mark>${d.a}</mark></h1>${field('done')}<ol class="rows">${Object.entries(d.ans).sort((a, b) => Math.abs(a[1] - d.a) - Math.abs(b[1] - d.a)).map(([id, n]) => html`<li>${who(v, id)}<span>${fmt(n)}</span>${plus(d.gain[id])}</li>`)}</ol>`;
    return html`<h1 class="q sm lookfor">Сколько здесь таких игрушек? ${toy}</h1>${field('hid')}<p class="huge name" data-cd></p>
      ${v.playing ? html`<form data-send="n" data-auto class="numform late" data-late><input name="n" inputmode="numeric" pattern="[0-9 ]*" maxlength="3" autocomplete="off" placeholder="Сколько?" aria-label="Сколько было игрушек" value="${d.my ?? ''}"><span>шт.</span><button class="btn big">${v.mine ? 'Изменить' : 'Ответить'}</button></form>${sent(v, 'Записали')}` : ''}`;
  },
  grab(v) {
    const d = v.d;
    if (v.phase === 'run') return html`<h1 class="q sm lookfor">Ловите только ${raw(toySvg(0))}</h1><div class="field arena" data-arena><p class="huge" data-num></p></div>${v.playing ? html`<p class="hint" data-note>${d.my ? `Поймано: ${d.my[0]}. Ждём остальных` : 'Приготовьте палец'}</p>` : waitTv(v, 'Ловите на своих телефонах')}`;
    const rows = Object.entries(d.ans).sort((a, b) => d.gain[b[0]] - d.gain[a[0]]);
    return html`<h1 class="q sm">Улов раунда</h1><ol class="rows">${rows.map(([id, a]) => html`<li>${who(v, id)}<span>${a[0]} ${raw(toySvg(0))}${a[1] ? html` <small>мимо ${a[1]}</small>` : ''}</span>${plus(d.gain[id])}</li>`)}</ol>${rows.length ? '' : html`<p class="note">Все мандарины укатились.</p>`}`;
  },
  me(v) {
    const d = v.d;
    if (v.phase === 'write') {
      if (!v.playing) return html`<h1 class="q">Пишем правду и выдумки о себе</h1>${waitTv(v, 'Одна правда и две неправды. Чем правдоподобнее, тем интереснее.')}`;
      const m = d.my || { k: 0, t: ['', '', ''] };
      return html`<h1 class="q sm">Выберите тему о себе</h1><form data-send="me" data-auto><div class="topics">${d.topics.map((t, i) => html`<label><input type="radio" name="k" value="${i}" ${m.k === i ? raw('checked') : ''}><span>${t}</span></label>`)}</div>
        ${['Правда', 'Выдумка', 'Ещё одна выдумка'].map((p, i) => area('t', p, 50, m.t[i]))}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${sent(v)}`;
    }
    const own = d.by === v.me, end = v.phase === 'reveal';
    return html`<p class="author">${who(v, d.by, 'bigw')}</p><h1 class="q sm">${d.q}</h1><div class="opts ${end ? 'reveal' : ''}">${d.o.map((o, i) => html`<button type="button" class="opt ${end ? (i === d.a ? 'right' : 'wrong') : ''}" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}" ${end || own || !v.playing ? raw('disabled') : ''}><b>${o}</b>${end && by(d.votes, i).length ? html`<span class="believed">${minis(v, by(d.votes, i))}</span>` : ''}</button>`)}</div>
      ${own && !end ? html`<p class="hint">Это о вас. Не выдайте правду лицом!</p>` : ''}${end ? html`<p class="verdict ${by(d.votes, d.a).length ? 'good' : ''}">${by(d.votes, d.a).length ? `Знают: ${by(d.votes, d.a).length}. Столько же очков автору` : 'Никто не угадал!'}</p>` : sent(v, 'Выбор сделан', 'Можно передумать.')}`;
  },
  quiz(v) {
    const d = v.d, rev = v.phase === 'reveal';
    return html`<h1 class="q">${d.q}</h1><div class="opts four ${d.o.some((o) => o.split(' ').some((w) => w.length > 13)) ? 'long' : ''}">${d.o.map((o, i) => html`<button type="button" class="opt o${i} ${rev ? (i === d.a ? 'right' : 'wrong') : ''}" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}" ${rev || d.my !== null || !v.playing ? raw('disabled') : ''}><b>${o}</b>${rev ? minis(v, by(d.ans, i)) : ''}</button>`)}</div>
      ${rev ? html`${d.n ? html`<p class="note">${d.n}</p>` : ''}${v.playing ? html`<p class="verdict ${d.my === d.a ? 'good' : ''}">${d.my === d.a ? `Верно! +${d.gain[v.me]}` : d.my === null ? 'Не успели' : 'Мимо'}</p>` : ''}` : sent(v)}`;
  },
  number(v) {
    const d = v.d;
    if (v.phase === 'ask') return html`<h1 class="q">${d.q}</h1>${v.playing ? html`<form data-send="n" data-auto class="numform"><input name="n" inputmode="numeric" pattern="[0-9 ]*" maxlength="15" autocomplete="off" placeholder="Ваше число" aria-label="Ваше число" value="${d.my ?? ''}"><span>${d.u}</span><button class="btn big">${v.mine ? 'Изменить' : 'Ответить'}</button></form>${sent(v, 'Записали')}` : waitTv(v, 'Пишите число на телефонах. Точно знать не обязательно.')}`;
    const rows = Object.entries(d.ans).sort((a, b) => Math.abs(a[1] - d.a) - Math.abs(b[1] - d.a));
    return html`<h2 class="q sm">${d.q}</h2><p class="huge">${fmt(d.a)} <small>${d.u}</small></p>${d.n ? html`<p class="note">${d.n}</p>` : ''}
      <ol class="rows">${rows.map(([id, n]) => html`<li>${who(v, id)}<span>${fmt(n)}</span>${plus(d.gain[id])}</li>`)}</ol>`;
  },
  clock(v) {
    const d = v.d, t = d.target / 1000;
    if (v.phase === 'run') return html`<h1 class="q">Остановите часы на <mark>${secs(d.target).replace(',00', '-й')}</mark> ${t === 20.27 ? 'секунды' : 'секунде'}</h1>
      <div class="face" data-face><i class="hand" data-hand></i><b data-num></b></div>
      ${v.playing ? (d.my === null ? html`<button type="button" class="btn stop" data-stop disabled>Приготовьтесь</button>` : html`<p class="sent">Часы остановлены. Сколько вышло, узнаем вместе.</p>`) : waitTv(v, 'Считайте про себя и жмите «Стоп» на телефоне')}`;
    const rows = Object.entries(d.ans).sort((a, b) => Math.abs(a[1] - d.target) - Math.abs(b[1] - d.target));
    return html`<h1 class="q">Нужно было <mark>${secs(d.target)}</mark></h1><ol class="rows">${rows.map(([id, ms]) => html`<li>${who(v, id)}<span>${secs(ms)} <small>${ms >= d.target ? '+' : '−'}${secs(Math.abs(ms - d.target))}</small></span>${plus(d.gain[id])}</li>`)}</ol>${rows.length ? '' : html`<p class="note">Никто не успел остановить часы.</p>`}`;
  },
  who(v) {
    const d = v.d;
    const h = html`<h1 class="q"><small>Кто из нас</small> ${d.q}?</h1>`;
    if (v.phase === 'vote') return html`${h}${v.playing ? pickList(v, d.pick, d.my) : waitTv(v, 'Голосуйте на телефонах')}${sent(v, 'Голос принят', 'Можно передумать.')}`;
    const cnt = d.pick.map((id) => [id, by(d.ans, id)]).filter((x) => x[1].length).sort((a, b) => b[1].length - a[1].length);
    return html`${h}<ol class="rows votes">${cnt.map(([id, vs]) => html`<li class="${d.top.includes(id) ? 'best' : ''}">${who(v, id)}<span class="count">${vs.length}</span>${minis(v, vs)}</li>`)}</ol>${v.playing && d.my ? html`<p class="verdict ${d.top.includes(d.my) ? 'good' : ''}">${d.top.includes(d.my) ? 'Вы с большинством: +1' : 'У вас особое мнение'}</p>` : ''}`;
  },
  bluff(v) {
    const d = v.d, art = v.game === 'doodle';
    const h = art ? html`<div class="gallery">${pic(d.pic)}<p>Рисует ${who(v, d.author)}</p></div>` : html`<h1 class="q fact">${raw(esc(d.q).replace('___', '<mark class="gap">…</mark>'))}</h1>`;
    const mineArt = art && d.author === v.me && v.me;
    if (v.phase === 'write') return html`${h}${mineArt ? html`<p class="hint">Это ваш рисунок. Молчите и не подсказывайте!</p>` : v.playing ? html`<form data-send="t" data-auto>${area('t', art ? 'Как мог бы называться рисунок' : 'Ваша выдумка вместо пропуска', 50, d.my || '')}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${sent(v)}` : waitTv(v, art ? 'Придумайте на телефонах обманное название рисунка' : 'Придумайте на телефонах, что могло быть вместо пропуска')}`;
    if (v.phase === 'vote') return html`${h}<p class="hint">${mineArt ? 'Смотрим, кто угадает ваш рисунок' : art ? 'Что здесь нарисовано на самом деле?' : 'Где правда?'}</p><div class="opts">${d.opts.map((o, i) => html`<button type="button" class="opt" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}" ${o.own || !v.playing || mineArt ? raw('disabled') : ''}><b>${o.t}</b>${o.own ? html`<small>ваш вариант</small>` : ''}</button>`)}</div>${sent(v, 'Выбор сделан', 'Можно передумать.')}`;
    const o = [...d.opts.map((x, i) => ({ ...x, i }))].sort((a, b) => a.true - b.true || by(d.votes, a.i).length - by(d.votes, b.i).length).filter((x) => x.true || x.by.length || by(d.votes, x.i).length);
    return html`${h}<div class="opts reveal">${o.map((x) => html`<div class="opt ${x.true ? 'right' : ''}"><b>${x.t}</b><small>${x.true ? 'Правда' : x.by.length ? html`Придумал${x.by.length > 1 ? 'и' : '(а)'} ${x.by.map((id) => P(v, id).name).join(', ')}` : 'Придумал телефон'}</small>${by(d.votes, x.i).length ? html`<span class="believed">${x.true ? 'Угадали' : 'Поверили'}: ${minis(v, by(d.votes, x.i))}</span>` : ''}</div>`)}</div>${d.n ? html`<p class="note">${d.n}</p>` : ''}${v.playing ? html`<p class="verdict ${d.gain[v.me] ? 'good' : ''}">${d.gain[v.me] ? `Вам +${d.gain[v.me]}` : 'В этот раз без очков'}</p>` : ''}`;
  },
  doodle(v) {
    if (v.phase !== 'draw') return R.bluff(v);
    if (!v.playing) return html`<h1 class="q">Все рисуют</h1>${waitTv(v, 'У каждого своё секретное задание на телефоне')}`;
    return v.mine ? html`<h1 class="q">Шедевр готов</h1><p class="sent">Ждём остальных художников. Не рассказывайте, что рисовали.</p>` : html`<h1 class="q sm">Нарисуйте: <mark>${v.d.task}</mark></h1><form data-send="pic" data-auto>${raw(Draw.html)}<button class="btn big">Готово</button></form>`;
  },
  phone(v) {
    const d = v.d;
    if (v.phase === 'write' || v.phase === 'draw') {
      if (!v.playing) return html`<h1 class="q">${v.phase === 'draw' ? 'Рисуем чужие фразы' : d.step ? 'Описываем чужие рисунки' : 'Придумываем фразы'}</h1>${waitTv(v, `Шаг ${d.step + 1} из ${d.steps}. Соседу в телефон не подглядывать!`)}`;
      if (v.phase === 'draw') return v.mine ? html`<h1 class="q">Рисунок уехал к соседу</h1>${sent(v)}` : html`<h1 class="q sm">Нарисуйте: <mark>${d.prev?.t || 'что угодно — фраза потерялась'}</mark></h1><form data-send="pic" data-auto>${raw(Draw.html)}<button class="btn big">Готово</button></form>`;
      if (d.step) return html`<h1 class="q sm">Что здесь нарисовано?</h1>${pic(d.prev?.pic)}<form data-send="t" data-auto>${area('t', d.prev?.pic ? 'Опишите одной фразой' : 'Придумайте любую фразу', 80, d.my || '')}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${sent(v)}`;
      return html`<h1 class="q sm">Придумайте смешную фразу, которую можно нарисовать</h1><form data-send="t" data-auto>${area('t', 'Например: кот учит собаку мяукать', 80, d.my || '')}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${v.mine ? '' : html`<p class="hint">Или возьмите готовую:</p><div class="ideas">${d.ideas.map((t) => html`<button type="button" class="btn ghost" data-fill="${t}">${t}</button>`)}</div>`}${sent(v)}`;
    }
    const pages = d.pages.map((p, i) => html`<li class="page ${p.by === v.me ? 'me' : ''}">${who(v, p.by, 'mini')}${p.pic ? pic(p.pic) : html`<p class="bubble">${p.t || (i % 2 ? 'Рисунок потерялся' : 'Фраза потерялась')}</p>`}
      ${v.phase === 'like' && v.playing && p.by !== v.me ? html`<button type="button" class="btn small ${d.my === i ? '' : 'ghost'}" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}">${d.my === i ? 'Лучшая!' : 'Выбрать'}</button>` : ''}
      ${v.phase === 'liked' && by(d.votes, i).length ? html`<span class="believed">Нравится: ${minis(v, by(d.votes, i))}</span>` : ''}</li>`);
    return html`<h1 class="q sm">Альбом игрока ${P(v, d.owner).name}</h1><ol class="album">${pages}</ol>${v.phase === 'like' ? html`<p class="hint stick">${v.playing ? 'Какая страница самая смешная?' : 'Выберите на телефонах самую смешную страницу'}</p>` : ''}`;
  },
  quip(v) {
    const d = v.d, two = v.phase === 'vote2' || v.phase === 'reveal2';
    if (v.phase === 'write') {
      if (!v.playing) return html`<h1 class="q">Придумываем ответы</h1>${waitTv(v, 'У каждого на телефоне две фразы. Чем смешнее, тем лучше.')}`;
      return html`<form data-send="qs" data-auto>${d.qs.map((q) => html`<label class="duo"><span class="q sm">${q.q}</span>${area('t', 'Ваш ответ', 80, q.my)}</label>`)}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${sent(v)}`;
    }
    if (v.phase === 'write2') return html`<p class="hint">Финал: отвечают все, голоса дороже вдвое</p><h1 class="q">${d.q}</h1>${v.playing ? html`<form data-send="t" data-auto>${area('t', 'Ваш ответ', 80, d.my || '')}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${sent(v)}` : ''}`;
    if (v.phase === 'vote' || v.phase === 'vote2') return html`<h1 class="q">${d.q}</h1>${d.duel ? html`<p class="hint">Это ваша дуэль. Делайте каменное лицо.</p>` : ''}<div class="opts ${two ? '' : 'vs'}">${d.ans.map((a) => html`<button type="button" class="opt" data-act='${JSON.stringify({ p: a.id })}' aria-pressed="${d.my === a.id}" ${!v.playing || d.duel || a.id === v.me ? raw('disabled') : ''}><b>${a.t}</b>${a.id === v.me ? html`<small>ваш ответ</small>` : ''}</button>`)}</div>${sent(v, 'Голос принят', 'Можно передумать.')}`;
    const top = Math.max(...d.ans.map((a) => by(d.votes, a.id).length));
    return html`<h1 class="q sm">${d.q}</h1><div class="opts ${two ? '' : 'vs'} reveal">${(two ? [...d.ans].sort((a, b) => by(d.votes, b.id).length - by(d.votes, a.id).length) : d.ans).map((a) => { const n = by(d.votes, a.id); return html`<div class="opt ${top && n.length === top ? 'right' : ''}"><b>${a.t}</b>${who(v, a.id, 'mini')}${n.length ? html`<span class="believed">${n.length} ${plural(n.length, 'голос', 'голоса', 'голосов')}: ${minis(v, n)}</span>` : ''}</div>`; })}</div>`;
  },
  year(v) {
    const d = v.d;
    if (v.phase === 'write') return html`<p class="hint">Вопрос ${d.qi} из ${d.qn}. Отвечайте честно, но так, чтобы вас не узнали</p><h1 class="q">${d.q}</h1>${v.playing ? html`<form data-send="t" data-auto>${area('t', 'Ваш ответ', 120, d.my || '')}<button class="btn big">${v.mine ? 'Заменить' : 'Готово'}</button></form>${sent(v)}` : ''}`;
    const card = html`<h2 class="q sm">${d.q}</h2><blockquote class="letter">${d.t}</blockquote>`;
    if (v.phase === 'guess') return html`${card}${v.playing && !d.own ? html`<p class="hint">Кто это написал?</p>${pickList(v, d.who.filter((x) => x !== v.me), d.my)}` : html`<p class="hint">${d.own ? 'Это ваш ответ. Не выдайте себя!' : 'Кто это написал?'}</p>`}${sent(v, 'Выбор сделан', 'Можно передумать.')}`;
    const ok = by(d.votes, d.by), no = Object.keys(d.votes).filter((id) => d.votes[id] !== d.by);
    return html`${card}<p class="author">Это ${who(v, d.by, 'bigw')}</p>${ok.length ? html`<p class="believed">Узнали: ${minis(v, ok)}</p>` : html`<p class="note">Никто не узнал!</p>`}${no.length ? html`<p class="believed dim">Ошиблись: ${minis(v, no)}</p>` : ''}`;
  },
  spy(v) {
    const d = v.d;
    if (v.phase === 'reveal') {
      const won = d.how === 'guessed' || d.how === 'hidden';
      const why = { guessed: 'Шпион назвал место верно', missed: d.guess ? `Шпион назвал «${d.guess}» и ошибся` : 'Шпиона поймали', hidden: 'Шпиона не нашли', left: 'Шпион сбежал из комнаты' }[d.how];
      return html`<p class="hint">Мы были здесь:</p><p class="huge name">${d.place}</p><p class="author">Шпион — ${who(v, d.who, 'bigw')}</p><p class="verdict ${won ? '' : 'good'}">${why}. ${d.how === 'left' ? '' : won ? 'Победа шпиона: +3' : 'Победа остальных'}</p>
        ${Object.keys(d.votes).length ? html`<ul class="pairs">${Object.entries(d.votes).map(([a, b]) => html`<li>${who(v, a, 'mini')}<i>→</i>${who(v, b, 'mini')}</li>`)}</ul>` : ''}`;
    }
    const card = v.playing && 'spy' in d ? html`<button type="button" class="secret" data-hold><span class="cover">Нажмите и держите, чтобы увидеть карту</span><span class="inside">${d.spy ? html`<b>Вы шпион</b><small>Слушайте и поймите, где все находятся</small>` : html`<b>${d.place}</b><small>Вы здесь — ${d.role}</small>`}</span></button>` : '';
    const list = (can) => html`<div class="places">${d.list.map((p) => can ? html`<button type="button" data-place="${p}">${p}</button>` : html`<span>${p}</span>`)}</div>`;
    if (v.phase === 'talk') return html`<h1 class="q sm">Задавайте вопросы по кругу</h1><p class="hint">Начинает ${P(v, d.first).name}. Спросите кого угодно о месте, но не выдайте его шпиону.</p>${card}
      ${v.playing ? html`<button type="button" class="btn ${v.mine ? '' : 'ghost'}" data-act="{}" aria-pressed="${v.mine}">${v.mine ? 'Вы готовы голосовать. Отменить' : 'Готов голосовать'}</button><p class="hint" data-ready></p><details><summary>Все возможные места</summary><p class="hint">Шпион может нажать на место и назвать его. Попытка одна!</p>${list(true)}</details>` : html`<p class="hint" data-ready></p>${list(false)}`}`;
    if (v.phase === 'vote') return html`<h1 class="q">Кто шпион?</h1>${v.playing ? pickList(v, d.pick.filter((x) => x !== v.me), d.my) : waitTv(v, 'Голосуйте на телефонах')}${sent(v, 'Голос принят', 'Можно передумать.')}`;
    return html`<h1 class="q">${P(v, d.who).name} — шпион!</h1>${d.spy ? html`<p class="hint">Последний шанс: угадайте место — и победа ваша.</p>${list(true)}` : html`<p class="hint">Но у шпиона есть последний шанс: угадать, где мы.</p>`}`;
  },
  santa(v) {
    const d = v.d, role = d.role && ROLES[d.role];
    const card = role ? html`<button type="button" class="secret" data-hold><span class="cover">Нажмите и держите, чтобы увидеть роль</span><span class="inside"><b>${role[0]}</b><small>${role[1]}${d.pals?.length ? ` Сообщник: ${d.pals.map((id) => P(v, id).name).join(', ')}.` : ''}</small></span></button>` : '';
    const ghost = d.out ? html`<p class="hint">Вы уже дома и всё знаете. Только никому не подсказывайте!</p><ul class="pairs">${Object.entries(d.all).map(([id, r]) => html`<li class="${d.alive.includes(id) ? '' : 'dim'}">${who(v, id, 'mini')} <span>${ROLES[r][0]}</span></li>`)}</ul>` : '';
    const table = html`<div class="table">${v.order.map((id) => who(v, id, d.alive.includes(id) ? '' : 'dead'))}</div>`;
    const known = d.known && Object.keys(d.known).length ? html`<p class="hint">Вы проверили: ${Object.entries(d.known).map(([id, bad]) => `${P(v, id).name} — ${bad ? 'Гринч!' : 'не Гринч'}`).join(', ')}</p>` : '';
    switch (v.phase) {
      case 'roles': return html`<h1 class="q">Кто-то из гостей — Гринч</h1><p class="hint">Посмотрите свою роль и никому не говорите.</p>${card}${v.playing ? html`<button type="button" class="btn big" data-act="{}" ${v.mine ? raw('disabled') : ''}>${v.mine ? 'Ждём остальных' : 'Роль запомнил(а)'}</button>` : ''}`;
      case 'night': {
        if (!v.playing) return html`<h1 class="q">Ночь ${v.round}. Все смотрят в свои телефоны</h1>${table}`;
        if (d.out) return html`<h1 class="q">Ночь ${v.round}</h1>${ghost}`;
        const ask = { grinch: v.round === 1 ? 'К кому присмотреться? Уводить начнёте со второй ночи' : 'Кого увести с праздника?', snegurka: 'Кого проверить?', snowman: 'Кого охранять этой ночью?', guest: 'Кто кажется вам подозрительным?' }[d.role];
        const ids = d.alive.filter((x) => (x !== v.me || d.role === 'snowman') && !(d.pals || []).includes(x));
        return html`<h1 class="q sm">Ночь ${v.round}. ${ask}</h1>${v.mine ? html`<p class="sent">${d.role === 'snegurka' ? html`${P(v, d.my).name} — <b>${d.known[d.my] ? 'Гринч!' : 'не Гринч'}</b>. Спрячьте экран.` : 'Выбор сделан. Спрячьте экран.'}</p>` : pickList(v, ids, d.my, d.role === 'snowman' && d.saved ? [d.saved] : [])}`;
      }
      case 'morning': return html`<h1 class="q">${d.victim ? html`Утром не досчитались гостя` : d.rescued ? 'Снеговик никого не дал в обиду!' : 'Ночь прошла спокойно'}</h1>${d.victim ? html`<p class="author">${who(v, d.victim, 'bigw')}</p><p class="hint">Гринч отправил домой игрока ${P(v, d.victim).name}.</p>` : html`<p class="hint">Все на месте.${v.round === 1 ? ' Первой ночью Гринч только присматривался.' : ''}</p>`}`;
      case 'talk': return html`<h1 class="q">Обсуждаем: кто Гринч?</h1>${table}${ghost}${known}${d.out ? '' : card}${v.playing && !d.out ? html`<button type="button" class="btn ${v.mine ? '' : 'ghost'}" data-act="{}" aria-pressed="${v.mine}">${v.mine ? 'Вы готовы голосовать. Отменить' : 'Готов голосовать'}</button>` : ''}<p class="hint" data-ready></p>`;
      case 'vote': return html`<h1 class="q">Кого отправляем домой?</h1>${v.playing && !d.out ? html`${pickList(v, d.alive.filter((x) => x !== v.me), d.my)}<button type="button" class="btn ${d.my === 'skip' ? '' : 'ghost'}" data-act='{"p":"skip"}' aria-pressed="${d.my === 'skip'}">Никого, мы не уверены</button>${sent(v, 'Голос принят', 'Можно передумать.')}` : d.out ? ghost : waitTv(v, 'Голосуйте на телефонах')}`;
      default: return html`<h1 class="q">${d.gone ? html`${P(v, d.gone).name} уходит домой` : 'Никого не отправили'}</h1>${d.gone ? html`<p class="author">${who(v, d.gone, 'bigw')}</p><p class="verdict ${d.was === 'grinch' ? 'good' : ''}">${d.was === 'grinch' ? 'И это был Гринч!' : `Это был не Гринч, а ${ROLES[d.was][0].toLowerCase()}.`}</p>` : html`<p class="hint">Голоса разделились.</p>`}
        <ul class="pairs">${Object.entries(d.votes).map(([a, b]) => html`<li>${who(v, a, 'mini')}<i>→</i>${b === 'skip' ? 'никого' : who(v, b, 'mini')}</li>`)}</ul>`;
    }
  },
};
