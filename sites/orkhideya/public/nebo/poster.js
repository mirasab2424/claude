// Постер: круглая карта неба, венок, имя и дата. Чистый 2D-холст, поэтому работает без WebGL и печатается в любом размере.
import { sky, vec, unpack, tint, CITIES } from './sky.js?v=1';
const { sin, cos, tan, atan2, asin, sqrt, hypot, PI, min, max, round } = Math, D = PI / 180, mix = (a, b, t) => a + (b - a) * t;
/** bg — бумага, dome — небо от края к зениту, ink — подписи, gold — имя и кольцо, way — цвет Млечного Пути. dark: звёзды тёмные на светлом. */
export const LOOK = {
  night: { bg: '#101a38', dome: ['#0a1230', '#1b2a5c'], ink: '#e8ecf8', gold: '#e6c68a', way: [150, 170, 230], line: '#b9c6ee' },
  wine: { bg: '#3a0d2a', dome: ['#24061b', '#571a42'], ink: '#f8e8ee', gold: '#eec39a', way: [230, 150, 190], line: '#eab6cc' },
  emerald: { bg: '#0f332a', dome: ['#081f1a', '#1b4c3e'], ink: '#eaf3ea', gold: '#e0bd6b', way: [150, 215, 185], line: '#b4d8c4' },
  ink: { bg: '#fbf8f2', dome: ['#0b1026', '#1f2c58'], ink: '#23264a', gold: '#23264a', way: [150, 170, 230], line: '#b9c6ee', light: true },
  cream: { bg: '#f7eee1', dome: ['#f3e6d3', '#fdf7ec'], ink: '#4a0d3a', gold: '#7c1c4e', way: [205, 150, 120], line: '#b98a6a', light: true, dark: true },
};
const KZ = { UMa: 'Жетіқарақшы', Ari: 'Тоқты', Tau: 'Торпақ', Gem: 'Егіздер', Cnc: 'Шаян', Leo: 'Арыстан', Vir: 'Бикеш', Lib: 'Таразы', Sco: 'Сарышаян', Sgr: 'Мерген', Cap: 'Тауешкі', Aqr: 'Суқұйғыш', Psc: 'Балықтар', Cyg: 'Аққу', Ori: 'Орион', And: 'Андромеда', Per: 'Персей', Cas: 'Кассиопея', Peg: 'Пегас', Lyr: 'Лира', Cep: 'Цефей', Her: 'Геркулес' };
export const PLANET = { ru: { mercury: 'Меркурий', venus: 'Венера', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн' }, kz: { mercury: 'Меркурий', venus: 'Шолпан', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн' } };
const SIDE = { ru: ['С', 'В', 'Ю', 'З'], kz: ['С', 'Ш', 'О', 'Б'] }, HUE = { mercury: '#e8d8c0', venus: '#fff3cf', mars: '#ff9d6e', jupiter: '#ffe0ac', saturn: '#f0d28c' };
let data = null, stars = null, way = null; const wreaths = new Map(), pic = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
export async function load() { if (data) return; const [j, m] = await Promise.all([fetch('stars.json?v=1').then((r) => r.json()), pic('milky.webp?v=1').catch(() => null)]); stars = unpack(j); if (m) { const c = document.createElement('canvas'); c.width = m.naturalWidth; c.height = m.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); way = { w: c.width, h: c.height, d: d.data, img: m }; } data = j; }
export const catalog = () => ({ stars, figures: data.figures, way });
export const figure = (f, lang) => (lang === 'kz' ? KZ[f[0]] || '' : f[1]);
export async function wreath(id) { if (id === 'none') return null; if (!wreaths.has(id)) wreaths.set(id, pic(`img/w-${id}.webp?v=1`).catch(() => null)); return wreaths.get(id); }
export const skyOf = (st) => sky((st.local - st.offset) * 6e4, CITIES[st.city][2], CITIES[st.city][3]);
/** Проекция: зенит в центре, север вверху, восток слева — как если лечь на спину. */
const flat = (v) => { const k = 1 / (1 + v[2]); return [-v[0] * k, -v[1] * k]; };
let glowKey = '', glowImg = null;
/** Млечный Путь на круге: каждая точка круга обратно на небо. */
function milky(S, m, rgb, key, a) {
  const id = [S, key, rgb].join(); if (glowKey === id) return glowImg; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), o = g.createImageData(S, S), { w, h, d } = way;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const px = -((x + 0.5) / S * 2 - 1), py = -((y + 0.5) / S * 2 - 1), r2 = px * px + py * py; if (r2 > 1.02) continue; const z = (1 - r2) / (1 + r2), k = 1 + z, e = px * k, n = py * k, X = m[0][0] * e + m[1][0] * n + m[2][0] * z, Y = m[0][1] * e + m[1][1] * n + m[2][1] * z, Z = m[0][2] * e + m[1][2] * n + m[2][2] * z;
    const u = ((atan2(Y, X) / (2 * PI) + 1) % 1) * w, v = (0.5 - asin(max(-1, min(1, Z))) / PI) * h, x0 = Math.floor(u) % w, x1 = (x0 + 1) % w, y0 = min(h - 1, Math.floor(v)), y1 = min(h - 1, y0 + 1), fu = u - Math.floor(u), fv = v - Math.floor(v), q = (i, j) => d[(j * w + i) * 4], b = mix(mix(q(x0, y0), q(x1, y0), fu), mix(q(x0, y1), q(x1, y1), fu), fv) / 255, i = (y * S + x) * 4;
    o.data[i] = rgb[0]; o.data[i + 1] = rgb[1]; o.data[i + 2] = rgb[2]; o.data[i + 3] = 255 * min(1, b * a); }
  g.putImageData(o, 0, 0); glowKey = id; glowImg = c; return c;
}
export function drawMoon(g, x, y, r, moon, light = '#fff6df', shade = '#ffffff22') { const k = moon.lit * 2 - 1, s = moon.waxing ? 1 : -1; g.save(); g.translate(x, y); g.fillStyle = shade; g.beginPath(); g.arc(0, 0, r, 0, 2 * PI); g.fill(); g.fillStyle = light; g.scale(s, 1); g.beginPath(); g.arc(0, 0, r, -PI / 2, PI / 2); g.ellipse(0, 0, Math.abs(k) * r, r, 0, PI / 2, -PI / 2, k < 0); g.fill(); g.restore(); }
/** Карта в круге с центром x, y и радиусом R. */
function dome(g, x, y, R, st, S, lang) {
  const L = LOOK[st.style], u = R / 500, ink = L.dark ? '74,13,58' : null; g.save(); g.beginPath(); g.arc(x, y, R, 0, 2 * PI); g.clip(); const f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, L.dome[1]); f.addColorStop(0.62, mixHex(L.dome[1], L.dome[0], 0.55)); f.addColorStop(1, L.dome[0]); g.fillStyle = f; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  if (st.milky && way) { g.imageSmoothingQuality = 'high'; g.drawImage(milky(min(900, max(300, round(R))), S.m, L.way, `${st.local},${st.offset},${st.city}`, L.dark ? 0.75 : 0.62), x - R, y - R, 2 * R, 2 * R); }
  const at = (v) => { const p = flat(v); return [x + p[0] * R, y + p[1] * R]; };
  if (st.lines) { g.strokeStyle = L.line; g.globalAlpha = L.dark ? 0.75 : 0.5; g.lineWidth = 1.15 * u; g.lineJoin = 'round'; g.beginPath(); for (const [, , , , , ls] of data.figures) for (const l of ls) { let pen = false; for (let i = 0; i < l.length; i += 2) { const v = S.local(vec(l[i], l[i + 1])); if (v[2] < -0.35) { pen = false; continue; } const p = at(v); if (pen) g.lineTo(...p); else g.moveTo(...p); pen = true; } } g.stroke(); g.globalAlpha = 1; }
  for (let i = stars.length - 5; i >= 0; i -= 5) { const v = S.local([stars[i], stars[i + 1], stars[i + 2]]); if (v[2] < 0) continue; const mag = stars[i + 3], p = at(v), r = u * max(0.8, 5.2 * 10 ** (-0.125 * (mag + 1.4))), c = ink || tint(stars[i + 4]).join(); if (mag < 1.6 && !L.dark) { const q = g.createRadialGradient(...p, 0, ...p, r * 4.2); q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(p[0] - r * 4.2, p[1] - r * 4.2, r * 8.4, r * 8.4); } g.fillStyle = `rgba(${c},${min(1, max(0.4, 1.3 - mag * 0.15))})`; g.beginPath(); g.arc(...p, r, 0, 2 * PI); g.fill(); }
  const busy = [], free = (X, Y, w, h) => { if (hypot(X - x, Y - y) + w / 2 > R * 0.97) return false; if (busy.some((b) => Math.abs(b[0] - X) < (b[2] + w) / 2 && Math.abs(b[1] - Y) < (b[3] + h) / 2)) return false; busy.push([X, Y, w, h]); return true; };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (S.moon.alt > 0) { const p = at(S.moon.v), r = 15 * u; if (!L.dark) { const q = g.createRadialGradient(...p, r * 0.8, ...p, r * 4); q.addColorStop(0, 'rgba(255,240,205,.42)'); q.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = q; g.fillRect(p[0] - r * 4, p[1] - r * 4, r * 8, r * 8); } drawMoon(g, ...p, r, S.moon, L.dark ? '#4a0d3a' : '#fff6df', L.dark ? '#4a0d3a2e' : '#8f9bc455'); busy.push([...p, r * 2.4, r * 2.4]); }
  for (const q of S.planets) if (q.alt > 1) { const p = at(q.v); g.fillStyle = L.dark ? '#b3541e' : HUE[q.id]; g.beginPath(); g.arc(...p, (q.id === 'mercury' ? 3.4 : 5) * u, 0, 2 * PI); g.fill(); g.font = `500 ${14.5 * u}px Golos`; const t = PLANET[lang][q.id], w = g.measureText(t).width, Y = p[1] + 16 * u; if (free(p[0], Y, w + 8 * u, 16 * u)) g.fillText(t, p[0], Y); }
  if (st.names) { g.font = `400 ${14.5 * u}px Golos`; g.fillStyle = L.dark ? '#7a4a5e' : L.line; g.globalAlpha = 0.86; for (const q of [...data.figures].sort((a, b) => a[4] - b[4])) { const v = S.local(vec(q[2], q[3])), t = figure(q, lang); if (v[2] < 0.1 || !t || q[4] > 2) continue; const p = at(v), w = g.measureText(t).width; if (free(...p, w + 10 * u, 17 * u)) g.fillText(t, ...p); } g.globalAlpha = 1; }
  g.restore(); g.strokeStyle = L.gold; g.lineWidth = 2.4 * u; g.beginPath(); g.arc(x, y, R, 0, 2 * PI); g.stroke(); g.lineWidth = 0.9 * u; g.beginPath(); g.arc(x, y, R + 9 * u, 0, 2 * PI); g.stroke();
}
const mixHex = (a, b, t) => '#' + [1, 3, 5].map((i) => round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
const wrapText = (g, text, w) => { const out = []; for (const part of text.split('\n')) { let l = ''; for (const x of part.trim().split(/\s+/)) { if (l && g.measureText(`${l} ${x}`).width > w) { out.push(l); l = x; } else l = l ? `${l} ${x}` : x; } if (l) out.push(l); } return out; };
/** Имя: кегль уменьшается, пока не войдёт в ширину. */
const fitFont = (g, text, size, w, font) => { do { g.font = `400 ${size}px ${font}`; size *= 0.94; } while (g.measureText(text).width > w && size > 8); };
/** Весь постер. words = { name, text, date, place }, logo — картинка. part: 'map' — только карта с венком. */
export function poster(g, W, H, st, S, words, { flowers = null, logo = null, lang = 'ru', part = '' } = {}) {
  const L = LOOK[st.style], map = part === 'map'; g.save(); g.fillStyle = L.bg; g.fillRect(0, 0, W, H); const s = min(W, H / (map ? 1 : 1.47)), R = s * (flowers ? 0.365 : 0.405), cx = W / 2, cy = map ? H / 2 : s * 0.485 + (H - s * 1.47) * 0.4 + s * 0.02;
  if (!map) { g.strokeStyle = L.gold; g.globalAlpha = 0.55; g.lineWidth = s * 0.0016; const q = s * 0.035; g.strokeRect(q, q, W - 2 * q, H - 2 * q); g.globalAlpha = 1; }
  dome(g, cx, cy, R, st, S, lang); const k = R + s * (flowers ? 0.0 : 0.032); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = flowers ? L.dark ? '#7a4a5e' : '#ffffffb8' : L.ink; g.font = `500 ${s * 0.021}px Golos`; const e = flowers ? R - s * 0.02 : k; SIDE[lang].forEach((t, i) => { const a = -PI / 2 - i * PI / 2; g.fillText(t, cx + cos(a) * e, cy + sin(a) * e); });
  if (flowers) { const f = R * 2.72; g.imageSmoothingQuality = 'high'; g.drawImage(flowers, cx - f / 2, cy - f / 2, f, f); } if (map) { g.restore(); return; }
  const top = cy + R + s * (flowers ? 0.13 : 0.1), low = H - s * 0.075, w = W * 0.8; g.textBaseline = 'alphabetic'; g.font = `400 ${s * 0.031}px Golos`; const text = wrapText(g, words.text, w * 0.86).slice(0, 4), lh = s * (logo ? 0.07 : 0), need = s * (0.085 + 0.03 + text.length * 0.044 + 0.03 + 0.075) + lh; let y = top + max(0, (low - top - need) * 0.4) + s * 0.06;
  g.fillStyle = L.gold; fitFont(g, words.name, s * 0.082, w, 'Yeseva'); g.fillText(words.name, cx, y); y += s * 0.062; g.fillStyle = L.ink; g.font = `400 ${s * 0.031}px Golos`; for (const l of text) { g.fillText(l, cx, y); y += s * 0.044; }
  y += s * 0.022; g.strokeStyle = L.gold; g.lineWidth = s * 0.0016; g.beginPath(); g.moveTo(cx - s * 0.06, y - s * 0.022); g.lineTo(cx + s * 0.06, y - s * 0.022); g.stroke(); y += s * 0.02; g.font = `600 ${s * 0.026}px Golos`; g.fillText(words.date, cx, y); y += s * 0.036; g.font = `400 ${s * 0.0235}px Golos`; g.globalAlpha = 0.85; g.fillText(words.place, cx, y); g.globalAlpha = 1;
  if (logo) { const h = s * 0.062, lw = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, cx - lw / 2, H - s * 0.06 - h, lw, h); } g.restore();
}
