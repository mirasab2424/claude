// QR-код без библиотек: байтовый режим, версии 1–40, уровни L и M (ISO/IEC 18004). qr(строка) → { size, dark(x, y) }.
const ECC = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
/** Сколько модулей остаётся под данные в версии v. */
const raw = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
const room = (v, l) => Math.floor(raw(v) / 8) - ECC[l][v - 1] * BLOCKS[l][v - 1];
const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
const divisor = (n) => { const r = new Uint8Array(n); r[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
const remainder = (data, div) => { const r = new Uint8Array(div.length); for (const b of data) { const f = b ^ r[0]; r.copyWithin(0, 1); r[r.length - 1] = 0; div.forEach((d, i) => { r[i] ^= mul(d, f); }); } return r; };

export function qr(text) {
  const bytes = new TextEncoder().encode(text), need = (v) => Math.ceil((4 + (v < 10 ? 8 : 16) + bytes.length * 8) / 8); let v = 0, l = 'M';
  // короткая ссылка — с запасом на пятна и сгибы (M), длинная — покрупнее квадратики (L)
  for (const q of ['M', 'L']) { v = 1; while (v <= 40 && room(v, q) < need(v)) v++; l = q; if (v <= 12) break; } if (v > 40) throw new Error('слишком длинно для QR');
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }, cap = room(v, l) * 8; put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8); put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0); for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
  const data = new Uint8Array(bits.length / 8); bits.forEach((b, i) => { data[i >>> 3] |= b << (7 - (i & 7)); });
  // блоки и коррекция ошибок, затем чередование
  const nb = BLOCKS[l][v - 1], ne = ECC[l][v - 1], all = Math.floor(raw(v) / 8), short = nb - all % nb, len = Math.floor(all / nb), div = divisor(ne), blocks = []; let k = 0;
  for (let i = 0; i < nb; i++) { const d = data.slice(k, k + len - ne + (i < short ? 0 : 1)); k += d.length; const e = remainder(d, div), b = [...d]; if (i < short) b.push(null); blocks.push([...b, ...e]); }
  const code = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) code.push(b[i]);
  const n = v * 4 + 17, m = Array.from({ length: n }, () => new Uint8Array(n)), fixed = Array.from({ length: n }, () => new Uint8Array(n)), set = (x, y, d) => { m[y][x] = d ? 1 : 0; fixed[y][x] = 1; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); }
  if (v > 1) { const q = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (q * 2 - 2)) * 2, pos = [6]; for (let p = n - 7; pos.length < q; p -= step) pos.splice(1, 0, p); pos.forEach((x, i) => pos.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === q - 1) || (i === q - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const format = (mask) => { const d = ((l === 'L' ? 1 : 0) << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, bit = (i) => (b >>> i) & 1; for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i)); set(8, n - 8, 1); };
  format(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, (b >>> i) & 1); set(c, a, (b >>> i) & 1); } }
  { let i = 0; for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let w = 0; w < n; w++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - w : w; if (!fixed[y][x] && i < code.length * 8) { m[y][x] = (code[i >>> 3] >>> (7 - (i & 7))) & 1; i++; } } } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
  const flip = (q) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASK[q](x, y) === 0) m[y][x] ^= 1; };
  const score = () => { let s = 0, dark = 0; for (let y = 0; y < n; y++) for (const at of [(i) => m[y][i], (i) => m[i][y]]) { let run = 1, h = ''; for (let i = 0; i < n; i++) { h += at(i); if (i && at(i) === at(i - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } for (const p of ['10111010000', '00001011101']) for (let i = h.indexOf(p); i >= 0; i = h.indexOf(p, i + 1)) s += 40; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; };
  let best = 0, low = Infinity; for (let q = 0; q < 8; q++) { flip(q); format(q); const s = score(); if (s < low) { low = s; best = q; } flip(q); } flip(best); format(best);
  return { size: n, version: v, level: l, dark: (x, y) => m[y]?.[x] === 1 };
}
