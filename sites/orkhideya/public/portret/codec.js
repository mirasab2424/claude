// Ссылка на портрет: ?k=… . В ней едет маленькая копия фото (80×100, своё сжатие по 8×8, как в JPEG), по ней портрет собирается заново. Порядок списков, KEY и сжатие не менять, новое — только в конец: иначе старые ссылки сломаются.
export const PALETTES = ['photo', 'blush', 'wine', 'blue', 'gold', 'green', 'mono'];
export const SHAPES = ['full', 'oval', 'heart'];
export const SIZES = ['mid', 'small', 'big'];
export const PAPERS = ['ivory', 'blush', 'wine', 'navy', 'emerald', 'black'];
export const TUNES = ['canon', 'elise', 'spring', 'silent', 'none'];
export const LISTS = [['palette', PALETTES], ['shape', SHAPES], ['size', SIZES], ['paper', PAPERS], ['tune', TUNES]];
export const LIMIT = { name: 24, from: 30, text: 240 };
export const W = 80, H = 100;
const WORDS = ['name', 'from', 'text'], MOST = 1000;
/* ---------- фото ---------- */
const ZIG = []; for (let s = 0; s < 15; s++) for (let i = 0; i <= s; i++) { const x = s % 2 ? s - i : i, y = s - x; if (x < 8 && y < 8) ZIG.push([x, y]); }
const COS = Array.from({ length: 8 }, (_, u) => Array.from({ length: 8 }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / 16) * (u ? 0.5 : Math.SQRT1_2 / 2)));
const step = (i, q, colour) => (i ? (colour ? 9 : 5) + (ZIG[i][0] + ZIG[i][1]) * (colour ? 5 : 2.4) : colour ? 8 : 6) * q;
class Out { constructor() { this.b = []; this.n = 0; } bit(v) { if (this.n % 8 === 0) this.b.push(0); if (v) this.b[this.b.length - 1] |= 128 >> this.n % 8; this.n++; } ue(v) { v++; const l = 31 - Math.clz32(v); for (let i = 0; i < l; i++) this.bit(0); for (let i = l; i >= 0; i--) this.bit((v >> i) & 1); } se(v) { this.ue(v > 0 ? 2 * v - 1 : -2 * v); } }
class In { constructor(b) { this.b = b; this.n = 0; } bit() { if (this.n >= this.b.length * 8) throw new Error('обрыв'); const v = (this.b[this.n >> 3] >> (7 - (this.n % 8))) & 1; this.n++; return v; } ue() { let l = 0; while (!this.bit()) if (++l > 20) throw new Error('код'); let v = 1; while (l--) v = v * 2 + this.bit(); return v - 1; } se() { const v = this.ue(); return v % 2 ? (v + 1) / 2 : -v / 2; } }
const clamp = (v) => Math.max(0, Math.min(255, v));
/** Три слоя: яркость целиком, два цвета вдвое мельче. */
function planes(rgb) { const Y = new Float32Array(W * H), w = W / 2, h = H / 2, B = new Float32Array(w * h), R = new Float32Array(w * h); for (let i = 0; i < W * H; i++) { const [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]], y = 0.299 * r + 0.587 * g + 0.114 * b, k = (Math.floor(i / W) >> 1) * w + ((i % W) >> 1); Y[i] = y - 128; B[k] += (b - y) * 0.564 / 4; R[k] += (r - y) * 0.713 / 4; } return [[Y, W, H], [B, w, h], [R, w, h]]; }
function pack(P, q) {
  const o = new Out(); P.forEach(([p, w, h], c) => { let dc = 0; for (let by = 0; by < h; by += 8) for (let bx = 0; bx < w; bx += 8) { const s = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s.push(p[Math.min(h - 1, by + y) * w + Math.min(w - 1, bx + x)]); let run = 0; ZIG.forEach(([u, v], i) => { let a = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a += s[y * 8 + x] * COS[u][x] * COS[v][y]; const k = Math.round(a / step(i, q, c) * (i ? 0.94 : 1)); if (!i) { o.se(k - dc); dc = k; } else if (k) { o.ue(run + 1); o.se(k); run = 0; } else run++; }); o.ue(0); } }); return o.b;
}
/** Сжать W×H×3 байт. Качество подбирается под длину ссылки. */
export function shrink(rgb) { const P = planes(rgb); for (let q = 8; ; q++) { const b = pack(P, q / 8); if (b.length <= MOST || q > 90) return [q, ...b]; } }
export function grow(a) {
  const q = a[0] / 8; if (!(q >= 1)) throw new Error('качество'); const i = new In(a.subarray(1)), P = [[W, H], [W / 2, H / 2], [W / 2, H / 2]].map(([w, h], c) => { const p = new Float32Array(w * h); let dc = 0; for (let by = 0; by < h; by += 8) for (let bx = 0; bx < w; bx += 8) { const k = new Float32Array(64); dc += i.se(); k[0] = dc * step(0, q, c); for (let z = 1, r; (r = i.ue()); z++) { z += r - 1; if (z > 63) throw new Error('блок'); k[z] = i.se() * step(z, q, c); } for (let y = 0; y < 8 && by + y < h; y++) for (let x = 0; x < 8 && bx + x < w; x++) { let v = 0; for (let z = 0; z < 64; z++) if (k[z]) v += k[z] * COS[ZIG[z][0]][x] * COS[ZIG[z][1]][y]; p[(by + y) * w + bx + x] = v; } } return p; });
  const w = W / 2, h = H / 2, half = (p, x, y) => { const X = Math.max(0, Math.min(w - 1, x / 2 - 0.25)), Y = Math.max(0, Math.min(h - 1, y / 2 - 0.25)), x0 = X | 0, y0 = Y | 0, x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), f = X - x0, g = Y - y0; return (p[y0 * w + x0] * (1 - f) + p[y0 * w + x1] * f) * (1 - g) + (p[y1 * w + x0] * (1 - f) + p[y1 * w + x1] * f) * g; };
  const o = new Uint8ClampedArray(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = y * W + x, Y = P[0][n] + 128, b = half(P[1], x, y) / 0.564, r = half(P[2], x, y) / 0.713; o[n * 3] = clamp(Y + r); o[n * 3 + 1] = clamp(Y - (0.299 * r + 0.114 * b) / 0.587); o[n * 3 + 2] = clamp(Y + b); } return o;
}
/* ---------- ссылка ---------- */
/** st.photo — сжатое фото (shrink). */
export function encode(st) {
  const head = LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), words = new TextEncoder().encode(WORDS.map((k) => [...String(st[k] ?? '').trim()].slice(0, LIMIT[k]).join('').replaceAll('\0', '')).join('\0')), a = [1, ...head, st.photo.length >> 8, st.photo.length & 255, ...st.photo, ...words];
  let s = ''; for (const x of a) s += String.fromCharCode(x); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 4) return null; const st = {}; for (let i = 0; i < n; i++) { const v = LISTS[i][1][a[i + 1]]; if (!v) return null; st[LISTS[i][0]] = v; }
    const len = (a[n + 1] << 8) | a[n + 2], at = n + 3; if (at + len > a.length) return null; st.photo = [...a.subarray(at, at + len)]; grow(a.subarray(at, at + len)); const w = new TextDecoder('utf-8', { fatal: true }).decode(a.subarray(at + len)).split('\0'); WORDS.forEach((x, i) => { st[x] = [...(w[i] || '')].slice(0, LIMIT[x]).join(''); }); return st;
  } catch { return null; }
}
