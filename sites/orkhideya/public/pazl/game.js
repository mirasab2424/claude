// Игра: детали лежат рядом с рамкой, их перетаскивают пальцем или мышью. Рисуем, только когда что-то движется.
import { GRID, edges, rng } from './codec.js?v=1';
import { TONE, picture, outline, flower } from './picture.js?v=1';
const { min, max, abs, exp, sin, hypot, floor, ceil } = Math;
export function createGame(canvas, { calm = false, area, onplace = () => {}, ondone = () => {}, by } = {}) {
  const g = canvas.getContext('2d'); let W = 0, H = 0, dpr = 1, st = null, mode = 'whole', P = [], B = { x: 0, y: 0, w: 1, h: 1 }, full = null, ghost = null, cols = 3, rows = 4, held = null, raf = 0, last = 0, T = 0, shine = 0, done = false, petals = [], pad = 0, order = [];
  const box = () => { const a = area(), wide = a.w > a.h * 1.05; return { a, wide }; };
  function layout() {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !st) return; dpr = min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); const { a, wide } = box(), solo = mode === 'whole' || done;
    let h = solo ? min(a.h, a.w * 1.25) : wide ? min(a.h, a.w * 0.52 * 1.25) : min(a.h * 0.62, a.w * 1.25); B.w = h / 1.25; B.h = h; B.x = solo ? a.x + (a.w - B.w) / 2 : wide ? a.x + max(0, (a.w * 0.56 - B.w) / 2) : a.x + (a.w - B.w) / 2; B.y = solo ? a.y + (a.h - h) / 2 : wide ? a.y + (a.h - h) / 2 : a.y;
    const w1 = Math.round(B.w * dpr); if (!full || full.width !== w1 || full.key !== key()) { full = picture(w1, st, { by }); full.key = key(); ghost = picture(max(200, w1 >> 1), st, { blank: true }); cut(); }
    if (mode === 'play') { const tx = wide ? B.x + B.w + a.w * 0.03 : a.x, ty = wide ? a.y : B.y + B.h + 10, tw = wide ? a.x + a.w - tx : a.w, th = wide ? a.h : a.y + a.h - ty, n = P.length, cw = B.w / cols, ch = B.h / rows; let best = null; for (let c = 2; c <= n; c++) { const rr = ceil(n / c), s = min(tw / c / (cw * 1.42), th / rr / (ch * 1.42), 1); if (!best || s > best.s) best = { c, rr, s }; } const gx = tw / best.c, gy = th / best.rr; P.forEach((p) => { p.tray = { x: tx + gx * ((p.slot % best.c) + 0.5), y: ty + gy * (floor(p.slot / best.c) + 0.5), s: best.s }; if (p !== held) { const o = p.in ? home(p) : p.tray; if (p.fresh) Object.assign(p, { x: o.x, y: o.y, s: o.s, fresh: false }); p.to = o; } }); }
    else P.forEach((p) => { p.to = home(p); if (p.fresh || !done) Object.assign(p, p.to, { fresh: false }); });
    kick();
  }
  const key = () => [st.tone, st.size, st.name, st.text, st.from, st.seed, by('')].join('|'), home = (p) => ({ x: B.x + (p.c + 0.5) * (B.w / cols), y: B.y + (p.r + 0.5) * (B.h / rows), s: 1 });
  /** Вырезать детали из готовой картинки: край с тонким светом сверху и тенью снизу, как у картона. */
  function cut() {
    const E = edges(cols, rows, st.seed), cw = full.width / cols, ch = full.height / rows; pad = max(cw, ch) * 0.3; for (const p of P) { const c = Object.assign(document.createElement('canvas'), { width: ceil(cw + pad * 2), height: ceil(ch + pad * 2) }), q = c.getContext('2d'), path = outline(new Path2D(), E, p.c, p.r, cols, rows, pad, pad, cw, ch); q.save(); q.clip(path); q.drawImage(full, pad - p.c * cw, pad - p.r * ch); const t = max(1, cw * 0.016); q.lineWidth = t * 2; q.save(); q.translate(t * 0.5, t * 0.7); q.strokeStyle = 'rgba(255,255,255,.55)'; q.stroke(path); q.restore(); q.save(); q.translate(-t * 0.5, -t * 0.7); q.strokeStyle = 'rgba(25,0,15,.42)'; q.stroke(path); q.restore(); q.restore(); p.img = c; p.path = path; }
  }
  function set(s, m) { const same = st && st.size === s.size && mode === m && P.length; st = { ...s }; mode = m; [cols, rows] = GRID[st.size]; if (!same || m === 'play') { done = false; shine = 0; petals = []; const R = rng(Math.floor(Math.random() * 1e6)); order = Array.from({ length: cols * rows }, (_, i) => i); for (let i = order.length - 1; i; i--) { const j = floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } P = order.map((_, i) => ({ c: i % cols, r: floor(i / cols), slot: order[i], in: m === 'whole', fresh: true, x: 0, y: 0, s: 1, up: 0, glow: 0 })); full = null; } if (m === 'whole') full = null; layout(); }
  const left = () => P.filter((p) => !p.in).length;
  function place(p) { p.in = true; p.to = home(p); p.glow = 1; P.splice(P.indexOf(p), 1); P.unshift(p); onplace(P.length - left(), P.length); if (!left()) finish(); kick(); }
  function finish() { setTimeout(() => { done = true; layout(); P.forEach((p) => { p.to = home(p); }); if (!calm) petals = Array.from({ length: 34 }, (_, i) => ({ x: Math.random() * W, y: -40 - Math.random() * H * 0.9, v: 60 + Math.random() * 70, r: 9 + Math.random() * 15, a: Math.random() * 6, w: Math.random() * 6, n: i })); ondone(); kick(); }, calm ? 0 : 650); }

  /* ---------- пальцы и мышь ---------- */
  const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, hit = (m, soft) => { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.in) continue; const k = p.img.width / dpr, x = (m.x - p.x) / p.s, y = (m.y - p.y) / p.s; if (soft ? hypot(x, y) < k * 0.42 : g.isPointInPath(p.path, x * dpr + pad + full.width / cols / 2, y * dpr + pad + full.height / rows / 2)) return p; } return null; };
  const inner = (p, m) => { g.setTransform(1, 0, 0, 1, 0, 0); return hit(m) || hit(m, true); };
  canvas.addEventListener('pointerdown', (e) => { if (mode !== 'play' || done || held) return; const m = at(e), p = inner(null, m); if (!p) return; e.preventDefault(); held = p; p.id = e.pointerId; p.lift = e.pointerType === 'touch' ? min(46, B.h / rows * 0.45) : 0; canvas.setPointerCapture(e.pointerId); P.splice(P.indexOf(p), 1); P.push(p); p.to = { x: m.x, y: m.y - p.lift, s: 1 }; kick(); });
  canvas.addEventListener('pointermove', (e) => { const m = at(e); if (held && held.id === e.pointerId) { held.to = { x: m.x, y: m.y - held.lift, s: 1 }; kick(); } else if (mode === 'play' && !done && e.pointerType === 'mouse') canvas.style.cursor = inner(null, m) ? 'grab' : 'default'; });
  const drop = (e) => { if (!held || held.id !== e.pointerId) return; const p = held, h = home(p); held = null; if (e.type !== 'pointercancel' && hypot(p.to.x - h.x, p.to.y - h.y) < max(20, min(B.w / cols, B.h / rows) * 0.36)) place(p); else { const on = p.to.x > B.x - 20 && p.to.x < B.x + B.w + 20 && p.to.y > B.y - 20 && p.to.y < B.y + B.h + 20; if (on || e.type === 'pointercancel') p.to = p.tray; else p.to = { ...p.to, s: p.tray.s, x: min(W - 20, max(20, p.to.x)), y: min(H - 20, max(20, p.to.y)) }; kick(); } };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop); canvas.addEventListener('touchstart', (e) => { if (mode === 'play' && !done) e.preventDefault(); }, { passive: false });

  /* ---------- рисование ---------- */
  function draw(ts) {
    raf = 0; const dt = min(0.05, (ts - last) / 1000 || 0.016); last = ts; T += dt; let move = false; const k = calm ? 1 : 1 - exp(-dt * 11), kh = calm ? 1 : 1 - exp(-dt * 30); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (!full) return;
    const r = min(B.w, B.h) * 0.012; g.save(); g.shadowColor = 'rgba(30,5,20,.35)'; g.shadowBlur = 34; g.shadowOffsetY = 14; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(B.x - 8, B.y - 8, B.w + 16, B.h + 16, r + 6); g.fill(); g.restore();
    if (done) { shine = min(1, shine + dt * 1.1); if (shine < 1) move = true; }
    if (mode === 'play' && !done) { g.fillStyle = TONE[st.tone].paper; g.fillRect(B.x, B.y, B.w, B.h); g.globalAlpha = 0.16; g.drawImage(ghost, B.x, B.y, B.w, B.h); g.globalAlpha = 1; }
    if (mode === 'whole') { g.drawImage(full, B.x, B.y, B.w, B.h); g.globalAlpha = 0.55; }
    for (const p of P) { const o = p.to || home(p), q = p === held ? kh : k; for (const n of ['x', 'y', 's']) { const d = o[n] - p[n]; if (abs(d) > (n === 's' ? 0.002 : 0.3)) { p[n] += d * q; move = true; } else p[n] = o[n]; } const u = p === held ? 1 : 0; if (abs(u - p.up) > 0.01) { p.up += (u - p.up) * k; move = true; } else p.up = u; if (p.glow > 0) { p.glow = max(0, p.glow - dt * 2.2); move = true; }
      const s = p.s * (1 + p.up * 0.05), w = (p.img.width / dpr) * s, h = (p.img.height / dpr) * s, ox = p.x - ((pad + full.width / cols / 2) / dpr) * s, oy = p.y - ((pad + full.height / rows / 2) / dpr) * s; g.save(); if (mode === 'play' && (!p.in || p.up > 0.02)) { g.shadowColor = 'rgba(30,5,20,.4)'; g.shadowBlur = (5 + 16 * p.up) * dpr; g.shadowOffsetY = (2 + 9 * p.up) * dpr; } g.drawImage(p.img, ox, oy, w, h); if (p.glow > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.glow * 0.5; g.shadowColor = 'transparent'; g.drawImage(p.img, ox, oy, w, h); } g.restore(); }
    g.globalAlpha = 1; if (done) { const e = shine * shine * (3 - 2 * shine); g.globalAlpha = e; g.drawImage(full, B.x, B.y, B.w, B.h); g.globalAlpha = 1; if (shine < 1) { g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip(); const x = B.x - B.w * 0.6 + B.w * 2.2 * shine, L = g.createLinearGradient(x - B.w * 0.3, 0, x + B.w * 0.3, B.w * 0.2); L.addColorStop(0, 'rgba(255,255,255,0)'); L.addColorStop(0.5, 'rgba(255,255,255,.42)'); L.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = L; g.fillRect(B.x, B.y, B.w, B.h); g.restore(); } }
    if (petals.length) { petals = petals.filter((f) => f.y < H + 40); for (const f of petals) { f.y += f.v * dt; flower(g, st.tone, f.n, f.x + sin(T * 1.2 + f.w) * 22, f.y, f.r, f.a + T * 0.6); } move = true; }
    if (move || held) kick();
  }
  function kick() { if (!raf) { if (performance.now() - last > 100) last = performance.now(); raf = requestAnimationFrame(draw); } }
  new ResizeObserver(layout).observe(canvas);
  return { set, layout, help() { const l = P.filter((p) => !p.in && p !== held); if (done || !l.length) return; l.sort((a, b) => a.r - b.r || a.c - b.c); place(l[0]); }, get left() { return left(); }, get total() { return P.length; }, get spots() { return P.map((p) => ({ in: p.in, x: p.x, y: p.y, home: home(p) })); } };
}
