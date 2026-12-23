// Админка: автосохранение цены и наличия, загрузка фото, подсказки. Пароль и данные проверяет сервер.
if (location.protocol === 'http:' && !/^(localhost|127\.)/.test(location.hostname)) location.protocol = 'https:';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

let dirty = false, busy = 0, saving = 0;
async function send(data) {
  const f = new FormData(); f.set('t', document.body.dataset.t); for (const k in data) f.set(k, data[k]);
  let r; try { r = await fetch('./', { method: 'POST', body: f, keepalive: !data.photo }); } catch { throw new Error('Нет связи с сайтом. Проверьте интернет и попробуйте ещё раз.'); }
  const j = await r.json().catch(() => null);
  if (!j) throw new Error('Сайт не ответил. Обновите страницу и попробуйте ещё раз.');
  if (j.error) throw new Error(j.error);
  return j;
}
const say = (p, text, bad) => { p.textContent = text; p.classList.toggle('bad', !!bad); };

/* список букетов: цена и наличие сохраняются сами, по очереди; переход по ссылке ждёт конца сохранения */
let queue = Promise.resolve();
const later = (job) => { saving++; queue = queue.then(job).finally(() => { saving--; }); return queue; };
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[href]'); if (!a || !saving || a.target) return;
  e.preventDefault(); await queue; if (!$('.items .state.bad')) location.href = a.href;
});
$$('.items li').forEach((li) => {
  const p = $('.state', li), id = li.dataset.id, cost = $('[data-price]', li), sw = $('[data-stock]', li);
  cost.addEventListener('change', () => later(async () => { say(p, 'Сохраняем…'); try { cost.value = (await send({ a: 'price', id, value: cost.value })).text; say(p, cost.value ? `Сохранено: ${cost.value} ₸` : 'Сохранено: цена по запросу'); } catch (e) { say(p, e.message, true); } }));
  cost.addEventListener('keydown', (e) => { if (e.key === 'Enter') cost.blur(); });
  sw.addEventListener('change', () => later(async () => { say(p, 'Сохраняем…'); try { await send({ a: 'stock', id, value: sw.checked ? 1 : 0 }); say(p, sw.checked ? 'Сохранено: букет можно заказать' : 'Сохранено: на сайте «Нет в наличии»'); } catch (e) { sw.checked = !sw.checked; label(sw); say(p, e.message, true); } }));
});
const label = (i) => { $('em', i.parentElement).textContent = i.checked ? i.parentElement.dataset.on || 'В наличии' : i.parentElement.dataset.off || 'Нет в наличии'; };
$$('.sw input').forEach((i) => i.addEventListener('change', () => label(i)));
$$('[data-open]').forEach((i) => { const show = () => { document.getElementById(i.dataset.open).hidden = !i.checked; }; i.addEventListener('change', show); show(); });
$('#find')?.addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase(); let n = 0; $$('.items li').forEach((li) => { li.hidden = !li.dataset.name.includes(q); n += !li.hidden; }); $('#nofind').hidden = n > 0; });

/* фото: уменьшаем на телефоне, чтобы загружалось быстро, и отправляем по одному */
async function shrink(file) {
  try {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    return await new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.88));
  } catch { return file; }
}
$$('[data-photos]').forEach((box) => {
  const list = $('.pics', box), state = $('.state', box), input = $('[type=file]', box);
  const button = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; };
  const draw = () => [...list.children].forEach((li, i) => {
    $$('b,button', li).forEach((e) => e.remove());
    if (i) li.append(button('Сделать главным', () => { list.prepend(li); touch(); })); else { const b = document.createElement('b'); b.textContent = 'Главное фото'; li.append(b); }
    li.append(button('Убрать', () => { li.remove(); touch(); input.focus(); }));
  });
  const touch = () => { dirty = true; draw(); };
  input.addEventListener('change', async () => {
    const room = 12 - list.children.length, files = [...input.files].slice(0, Math.max(0, room)), extra = input.files.length > room; input.value = '';
    if (!files.length) { if (extra) say(state, 'Уже 12 фото, это предел. Уберите лишнее и попробуйте снова.', true); return; } let done = 0, fail = ''; busy++;
    for (const f of files) {
      say(state, files.length > 1 ? `Загружаем фото ${done + 1} из ${files.length}…` : 'Загружаем фото…');
      try {
        const { path } = await send({ a: 'upload', photo: await shrink(f) }), li = document.createElement('li'), im = new Image(), h = document.createElement('input');
        im.src = '../' + path; im.alt = ''; Object.assign(h, { type: 'hidden', name: 'photos[]', value: path }); li.append(im, h); list.append(li); done++; touch();
      } catch (e) { fail = e.message; }
    }
    busy--; say(state, fail || (extra ? 'Загружены не все: предел 12 фото. ' : 'Фото загружено. ') + 'Не забудьте нажать кнопку сохранения внизу.', !!fail);
  });
  draw();
});

/* защита от потери введённого */
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
$$('[data-guard]').forEach((f) => {
  let sent = false;
  f.addEventListener('input', () => { dirty = true; });
  f.addEventListener('submit', (e) => { if (busy) { e.preventDefault(); alert('Фото ещё загружается. Подождите немного и нажмите ещё раз.'); return; } if (sent) { e.preventDefault(); return; } sent = true; dirty = false; $('.save .btn', f).textContent = 'Сохраняем…'; });
});
if ($('.msg.bad') && $('[data-guard]')) dirty = true;
addEventListener('beforeunload', (e) => { if (dirty || saving) e.preventDefault(); });
$$('[data-ask]').forEach((f) => f.addEventListener('submit', (e) => { if (!confirm(f.dataset.ask)) e.preventDefault(); else dirty = false; }));
$$('[data-see]').forEach((c) => c.addEventListener('change', () => c.dataset.see.split(' ').forEach((id) => { document.getElementById(id).type = c.checked ? 'text' : 'password'; })));
