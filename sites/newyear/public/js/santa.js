/* Тайный Санта: имена, запреты, жеребьёвка на сервере, каждому своя ссылка. */
const Gifts = (() => {
  const KEY = 'ny.santa', MAX = 16;
  const blank = () => ({ names: [], apart: [], note: '', links: null });
  const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { return blank(); } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* приватный режим */ } };
  const head = () => html`<header class="bar"><a class="back" href="/" data-go aria-label="На главную">←</a><b>Тайный Санта</b></header>`;

  function mine(root, ui) {
    root.innerHTML = '<p class="boot">Разворачиваем записку…</p>';
    ui.api({ pack: ui.id }).then((r) => {
      const g = r.pack; if (!g || !g.to) { root.innerHTML = String(html`${head()}<main class="solo mid"><h1>Записка не нашлась</h1><p class="lead">Ссылка неполная или ей больше 45 дней. Попросите прислать её ещё раз.</p></main>`); return; }
      root.innerHTML = String(html`${head()}<main class="solo mid"><p class="huge name">${g.who}</p><p class="lead">Эта записка только для вас. Убедитесь, что никто не подглядывает.</p><button class="btn big" data-open>Узнать, кому я дарю</button></main>`);
      root.onclick = (e) => {
        if (!e.target.closest('[data-open]')) return; root.onclick = null; FX.play('reveal'); FX.salute(3);
        root.innerHTML = String(html`${head()}<main class="solo mid"><p class="lead">${g.who}, вы готовите подарок для…</p><p class="huge name">${g.to}</p>${g.note ? html`<p class="note">${g.note}</p>` : ''}<p class="hint">Никому не говорите. Забыли имя — откройте ссылку ещё раз.</p></main>`);
      };
    }).catch(() => { root.innerHTML = String(html`${head()}<main class="solo mid"><p class="lead">Нет связи с сервером.</p><button class="btn big" onclick="location.reload()">Попробовать ещё раз</button></main>`); });
  }

  function page(root, ui) {
    if (ui.id) return mine(root, ui);
    let s = load();
    const url = (id) => location.origin + '/santa/' + id;
    const setup = (focus) => {
      const n = s.names;
      root.innerHTML = String(html`${head()}<main class="join gifts"><h1>Кто кому дарит подарок?</h1><p class="lead">Запишите всех, и каждый получит свою ссылку с именем. Даже вы не узнаете, кому дарят остальные.</p>
        <form class="addname"><input maxlength="20" placeholder="Имя" aria-label="Имя" autocomplete="off"><button class="btn">Добавить</button></form>
        <ul class="chips">${n.map((x, i) => html`<li><button type="button" data-del="${i}" aria-label="Убрать: ${x}">${x} <span>×</span></button></li>`)}</ul>
        ${n.length > 3 ? html`<h2>Кто не дарит друг другу</h2><p class="hint">Например, муж и жена: они и так обменяются подарками.</p><div class="pairform"><select data-a aria-label="Первый">${n.map((x) => html`<option>${x}</option>`)}</select><select data-b aria-label="Второй">${n.map((x, i) => html`<option ${i === 1 ? raw('selected') : ''}>${x}</option>`)}</select><button type="button" class="btn small ghost" data-pair>Добавить пару</button></div>
        <ul class="chips">${s.apart.map((p, i) => html`<li><button type="button" data-unpair="${i}" aria-label="Убрать пару">${p[0]} и ${p[1]} <span>×</span></button></li>`)}</ul>` : ''}
        <h2>Уговор</h2><input data-note maxlength="140" value="${s.note}" placeholder="До 5000 ₸, дарим 31 декабря" aria-label="Бюджет и правила">
        <button type="button" class="btn big" data-draw ${n.length < 3 ? raw('disabled') : ''}>${n.length < 3 ? `Добавьте ещё ${3 - n.length}` : 'Провести жеребьёвку'}</button></main>`);
      if (focus) root.querySelector('.addname input').focus();
    };
    const done = () => {
      root.innerHTML = String(html`${head()}<main class="join gifts"><h1>Жеребьёвка готова</h1><p class="lead">Отправьте каждому его ссылку. Чужие не открывайте, иначе сюрприза не будет.</p>
        <ul class="giftlist">${s.links.map((l, i) => html`<li class="${l.sent ? 'sent' : ''}"><b>${l.who}</b><button type="button" class="btn small ${l.sent ? 'ghost' : ''}" data-send="${i}">${l.sent ? 'Ещё раз' : 'Отправить'}</button></li>`)}</ul>
        <p class="hint">Нет телефона у бабушки или ребёнка? Нажмите «Отправить» и откройте ссылку вместе с ними. Ссылки работают 45 дней.</p><button type="button" class="btn big ghost" data-reset>Новая жеребьёвка</button></main>`);
    };
    const draw = () => (s.links ? done() : setup());
    draw();
    root.oninput = (e) => { if ('note' in e.target.dataset) { s.note = e.target.value; save(s); } };
    root.onsubmit = (e) => {
      e.preventDefault(); const v = root.querySelector('.addname input').value.trim().replace(/\s+/g, ' '); if (!v) return;
      if (s.names.some((n) => n.toLowerCase() === v.toLowerCase())) return ui.toast('Такое имя уже есть. Добавьте букву или прозвище.');
      if (s.names.length >= MAX) return ui.toast(`Не больше ${MAX} человек.`);
      s.names.push(v); save(s); setup(true);
    };
    root.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.del) { const [n] = s.names.splice(+d.del, 1); s.apart = s.apart.filter((p) => !p.includes(n)); save(s); setup(); }
      if (d.unpair) { s.apart.splice(+d.unpair, 1); save(s); setup(); }
      if ('pair' in d) {
        const x = root.querySelector('[data-a]').value, y = root.querySelector('[data-b]').value; if (x === y) return ui.toast('Выберите двух разных людей.');
        if (!s.apart.some((p) => p.includes(x) && p.includes(y))) s.apart.push([x, y]); save(s); setup();
      }
      if ('draw' in d) {
        b.disabled = true; let r; try { r = await ui.api({ a: 'gifts', names: s.names, apart: s.apart, note: s.note }); } catch (x) { r = { error: 'Нет связи. Попробуйте ещё раз.' }; }
        if (r.error) { b.disabled = false; return ui.toast(r.error); } s.links = r.links; save(s); FX.play('win'); FX.salute(5); done(); scrollTo(0, 0);
      }
      if (d.send) {
        const l = s.links[+d.send], u = url(l.id), ok = () => { l.sent = true; save(s); done(); };
        try { if (navigator.share) await navigator.share({ title: 'Тайный Санта', text: `${l.who}, это ваша записка от Тайного Санты`, url: u }); else { await navigator.clipboard.writeText(u); ui.toast(`Ссылка скопирована. Отправьте её: ${l.who}`); } ok(); }
        catch (x) { if (x.name !== 'AbortError') ui.ask(html`<h2>Ссылка: ${l.who}</h2><p><b style="overflow-wrap:anywhere">${u}</b></p><button class="btn big" data-close>Готово</button>`); }
      }
      if ('reset' in d) {
        ui.ask(html`<h2>Провести заново?</h2><p>Имена останутся, а прежние ссылки станут неправильными. Предупредите тех, кому уже отправили.</p><div class="two"><button class="btn big ghost" data-close>Нет</button><button class="btn big" data-yes>Заново</button></div>`);
        ui.dlg.querySelector('[data-yes]').onclick = () => { ui.dlg.close(); s.links = null; save(s); setup(); scrollTo(0, 0); };
      }
    };
  }
  return { page };
})();
