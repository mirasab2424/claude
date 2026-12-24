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
export function letters(font, text, [W, H], area) {
  const words = text.split(' '), maxW = area ? area.w : W * (W > H ? 0.62 : 0.84), maxH = area ? area.h : H * 0.3; let best = null;
  for (let m = 0; m < 1 << (words.length - 1); m++) {
    const lines = [[words[0]]]; for (let i = 1; i < words.length; i++) if (m >> (i - 1) & 1) lines.push([words[i]]); else lines.at(-1).push(words[i]);
    if (lines.length > 3) continue;
    const L = lines.map((l) => lineOf(font, l.join(' '))), w = Math.max(...L.map((l) => l.w)), ends = (l) => l.at.filter(([c]) => c !== ' ').map(([c]) => reach(font, c)), top = Math.max(...ends(L[0]).map((e) => e[1])), low = Math.min(...ends(L.at(-1)).map((e) => e[0])), h = top - low + (L.length - 1) * 880, k = Math.min(maxW / w, maxH / h, 0.0024);
    if (!best || k > best.k * 1.02) best = { k, L, h, top };
  }
  const { k, L, h, top } = best, w = Math.max(...L.map((l) => l.w)) * k, out = [];
  L.forEach((l, i) => l.at.forEach(([c, x]) => { if (c !== ' ') out.push({ c, x: (x - l.w / 2) * k, y: (h / 2 - top - i * 880) * k }); }));
  return { k, items: out, w, h: h * k, x: area?.x || 0, y: area?.y || 0 };
}

