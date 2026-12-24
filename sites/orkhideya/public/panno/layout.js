// Раскладка панно: где стоят буквы, цветы, листья. Чистые числа, без 3D. Одно имя и номер раскладки всегда дают одно и то же панно.
export const FORMATS = { tall: [7, 10.4], square: [8.6, 8.6], wide: [11, 7.6] };
export const formatOf = (aspect) => (aspect < 0.82 ? 'tall' : aspect < 1.2 ? 'square' : 'wide');
export const random = (seed) => { let s = (seed * 7919 + 17) % 2147483647 || 1; for (let i = 0; i < 4; i++) s = (s * 16807) % 2147483647; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }; };
const TAU = Math.PI * 2;

/** Только те знаки, для которых есть контуры. */
export const clean = (font, text) => [...String(text || '').normalize('NFC')].filter((c) => c === ' ' || font.glyphs[c]).join('').replace(/\s+/g, ' ').trim();
const lineOf = (font, t) => { let x = 0; const at = []; [...t].forEach((c, i, a) => { if (i) x += font.kern[a[i - 1] + c] || 0; at.push([c, x]); x += c === ' ' ? 260 : font.glyphs[c][0]; }); return { at, w: x }; };
/** Верх и низ буквы: хвостики «р» и «у», точки «й». */
const reach = (font, c) => { const g = font.glyphs[c]; if (!g[2]) { let a = 1e9, b = -1e9; (g[1].match(/-?\d+/g) || [0, 0]).forEach((v, i) => { if (i % 2) { a = Math.min(a, +v); b = Math.max(b, +v); } }); g[2] = [a, b]; } return g[2]; };
/** Делит имя на строки так, чтобы буквы вышли крупнее. Возвращает места букв и рамку. */
export function letters(font, text, [W, H]) {
  const words = text.split(' '), maxW = W * (W > H ? 0.62 : 0.84), maxH = H * 0.3; let best = null;
  for (let m = 0; m < 1 << (words.length - 1); m++) {
    const lines = [[words[0]]]; for (let i = 1; i < words.length; i++) if (m >> (i - 1) & 1) lines.push([words[i]]); else lines.at(-1).push(words[i]);
    if (lines.length > 3) continue;
    const L = lines.map((l) => lineOf(font, l.join(' '))), w = Math.max(...L.map((l) => l.w)), ends = (l) => l.at.filter(([c]) => c !== ' ').map(([c]) => reach(font, c)), top = Math.max(...ends(L[0]).map((e) => e[1])), low = Math.min(...ends(L.at(-1)).map((e) => e[0])), h = top - low + (L.length - 1) * 880, k = Math.min(maxW / w, maxH / h, 0.0024);
    if (!best || k > best.k * 1.02) best = { k, L, h, top };
  }
  const { k, L, h, top } = best, w = Math.max(...L.map((l) => l.w)) * k, out = [];
  L.forEach((l, i) => l.at.forEach(([c, x]) => { if (c !== ' ') out.push({ c, x: (x - l.w / 2) * k, y: (h / 2 - top - i * 880) * k }); }));
  return { k, items: out, w, h: h * k };
}

