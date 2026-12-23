// Редактор букета с 3D-просмотром. Итог — код в поле spec, такой же, как в ссылках сайта: «rose.pink.5~tulip.red.3!fern!kraft».
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
document.querySelectorAll('[data-bouquet]').forEach((box) => {
  const D = JSON.parse(box.dataset.bouquet), field = box.querySelector('[name=spec]'), parts = box.querySelector('.parts'), canvas = box.querySelector('canvas');
  const [f = '', g = '', w = ''] = field.value.split('!');
  const rows = f.split('~').filter(Boolean).map((x) => { const p = x.split('.'); return { key: `${p[0]}.${p[1]}`, n: +p[2] }; });
  if (!rows.length) rows.push({ key: 'rose.pink', n: 7 });
  const greens = new Set(g.split('~').filter(Boolean)); let wrap = w || 'kraft', view = null;
  const sum = () => rows.reduce((a, r) => a + r.n, 0), count = el('p', { className: 'hint' });
  const total = () => { count.textContent = sum() ? `Всего цветов: ${sum()}` : 'Добавьте хотя бы один цветок.'; };
  const spec = () => ({ flowers: rows.filter((r) => r.n > 0).map((r) => { const [type, color] = r.key.split('.'); return { type, color, count: r.n }; }), greens: [...greens], wrap });
  const save = (touched = true) => {
    const s = spec(); field.value = [s.flowers.map((x) => `${x.type}.${x.color}.${x.count}`).join('~'), s.greens.join('~'), s.wrap].join('!');
    total(); if (s.flowers.length) view?.update(s); if (touched) field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const list = el('ul', { className: 'stems' });
  const draw = () => list.replaceChildren(...rows.map((r, i) => {
    const sel = el('select', { onchange: () => { r.key = sel.value; save(); } }, ...D.flowers.map(([k, name]) => el('option', { value: k, textContent: name, selected: k === r.key })));
    sel.setAttribute('aria-label', `Цветок ${i + 1}`);
    const num = el('input', { type: 'text', inputMode: 'numeric', maxLength: 3, value: r.n, onfocus: () => num.select() }); num.setAttribute('aria-label', 'Сколько штук');
    const set = (n) => { r.n = Math.max(0, Math.min(n, D.most - sum() + r.n)); save(); };
    num.oninput = () => set(parseInt(num.value.replace(/\D/g, ''), 10) || 0); num.onblur = () => { num.value = r.n; };
    const step = (text, d, label) => { const b = el('button', { type: 'button', textContent: text, onclick: () => { set(r.n + d); num.value = r.n; } }); b.setAttribute('aria-label', label); return b; };
    return el('li', {}, sel, el('div', { className: 'step' }, step('−', -1, 'меньше'), num, step('+', 1, 'больше')), el('button', { type: 'button', className: 'link', textContent: 'Убрать', onclick: () => { rows.splice(i, 1); draw(); save(); } }));
  }));
  const add = el('button', { type: 'button', className: 'btn ghost', textContent: 'Добавить цветы', onclick: () => { const free = D.flowers.find(([k]) => !rows.some((r) => r.key === k)); if (!free) return; rows.push({ key: free[0], n: Math.min(3, D.most - sum()) }); draw(); save(); list.lastChild.querySelector('select').focus(); } });
  const green = el('div', { className: 'chips' }, ...Object.entries(D.greens).map(([k, name]) => { const i = el('input', { type: 'checkbox', checked: greens.has(k), onchange: () => { i.checked ? greens.add(k) : greens.delete(k); save(); } }); return el('label', {}, i, el('span', { textContent: name })); }));
  const pack = el('select', { onchange: () => { wrap = pack.value; save(); } }, ...Object.entries(D.wraps).map(([k, name]) => el('option', { value: k, textContent: name, selected: k === wrap }))); pack.className = 'short';
  parts.append(list, count, add, el('h3', { textContent: 'Зелень' }), green, el('label', { className: 'f' }, el('b', { textContent: 'Упаковка' }), pack));
  draw(); save(false);

  // 3D грузим, только когда редактор виден
  const start = async () => {
    try { const { startBouquet } = await import(new URL(box.dataset.scenes, location.href)); view = startBouquet(canvas); save(false); }
    catch (e) { console.warn('3D недоступно:', e); box.querySelector('.view3d').textContent = 'Это устройство не показывает 3D. Букет всё равно сохранится.'; }
  };
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); start(); } }).observe(box.querySelector('.view3d'));
});
