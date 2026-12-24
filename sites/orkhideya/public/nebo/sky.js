// Небо в любой день: где стоят звёзды, планеты, Луна и Солнце. Точность — лучше полуградуса, этого хватает для карты и постера.
const { sin, cos, tan, atan2, asin, acos, sqrt, PI, floor, abs } = Math, D = PI / 180, wrap = (x) => ((x % 360) + 360) % 360;
/** Место: подпись, широта, долгота, часовой пояс. Порядок держит старые ссылки: новое — только в конец. */
export const CITIES = [
  ['Тараз', 'Тараз', 42.9, 71.37, 'Asia/Almaty'], ['Алматы', 'Алматы', 43.24, 76.89, 'Asia/Almaty'], ['Астана', 'Астана', 51.17, 71.43, 'Asia/Almaty'], ['Шымкент', 'Шымкент', 42.32, 69.59, 'Asia/Almaty'],
  ['Караганда', 'Қарағанды', 49.8, 73.1, 'Asia/Almaty'], ['Актобе', 'Ақтөбе', 50.28, 57.21, 'Asia/Aqtobe'], ['Атырау', 'Атырау', 47.12, 51.88, 'Asia/Atyrau'], ['Актау', 'Ақтау', 43.65, 51.17, 'Asia/Aqtau'],
  ['Кызылорда', 'Қызылорда', 44.85, 65.51, 'Asia/Qyzylorda'], ['Уральск', 'Орал', 51.23, 51.37, 'Asia/Oral'], ['Костанай', 'Қостанай', 53.21, 63.63, 'Asia/Qostanay'], ['Павлодар', 'Павлодар', 52.29, 76.95, 'Asia/Almaty'],
  ['Усть-Каменогорск', 'Өскемен', 49.95, 82.61, 'Asia/Almaty'], ['Семей', 'Семей', 50.41, 80.25, 'Asia/Almaty'], ['Кокшетау', 'Көкшетау', 53.28, 69.4, 'Asia/Almaty'], ['Петропавловск', 'Петропавл', 54.87, 69.16, 'Asia/Almaty'],
  ['Талдыкорган', 'Талдықорған', 45.02, 78.37, 'Asia/Almaty'], ['Туркестан', 'Түркістан', 43.3, 68.27, 'Asia/Almaty'], ['Жезказган', 'Жезқазған', 47.8, 67.71, 'Asia/Almaty'], ['Бишкек', 'Бішкек', 42.87, 74.59, 'Asia/Bishkek'],
  ['Ташкент', 'Ташкент', 41.31, 69.28, 'Asia/Tashkent'], ['Москва', 'Мәскеу', 55.75, 37.62, 'Europe/Moscow'], ['Стамбул', 'Стамбұл', 41.01, 28.98, 'Europe/Istanbul'], ['Дубай', 'Дубай', 25.2, 55.27, 'Asia/Dubai'],
];
/** Сдвиг пояса в минутах для местного времени (минуты с 1970 года, как если бы часы показывали UTC). */
export function offsetOf(local, zone) {
  const at = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ms).map((x) => [x.type, +x.value])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms) / 6e4); };
  try { let o = at(local * 6e4); o = at((local - o) * 6e4); return o; } catch { return 300; }
}
/* планеты: элементы орбит JPL на 1800–2050 годы (Standish) */
const EL = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081], venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0], mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106], saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
};
export const PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
function helio(id, T) {
  const e = EL[id], [a, ec, i, L, w, N] = [0, 1, 2, 3, 4, 5].map((k) => e[k] + e[k + 6] * T), M = wrap(L - w) * D; let E = M; for (let k = 0; k < 8; k++) E -= (E - ec * sin(E) - M) / (1 - ec * cos(E));
  const x = a * (cos(E) - ec), y = a * sqrt(1 - ec * ec) * sin(E), o = (w - N) * D, n = N * D, c = i * D; return [(cos(o) * cos(n) - sin(o) * sin(n) * cos(c)) * x + (-sin(o) * cos(n) - cos(o) * sin(n) * cos(c)) * y, (cos(o) * sin(n) + sin(o) * cos(n) * cos(c)) * x + (-sin(o) * sin(n) + cos(o) * cos(n) * cos(c)) * y, sin(o) * sin(c) * x + cos(o) * sin(c) * y];
}
const EPS = 23.43928 * D, equ = ([x, y, z]) => { const r = sqrt(x * x + y * y + z * z); return [x / r, (y * cos(EPS) - z * sin(EPS)) / r, (y * sin(EPS) + z * cos(EPS)) / r]; };
/** Луна по главным членам ряда Меёса: долгота и широта эклиптики даты, расстояние в км. */
function moon(T) {
  const L = 218.3164477 + 481267.88123421 * T, d = (297.8501921 + 445267.1114034 * T) * D, m = (357.5291092 + 35999.0502909 * T) * D, q = (134.9633964 + 477198.8675055 * T) * D, f = (93.272095 + 483202.0175233 * T) * D;
  const lon = L + 6.288774 * sin(q) + 1.274027 * sin(2 * d - q) + 0.658314 * sin(2 * d) + 0.213618 * sin(2 * q) - 0.185116 * sin(m) - 0.114332 * sin(2 * f) + 0.058793 * sin(2 * d - 2 * q) + 0.057066 * sin(2 * d - m - q) + 0.053322 * sin(2 * d + q) + 0.045758 * sin(2 * d - m) - 0.040923 * sin(m - q) - 0.03472 * sin(d) - 0.030383 * sin(m + q);
  const lat = 5.128122 * sin(f) + 0.280602 * sin(q + f) + 0.277693 * sin(q - f) + 0.173237 * sin(2 * d - f) + 0.055413 * sin(2 * d - q + f) + 0.046271 * sin(2 * d - q - f) + 0.032573 * sin(2 * d + f), r = 385000.56 - 20905.355 * cos(q) - 3699.111 * cos(2 * d - q) - 2955.968 * cos(2 * d);
  return [(lon - 1.396971 * T) * D, lat * D, r]; // долгота приведена к J2000
}
export const vec = (ra, de) => [cos(de * D) * cos(ra * D), cos(de * D) * sin(ra * D), sin(de * D)];
/** Всё небо для момента utc (мс) и места. m — матрица из экваториальных координат J2000 в местные: x — восток, y — север, z — зенит. */
export function sky(utc, lat, lon) {
  const jd = utc / 864e5 + 2440587.5, T = (jd - 2451545) / 36525, gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T, th = (gmst + lon) * D, ph = lat * D;
  // прецессия: от J2000 к экватору даты
  const ze = (0.6406161 * T + 0.0000839 * T * T) * D, zz = (0.6406161 * T + 0.0003041 * T * T) * D, te = (0.556753 * T - 0.0001185 * T * T) * D, [a, b, c, d, e, f] = [cos(ze), sin(ze), cos(zz), sin(zz), cos(te), sin(te)];
  const P = [[a * e * c - b * d, -b * e * c - a * d, -f * c], [a * e * d + b * c, -b * e * d + a * c, -f * d], [a * f, -b * f, e]], Q = [[-sin(th), cos(th), 0], [-sin(ph) * cos(th), -sin(ph) * sin(th), cos(ph)], [cos(ph) * cos(th), cos(ph) * sin(th), sin(ph)]];
  const m = Q.map((r) => [0, 1, 2].map((k) => r[0] * P[0][k] + r[1] * P[1][k] + r[2] * P[2][k])), local = (v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), aa = (v) => ({ v, alt: asin(v[2]) / D, az: wrap(atan2(v[0], v[1]) / D) });
  const E = helio('earth', T), sunE = equ(E.map((x) => -x)), sun = aa(local(sunE)), planets = PLANETS.map((id) => { const p = helio(id, T), j = equ(p.map((x, i) => x - E[i])); return { id, j, ...aa(local(j)) }; });
  const [ml, mb, r] = moon(T), mj = equ([cos(mb) * cos(ml), cos(mb) * sin(ml), sin(mb)]), mv = local(mj); mv[2] -= 6378 / r; const n = Math.hypot(...mv), M = aa(mv.map((x) => x / n)), el = acos(mj[0] * sunE[0] + mj[1] * sunE[1] + mj[2] * sunE[2]), sl = atan2(sunE[1] * cos(EPS) + sunE[2] * sin(EPS), sunE[0]);
  return { m, local, sun, planets, moon: { ...M, j: mj, lit: (1 - cos(el)) / 2, waxing: sin(ml - sl) > 0 } };
}
/** Звёзды из каталога: [x,y,z, величина, цвет B−V] подряд. */
export function unpack(data) {
  const s = atob(data.stars), n = s.length / 6, a = new Float32Array(n * 5), u = Uint8Array.from(s, (c) => c.charCodeAt(0)), w = new DataView(u.buffer);
  for (let i = 0; i < n; i++) { const v = vec(w.getUint16(i * 6, true) / 65536 * 360, w.getInt16(i * 6 + 2, true) / 32767 * 90); a.set([...v, w.getUint8(i * 6 + 4) / 30 - 2, w.getUint8(i * 6 + 5) / 90 - 0.5], i * 5); }
  return a;
}
/** Цвет звезды: голубые горячие, жёлтые и оранжевые холодные. */
export const tint = (bv) => (bv < 0 ? [190, 210, 255] : bv < 0.3 ? [222, 232, 255] : bv < 0.6 ? [255, 250, 240] : bv < 1.1 ? [255, 234, 200] : [255, 208, 160]);
