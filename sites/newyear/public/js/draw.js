/* Рисование пальцем. Линия: [цвет, толщина, x, y, x, y…], координаты 0–1000. */
const INK = ['#12302e', '#d7263d', '#ff8a1f', '#ffd23f', '#3f9d58', '#2f8fd0', '#8a4fc0', '#a8693f', '#ffffff'];
const INKNAME = ['Чёрный', 'Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Синий', 'Фиолетовый', 'Коричневый', 'Ластик'];
const Draw = (() => {
  const line = (c, l, k, upto = 1e9) => {
    c.strokeStyle = INK[l[0]] || INK[0]; c.lineWidth = l[1] * k; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(l[2] * k, l[3] * k);
    const n = Math.min(l.length, upto);
    if (l.length < 6) c.lineTo(l[2] * k + .1, l[3] * k);
    for (let i = 4; i + 1 < n; i += 2) {
      const mx = (l[i - 2] + l[i]) / 2, my = (l[i - 1] + l[i + 1]) / 2;
      c.quadraticCurveTo(l[i - 2] * k, l[i - 1] * k, mx * k, my * k);
    }
    c.stroke();
  };
  const fit = (cv) => { const s = Math.max(200, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1))); if (cv.width !== s) cv.width = cv.height = s; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); return [c, s / 1000]; };
  const paint = (cv, lines) => { const [c, k] = fit(cv); lines.forEach((l) => line(c, l, k)); };
  /* Проигрывает рисунок как мультик. */
  const play = (cv, lines, ms = 1600) => {
    if (FX.calm) return paint(cv, lines);
    const total = lines.reduce((n, l) => n + l.length, 0), t0 = performance.now();
    const step = (now) => {
      if (!cv.isConnected) return;
      const [c, k] = fit(cv); let left = total * Math.min(1, (now - t0) / ms);
      for (const l of lines) { if (left <= 0) break; line(c, l, k, left); left -= l.length; }
      if (now - t0 < ms) requestAnimationFrame(step); else paint(cv, lines);
    };
    requestAnimationFrame(step);
  };
  const cache = {};
  const load = (id) => cache[id] ??= fetch('/api.php?draw=' + id).then((r) => r.json()).catch(() => { delete cache[id]; return []; });
  const seen = new Set();
  /* Заполняет все <canvas data-pic="id"> на экране. */
  const fill = (root) => root.querySelectorAll('canvas[data-pic]').forEach((cv) => load(cv.dataset.pic).then((l) => { if (!cv.isConnected) return; if (seen.has(cv.dataset.pic)) paint(cv, l); else { seen.add(cv.dataset.pic); play(cv, l); } }));

  const pads = {};
  const html = `<div class="pad"><canvas class="paper" aria-label="Лист для рисования"></canvas>
    <div class="inks">${INK.map((c, i) => `<button type="button" class="ink${i === 8 ? ' rub' : ''}" data-ink="${i}" style="--c:${c}" aria-label="${INKNAME[i]}"></button>`).join('')}</div>
    <div class="padrow"><button type="button" class="nib" data-nib="8" aria-label="Тонкая линия"><i style="--s:6px"></i></button><button type="button" class="nib" data-nib="18" aria-label="Средняя линия"><i style="--s:12px"></i></button><button type="button" class="nib" data-nib="46" aria-label="Толстая линия"><i style="--s:22px"></i></button>
    <button type="button" class="btn small ghost" data-undo>Отменить</button><button type="button" class="btn small ghost" data-wipe>Стереть всё</button></div></div>`;
  const mount = (root, key) => {
    const box = root.querySelector('.pad'); if (!box) return;
    const st = pads[key] ??= { lines: [], ink: 0, nib: 18 }, cv = box.querySelector('canvas');
    let cur = null;
    const mark = () => { box.querySelectorAll('[data-ink]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.ink === st.ink)); box.querySelectorAll('[data-nib]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.nib === st.nib)); };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 1000)].map((v) => Math.max(0, Math.min(1000, v))); };
    paint(cv, st.lines); mark();
    cv.addEventListener('pointerdown', (e) => { if (cur) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [st.ink, st.ink === 8 ? Math.max(40, st.nib) : st.nib, ...pos(e)]; cur.pid = e.pointerId; st.lines.push(cur); paint(cv, st.lines); });
    cv.addEventListener('pointermove', (e) => {
      if (!cur || cur.pid !== e.pointerId) return;
      for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = pos(ev), n = cur.length; if (Math.hypot(x - cur[n - 2], y - cur[n - 1]) >= 6) cur.push(x, y); }
      paint(cv, st.lines);
    });
    const up = (e) => { if (cur && cur.pid === e.pointerId) cur = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ink) st.ink = +b.dataset.ink; if (b.dataset.nib) st.nib = +b.dataset.nib;
      if ('undo' in b.dataset) st.lines.pop(); if ('wipe' in b.dataset) st.lines.length = 0;
      paint(cv, st.lines); mark();
    });
  };
  return { html, mount, fill, lines: (key) => (pads[key]?.lines || []).map((l) => [...l]) };
})();
