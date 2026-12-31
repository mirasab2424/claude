/* Игры на одном телефоне: работают без комнаты и без интернета после загрузки. */
const Solo = (() => {
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const decks = {};
  const deal = (k, list) => { if (!decks[k]?.length) decks[k] = mix(list); return decks[k].pop(); };
  let stop = () => {};
  const top = (t) => html`<header class="bar"><a class="back" href="/" data-go aria-label="На главную">←</a><b>${t}</b></header>`;

  /* Крокодил / Кто я? / Крокодил наоборот (back: показывает вся команда, угадывает один): слово, минута, счёт команд. */
  function words(root, head, back = false) {
    const name = head ? 'Кто я?' : back ? 'Крокодил наоборот' : 'Крокодил';
    const st = { teams: ['Мандарины', 'Снежинки'], score: [0, 0], turn: 0, sec: 60, mode: head ? 'heroes' : back ? 'easy' : 'hard', how: 'show' };
    const modes = head ? [] : [['hard', 'Сложные', 'слова с подвохом'], ['phrases', 'Сценки', 'целая ситуация'], ['easy', 'Простые', 'для разминки']];
    const setup = () => {
      stop();
      root.innerHTML = String(html`${top(name)}<main class="solo">
        <h1>${name}</h1>
        <p class="lead">${head ? 'Приложите телефон ко лбу экраном к остальным. Они подсказывают, не называя слово. Верный ответ — сосед нажимает «Угадано».' : back ? 'Угадывает один, а вся его команда молча показывает слово жестами. Держите телефон экраном к команде и сами не подглядывайте. Угадали — кто-нибудь из команды нажимает «Угадано». На ход 60 секунд.' : 'Возьмите телефон, посмотрите слово и покажите или объясните его своей команде. Время хода: 60 секунд.'}</p>
        ${head ? '' : html`<div class="seg" role="group" aria-label="Слова">${modes.map(([k, n, s]) => html`<button type="button" data-mode="${k}" aria-pressed="${st.mode === k}"><b>${n}</b><small>${s}</small></button>`)}</div>
        ${back ? '' : html`<div class="seg" role="group" aria-label="Как играть"><button type="button" data-how="show" aria-pressed="${st.how === 'show'}"><b>Показывать</b><small>молча, жестами</small></button><button type="button" data-how="say" aria-pressed="${st.how === 'say'}"><b>Объяснять</b><small>без однокоренных</small></button></div>`}`}
        <div class="teams">${st.teams.map((t, i) => html`<label class="team${st.turn === i ? ' now' : ''}"><input data-team="${i}" value="${t}" maxlength="16" aria-label="Команда ${i + 1}"><output>${st.score[i]}</output></label>`)}</div>
        <button class="btn big" data-start>Ход команды «${st.teams[st.turn]}»</button>
        ${st.teams.length < 4 ? html`<button class="btn ghost" data-more>Добавить команду</button>` : ''}
      </main>`);
      root.onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.mode) { st.mode = b.dataset.mode; setup(); }
        if (b.dataset.how) { st.how = b.dataset.how; setup(); }
        if ('more' in b.dataset) { st.teams.push(['Ёлки', 'Снеговики'][st.teams.length - 2]); st.score.push(0); setup(); }
        if ('start' in b.dataset) ready();
      };
      root.oninput = (e) => { if (e.target.dataset.team) { st.teams[e.target.dataset.team] = e.target.value || 'Команда ' + (+e.target.dataset.team + 1); root.querySelector('[data-start]').textContent = `Ход команды «${st.teams[st.turn]}»`; } };
    };
    const ready = () => {
      let n = 3; root.oninput = null; root.onclick = null;
      const show = () => { root.innerHTML = String(html`<main class="solo mid"><p class="lead">${head ? 'Телефон ко лбу!' : back ? 'Поверните экран к команде!' : 'Экран видит только ведущий'}</p><p class="huge">${n}</p></main>`); FX.play('tick'); };
      show(); const t = setInterval(() => { if (--n) show(); else { clearInterval(t); play(); } }, 1000); stop = () => clearInterval(t);
    };
    const play = () => {
      const end = Date.now() + st.sec * 1000, got = []; let word;
      root.innerHTML = String(html`<main class="wordplay${head ? ' head' : ''}"><div class="wtop"><span data-left></span><span data-got>0</span></div><p class="word" data-word></p>
        <div class="two"><button class="btn big ghost" data-skip>Пропустить</button><button class="btn big" data-ok>Угадано</button></div></main>`);
      const next = () => { word = deal(st.mode, WORDS[st.mode]); const w = root.querySelector('[data-word]'); w.textContent = word; w.classList.toggle('long', word.length > 11); };
      next();
      root.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const ok = 'ok' in b.dataset; got.push([word, ok]); if (ok) { FX.play('ok'); FX.buzz(); } root.querySelector('[data-got]').textContent = got.filter((g) => g[1]).length; next(); };
      const tick = () => { const s = Math.ceil((end - Date.now()) / 1000), el = root.querySelector('[data-left]'); if (el && el.textContent !== s + ' с') { el.textContent = s + ' с'; if (s <= 5 && s > 0) FX.play('tick'); } if (s <= 0) { stop(); done(got); } };
      const t = setInterval(tick, 200); stop = () => clearInterval(t); tick();
    };
    const done = (got) => {
      FX.play('reveal'); FX.buzz(200);
      const n = () => got.filter((g) => g[1]).length;
      const draw = () => {
        root.innerHTML = String(html`${top('Время вышло')}<main class="solo"><h1>${n()} ${plural(n(), 'слово', 'слова', 'слов')}</h1><p class="lead">Команда «${st.teams[st.turn]}». Нажмите на слово, если засчитали неверно.</p>
          <ul class="wlist">${got.map(([w, ok], i) => html`<li><button type="button" data-flip="${i}" class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '–'} ${w}</button></li>`)}</ul><button class="btn big" data-save>Записать и передать ход</button></main>`);
      };
      draw();
      root.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.flip) { got[b.dataset.flip][1] = !got[b.dataset.flip][1]; draw(); } if ('save' in b.dataset) { st.score[st.turn] += n(); st.turn = (st.turn + 1) % st.teams.length; setup(); } };
    };
    setup();
  }

  const names = () => { try { return JSON.parse(localStorage.getItem('ny.names')) || []; } catch (e) { return []; } };
  /* Список имён за столом — общий для фантов и предсказаний. */
  function people(root, title, lead, min, go) {
    let list = names();
    const draw = (focus) => {
      root.innerHTML = String(html`${top(title)}<main class="solo"><h1>${title}</h1><p class="lead">${lead}</p>
        <form class="addname"><input maxlength="14" placeholder="Имя" aria-label="Имя" autocomplete="off"><button class="btn">Добавить</button></form>
        <ul class="chips">${list.map((n, i) => html`<li><button type="button" data-del="${i}" aria-label="Убрать: ${n}">${n} <span>×</span></button></li>`)}</ul>
        <button class="btn big" data-go2 ${list.length < min ? raw('disabled') : ''}>${list.length < min ? `Добавьте ещё ${min - list.length}` : 'Начать'}</button></main>`);
      if (focus) root.querySelector('input').focus();
    };
    draw();
    root.onsubmit = (e) => { e.preventDefault(); const v = root.querySelector('input').value.trim(); if (v && !list.includes(v) && list.length < 12) { list.push(v); localStorage.setItem('ny.names', JSON.stringify(list)); } draw(true); };
    root.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.del) { list.splice(b.dataset.del, 1); localStorage.setItem('ny.names', JSON.stringify(list)); draw(); } if ('go2' in b.dataset) { root.onsubmit = null; go(list); } };
  }

  function fanty(root) {
    people(root, 'Фанты', 'Запишите всех за столом. Телефон выберет, кому выполнять задание.', 3, (list) => {
      const sc = Object.fromEntries(list.map((n) => [n, 0])); let last = null, queue = [], busy = false;
      const spin = () => {
        if (busy) return; busy = true;
        if (!queue.length) { queue = mix(list); if (queue[queue.length - 1] === last && queue.length > 1) queue.reverse(); }
        const who = last = queue.pop();
        const task = deal('fanty', FANTY).split('{n}').join(mix(list.filter((n) => n !== who))[0]);
        let i = 0;
        root.innerHTML = String(html`${top('Фанты')}<main class="solo mid"><p class="lead">Задание получает…</p><p class="huge name" data-n></p></main>`);
        const el = root.querySelector('[data-n]');
        const t = setInterval(() => {
          if (++i < 14) { el.textContent = list[i % list.length]; FX.play('tick'); return; }
          clearInterval(t); busy = false; FX.play('reveal');
          root.innerHTML = String(html`${top('Фанты')}<main class="solo mid"><p class="huge name">${who}</p><p class="task">${task}</p>
            <div class="two"><button class="btn big ghost" data-no>Не вышло</button><button class="btn big" data-yes>Выполнено</button></div>
            <p class="tally">${list.map((n) => html`<span>${n} <b>${sc[n]}</b></span>`)}</p></main>`);
          root.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if ('yes' in b.dataset) { sc[who]++; FX.salute(2); } spin(); };
        }, 90); stop = () => clearInterval(t);
      };
      spin();
    });
  }

  /* Хлопушка: называем слова по теме и передаём телефон. У кого хлопнуло, тот проиграл раунд. */
  function popper(root) {
    const intro = () => {
      stop(); const topic = deal('topics', TOPICS);
      root.innerHTML = String(html`${top('Хлопушка')}<main class="solo mid"><p class="lead">Назовите слово по теме и сразу передайте телефон соседу. Повторять нельзя. У кого хлопнет, тот выполняет фант.</p><p class="hint">Тема</p><p class="huge name">${topic}</p><div class="two"><button class="btn big ghost" data-new>Другая тема</button><button class="btn big" data-start>Поджечь</button></div></main>`);
      root.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; 'start' in b.dataset ? burn(topic) : 'new' in b.dataset && intro(); };
    };
    const burn = (topic) => {
      const t0 = Date.now(), len = 18000 + Math.random() * 32000; let t; root.onclick = null;
      root.innerHTML = String(html`<main class="solo mid popper"><p class="lead">${topic}</p>${raw('<svg viewBox="0 0 120 170" aria-hidden="true"><g class="shake"><path d="M36 60h48l-8 100H44Z" fill="#d7263d"/><path d="M38 82h44l-2 18H40Z" fill="#ffd23f"/><path d="M42 124h36l-1 14H43Z" fill="#ffd23f"/><path d="M34 52h52v12H34Z" fill="#fff"/><path d="M60 52c0-16 14-14 12-30" stroke="#dff1f5" stroke-width="4" fill="none"/><circle class="spark" cx="72" cy="18" r="9" fill="#ff8a1f"/></g></svg>')}<p class="lead">Назвали? Передавайте!</p></main>`);
      const beat = () => { const p = (Date.now() - t0) / len; if (p >= 1) return bang(topic); FX.play('tick'); root.querySelector('.popper').style.setProperty('--sp', (.5 - .36 * p) + 's'); t = setTimeout(beat, 900 - 620 * p); };
      stop = () => clearTimeout(t); beat();
    };
    const bang = () => {
      stop(); FX.play('boom'); FX.buzz([200, 80, 300]); FX.salute(5, true); const task = deal('fanty1', FANTY.filter((f) => !f.includes('{n}')));
      root.innerHTML = String(html`${top('Хлопушка')}<main class="solo mid"><p class="huge">Бах!</p><p class="lead">Телефон в руках? Ваш фант:</p><p class="task">${task}</p><button class="btn big" data-again disabled>Следующая тема</button></main>`);
      const b = root.querySelector('[data-again]'), t = setTimeout(() => { b.disabled = false; }, 1500); stop = () => clearTimeout(t); // телефон ещё передают: случайное нажатие не считаем
      root.onclick = (e) => { if (e.target.closest('[data-again]')) intro(); };
    };
    intro();
  }

  /* Назови три: семь секунд на ответ, решают остальные. */
  function three(root) {
    people(root, 'Назови три', 'Запишите всех за столом. На ответ всего семь секунд, верно или нет — решают остальные.', 2, (list) => {
      const sc = Object.fromEntries(list.map((n) => [n, 0])), rounds = 5; let i = 0;
      const turn = () => {
        stop();
        if (i >= list.length * rounds) {
          const best = Math.max(...Object.values(sc)), win = list.filter((n) => sc[n] === best); FX.play('win'); FX.salute(8, true);
          root.innerHTML = String(html`${top('Назови три')}<main class="solo mid"><h1>${win.length > 2 ? 'Победила дружба' : win.join(' и ')}</h1><p class="tally">${[...list].sort((a, b) => sc[b] - sc[a]).map((n) => html`<span>${n} <b>${sc[n]}</b></span>`)}</p><button class="btn big" data-again>Ещё раз</button></main>`);
          root.onclick = (e) => { if (e.target.closest('[data-again]')) { i = 0; list.forEach((n) => { sc[n] = 0; }); turn(); } }; return;
        }
        const who = list[i % list.length];
        root.innerHTML = String(html`${top('Назови три')}<main class="solo mid"><p class="hint">Круг ${Math.floor(i / list.length) + 1} из ${rounds}</p><p class="huge name">${who}</p><p class="lead">Телефон держит сосед и читает вслух. Готовы?</p><button class="btn big" data-start>Читать задание</button><p class="tally">${list.map((n) => html`<span>${n} <b>${sc[n]}</b></span>`)}</p></main>`);
        root.onclick = (e) => { if (e.target.closest('[data-start]')) run(who); };
      };
      const run = (who) => {
        const task = deal('three', THREE); let end = 0, last = null;
        root.innerHTML = String(html`${top(who)}<main class="solo mid"><p class="lead">${who}, назови…</p><p class="huge name">${task}</p><p class="huge" data-left>7</p><div class="two" data-btns><button class="btn big ghost" data-no>Не успел(а)</button><button class="btn big" data-yes>Засчитать</button></div></main>`);
        // две секунды, чтобы прочитать задание вслух
        const t = setInterval(() => { end = end || Date.now() + 9000; const s = Math.ceil((end - Date.now()) / 1000), el = root.querySelector('[data-left]'); if (s === last) return; last = s; el.textContent = s > 7 ? '…' : Math.max(0, s); if (s > 0 && s <= 7) FX.play('tick'); if (s <= 0) { FX.play('bad'); FX.buzz(200); el.textContent = 'Стоп!'; clearInterval(t); } }, 100); stop = () => clearInterval(t);
        root.onclick = (e) => { const b = e.target.closest('main button'); if (!b) return; if ('yes' in b.dataset) { sc[who]++; FX.play('ok'); } i++; turn(); };
      };
      turn();
    });
  }

  /* Или — или: без счёта, повод поговорить. */
  function either(root) {
    const show = () => {
      let pair = deal('either', EITHER);
      root.innerHTML = String(html`${top('Или — или')}<main class="solo mid eitherbox"><p class="lead" data-cap>На счёт три все показывают: вверх или вниз</p><p class="half a">${pair[0]}</p><b class="or">или</b><p class="half b">${pair[1]}</p><button class="btn big" data-go3>Раз, два, три!</button></main>`);
      root.onclick = (e) => {
        const b = e.target.closest('main button'); if (!b) return; if ('next' in b.dataset) return show();
        b.disabled = true; let n = 3; const cap = root.querySelector('[data-cap]'), go = () => { if (n) { b.textContent = n--; FX.play('tick'); return; } clearInterval(t); FX.play('reveal'); FX.buzz(80); cap.textContent = 'Кто в меньшинстве — объясняет свой выбор'; b.disabled = false; b.textContent = 'Дальше'; delete b.dataset.go3; b.dataset.next = ''; };
        const t = setInterval(go, 700); stop = () => clearInterval(t); go();
      };
    };
    show();
  }

  function luck(root) {
    people(root, 'Предсказания', 'Каждый выбирает мандарин и чистит его. Внутри — предсказание на 2027 год.', 1, (list) => {
      let i = 0;
      const pick = () => {
        if (i >= list.length) { root.innerHTML = String(html`${top('Предсказания')}<main class="solo mid"><h1>Всё сбудется</h1><p class="lead">Мандарины кончились. Хорошего 2027 года!</p><button class="btn big" data-again>Ещё круг</button></main>`); FX.salute(8, true); root.onclick = (e) => { if (e.target.closest('[data-again]')) { i = 0; pick(); } }; return; }
        root.innerHTML = String(html`${top('Предсказания')}<main class="solo mid"><p class="huge name">${list[i]}</p><p class="lead">Выберите мандарин</p><div class="crate">${Array.from({ length: 9 }, (_, k) => html`<button type="button" data-m aria-label="Мандарин ${k + 1}">${raw(toySvg(0))}</button>`)}</div></main>`);
        root.onclick = (e) => {
          const m = e.target.closest('[data-m]'); if (!m) return; root.onclick = null; m.classList.add('peel'); FX.play('ok');
          const t = setTimeout(() => {
            FX.play('reveal');
            root.innerHTML = String(html`${top('Предсказания')}<main class="solo mid"><p class="huge name">${list[i]}</p><p class="task">${deal('luck', LUCK)}</p><button class="btn big" data-next>${i + 1 < list.length ? 'Передать телефон: ' + list[i + 1] : 'Готово'}</button></main>`);
            root.onclick = (ev) => { if (ev.target.closest('[data-next]')) { i++; pick(); } };
          }, FX.calm ? 50 : 700); stop = () => clearTimeout(t);
        };
      };
      pick();
    });
  }

  /* Полночь: отсчёт на весь экран. ?test=20 — проверить за 20 секунд. */
  function midnight(root) {
    const test = +new URLSearchParams(location.search).get('test') || 0, t0 = Date.now();
    const goal = test ? t0 + test * 1000 : +new Date(2027, 0, 1);
    root.innerHTML = String(html`<main class="midnight"><a class="back" href="/" data-go aria-label="На главную">←</a><p class="lead" data-cap>До Нового года</p><p class="cd" data-cd></p><p class="lead" data-sub>Откройте этот экран на телевизоре и нажмите на него один раз, чтобы включился звук боя часов.</p></main>`);
    let last = null, over = false;
    const tick = () => {
      const cd = root.querySelector('[data-cd]'); if (!cd) return;
      const s = Math.ceil((goal - Date.now()) / 1000);
      if (s === last) return; last = s;
      if (s > 0) {
        const p = left(s); cd.textContent = s <= 60 ? s : (p.d ? p.d + ' д ' : '') + [p.h, p.m, p.s].map((x) => String(x).padStart(2, '0')).join(':');
        cd.classList.toggle('last', s <= 60);
        if (s <= 60) { root.querySelector('[data-cap]').textContent = 'Наливайте компот!'; root.querySelector('[data-sub]').textContent = ''; }
        if (s <= 12) FX.play('bell'); 
      } else {
        if (!over) { over = true; root.querySelector('.midnight').classList.add('yay'); cd.textContent = '2027'; root.querySelector('[data-cap]').textContent = 'С Новым годом!'; root.querySelector('[data-sub]').textContent = 'Обнимите того, кто рядом.'; FX.play('win'); }
        if (s > -90 && s % 3 === 0) FX.salute(5, true);
      }
    };
    const t = setInterval(tick, 100); stop = () => clearInterval(t); tick();
  }

  /* Экран не гаснет, пока открыта игра. */
  let live = false, lock = null;
  const awake = () => { navigator.wakeLock?.request('screen').then((l) => { if (live) lock = l; else l.release(); }).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (live && !document.hidden) awake(); });

  return {
    run(name, root) { live = true; awake(); stop(); stop = () => {}; root.onclick = root.oninput = root.onsubmit = null; root.className = 'soloroot'; ({ krokodil: () => words(root, false), ktoya: () => words(root, true), naoborot: () => words(root, false, true), fanty: () => fanty(root), luck: () => luck(root), hlopushka: () => popper(root), tri: () => three(root), ili: () => either(root), midnight: () => midnight(root) })[name](); },
    stop() { live = false; lock?.release().catch(() => {}); lock = null; stop(); stop = () => {}; },
  };
})();
