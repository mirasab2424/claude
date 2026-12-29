/* Своя викторина: вопросы живут в браузере автора, переносятся ссылкой. Здесь же картинка с итогами вечера. */
const Family = (() => {
  const KEY = 'ny.family', MAX = 20;
  const list = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter(good).slice(0, MAX) : []; } catch (e) { return []; } };
  const good = (x) => x && typeof x.q === 'string' && x.q.trim() && Array.isArray(x.o) && x.o.length > 1 && x.o.length < 5 && x.o.every((o) => typeof o === 'string' && o.trim());
  const store = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); return true; } catch (e) { return false; } };
  const IDEAS = ['Где познакомились бабушка и дедушка?', 'Какое первое слово сказал(а) …?', 'Чего в детстве боялся папа?', 'Какое блюдо мама однажды сожгла?', 'Как звали нашего первого питомца?', 'Что … просил(а) у Деда Мороза в пять лет?', 'Куда мы ездили летом 2019 года?', 'Кто в семье громче всех храпит?', 'Какую оценку … прятал(а) в портфеле?', 'Сколько лет нашей ёлке?', 'Какую песню дедушка поёт в машине?', 'Что тётя забыла в поезде?', 'Кем работала прабабушка?', 'Какое прозвище было у … в школе?', 'Какой фильм мама видела больше десяти раз?'];

  /* Список из заметок или Word: вопрос, под ним ответы, первый верный (или отмеченный *). Между вопросами — пустая строка. */
  function parse(text) {
    const ok = [], bad = [];
    text.replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean)).filter((b) => b.length).forEach((b) => {
      const q = b[0].replace(/^\d+\s*[.)]\s+/, '').slice(0, 140), marked = b.slice(1).findIndex((l) => /^\*|\*$/.test(l));
      let o = b.slice(1).map((l) => l.replace(/^\*\s*|\s*\*$/g, '').replace(/^(?:[a-dа-гәғ1-4]\s*[.)]|[-–—•])\s+/i, '').trim().slice(0, 60)).filter(Boolean);
      if (marked > 0 && o[marked]) o = [o[marked], ...o.filter((_, i) => i !== marked)];
      o = o.slice(0, 4);
      if (q && o.length > 1 && new Set(o.map((x) => x.toLowerCase())).size === o.length) ok.push({ q, o }); else bad.push(q);
    });
    return { ok, bad };
  }
  function page(root, ui) {
    let edit = -1, idea = Math.floor(Math.random() * IDEAS.length), draft = null;
    let got = [];
    const merge = () => { const a = list(), have = new Set(a.map((x) => x.q)); const add = got.filter((x) => !have.has(x.q)); store([...a, ...add]); ui.toast(a.length + add.length > MAX ? `Поместились первые ${MAX} вопросов` : `Добавлено вопросов: ${add.length}`); draw(); };
    const draw = () => {
      const a = list(), x = draft || a[edit] || { q: '', o: ['', '', '', ''] }, need = Math.max(0, 3 - a.length); draft = null;
      root.innerHTML = String(html`<header class="bar"><a class="back" href="${ui.room ? '/r/' + ui.room : '/'}" data-go aria-label="Назад">←</a><b>Своя викторина</b></header><main class="join family">
        <h1>Свои вопросы</h1><p class="lead">Про семью, друзей или по теме урока. Пишите заранее: они хранятся в этом телефоне. С него же и запускайте игру — вы будете читать вопросы вслух.</p>
        <form class="famform"><textarea name="q" rows="2" maxlength="140" placeholder="Вопрос" aria-label="Вопрос">${x.q}</textarea><button type="button" class="btn small ghost" data-idea>Подсказать вопрос</button>
        ${['Верный ответ', 'Неверный', 'Неверный, если нужен', 'Неверный, если нужен'].map((p, i) => html`<input name="o" maxlength="60" class="${i ? '' : 'okey'}" placeholder="${p}" aria-label="${p}" value="${x.o[i] || ''}" autocomplete="off">`)}
        <button class="btn big">${edit < 0 ? 'Добавить вопрос' : 'Сохранить'}</button>${edit < 0 ? '' : html`<button type="button" class="btn ghost" data-cancel>Не менять</button>`}</form>
        <details class="bulk"><summary>Вставить сразу списком</summary><p class="hint">Вопрос, под ним ответы, каждый с новой строки. Первый ответ — верный, или отметьте верный звёздочкой. Между вопросами — пустая строка.</p><textarea data-bulk rows="9" aria-label="Список вопросов" placeholder="${'Столица Франции?\nПариж\nЛион\nНицца\n\n7 × 8 = ?\n54\n*56\n63'}"></textarea><button type="button" class="btn" data-paste>Добавить список</button></details>
        <h2>${a.length ? `Готово: ${a.length} из ${MAX}` : 'Пока пусто'}</h2>${need ? html`<p class="hint">Для игры нужно ещё ${need} ${plural(need, 'вопрос', 'вопроса', 'вопросов')}. Лучше всего 8–12.</p>` : ''}
        <ol class="famlist">${a.map((y, i) => html`<li><b>${y.q}</b><span>${y.o[0]}</span><div><button type="button" class="btn small ghost" data-edit="${i}">Изменить</button><button type="button" class="btn small ghost" data-del="${i}">Удалить</button></div></li>`)}</ol>
        ${a.length ? html`<button type="button" class="btn big ghost" data-send-link>Перенести на другой телефон</button><p class="hint">Получится ссылка на 45 дней. По ней вопросы с ответами увидит любой, кому вы её отправите.</p>` : ''}
        ${ui.room ? html`<a class="btn big" href="/r/${ui.room}" data-go>Вернуться в комнату ${ui.room}</a>` : a.length > 2 ? html`<a class="btn big" href="/new" data-go>Создать комнату</a>` : ''}</main>`);
    };
    const read = () => { const o = [...root.querySelectorAll('[name=o]')].map((i) => i.value.trim()); return { q: root.querySelector('[name=q]').value.trim(), o }; };
    draw();
    if (ui.pack) ui.api({ pack: ui.pack }).then((r) => {
      history.replaceState(null, '', '/family'); got = (Array.isArray(r.pack) ? r.pack : []).filter(good);
      if (!got.length) return ui.toast('Ссылка устарела. Попросите прислать новую.');
      ui.ask(html`<h2>Вам прислали вопросы: ${got.length}</h2><p>Добавить их в викторину на этом телефоне? Ответы лучше не подсматривать, если вы не ведущий.</p><div class="two"><button class="btn big ghost" data-close>Нет</button><button class="btn big" data-merge>Добавить</button></div>`); ui.dlg.querySelector('[data-merge]').onclick = () => { ui.dlg.close(); merge(); };
    }).catch(() => ui.toast('Нет связи. Обновите страницу.'));
    root.onsubmit = (e) => {
      e.preventDefault(); const x = read(), a = list();
      if (!x.q) return ui.toast('Напишите вопрос.'); if (!x.o[0]) return ui.toast('Напишите верный ответ в поле с жёлтой рамкой.');
      x.o = x.o.filter(Boolean); if (x.o.length < 2) return ui.toast('Нужен хотя бы один неверный ответ.');
      if (new Set(x.o.map((o) => o.toLowerCase())).size !== x.o.length) return ui.toast('Ответы не должны повторяться.');
      if (edit < 0 && a.length >= MAX) return ui.toast(`Больше ${MAX} вопросов за раз не сыграть.`);
      if (edit < 0) a.push(x); else a[edit] = x;
      if (!store(a)) return ui.toast('Браузер не даёт сохранять. Выйдите из режима инкогнито.');
      edit = -1; draw(); ui.toast('Сохранено'); root.querySelector('[name=q]').focus({ preventScroll: true }); scrollTo(0, 0);
    };
    root.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('idea' in d) { idea = (idea + 1) % IDEAS.length; root.querySelector('[name=q]').value = IDEAS[idea]; }
      if ('paste' in d) {
        const r = parse(root.querySelector('[data-bulk]').value), a = list(), have = new Set(a.map((x) => x.q)), add = r.ok.filter((x) => !have.has(x.q)).slice(0, MAX - a.length);
        if (!r.ok.length) return ui.toast('Не вижу вопросов. Нужны вопрос и хотя бы два ответа под ним.');
        if (!store([...a, ...add])) return ui.toast('Браузер не даёт сохранять. Выйдите из режима инкогнито.');
        draft = read(); draw(); const lost = r.ok.length - add.length;
        ui.ask(html`<h2>Добавлено вопросов: ${add.length}</h2>${lost ? html`<p>Не поместились или уже были: ${lost}. За одну игру — до ${MAX} вопросов.</p>` : ''}${r.bad.length ? html`<p>Не разобрали (нужно от двух разных ответов):</p><ul>${r.bad.slice(0, 5).map((q) => html`<li>${q}</li>`)}</ul>` : html`<p>Проверьте в списке ниже, что верные ответы на месте.</p>`}<button class="btn big" data-close>Хорошо</button>`);
        return;
      }
      if ('cancel' in d) { edit = -1; draw(); }
      if (d.edit) { edit = +d.edit; draw(); scrollTo(0, 0); }
      if (d.del) {
        const i = +d.del, a = list(); ui.ask(html`<h2>Удалить вопрос?</h2><p>${a[i].q}</p><div class="two"><button class="btn big ghost" data-close>Оставить</button><button class="btn big" data-yes>Удалить</button></div>`);
        ui.dlg.querySelector('[data-yes]').onclick = () => { ui.dlg.close(); const n = list(); n.splice(i, 1); store(n); draft = edit < 0 ? read() : null; edit = -1; draw(); };
      }
      if ('sendLink' in d) { let url; try { const r = await ui.api({ a: 'pack', pack: list() }); if (r.error) return ui.toast(r.error); url = location.origin + '/family/' + r.id; } catch (x) { return ui.toast('Нет связи. Попробуйте ещё раз.'); }
        try { if (navigator.share) await navigator.share({ title: 'Своя викторина', url }); else { await navigator.clipboard.writeText(url); ui.toast('Ссылка скопирована. Откройте её на другом телефоне.'); } } catch (x) { if (x.name !== 'AbortError') ui.ask(html`<h2>Ссылка на вопросы</h2><p>Откройте её на другом телефоне:</p><p><b style="overflow-wrap:anywhere">${url}</b></p><button class="btn big" data-close>Готово</button>`); } }
    };
  }

  /* Картинка на память: 1080×1350, рисуем сами. */
  const img = (svg) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"')); });
  async function card(v) {
    const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), rows = v.final.rows.slice(0, 8); c.width = W; c.height = H;
    const D = '900 %px Dela, Golos, sans-serif', G = '600 %px Golos, sans-serif', font = (f, n) => { x.font = f.replace('%', n); };
    x.fillStyle = '#0f2d2b'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) { x.globalAlpha = .15 + (i % 5) / 9; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 2 + i % 4, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#ffd23f'; font(D, 34); x.fillText('Мандарин', W / 2, 74);
    x.fillStyle = '#eaf4f2'; font(D, 74); x.fillText('Итоги вечера', W / 2, 152); font(G, 32); x.fillText(new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 220);
    const h = Math.min(150, 1000 / rows.length), pics = await Promise.all(rows.map((r) => img(toySvg(P(v, r.id).toy)))); let y = 275 + (1000 - h * rows.length) / 2;
    rows.forEach((r, i) => {
      const top = r.place === 1, b = h - 12; x.fillStyle = top ? '#ff8a1f' : '#1b4a45'; x.beginPath(); if (x.roundRect) x.roundRect(60, y, W - 120, b, 24); else x.rect(60, y, W - 120, b); x.fill();
      const pw = b * .8 * pics[i].width / pics[i].height; x.drawImage(pics[i], 150 - pw / 2, y + b * .1, pw, b * .8);
      x.fillStyle = top ? '#12302e' : '#eaf4f2'; x.textAlign = 'left'; font(D, 38); x.fillText(P(v, r.id).name, 220, y + b * .34, 560); font(G, 29); x.fillText(titleOf(r, rows), 220, y + b * .72, 560);
      x.textAlign = 'right'; x.fillStyle = top ? '#12302e' : '#ffd23f'; font(D, 44); x.fillText(r.stars + ' ★', W - 96, y + b / 2); y += h;
    });
    x.textAlign = 'center'; x.fillStyle = '#eaf4f2'; font(G, 30); x.fillText('С Новым годом!', W / 2, 1312);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), file = typeof File === 'function' && new File([blob], 'itogi-vechera.png', { type: 'image/png' });
    if (file && navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'itogi-vechera.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  return { list, parse, ready: () => list().length > 2, page, card };
})();
