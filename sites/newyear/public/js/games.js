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
  quiz: { t: 'Викторина', min: 2, time: '6 мин', tag: 'Знания', c: '#c8542b', s: 'Девять тем: праздник, кино, космос, смекалка…', r: ['Ведущий выбирает тему и число вопросов', 'Четыре варианта, один верный', 'Чем быстрее ответ, тем больше очков'] },
  snow: { t: 'Снежный ком', min: 2, time: '5 мин', tag: 'Знания', c: '#5b7fb5', s: 'Правда или выдумка? Не сбейтесь ни разу', r: ['На экране утверждение: правда это или выдумка?', 'За каждый верный ответ подряд ком растёт: 1, 2, 3, 4, 5 очков', 'Ошиблись или промолчали — ком растаял, начинаем с одного'] },
  crowd: { t: 'Одним словом', min: 3, time: '6 мин', tag: 'Вместе', c: '#a8557a', s: 'Напишите то же слово, что и большинство', r: ['Вопрос один на всех: «Чем пахнет Новый год?»', 'Напишите одно слово. Верного ответа нет: угадайте, что напишут другие', 'Самое частое слово — 3 очка, второе — 2, другие совпадения — 1'] },
  number: { t: 'Плюс-минус', min: 2, time: '7 мин', tag: 'Знания', c: '#38768f', s: 'Сколько весил новогодний шар? Кто ближе?', r: ['Ответ — всегда число', 'Точно знать не нужно: очки получают трое ближайших', 'Попали в точку — ещё 2 очка'] },
  me: { t: 'Знаете ли вы меня?', min: 3, time: '12 мин', tag: 'По душам', c: '#c2557a', s: 'Одна правда о себе и две выдумки', r: ['Выберите тему, напишите правду о себе и две выдумки', 'Остальные ищут, где правда', 'Угадали — очко и вам, и автору: хорошо, когда вас знают'] },
  emoji: { t: 'Смайлики', min: 2, time: '5 мин', tag: 'Разогрев', c: '#6f8f2f', s: 'Угадайте фильм или сериал по картинкам', r: ['На экране ряд смайликов', 'Выберите, какой фильм, сериал или блюдо зашифрованы', 'Чем быстрее, тем больше очков'] },
  own: { t: 'Своя викторина', min: 3, time: '1 мин на вопрос', tag: 'По душам', c: '#a8553a', s: 'Вопросы про вашу семью, которые вы напишете сами', r: ['Ведущий заранее пишет вопросы и варианты ответов', 'На игре он читает их вслух и рассказывает истории, а остальные отвечают', 'Чем быстрее верный ответ, тем больше очков. Ведущему — три звезды за труд'] },
  clock: { t: 'Внутренние часы', min: 2, time: '3 мин', tag: 'Разогрев', c: '#7c6a2e', s: 'Нажмите «Стоп» ровно на двенадцатой секунде', r: ['Часы идут три секунды, потом прячутся', 'Считайте про себя и жмите «Стоп»', 'Очки получают трое самых точных'] },
  ships: { t: 'Морской бой', min: 2, max: 2, time: '10 мин', tag: 'Дуэль', c: '#2f7fb8', s: 'Тот самый, только без тетрадки в клетку', r: ['Телефон сам расставит корабли. Не нравится — перемешайте', 'Стреляйте по очереди. Попали — стреляйте ещё раз', 'Кто первым потопит весь флот, тот и победил'] },
  four: { t: 'Четыре в ряд', min: 2, max: 2, time: '6 мин', tag: 'Дуэль', c: '#d7263d', s: 'Бросайте игрушки в столбики и мешайте сопернику', r: ['По очереди выбирайте столбик: игрушка упадёт вниз', 'Соберите четыре подряд: в строку, в столбик или наискосок', 'Играем до двух побед'] },
  pairs: { t: 'Пары', min: 2, max: 2, time: '5 мин', tag: 'Память', c: '#c65c8f', s: 'Двадцать карточек: где вторая такая же?', r: ['По очереди открывайте по две карточки', 'Одинаковые забираете себе и ходите ещё раз', 'Разные закрываются. Запоминайте: их видели оба'] },
  flip: { t: 'Переворот', min: 2, max: 2, time: '7 мин', tag: 'Логика', c: '#2f8f6b', s: 'Зажмите чужие фишки, и они станут вашими', r: ['Ставьте фишку так, чтобы чужие оказались между двумя вашими', 'Все зажатые переворачиваются в ваш цвет: по прямой и наискосок', 'Ходить можно в клетки с точкой. Побеждает тот, у кого в конце фишек больше'] },
  safe: { t: 'Взломай сейф', min: 2, max: 2, time: '8 мин', tag: 'Логика', c: '#4a6b8a', s: 'Кто первым угадает чужой код из четырёх цифр?', r: ['Каждый прячет в сейф код из четырёх разных цифр', 'Называйте догадку. Телефон скажет, сколько цифр на месте, а сколько есть, но не там', 'Кто раньше открыл чужой сейф, тот и победил'] },
  word: { t: 'Спаси снеговика', min: 2, max: 2, time: '10 мин', tag: 'Слова', c: '#2aa6a0', s: 'Загадайте друг другу слова и откройте их по буквам', r: ['Напишите слово, которое будет отгадывать соперник', 'Открывайте своё по буквам. С каждой ошибкой снеговик тает', 'Чем больше от него осталось, тем больше очков. Три раунда'] },
  know: { t: 'Как ты меня знаешь?', min: 2, time: '6 мин', tag: 'По душам', c: '#c2557a', s: 'Один выбирает о себе, другой угадывает', r: ['На экране вопрос об одном из вас: любимое утро, отпуск, страхи', 'Он отвечает честно, а остальные угадывают его ответ', 'Угадали — очко. Потом меняетесь'] },
  sync: { t: 'Одна мысль на двоих', min: 2, time: '4 мин', tag: 'Вместе', c: '#8a63d2', s: 'Совпадёт ли ваш выбор, если не сговариваться?', r: ['Шесть вариантов, верного нет', 'Выберите тот, который, по-вашему, выберет и другой. Молча!', 'Совпали — очко обоим. Вдвоём вы одна команда'] },
};
/* Для двоих: первые идут ходами, поэтому телефон, который ждёт, спрашивает сервер чаще. */
const DUELS = ['ships', 'four', 'pairs', 'flip', 'safe', 'word'], DUO = [...DUELS, 'know', 'sync'];
/* Большая комната: ведущий ведёт, остальные играют. Проверка та же, что в Room::BIG. */
const BIG = ['quiz', 'own', 'snow', 'crowd', 'emoji', 'number', 'sync', 'clock'], TEAMS = [['Красные', '#e8486a'], ['Жёлтые', '#ffd23f'], ['Зелёные', '#5cc08a'], ['Синие', '#58a9e0']];
/* Темы викторины: ключи те же, что в app/content/topics.php, пустой — новогодняя. */
const THEMES = { '': 'Новый год и мир', movies: 'Кино и мультфильмы', space: 'Космос и наука', logic: 'Смекалка', kazakhstan: 'Казахстан', school: 'Школа, 5–7 класс', senior: 'Школа, 8–11 класс', kz: 'Қазақша', english: 'English' };
const topOf = (v, rows, id, n = 10) => { if (!v.big) return rows; const a = rows.slice(0, n), me = rows.slice(n).find((r) => id(r) === v.me); return me ? [...a, me] : a; };
/* Среднее очков на человека: команды могут быть неравными. */
const teamRows = (v, score) => TEAMS.slice(0, v.teams).map((t, i) => { const a = v.players.filter((p) => p.team === i && p.id in score); return { t: t[0], c: t[1], i, n: a.length ? Math.round(a.reduce((s, p) => s + score[p.id], 0) / a.length * 10) / 10 : 0 }; }).sort((a, b) => b.n - a.n);
const teamList = (v, score) => html`<ul class="teams">${teamRows(v, score).map((t) => html`<li style="--c:${t.c}"><b>${t.t}</b><span>${String(t.n).replace('.', ',')}</span></li>`)}</ul>`;
const whyNot = (g, n) => n < g.min ? `нужно от ${g.min} игроков` : g.max && n > g.max ? 'только для двоих' : '';
const forWhom = (g) => g.max === 2 ? 'для двоих' : `от ${g.min} до 8 игроков`;
const SOLO = {
  krokodil: { t: 'Крокодил', time: 'сколько захотите', tag: 'Команды', c: '#4b9e5f', i: 'words', s: 'Показываем или объясняем слова на время' },
  naoborot: { t: 'Крокодил наоборот', time: 'сколько захотите', tag: 'Команды', c: '#2aa6a0', i: 'crocback', s: 'Показывает вся команда, угадывает один' },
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
const minis = (v, ids) => v.big ? (ids.length ? html`<span class="heads">${ids.length} ${plural(ids.length, 'человек', 'человека', 'человек')}</span>` : '') : html`<span class="minis">${ids.map((id) => who(v, id, 'mini'))}</span>`;
const by = (votes, x) => Object.keys(votes).filter((id) => votes[id] === x);
const plus = (n) => n ? html`<em class="plus">+${n}</em>` : '';
const place = (v) => { const a = v.order.filter((id) => !P(v, id).gone), n = a.filter((id) => v.score[id] > v.score[v.me]).length + 1; return html`<p class="rankline">Вы на <b>${n}</b>-м месте из ${a.length}</p>`; };
const sent = (v, t = 'Принято', edit = '') => v.mine ? html`<p class="sent">${t}. ${v.done < v.need ? 'Ждём остальных' : ''} ${raw(edit)}</p>` : '';
const pic = (id, cls = '') => id ? html`<canvas class="pic ${cls}" data-pic="${id}"></canvas>` : html`<div class="pic lost">Рисунок потерялся</div>`;
const area = (name, ph, max, val = '') => html`<textarea name="${name}" rows="2" maxlength="${max}" placeholder="${ph}" aria-label="${ph}" enterkeyhint="done">${val}</textarea>`;
const pickList = (v, ids, my, off = []) => html`<div class="people">${ids.map((id) => html`<button type="button" class="person" data-act="${JSON.stringify({ p: id })}" aria-pressed="${my === id}" ${off.includes(id) ? raw('disabled') : ''} style="--c:${toyColor(P(v, id).toy)}">${raw(toySvg(P(v, id).toy))}<b>${P(v, id).name}</b></button>`)}</div>`;
const waitTv = (v, t) => html`<p class="hint">${t}</p>`;
const secs = (ms) => (ms / 1000).toFixed(2).replace('.', ',');

/* Каждая функция возвращает разметку главной части экрана. v.me === null — телевизор. */
/* Быстрый выбор в комнате: каким играм подходит какое настроение. */
const MOODS = {
  duo: ['Вдвоём', [...DUO, 'quiz', 'snow', 'emoji', 'number', 'clock']],
  fast: ['Быстрые', ['clock', 'emoji', 'who', 'crowd', 'quiz', 'snow', 'number']],
  draw: ['Рисуем', ['doodle', 'phone']],
  sly: ['Хитрим', ['bluff', 'spy', 'santa', 'me']],
  soul: ['По душам', ['year', 'know', 'me', 'who', 'own']],
  mind: ['Знания', ['quiz', 'snow', 'number', 'emoji', 'own', 'safe']],
};
/* Звания для итогов вечера. */
const TITLES = { who: 'Знаток своих', bluff: 'Король выдумок', doodle: 'Художник года', phone: 'Мастер связи', quip: 'Главный шутник', spy: 'Агент 00-Мандарин', santa: 'Гроза Гринчей', year: 'Чтец душ', quiz: 'Ходячая энциклопедия', snow: 'Повелитель снега', crowd: 'Голос народа', number: 'Точный глаз', me: 'Человек-загадка', emoji: 'Переводчик со смайликов', own: 'Хранитель семейных историй', clock: 'Живые куранты', ships: 'Адмирал', four: 'Гроссмейстер', pairs: 'Слоновья память', flip: 'Мастер переворотов', safe: 'Мастер замков', word: 'Спаситель снеговиков', know: 'Знаток душ', sync: 'Мастер телепатии' };
const SPARE = ['Душа компании', 'Мастер хорошего настроения', 'Главный по мандаринам', 'Лучший болельщик', 'Хранитель оливье', 'Повелитель гирлянд', 'Самый загадочный гость', 'Капитан хлопушек'];
const titleOf = (r, rows) => TITLES[r.title] || SPARE[rows.filter((x) => !TITLES[x.title]).indexOf(r) % SPARE.length];

const SEA = { '.': 'неизвестно', o: 'мимо', x: 'ранен', '#': 'потоплен', s: 'ваш корабль' };
const sea = (v, id, can = false) => html`<div class="sea" role="group" aria-label="Поле: ${P(v, id).name}">${[...v.d.maps[id]].map((c, i) => { const cls = `c ${{ '.': '', o: 'miss', x: 'hit', '#': 'sunk', s: 'ship' }[c]} ${v.d.last && v.d.last.c === i && v.d.last.by !== id ? 'last' : ''}`, name = 'АБВГДЕЖЗ'[i % 8] + (Math.floor(i / 8) + 1); return can && c === '.' ? html`<button type="button" class="${cls}" data-act='${JSON.stringify({ c: i })}' aria-label="${name}"></button>` : html`<i class="${cls}" role="img" aria-label="${name}: ${SEA[c]}"></i>`; })}</div>`;
const snowman = (n, ok) => { const k = n / 7; return `<svg class="melt" viewBox="0 0 160 170" role="img" aria-label="Снеговик: осталось попыток ${n}"><ellipse cx="80" cy="156" rx="${34 + (1 - k) * 42}" ry="${7 + (1 - k) * 5}" fill="#8fd0e8"/><g transform="translate(80 156) scale(${1 + (1 - k) * .25} ${.12 + k * .88}) translate(-80 -156)"><circle cx="80" cy="122" r="36" fill="#fff"/><circle cx="80" cy="66" r="27" fill="#fff"/><path d="M56 88q24 12 48 0l3 9q-27 13-54 0Z" fill="#e8486a"/><circle cx="71" cy="60" r="3.5" fill="#12302e"/><circle cx="89" cy="60" r="3.5" fill="#12302e"/><path d="M80 66l24 6-24 4Z" fill="#ff8a1f"/><path d="${ok || n > 4 ? 'M70 78q10 8 20 0' : n > 2 ? 'M71 81h18' : 'M70 84q10-8 20 0'}" stroke="#12302e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M58 42h44v6H58ZM66 18h28v26H66Z" fill="#2f6b4c"/><circle cx="80" cy="114" r="3.5" fill="#12302e"/><circle cx="80" cy="130" r="3.5" fill="#12302e"/></g></svg>`; };
const tries = (v, id) => { const l = v.d.log[id]; return l.length ? html`<ol class="tries">${l.map((x, i) => html`<li><i>${i + 1}</i><b>${x[0]}</b><span><em>${x[1]}</em> на месте</span><span><em>${x[2]}</em> не там</span></li>`)}</ol>` : html`<p class="hint">Попыток пока нет</p>`; };
const R = {
  ships(v) {
    const d = v.d, mine = v.playing, foe = v.order.find((x) => x !== v.me), one = (id) => html`<section class="side1">${who(v, id)}${sea(v, id)}</section>`;
    if (v.phase === 'place') return mine ? html`<h1 class="q sm">Ваш флот. Сопернику не показывайте!</h1>${sea(v, v.me)}${v.mine ? sent(v, 'Флот готов') : html`<div class="two"><button type="button" class="btn big ghost" data-act='{"mix":1}'>Перемешать</button><button type="button" class="btn big" data-act="{}">В бой</button></div>`}` : html`<h1 class="q">Флот выходит в море</h1>${waitTv(v, 'Соперники расставляют корабли на телефонах')}`;
    const l = d.last, say = l ? html`<p class="hint shot">${l.by === v.me ? 'Ваш выстрел' : P(v, l.by).name + ' стреляет'}: <b>${{ miss: 'мимо', hit: 'ранен!', sunk: 'потоплен!' }[l.r]}</b></p>` : html`<p class="hint shot">Попали — стреляете ещё раз</p>`;
    if (v.phase === 'end') return html`<h1 class="q">Весь флот соперника на дне!</h1><p class="author">Победа: ${who(v, d.turn, 'bigw')}</p><div class="seas">${v.order.map(one)}</div>`;
    const my = d.turn === v.me;
    if (!mine) return html`<h1 class="q sm">Стреляет ${P(v, d.turn).name}</h1>${say}<div class="seas">${v.order.map(one)}</div>`;
    return html`<h1 class="q sm">${my ? html`<mark>Ваш ход:</mark> выберите клетку` : `Стреляет ${P(v, d.turn).name}`}</h1>${say}<div class="phoneboard ${my ? '' : 'idle'}">${sea(v, foe, my)}</div><section class="own"><p class="hint">Ваш флот</p>${sea(v, v.me)}</section>`;
  },
  four(v) {
    const d = v.d, my = v.phase === 'turn' && d.turn === v.me;
    const cell = (i) => { const c = d.map[i]; return html`<i class="slot ${c === '.' ? '' : 'p' + c} ${d.line.includes(i) ? 'win' : ''} ${d.last === i ? 'last' : ''}">${c === '.' ? '' : raw(toySvg(P(v, v.order[c]).toy))}</i>`; };
    return html`<h1 class="q sm">${v.phase === 'reveal' ? (d.win ? `Четыре в ряд! Раунд за игроком ${P(v, d.win).name}` : 'Поле заполнено. Ничья в раунде') : my ? html`<mark>Ваш ход:</mark> выберите столбик` : `Ходит ${P(v, d.turn).name}`}</h1>
      <div class="rack ${my ? 'my' : ''}">${[0, 1, 2, 3, 4, 5, 6].map((c) => { const col = [5, 4, 3, 2, 1, 0].map((r) => cell(r * 7 + c)); return my && d.map[35 + c] === '.' ? html`<button type="button" class="col" data-act='${JSON.stringify({ c })}' aria-label="Столбик ${c + 1}">${col}</button>` : html`<div class="col">${col}</div>`; })}</div>
      <p class="tally2">${v.order.map((id, i) => html`<span class="p${i}">${who(v, id)} <b>${v.score[id]}</b></span>`)}</p>`;
  },
  pairs(v) {
    const d = v.d, my = v.phase === 'turn' && d.turn === v.me, end = v.phase === 'reveal';
    return html`<h1 class="q sm">${end ? 'Все пары найдены!' : v.phase === 'peek' ? 'Не пара. Запоминайте!' : my ? html`<mark>Ваш ход:</mark> ${d.map.some((k, i) => k !== null && d.own[i] === null) ? 'где вторая?' : 'откройте две'}` : `Открывает ${P(v, d.turn).name}`}</h1>
      <div class="memo">${d.map.map((k, i) => k === null ? html`<button type="button" class="mcard" data-act='${JSON.stringify({ c: i })}' aria-label="Карточка ${i + 1}" ${my ? '' : raw('disabled')}></button>` : html`<div class="mcard up ${d.own[i] === null ? '' : 'p' + d.own[i]}" role="img" aria-label="${TOYS[k][0]}">${raw(toySvg(k))}</div>`)}</div>
      <p class="tally2">${v.order.map((id, i) => html`<span class="p${i}">${who(v, id)} <b>${v.score[id]}</b></span>`)}</p>`;
  },
  flip(v) {
    const d = v.d, my = v.phase === 'turn' && d.turn === v.me, [a, b] = v.order;
    const chip = (c) => html`<i class="slot p${c}">${raw(toySvg(P(v, v.order[c]).toy))}</i>`;
    return html`<h1 class="q sm">${v.phase === 'reveal' ? (v.score[a] === v.score[b] ? 'Поровну!' : `Больше фишек у игрока ${P(v, v.score[a] > v.score[b] ? a : b).name}`) : my ? html`<mark>Ваш ход${d.pass ? ' ещё раз' : ''}:</mark> ${d.pass ? 'сопернику некуда ставить' : 'клетки с точкой'}` : d.pass ? `Вам некуда ставить. Снова ходит ${P(v, d.turn).name}` : `Ходит ${P(v, d.turn).name}`}</h1>
      <div class="flipmap">${[...d.map].map((c, i) => c === '.' ? (my && d.can.includes(i) ? html`<button type="button" class="fc can" data-act='${JSON.stringify({ c: i })}' aria-label="Ряд ${Math.floor(i / 6) + 1}, место ${i % 6 + 1}"></button>` : html`<div class="fc"></div>`) : html`<div class="fc ${d.last === i ? 'new' : d.took.includes(i) ? 'turned' : ''}">${chip(c)}</div>`)}</div>
      <p class="tally2">${v.order.map((id, i) => html`<span class="p${i}">${who(v, id)} <b>${v.score[id]}</b></span>`)}</p>`;
  },
  safe(v) {
    const d = v.d, foe = v.order.find((x) => x !== v.me), code = v.playing && d.code[v.me];
    const form = (b) => html`<form data-send="safe" data-auto class="numform"><input name="t" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="0000" aria-label="Четыре разные цифры" value="${v.phase === 'set' ? (v.mine ? code : '') : d.my || ''}"><button class="btn big">${v.mine ? 'Заменить' : b}</button></form>`;
    if (v.phase === 'set') return v.playing ? html`<h1 class="q sm">Придумайте код для своего сейфа</h1><p class="hint">Четыре разные цифры. Не успеете — код придумает телефон.</p>${form('Закрыть сейф')}${sent(v, 'Сейф закрыт')}` : html`<h1 class="q">Прячем коды в сейфы</h1>${waitTv(v, 'Четыре разные цифры. Соперник не должен видеть!')}`;
    const both = html`<div class="seas">${v.order.map((id) => html`<section class="side1">${who(v, id)}${v.phase === 'reveal' ? html`<p class="hint">Свой код: <b class="pin">${d.code[id]}</b></p>` : ''}<p class="hint">Догадки:</p>${tries(v, id)}</section>`)}</div>`;
    if (v.phase === 'reveal') { const w = v.order.filter((x) => v.score[x]); return html`<h1 class="q">${w.length > 1 ? 'Оба сейфа открыты одновременно!' : w.length ? html`Сейф открыт! Победа: ${P(v, w[0]).name}` : 'Сейфы устояли'}</h1>${both}`; }
    if (!v.playing) return html`<h1 class="q sm">Кто первым откроет сейф?</h1>${both}`;
    return html`<h1 class="q sm">Какой код у игрока ${P(v, foe).name}?</h1>${form('Проверить')}${sent(v, 'Догадка принята')}${tries(v, v.me)}<details><summary>Как взламывают ваш сейф (код ${code})</summary>${tries(v, foe)}</details>`;
  },
  word(v) {
    const d = v.d;
    if (v.phase === 'write') return v.playing ? html`<h1 class="q sm">Загадайте слово для соперника</h1><p class="hint">Существительное, от 4 до 10 русских букв. Имена не берём.</p><form data-send="t" data-auto><input name="t" maxlength="10" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Например: снежинка" aria-label="Слово для соперника" value="${d.my || ''}"><button class="btn big">${v.mine ? 'Заменить' : 'Загадать'}</button></form>${sent(v, 'Слово спрятано')}` : html`<h1 class="q">Загадываем слова друг другу</h1>${waitTv(v, 'Соперник не должен видеть!')}`;
    const mask = (s) => html`<p class="mask" style="--l:${s.mask.length}">${s.mask.map((c) => html`<b class="${c && !s.used.includes(c) ? 'lost' : ''}">${c || raw('&nbsp;')}</b>`)}</p>`;
    const one = (id) => { const s = d.side[id]; return html`<section class="side1">${who(v, id)}${raw(snowman(s.lives, s.ok))}${mask(s)}${v.phase === 'reveal' ? html`<p class="verdict ${s.ok ? 'good' : ''}">${s.ok ? `Снеговик спасён: +${s.gain}` : 'Не открыто'}</p>` : ''}</section>`; };
    if (v.phase === 'reveal' || !v.playing) return html`<h1 class="q sm">${v.phase === 'reveal' ? 'Вот какие были слова' : 'Буква за буквой'}</h1><div class="seas">${v.order.map(one)}</div>`;
    const s = d.side[v.me], f = d.side[v.order.find((x) => x !== v.me)];
    return html`<div class="wordtop">${raw(snowman(s.lives, s.ok))}<p class="hint">${s.ok ? 'Слово открыто, снеговик спасён!' : s.lives ? html`Можно ошибиться ещё <b>${s.lives}</b> ${plural(s.lives, 'раз', 'раза', 'раз')}` : 'Снеговик растаял. Слово покажем в конце раунда.'}</p></div>${mask(s)}
      ${v.mine ? sent(v, 'Вы закончили') : html`<div class="abc">${[...'абвгдежзийклмнопрстуфхцчшщъыьэюя'].map((c) => html`<button type="button" data-act='${JSON.stringify({ t: c })}' class="${s.used.includes(c) ? (s.mask.includes(c) ? 'yes' : 'no') : ''}" ${s.used.includes(c) ? raw('disabled') : ''}>${c}</button>`)}</div>`}<p class="hint">У соперника открыто ${f.mask.filter(Boolean).length} из ${f.mask.length}, попыток осталось: ${f.lives}</p>`;
  },
  know(v) {
    const d = v.d, rev = v.phase === 'reveal', own = d.by === v.me, n = rev ? Object.keys(d.gain).length : 0;
    return html`<p class="author">${who(v, d.by, 'bigw')}</p><h1 class="q sm">${d.q}</h1><p class="hint">${rev ? '' : own ? 'Это о вас. Выберите честно и молча.' : `Что выберет ${P(v, d.by).name}?`}</p>
      <div class="opts ${rev ? 'reveal' : ''}">${d.o.map((o, i) => html`<button type="button" class="opt ${rev ? (i === d.a ? 'right' : 'wrong') : ''}" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}" ${rev || !v.playing ? raw('disabled') : ''}><b>${o}</b>${rev && by(d.ans, i).length ? minis(v, by(d.ans, i).filter((x) => x !== d.by)) : ''}</button>`)}</div>
      ${rev ? html`<p class="verdict ${n ? 'good' : ''}">${d.a === null ? 'Ответа не было, раунд без очков' : n ? (v.order.length === 2 ? 'Угадано! Вы хорошо знакомы' : `Угадали: ${n}`) : 'Вот это новость! Есть о чём поговорить'}</p>` : sent(v, 'Выбор сделан', 'Можно передумать.')}`;
  },
  sync(v) {
    const d = v.d, rev = v.phase === 'reveal', cnt = rev ? d.six.map((_, i) => by(d.ans, i).length) : [], ok = Math.max(0, ...cnt) > 1;
    return html`<h1 class="q">${d.q}</h1><div class="opts six">${d.six.map((o, i) => html`<button type="button" class="opt ${rev ? ((v.big ? cnt[i] && cnt[i] === Math.max(...cnt) : cnt[i] > 1) ? 'right' : cnt[i] ? 'chosen' : 'wrong') : ''}" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}" ${rev || !v.playing ? raw('disabled') : ''}><b>${o}</b>${rev && cnt[i] ? minis(v, by(d.ans, i)) : ''}</button>`)}</div>
      ${rev ? html`<p class="verdict ${ok ? 'good' : ''}">${v.big ? (v.playing ? `С вами совпали: ${d.gain[v.me] || 0}` : 'Вот как думает большинство') : ok ? 'Совпали!' : 'Мысли разошлись'}</p>` : v.mine ? sent(v, 'Выбор сделан', 'Можно передумать.') : html`<p class="hint">Не сговаривайтесь и не подглядывайте!</p>`}`;
  },
  own: (v) => html`${v.d.author === v.me ? html`<p class="hint">Вы автор: читайте вслух. ${v.phase === 'reveal' ? 'Самое время для истории!' : 'Ответ не выдавайте.'}</p>` : ''}${R.quiz(v)}`,
  emoji: (v) => R.quiz(v),
  crowd(v) {
    const d = v.d;
    if (v.phase === 'ask') return html`<h1 class="q">${d.q}</h1>${v.playing ? html`<form data-send="t" data-auto><input name="t" class="oneword" maxlength="24" autocomplete="off" placeholder="Одно слово" aria-label="Одно слово" value="${d.my || ''}"><button class="btn big">${v.mine ? 'Изменить' : 'Ответить'}</button></form>${sent(v, 'Записали')}` : waitTv(v, 'Пишите одно слово. Угадайте, что напишет большинство!')}`;
    const max = Math.max(1, ...d.list.map((x) => x.ids.length)), g = d.gain[v.me];
    return html`<h2 class="q sm">${d.q}</h2>${d.list.length ? html`<ol class="words">${d.list.map((x) => html`<li class="${x.ids.length > 1 ? '' : 'one'} ${x.ids.includes(v.me) ? 'my' : ''}" style="--w:${Math.round(x.ids.length / max * 100)}%"><b>${x.t}</b><span>${v.big ? x.ids.length : x.ids.map((id) => P(v, id).name).join(', ')}</span></li>`)}</ol>` : html`<p class="lead">Ни одного совпадения!</p>`}
      ${v.big && d.alone ? html`<p class="hint">И ещё ${d.alone} ${plural(d.alone, 'слово', 'слова', 'слов')} без пары.</p>` : ''}${v.playing ? html`<p class="verdict ${g ? 'good' : ''}">${g ? `Совпало! +${g}` : d.my ? 'Так написали только вы' : 'Не успели'}</p>` : ''}`;
  },
  snow(v) {
    const d = v.d, n = v.playing ? d.row[v.me] || 0 : 0, rev = v.phase === 'reveal', best = Math.max(0, ...Object.values(d.row)), top = v.order.filter((id) => best && d.row[id] === best && !P(v, id).gone);
    return html`${v.playing ? html`<p class="ball ${rev && !n ? 'melted' : ''}" style="--n:${n}"><i></i><span>${n ? `Ком: ${n} из 5` : rev ? 'Ком растаял' : 'Ком пока не слеплен'}</span></p>` : ''}${R.quiz(v)}${rev && !v.playing && best > 1 ? html`<p class="hint">Самый большой ком — ${best}: ${top.length > 3 ? `${top.length} ${plural(top.length, 'игрок', 'игрока', 'игроков')}` : top.map((id) => P(v, id).name).join(', ')}</p>` : ''}`;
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
    return html`${d.topic ? html`<p class="topic">${THEMES[d.topic]}</p>` : ''}<h1 class="q">${d.q}</h1><div class="opts four ${d.o.some((o) => o.split(' ').some((w) => w.length > 13)) ? 'long' : ''}">${d.o.map((o, i) => html`<button type="button" class="opt o${i} ${rev ? (i === d.a ? 'right' : 'wrong') : ''}" data-act='${JSON.stringify({ i })}' aria-pressed="${d.my === i}" ${rev || d.my !== null || !v.playing ? raw('disabled') : ''}><b>${o}</b>${rev ? minis(v, by(d.ans, i)) : ''}</button>`)}</div>
      ${rev ? html`${d.n ? html`<p class="note">${d.n}</p>` : ''}${v.playing ? html`<p class="verdict ${d.my === d.a ? 'good' : ''}">${d.my === d.a ? `Верно! +${d.gain[v.me] || 0}` : d.my === null ? 'Не успели' : 'Мимо'}</p>` : ''}` : sent(v)}`;
  },
  number(v) {
    const d = v.d;
    if (v.phase === 'ask') return html`<h1 class="q">${d.q}</h1>${v.playing ? html`<form data-send="n" data-auto class="numform"><input name="n" inputmode="numeric" pattern="[0-9 ]*" maxlength="15" autocomplete="off" placeholder="Ваше число" aria-label="Ваше число" value="${d.my ?? ''}"><span>${d.u}</span><button class="btn big">${v.mine ? 'Изменить' : 'Ответить'}</button></form>${sent(v, 'Записали')}` : waitTv(v, 'Пишите число на телефонах. Точно знать не обязательно.')}`;
    const rows = topOf(v, Object.entries(d.ans).sort((a, b) => Math.abs(a[1] - d.a) - Math.abs(b[1] - d.a)), (r) => r[0]);
    return html`<h2 class="q sm">${d.q}</h2><p class="huge">${fmt(d.a)} <small>${d.u}</small></p>${d.n ? html`<p class="note">${d.n}</p>` : ''}
      <ol class="rows">${rows.map(([id, n]) => html`<li>${who(v, id)}<span>${fmt(n)}</span>${plus(d.gain[id])}</li>`)}</ol>`;
  },
  clock(v) {
    const d = v.d, t = d.target / 1000;
    if (v.phase === 'run') return html`<h1 class="q">Остановите часы на <mark>${secs(d.target).replace(',00', '-й')}</mark> ${t === 20.27 ? 'секунды' : 'секунде'}</h1>
      <div class="face" data-face><i class="hand" data-hand></i><b data-num></b></div>
      ${v.playing ? (d.my === null ? html`<button type="button" class="btn stop" data-stop disabled>Приготовьтесь</button>` : html`<p class="sent">Часы остановлены. Сколько вышло, узнаем вместе.</p>`) : waitTv(v, 'Считайте про себя и жмите «Стоп» на телефоне')}`;
    const rows = topOf(v, Object.entries(d.ans).sort((a, b) => Math.abs(a[1] - d.target) - Math.abs(b[1] - d.target)), (r) => r[0]);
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
