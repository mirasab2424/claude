// Дерево на холсте: ствол и ветви штрихом, как на гравюре, живые головки цветов и бумажные ярлыки с именами. Поле рисунка — 1000×1250.
export const LOOK = {
  cream: { bg: ['#fffdf6', '#f8f0de', '#e9dbbd'], ink: '#3b2a1c', soft: '#6b553f', bark: ['#a08565', '#5c432c'], line: '#33231699', leaf: ['#8d9c69', '#5f7347', '#a9ae7c'], tag: '#fffcf2', tagInk: '#3b2a1c', heads: [31, 42, 87, 73, 36, 40, 104, 26, 109, 64, 30, 43, 86, 72, 38, 27] },
  powder: { bg: ['#fffaf9', '#f9e6ea', '#ecc6d4'], ink: '#4a0d3a', soft: '#7d3a62', bark: ['#a98a86', '#6a4449'], line: '#47202b99', leaf: ['#93a37c', '#667b58', '#b1b795'], tag: '#fffafa', tagInk: '#4a0d3a', heads: [32, 42, 45, 109, 37, 41, 26, 72, 38, 40, 43, 27, 30, 108, 47, 87] },
  emerald: { bg: ['#2f5f4a', '#18392c', '#0b2018'], ink: '#fff', soft: '#d5e6d6', bark: ['#b49a78', '#5b4732'], line: '#1a120a99', leaf: ['#7f9f74', '#4f7355', '#a7b98a'], tag: '#fbf8ec', tagInk: '#1d3a2c', heads: [26, 42, 87, 45, 41, 24, 109, 47, 40, 27, 86, 44, 43, 108, 64, 36] },
  wine: { bg: ['#6b1d4f', '#430b33', '#2a0621'], ink: '#fff', soft: '#f3cfe2', bark: ['#b99a86', '#64424a'], line: '#1f081899', leaf: ['#93a27a', '#62795a', '#b4ba94'], tag: '#fff9f6', tagInk: '#4a0d3a', heads: [41, 26, 42, 45, 109, 27, 87, 43, 47, 72, 40, 44, 108, 24, 86, 73] },
};
export const W = 1000, H = 1250; const CELL = 144, COLS = 12, SMALL = [26, 42, 45, 109];
const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const trunk = (y) => 500 + Math.sin((1200 - y) / 210) * 20 * Math.min(1, (1200 - y) / 200);
/** Места имён: старшие ближе к стволу, младшие у вершины. → [{ x, y, gen, name, i }], size — цветок, cell — ширина ярлыка */
export function layout(gens) {
  const all = gens.reduce((n, a) => n + a.length, 0), per = all <= 9 ? 3 : 4, rows = [];
  gens.forEach((a, gen) => { const k = Math.ceil(a.length / per); let at = 0; for (let r = 0; r < k; r++) { const n = Math.ceil((a.length - at) / (k - r)); rows.push({ gen, list: a.slice(at, at + n) }); at += n; } });
  const R = rows.length, step = R > 1 ? Math.min(235, 780 / (R - 1)) : 0, top = R > 1 ? 545 - step * (R - 1) / 2 : 470, cell = per === 3 ? 300 : 238, size = Math.min(168, cell * 0.68, R > 1 ? step * 0.74 : 168), out = []; let i = 0, side = -1;
  rows.forEach((r, k) => { const y = top + step * (R - 1 - k), n = r.list.length; r.list.forEach((name, j) => { let d = j - (n - 1) / 2; if (n === 1 && k < R - 1) { d = side * 0.62; side = -side; } out.push({ x: 500 + d * cell, y: y + (n > 2 ? Math.abs(d) * 26 - 16 : 0), gen: r.gen, name, i: i++ }); }); });
  return { nodes: out, size, cell, step: step || 300, top };
}
function limb(g, L, pts, w0, w1, R, root = false) {
  const side = (s) => pts.map(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * (i / (pts.length - 1)) ** 0.8) / 2; return [x - (b[1] - a[1]) / l * w * s, y + (b[0] - a[0]) / l * w * s]; });
  const l = side(-1), r = side(1).reverse(); g.beginPath(); [...l, ...r].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); const q = root ? g.createLinearGradient(420, 0, 580, 0) : g.createLinearGradient(pts[0][0] - w0, 0, pts[0][0] + w0, 0); q.addColorStop(0, L.bark[0]); q.addColorStop(1, L.bark[1]); g.fillStyle = q; g.fill();
  g.strokeStyle = L.line; g.lineCap = 'round'; g.lineWidth = Math.min(1.8, w0 * 0.09); if (root) { g.beginPath(); [l, r.reverse()].forEach((e) => e.slice(5).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))); } g.stroke();
  const n = Math.max(2, Math.round(w0 / 5)); for (let k = 0; k < n; k++) { const e = side(-0.82 + 1.64 * k / (n - 1)); g.lineWidth = 0.5 + (k / n) * 0.9; let i = Math.floor(R() * 4); while (i < e.length - 2) { const len = 2 + Math.floor(R() * 7); g.beginPath(); e.slice(i, i + len + 1).forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); i += len + 1 + Math.floor(R() * (k < n / 2 ? 5 : 2)); } }
}
function leaf(g, L, x, y, a, s, R) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(8, -12, 26, -12, 42, 0); g.bezierCurveTo(26, 11, 10, 11, 0, 0); g.fillStyle = L.leaf[Math.floor(R() * 3)]; g.fill(); g.strokeStyle = L.line; g.lineWidth = 0.8; g.stroke();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 0); for (const q of [9, 16, 23, 30]) { g.moveTo(q, 0); g.lineTo(q + 6, -6 + q * 0.06); g.moveTo(q, 0); g.lineTo(q + 6, 5.5 - q * 0.06); } g.lineWidth = 0.55; g.stroke(); g.restore();
}
const curve = (p, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((c) => p.reduce((s, q, j) => s + q[c] * k[j], 0)); });
/** Дерево без цветов. Возвращает места мелких соцветий. */
export function bare(g, look, lay) {
  const L = LOOK[look], R = rnd(7), buds = [], tw = [], twig = (x, y, a, len, w) => { if (y + Math.sin(a) * len < 44) len = Math.max(0, (y - 44) / -Math.sin(a)); if (len < 26) return; const p = curve([[x, y], [x + Math.cos(a) * len * 0.35, y + Math.sin(a) * len * 0.35], [x + Math.cos(a - 0.25) * len * 0.7, y + Math.sin(a - 0.25) * len * 0.7 - 6], [x + Math.cos(a) * len, y + Math.sin(a) * len - 14]], 10); tw.push([p, w]); };
  g.save(); g.strokeStyle = L.ink === '#fff' ? '#ffffff40' : L.line; g.lineCap = 'round'; // земля — ряды штрихов
  for (let k = 0; k < 9; k++) for (let x = 250 + k * 14 + R() * 20; x < 750 - k * 14;) { const len = 14 + R() * 50; g.lineWidth = 0.7 + R(); g.beginPath(); const yy = (q) => 1194 + k * 5.5 + ((q - 500) / 250) ** 2 * 16; g.moveTo(x, yy(x)); g.lineTo(x + len, yy(x + len)); g.stroke(); x += len + 6 + R() * 26; }
  g.restore();
  const topY = Math.max(110, lay.nodes.at(-1).y + 20), main = Array.from({ length: 61 }, (_, i) => { const y = 1200 - (1200 - topY) * i / 60; return [trunk(y), y]; }), ord = [...lay.nodes].sort((a, b) => b.y - a.y), limbs = [];
  for (const n of ord) { const dx = n.x - 500; if (Math.abs(dx) < 30) { limbs.push([null, n]); continue; } const y0 = Math.min(1070, n.y + 100 + Math.abs(dx) * 0.42), x0 = trunk(y0); limbs.push([curve([[x0, y0], [x0 + dx * 0.32, y0 - 46], [n.x - dx * 0.12, n.y + 110], [n.x, n.y]], 26), n, y0]); }
  if (!ord.some((n) => n.y < topY && Math.abs(n.x - 500) < 30)) for (let a = 0; a < 5; a++) twig(trunk(topY), topY + 8, -Math.PI / 2 + (a - 2) * 0.55, 76 + R() * 30, 5); // макушка
  const wTrunk = (y) => 12 + 62 * ((y - topY) / (1206 - topY)) ** 1.15;
  for (const [p, n, y0] of limbs) { if (!p) { for (let a = 0; a < 6; a++) twig(n.x, n.y + 14, -Math.PI / 2 + (a - 2.5) * 0.62, 90 + R() * 50, 5); continue; } const s = Math.sign(n.x - 500); [7, 11, 15, 18, 21, 24].forEach((i, j) => twig(...p[i], (j % 2 ? -1.35 : -0.35) * 1 + (s < 0 ? -Math.PI + (j % 2 ? 2.7 : 0.7) : 0), 60 + R() * 60, 5)); for (let a = 0; a < 5; a++) twig(n.x, n.y, -Math.PI / 2 + s * 0.5 + (a - 2) * 0.62, lay.size * 0.55 + R() * 55, 4); }
  for (let y = topY + 60; y < 960; y += 64) { twig(trunk(y), y, -0.5 - R() * 0.5, 90 + R() * 40, 5); twig(trunk(y + 30), y + 30, -Math.PI + 0.5 + R() * 0.5, 90 + R() * 40, 5); }
  for (const [p, w] of tw) limb(g, L, p, w, 1.4, R);
  for (const [p, , y0] of limbs) if (p) limb(g, L, p, Math.max(13, wTrunk(y0) * 0.52), 6, R);
  limb(g, L, main, 80, 7, R);
  for (const [dx, dy, w] of [[-138, 1208, 36], [138, 1206, 36], [-78, 1222, 34], [84, 1224, 34], [6, 1226, 40]]) limb(g, L, curve([[500 + dx * 0.13, 1110], [500 + dx * 0.2, 1172], [500 + dx * 0.55, 1200], [500 + dx, dy]], 14), w, 4, R, true);
  for (const [p] of tw) for (let i = 2; i <= 10; i++) { const [x, y] = p[i], [px, py] = p[i - 1], a = Math.atan2(y - py, x - px); if (x < 34 || x > 966 || y < 24) continue; leaf(g, L, x, y, a + (i === 10 ? 0 : (i % 2 ? 1 : -1) * (0.65 + R() * 0.4)), 0.72 + R() * 0.42, R); if (i === 9 && R() < 0.42) buds.push({ x, y, s: 26 + R() * 16, h: SMALL[Math.floor(R() * 4)], a: R() * 6 }); }
  return buds;
}
let atlas; const here = (u) => new URL(u, import.meta.url).href;
export async function load() { if (!atlas) { const i = new Image(); i.src = here('../portret/img/heads.webp?v=1'); await i.decode(); atlas = i; } }
const head = (g, h, x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.imageSmoothingQuality = 'high'; g.drawImage(atlas, (h % COLS) * CELL, Math.floor(h / COLS) * CELL, CELL, CELL, -s / 2, -s / 2, s, s); g.restore(); };
const out = (t) => { const q = Math.max(0, Math.min(1, t)); return 1 - (1 - q) ** 3; };
/** Цветы и ярлыки. done — сколько имён уже раскрылось (дробь — следующий раскрывается). k — точек холста на единицу. */
export function bloom(g, look, lay, buds, shift, done, k) {
  const L = LOOK[look], all = lay.nodes.length; buds.forEach((b, i) => { const t = out((done - (i / buds.length) * all) * 1.4); if (t > 0) head(g, b.h, b.x, b.y, b.s * t, b.a); });
  for (const n of lay.nodes) {
    const t = out(done - n.i); if (t <= 0) continue; const s = lay.size * t, h = L.heads[(n.i + shift) % 16];
    g.save(); g.shadowColor = '#0006'; g.shadowBlur = 13 * k; g.shadowOffsetY = 5 * k; head(g, h, n.x, n.y, s, (1 - t) * -1.2); g.restore();
    const two = lay.step - lay.size > 76 && n.name.includes(' '), parts = two ? split(n.name) : [n.name]; let f = all <= 9 ? 38 : 34; g.font = `${f}px Yeseva, Georgia, serif`; const wide = () => Math.max(...parts.map((p) => g.measureText(p).width)); while (f > 18 && wide() > lay.cell - 34) g.font = `${--f}px Yeseva, Georgia, serif`;
    const w = wide() + 26, hh = parts.length * f * 1.08 + 12, y = n.y + lay.size * 0.4; g.save(); g.globalAlpha = out((done - n.i - 0.35) * 1.8); g.save(); g.shadowColor = '#0004'; g.shadowBlur = 6 * k; g.shadowOffsetY = 2 * k; g.fillStyle = L.tag; g.beginPath(); g.roundRect(n.x - w / 2, y, w, hh, 5); g.fill(); g.restore(); g.strokeStyle = L.tagInk + '55'; g.lineWidth = 1; g.beginPath(); g.roundRect(n.x - w / 2 + 3.5, y + 3.5, w - 7, hh - 7, 3); g.stroke();
    g.fillStyle = L.tagInk; g.textAlign = 'center'; g.textBaseline = 'middle'; parts.forEach((p, i) => g.fillText(p, n.x, y + 6 + f * 1.08 * (i + 0.53))); g.restore();
  }
}
function split(t) { const a = t.split(' '); let best = [t], m = 99; for (let i = 1; i < a.length; i++) { const p = [a.slice(0, i).join(' '), a.slice(i).join(' ')], q = Math.max(...p.map((x) => x.length)); if (q < m) { m = q; best = p; } } return best; }
const wrap = (g, t, w) => { const o = []; let l = ''; for (let q of t.split(' ')) { while (g.measureText(q).width > w) { let n = q.length; while (n > 1 && g.measureText(q.slice(0, n)).width > w) n--; if (l) { o.push(l); l = ''; } o.push(q.slice(0, n)); q = q.slice(n); } const z = l ? l + ' ' + q : q; if (l && g.measureText(z).width > w) { o.push(l); l = q; } else l = z; } return l ? [...o, l] : o; };
/** Готовый лист cw×ch: название, дерево, слова, логотип. s — { style, shift, title, text, from, gens }. paper — всегда светлая бумага, чтобы не тратить краску. */
export async function sheet(cw, ch, s, { paper = false, wide = false } = {}) {
  await load(); await Promise.all(['60px Yeseva', '30px Golos', 'italic 500 40px Corm'].map((f) => document.fonts.load(f, JSON.stringify(s)))); const look = paper && LOOK[s.style].ink === '#fff' ? 'cream' : s.style, L = LOOK[look], logo = new Image(); logo.src = here(L.ink === '#fff' ? '../img/logo-white.svg?v=3' : '../img/logo.svg?v=3'); await logo.decode().catch(() => {});
  const c = Object.assign(document.createElement('canvas'), { width: cw, height: ch }), g = c.getContext('2d'), u = Math.min(cw / 1080, ch / (wide ? 700 : 1528)), bg = g.createRadialGradient(cw / 2, ch * 0.42, 0, cw / 2, ch * 0.42, Math.max(cw, ch) * 0.75); L.bg.forEach((q, i) => bg.addColorStop([0, 0.55, 1][i], q)); g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  const lay = layout(s.gens), tree = (x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); bloom(g, look, lay, bare(g, look, lay), s.shift, 99, k); g.restore(); };
  if (wide) { const k = ch * 0.97 / H; tree((cw - W * k) / 2, ch * 0.015, k); return c; }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let f = 88 * u; do g.font = `${f}px Yeseva, Georgia, serif`; while (g.measureText(s.title).width > cw * 0.86 && (f -= 2) > 20); const tall = ch / cw > 1.6, y0 = tall ? ch * 0.085 : 120 * u; g.fillStyle = L.ink; g.fillText(s.title, cw / 2, y0);
  let q = 42 * u, ls = []; do { g.font = `italic 500 ${q}px Corm, Georgia, serif`; ls = wrap(g, s.text, cw * 0.8); q -= 1; } while (ls.length > 4 && q > 14 * u); const low = ch - (tall ? 110 : 84) * u, block = ls.length * q * 1.25 + (s.from ? 46 * u : 0), y1 = low - 66 * u - block;
  const room = y1 - y0 - 60 * u, k = Math.min(cw * 0.97 / W, room / H); tree((cw - W * k) / 2, y0 + 26 * u + (room - H * k) / 2, k);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = L.ink; g.font = `italic 500 ${q}px Corm, Georgia, serif`; let y = y1 + q; for (const t of ls) { g.fillText(t, cw / 2, y); y += q * 1.25; } if (s.from) { g.fillStyle = L.soft; g.font = `${27 * u}px Golos, sans-serif`; g.fillText(s.from, cw / 2, y + 8 * u); }
  if (logo.naturalWidth) { const h = 68 * u, w = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, (cw - w) / 2, low - 14 * u, w, h); } return c;
}