const NEED = { paper: { r: 0.84, text: 0.95, air: 0 }, lush: { r: 0.68, text: 0.97, air: 0 } };
/** Радиус вида при масштабе 1. */
export const RADIUS = { blossom: 1.2, blossom5: 1.2, rose: 1.12, dahlia: 1.05, poppy: 1.45, daisy: 1.4, cosmos: 1.4, corn: 0.95, orchid: 1.2, lily: 1.25, sunflower: 1.36, hydrangea: 1.0, garden: 1.12, ranunculus: 0.92, iris: 1.3, plumeria: 1.25 };
const SETS = {
  paper: [['blossom', 1.24, -1, 1], ['blossom', 1.18, 1, -1], ['rose', 1.0, 1, -1], ['rose', 0.94, -1, 1], ['blossom', 0.86, 1, -1], ['dahlia', 0.8, -1, 1], ['dahlia', 0.72, 1, -1], ['blossom', 0.66, -1, 1], ['blossom', 0.52, 1, -1], ['blossom', 0.48, -1, 1]],
  lush: [['poppy', 1.2, 1, 1], ['daisy', 1.1, -1, -1], ['corn', 1.1, -1, 1], ['dahlia', 1.05, 1, -1], ['cosmos', 0.98, -1, 1], ['poppy', 0.84, -1, -1], ['corn', 1.0, 1, -1], ['corn', 0.78, 1, 1], ['daisy', 0.6, 1, -1], ['cosmos', 0.66, 1, 0], ['corn', 0.7, -1, 0], ['poppy', 0.6, 0, 1], ['daisy', 0.55, 0, 1], ['cosmos', 0.56, 0, -1], ['corn', 0.62, 0, -1]],
};
/* ---------- формы ---------- */
/** Кривая, вдоль которой стоят цветы, ширина полосы, где крупные, и место для имени. */
export function shapeOf(form, [W, H]) {
  const line = (f, n = 90) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), wide = W > H * 1.2, tall = H > W * 1.2, m = 0.95;
  if (form === 'ring') { const rx = Math.min(W / 2 - m, (H / 2 - m) * 1.28), ry = Math.min(H / 2 - m, rx * 1.12); return { pts: line((t) => [Math.cos(t * TAU + 0.6) * rx, Math.sin(t * TAU + 0.6) * ry]), w: 0.2, size: 0.72, heads: [0.02, 0.5], loop: true, bare: true, area: { w: (rx - 0.66) * 1.92, h: ry * 0.8 } }; }
  if (form === 'heart') { const rx = Math.min(W / 2 - 0.62, (H / 2 - 0.7) * 1.1), ry = Math.min(H / 2 - 0.7, rx * 1.12); return { keep: [[0, ry * 0.86, 0.85]], bare: true, pts: line((t) => { const a = t * TAU, x = Math.sin(a) ** 3, y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 14.6; return [x * rx, (y + 0.13) * ry]; }), w: 0.05, size: 0.56, heads: [0.17, 0.83], loop: true, area: { w: (rx - 0.7) * 1.66, h: ry * 0.5, y: ry * 0.16 } }; }
  if (form === 'arch') { const rx = W / 2 - 1, top = H / 2 - 1, y0 = H * (tall ? 0.1 : -0.2), low = tall ? -H * 0.14 : -H / 2 + 1; return { pts: line((t) => { const a = Math.PI * (t * 1.36 - 0.18); return a < 0 ? [rx, y0 + a / 0.565 * (y0 - low)] : a > Math.PI ? [-rx, y0 - (a - Math.PI) / 0.565 * (y0 - low)] : [Math.cos(a) * rx, y0 + Math.sin(a) * (top - y0)]; }), w: 0.24, size: 0.92, heads: [0.5, 0.36, 0.64], fade: 0.5, mid: 0.5, area: tall ? { w: W * 0.84, h: H * 0.2, y: -H * 0.33 } : { w: (rx - 0.85) * 1.86, h: H * 0.26, y: -H * 0.17 } }; }
  if (form === 'garden') { const rx = W / 2 - 0.9; return { pts: line((t) => [(t * 2 - 1) * rx, -H / 2 + 1.05 + Math.cos((t - 0.5) * Math.PI) * H * (tall ? 0.13 : 0.1)]), w: H * (tall ? 0.115 : 0.07), size: 1.02, heads: [0.3, 0.74], up: true, area: { w: W * 0.8, h: H * 0.26, y: H * (tall ? 0.2 : 0.24) } }; }
  if (form === 'corner') { const x = -W / 2 + 1.15, y = H / 2 - 1.15, L = W - 2.4, D = H - 2.3; return { pts: line((t) => (t < 0.5 ? [x + (1 - t * 2) ** 1.05 * L, y] : [x, y - (t * 2 - 1) * D])), w: 0.32, size: 1.08, heads: [0.5, 0.33, 0.68], fade: 0.55, mid: 0.5, area: { w: W - 3.1, h: H * 0.3, x: 0.95, y: -H * 0.12 } }; }
  if (form === 'moon') { const R = Math.min(W / 2 - 1, H / 2 - 1), open = tall ? Math.PI / 2 : 0, cx = tall ? 0 : wide ? -W / 2 + 1 + R : -0.2, cy = tall ? -H / 2 + 1 + R : 0; return { pts: line((t) => { const a = open + Math.PI * (0.32 + t * 1.36); return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; }), w: 0.3, size: 1.06, heads: [0.5, 0.34, 0.67], fade: 0.58, mid: 0.5, area: tall ? { w: W * 0.8, h: H * 0.26, y: H * 0.1 } : { w: wide ? W - 3.4 : W - 3, h: H * 0.3, x: wide ? 1 : 0.95 } }; }
  if (form === 'bouquet') { const r = tall ? W / 2 - 1.35 : H * 0.27, y = H * (tall ? 0.15 : 0.17), sx = tall ? 1 : 1.5; return { pts: line((t) => { const a = t * 40, q = Math.sqrt(t) * r; return [Math.cos(a) * q * sx, y + Math.sin(a) * q]; }, 160), w: 0.1, size: 1.12, heads: [0], fade: 0.42, mid: 0, area: { w: W * 0.8, h: H * 0.2, y: -H * (tall ? 0.34 : 0.37) } }; }
  const x = W / 2 - 0.85, y = H / 2 - 0.85, P = 4 * (x + y); return { pts: line((t) => { let d = ((t + 0.125) % 1) * P; if (d < 2 * x) return [-x + d, y]; d -= 2 * x; if (d < 2 * y) return [x, y - d]; d -= 2 * y; if (d < 2 * x) return [x - d, -y]; return [-x, -y + d - 2 * x]; }), w: 0.14, size: 0.68, heads: [0.11, 0.61], loop: true, area: { w: W - 3.2, h: H * 0.34 } };
}
/** Место имени в шаблоне. */
export const areaOf = (form, format) => { const { area } = form === 'auto' ? {} : shapeOf(form, FORMATS[format]); return area; };