const NEED = { paper: { r: 0.84, text: 0.95, air: 0 }, lush: { r: 0.68, text: 0.97, air: 0 } };
/** Радиус вида при масштабе 1. */
export const RADIUS = { blossom: 1.2, rose: 1.12, dahlia: 1.05, poppy: 1.45, daisy: 1.4, cosmos: 1.4, corn: 0.95, mini: 1.2 };
const SETS = {
  paper: [['blossom', 1.24, -1, 1], ['blossom', 1.18, 1, -1], ['rose', 1.0, 1, -1], ['rose', 0.94, -1, 1], ['blossom', 0.86, 1, -1], ['dahlia', 0.8, -1, 1], ['dahlia', 0.72, 1, -1], ['blossom', 0.66, -1, 1], ['blossom', 0.52, 1, -1], ['blossom', 0.48, -1, 1]],
  lush: [['poppy', 1.2, 1, 1], ['daisy', 1.1, -1, -1], ['corn', 1.1, -1, 1], ['dahlia', 1.05, 1, -1], ['cosmos', 0.98, -1, 1], ['poppy', 0.84, -1, -1], ['corn', 1.0, 1, -1], ['corn', 0.78, 1, 1], ['daisy', 0.6, 1, -1], ['cosmos', 0.66, 1, 0], ['corn', 0.7, -1, 0], ['poppy', 0.6, 0, 1], ['daisy', 0.55, 0, 1], ['cosmos', 0.56, 0, -1], ['corn', 0.62, 0, -1]],
};
/** Всё, кроме букв: { kind, x, y, z, s, rot, tx, ty, flip }. */
export function compose(style, seed, format, box) {
  const [W, H] = FORMATS[format], R = random(seed * 3 + { tall: 0, square: 1, wide: 2 }[format]), N = NEED[style], paper = style === 'paper', out = [], blooms = [];
  const fx = seed % 2 ? -1 : 1, fy = seed % 4 > 1 ? -1 : 1; // разные раскладки начинаются с разных углов
  const bw = box.w / 2 + 0.12, bh = box.h / 2 + 0.05, toText = (x, y) => Math.hypot(Math.max(0, Math.abs(x) - bw), Math.max(0, Math.abs(y) - bh)) - (Math.abs(x) < bw && Math.abs(y) < bh ? Math.min(bw - Math.abs(x), bh - Math.abs(y)) : 0);
  const room = Math.min(1.12, Math.max(0.72, (H - box.h) / 6.6)); // цветы крупнее, когда вокруг имени просторно
  const inset = paper ? 0.98 : 1.0;
  const place = (kind, size, ax, ay, strict) => {
    let top = null; for (const shrink of [1, 0.86, 0.74]) {
      const s = size * room * shrink, r = RADIUS[kind] * s;
      for (let i = 0; i < 260; i++) {
        const x = R(-1, 1) * (W / 2 - r * inset), y = R(-1, 1) * (H / 2 - r * inset), d = toText(x, y) - r * N.text; if (d < 0) continue;
        let near = 9, bad = false; for (const b of blooms) { const g = Math.hypot(x - b.x, y - b.y) - (r + b.r) * N.r; if (g < 0) { bad = true; break; } near = Math.min(near, g); if (b.kind === kind && g < 0.9) bad ||= !paper || kind !== 'blossom'; } if (bad) continue;
        const pull = Math.hypot(x / W - ax * fx * 0.3, y / H - ay * fy * 0.36), score = -pull * (paper ? 4.4 : 3) - Math.max(0, d - 0.25) * 0.4 - (near > 8 || paper && blooms.length < 2 ? 0 : Math.min(2, near) * (paper ? 1.7 : 1.5)) - (1 - shrink);
        if (!top || score > top.score) top = { score, x, y, s, r };
      }
      if (top) break;
    }
    if (!top && strict) return null; if (!top) return null;
    const b = { kind, x: top.x, y: top.y, r: top.r }; blooms.push(b);
    const tilt = paper ? 0.1 : 0.3; out.push({ kind, x: b.x, y: b.y, z: (paper ? 0.12 : -0.1) + top.s * (paper ? 0.24 : 0.42) + R(0, 0.06), s: top.s, rot: R(0, TAU), tx: -b.y / H * tilt * 2 + R(-0.08, 0.08), ty: b.x / W * tilt * 2 + R(-0.08, 0.08), flip: R() > 0.5 });
    return b;
  };
  for (const [k, s, ax, ay] of SETS[style]) place(k, s, ax, ay);
  /** Лучи от цветка наружу: листья, веточки. Выбираем направление, где свободнее. */
  const rays = [], free = (x, y, own) => { let m = Math.min(1.6, toText(x, y) - 0.12, W / 2 - Math.abs(x) + 0.1, H / 2 - Math.abs(y) + 0.1); for (const b of blooms) if (b !== own) m = Math.min(m, Math.hypot(x - b.x, y - b.y) - b.r * 0.9); for (const q of rays) m = Math.min(m, Math.hypot(x - q[0], y - q[1]) - 0.16); return m; };
  const ray = (b, kind, len, s, z, from = 0.55, need = 0.05) => {
    let top = null; for (let i = 0; i < 40; i++) { const a = (i + R()) / 40 * TAU, X = (t) => b.x + Math.cos(a) * t, Y = (t) => b.y + Math.sin(a) * t, tip = b.r * from + len, f = Math.min(free(X(tip), Y(tip), b), free(X((b.r + tip) / 2 + 0.1), Y((b.r + tip) / 2 + 0.1), b) + 0.25), v = Math.min(f, 0.7) + R(0, 0.12); if (f > need && (!top || v > top.v)) top = { v, a, x: X(b.r * from), y: Y(b.r * from), tip: [X(tip), Y(tip)] }; }
    if (!top) return false; rays.push(top.tip); out.push({ kind, x: top.x, y: top.y, z, s, rot: top.a - Math.PI / 2, tx: 0, ty: 0, flip: R() > 0.5 }); return true;
  };
  const byR = [...blooms].sort((a, b) => b.r - a.r);
  if (paper) {
    for (const b of byR) if (b.r > 0.75) ray(b, 'sprig', 2.0 * 0.74, 0.74, 0.02, 0.5, 0.12);
    for (let k = 0; k < 4; k++) for (const b of byR) { const s = Math.min(1, 0.62 + b.r * 0.3) * R(0.85, 1.08); if (k < 2 || b.r > 0.75) ray(b, 'leaf' + Math.floor(R(0, 5)), 1.5 * s, s, -0.1 + R(0, 0.12), 0.45, 0); }
    // бабочка садится на самое свободное место
    let top = null; for (let i = 0; i < 160; i++) { const x = R(-1, 1) * (W / 2 - 0.7), y = R(-1, 1) * (H / 2 - 0.7), f = Math.min(1.3, free(x, y)); if (!top || f > top.f) top = { f, x, y }; } if (top.f > 0.42) out.push({ kind: 'butterfly', x: top.x, y: top.y, z: 0.12, s: Math.min(1, top.f * 0.85 + 0.2), rot: R(-0.7, 0.7), tx: 0, ty: 0, flip: false });
  } else {
    for (const b of byR) if (b.r > 0.8) ray(b, 'blade', 2.3 * 0.9, 0.9, 0.12, 0.5, -0.05);
    for (const b of byR) { ray(b, 'spike', 1.7 * 0.8, 0.8, -0.45, 0.4, -0.05); if (b.r > 1) ray(b, 'spike', 1.7 * 0.8, 0.8, -0.5, 0.4, -0.05); };
    byR.slice(0, 5).forEach((b) => ray(b, 'bud', 1.6 * 0.62, 0.62, 0.05, 0.6, 0));
    for (const b of byR) ray(b, 'blade', 2.3 * 0.62, 0.62, -0.2, 0.5, -0.1);
    // задний ряд: цветы в тени закрывают просветы между передними
    const back = []; for (let k = 0; k < 14; k++) { let top = null; for (let i = 0; i < 200; i++) { const x = R(-1, 1) * (W / 2 - 0.75), y = R(-1, 1) * (H / 2 - 0.75), t = toText(x, y); if (t < 0.62) continue; let m = 2; for (const b of blooms) m = Math.min(m, Math.hypot(x - b.x, y - b.y) - b.r * 0.62); for (const b of back) m = Math.min(m, Math.hypot(x - b.x, y - b.y) - 0.8); if (!top || m > top.m) top = { m, x, y }; } if (!top || top.m < 0.06) break; back.push(top); out.push({ kind: ['cosmos', 'corn', 'poppy', 'daisy', 'dahlia'][Math.floor(R(0, 5))], x: top.x, y: top.y, z: -0.95, s: 0.62, rot: R(0, TAU), tx: 0, ty: 0, flip: false, back: true }); }
    const d = blooms.find((b) => b.kind === 'daisy') || blooms[0]; if (d) { const a = R(0, TAU); out.push({ kind: 'ladybird', x: d.x + Math.cos(a) * d.r * 0.62, y: d.y + Math.sin(a) * d.r * 0.62, z: 0.92, s: 0.17, rot: R(0, TAU), tx: 0, ty: 0, flip: false }); }
  }
  for (const o of out) o.at = Math.hypot(o.x / W, o.y / H); // чем дальше от имени, тем позже вырастает
  return out;
}