/** Всё, кроме букв: { kind, x, y, z, s, rot, flip }. mix — какие цветы брать, form — форма. */
export function compose(style, seed, format, box, form = 'auto', mix = null) {
  const [W, H] = FORMATS[format], R = random(seed * 3 + { tall: 0, square: 1, wide: 2 }[format]), N = NEED[style], paper = style === 'paper', out = [], blooms = [];
  const fx = seed % 2 ? -1 : 1, fy = seed % 4 > 1 ? -1 : 1; // разные раскладки начинаются с разных углов
  const bw = box.w / 2 + 0.12, bh = box.h / 2 + 0.05, toText = (X, Y) => { const x = X - (box.x || 0), y = Y - (box.y || 0); return Math.hypot(Math.max(0, Math.abs(x) - bw), Math.max(0, Math.abs(y) - bh)) - (Math.abs(x) < bw && Math.abs(y) < bh ? Math.min(bw - Math.abs(x), bh - Math.abs(y)) : 0); };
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
    const b = { kind, x: top.x, y: top.y, r: top.r }; blooms.push(b); out.push({ kind, x: b.x, y: b.y, z: (paper ? 0.12 : -0.1) + top.s * (paper ? 0.24 : 0.42) + R(0, 0.06), s: top.s, rot: R(0, TAU), flip: R() > 0.5 });
    return b;
  };
  if (form === 'auto') for (const [k, s, ax, ay] of SETS[style]) place(k, s, ax, ay);
  else {
    // вдоль кривой: сначала крупные на своих местах, потом заполняем полосу, пока есть где встать
    const S = shapeOf(form, [W, H]), P = S.pts, n = P.length - 1; let turn = 0;
    const put = (kind, s, x, y) => { const r = RADIUS[kind] * s; blooms.push({ kind, x, y, r }); out.push({ kind, x, y, z: (paper ? 0.12 : -0.1) + s * (paper ? 0.26 : 0.42) + R(0, 0.06), s, rot: ['orchid', 'lily', 'iris'].includes(kind) ? R(-0.35, 0.35) : R(0, TAU), flip: R() > 0.5 }); };
    const spot = (kind, s, tries, at) => {
      const r = RADIUS[kind] * s; let top = null; for (let i = 0; i < tries; i++) {
        const t = at === undefined ? R() : Math.min(1, Math.max(0, at + R(-0.05, 0.05))), j = Math.min(n - 1, Math.floor(t * n)), [ax, ay] = P[j], [bx, by] = P[j + 1], l = Math.hypot(bx - ax, by - ay) || 1, o = R(-1, 1) * S.w, x = ax + (bx - ax) * (t * n - j) - (by - ay) / l * o, y = ay + (by - ay) * (t * n - j) + (bx - ax) / l * o;
        if (S.keep?.some((q) => Math.hypot(x - q[0], y - q[1]) < q[2] * 0.55 + r * 0.5) || Math.abs(x) > W / 2 - r * 0.92 || Math.abs(y) > H / 2 - r * 0.92 || toText(x, y) < r * 0.96) continue;
        let near = 9, bad = false; for (const b of blooms) { const g = Math.hypot(x - b.x, y - b.y) - (r + b.r) * (paper ? 0.8 : 0.72); if (g < 0) { bad = true; break; } near = Math.min(near, g + (b.kind === kind ? 0.25 : 0)); } if (bad) continue;
        const want = S.fade ? 1 - S.fade * Math.min(1, Math.abs(t - S.mid) / Math.max(S.mid, 1 - S.mid)) : 1, score = -near - Math.abs(o) * 0.35 - Math.abs(want - s / S.size) * 1.3; if (!top || score > top.score) top = { score, x, y };
      }
      if (top) put(kind, s, top.x, top.y); return !!top;
    };
    S.heads.forEach((t, i) => { const k = mix[i % mix.length], s = S.size * (i ? 0.92 : 1.06) * 1.15 / RADIUS[k]; spot(k, s, 160, t) || spot(k, s * 0.8, 160, t); });
    for (const q of [0.8, 0.68, 0.56, 0.45, 0.36]) for (let miss = 0; miss < 2 && blooms.length < (paper ? 24 : 26);) { const k = mix[(S.heads.length + turn++) % mix.length]; if (!spot(k, S.size * q * R(0.94, 1.06) * 1.15 / RADIUS[k], 130)) miss++; }
  }
  /** Лучи от цветка наружу: листья, веточки. Выбираем направление, где свободнее. */
  const S0 = form === 'auto' ? null : shapeOf(form, [W, H]), rays = [], free = (x, y, own) => { let m = Math.min(1.6, toText(x, y) - 0.12, W / 2 - Math.abs(x) + 0.1, H / 2 - Math.abs(y) + 0.1); if (S0?.keep) for (const q of S0.keep) m = Math.min(m, Math.hypot(x - q[0], y - q[1]) - q[2]); for (const b of blooms) if (b !== own) m = Math.min(m, Math.hypot(x - b.x, y - b.y) - b.r * 0.9); for (const q of rays) m = Math.min(m, Math.hypot(x - q[0], y - q[1]) - 0.16); return m; };
  const ray = (b, kind, len, s, z, from = 0.55, need = 0.05) => {
    let top = null; for (let i = 0; i < 40; i++) { const a = (i + R()) / 40 * TAU, X = (t) => b.x + Math.cos(a) * t, Y = (t) => b.y + Math.sin(a) * t, tip = b.r * from + len, f = Math.min(free(X(tip), Y(tip), b), free(X((b.r + tip) / 2 + 0.1), Y((b.r + tip) / 2 + 0.1), b) + 0.25), v = Math.min(f, 0.7) + R(0, 0.12); if (f > need && (!top || v > top.v)) top = { v, a, x: X(b.r * from), y: Y(b.r * from), tip: [X(tip), Y(tip)] }; }
    if (!top) return false; rays.push(top.tip); out.push({ kind, x: top.x, y: top.y, z, s, rot: top.a - Math.PI / 2, flip: R() > 0.5 }); return true;
  };
  const byR = [...blooms].sort((a, b) => b.r - a.r);
  if (paper) {
    for (const b of byR) if (b.r > 0.75 && !S0?.keep) ray(b, 'sprig', 2.0 * 0.74, 0.74, 0.02, 0.5, 0.12);
    for (let k = 0; k < 4; k++) for (const b of byR) { const s = Math.min(1, 0.62 + b.r * 0.3) * R(0.85, 1.08) * (S0?.keep ? 0.72 : 1); if (k < 2 || b.r > 0.75) ray(b, 'leaf', 1.5 * s, s, -0.1 + R(0, 0.12), 0.45, 0); }
    // бабочка садится на самое свободное место
    let top = null; for (let i = 0; i < 160; i++) { const x = R(-1, 1) * (W / 2 - 0.7), y = R(-1, 1) * (H / 2 - 0.7), f = Math.min(1.3, free(x, y)); if (!top || f > top.f) top = { f, x, y }; } if (top.f > 0.42) out.push({ kind: 'butterfly', x: top.x, y: top.y, z: 0.12, s: Math.min(1, top.f * 0.85 + 0.2), rot: R(-0.7, 0.7), flip: false });
  } else {
    for (const b of byR) if (b.r > 0.8 && !S0?.keep) ray(b, 'blade', 2.3 * 0.9, 0.9, 0.12, 0.5, -0.05);
    if (!S0?.keep) for (const b of byR) if (!S0?.bare || b.r > 0.72) { ray(b, 'spike', 1.7 * 0.8, 0.8, -0.45, 0.4, -0.05); if (b.r > 1) ray(b, 'spike', 1.7 * 0.8, 0.8, -0.5, 0.4, -0.05); };
    byR.slice(0, 5).forEach((b) => ray(b, 'bud', 1.6 * 0.62, 0.62, 0.05, 0.6, 0));
    for (const b of byR) ray(b, 'blade', 2.3 * 0.62, 0.62, -0.2, 0.5, -0.1);
    // задний ряд: цветы в тени закрывают просветы между передними
    const back = []; for (let k = 0; k < (S0?.bare ? 0 : 14); k++) { let top = null; for (let i = 0; i < 200; i++) { const x = R(-1, 1) * (W / 2 - 0.75), y = R(-1, 1) * (H / 2 - 0.75), t = toText(x, y); if (t < 0.62) continue; if (form !== 'auto' && !blooms.some((b) => Math.hypot(x - b.x, y - b.y) < b.r + 0.35)) continue; let m = 2; for (const b of blooms) m = Math.min(m, Math.hypot(x - b.x, y - b.y) - b.r * 0.62); for (const b of back) m = Math.min(m, Math.hypot(x - b.x, y - b.y) - 0.8); if (!top || m > top.m) top = { m, x, y }; } if (!top || top.m < 0.06) break; back.push(top); out.push({ kind: mix ? mix[Math.floor(R(0, mix.length))] : ['cosmos', 'corn', 'poppy', 'daisy', 'dahlia'][Math.floor(R(0, 5))], x: top.x, y: top.y, z: -0.95, s: 0.62, rot: R(0, TAU), flip: false, back: true }); }
    const d = blooms.find((b) => b.kind === 'daisy') || blooms[0]; if (d) { const a = R(0, TAU); out.push({ kind: 'ladybird', x: d.x + Math.cos(a) * d.r * 0.62, y: d.y + Math.sin(a) * d.r * 0.62, z: 0.92, s: 0.17, rot: R(0, TAU), flip: false }); }
  }
  let blades = 0, n = 0; for (const o of out) { if (o.kind === 'blade' && blades++ % 2) o.kind = 'blade2'; if (o.kind === 'blossom' && o.s < 0.62) o.kind = 'blossom5'; o.n = o.kind === 'leaf' ? Math.floor(R(0, 5)) : n++; }
  for (const o of out) o.at = Math.hypot(o.x / W, o.y / H); // чем дальше от имени, тем позже вырастает
  return out;
}
