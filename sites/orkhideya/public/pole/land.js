// Рельеф поля: высоты, вода и покрытие. Всё считается из мазков кисти, поэтому в ссылке лежат только мазки. Без DOM и без 3D.
// Порядок TOOLS и RADII менять нельзя: в старых ссылках лежат номера. Новое — в конец.
export const TOOLS = ['up', 'down', 'smooth', 'water', 'grass', 'earth', 'sand', 'stone', 'snow'];
export const RADII = [0.7, 1.1, 1.7, 2.5, 3.6];
export const N = 128, HALF = 13, LEVEL = -0.15;
const PAINT = ['earth', 'sand', 'stone', 'snow'], cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const cell = (2 * HALF) / N, pos = (i) => (i + 0.5) * cell - HALF;

export function createLand() {
  const h = new Float32Array(N * N), paint = new Float32Array(N * N * 4), seed = new Uint8Array(N * N), wet = new Uint8Array(N * N), near = new Uint8Array(N * N);
  const land = {
    h, paint, wet, near, empty: true,
    reset() { h.fill(0); paint.fill(0); seed.fill(0); wet.fill(0); near.fill(0); land.empty = true; },
    dab(tool, size, x, z) {
      land.empty = false; const R = RADII[size], i0 = Math.max(0, Math.floor((x - R + HALF) / cell)), i1 = Math.min(N - 1, Math.ceil((x + R + HALF) / cell)), j0 = Math.max(0, Math.floor((z - R + HALF) / cell)), j1 = Math.min(N - 1, Math.ceil((z + R + HALF) / cell)), src = tool === 'smooth' ? h.slice() : null, p = PAINT.indexOf(tool);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const X = pos(i), Z = pos(j), d = Math.hypot(X - x, Z - z) / R; if (d >= 1) continue; const k = j * N + i, f = (1 - d * d) ** 2 * sm(12.7, 10.6, Math.max(Math.abs(X), Math.abs(Z)));
        if (tool === 'up') h[k] += (0.07 + 0.05 * R) * f * (1 - cl(h[k] / 4.2)); else if (tool === 'down') h[k] -= (0.06 + 0.035 * R) * f * (1 - cl(-h[k] / 1.9));
        else if (tool === 'water') { h[k] += (Math.min(h[k], -0.75) - h[k]) * Math.min(1, f * 1.5) * 0.6; if (f > 0.35) seed[k] = 1; }
        else if (tool === 'smooth') { let a = 0, n = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const I = i + u, J = j + v; if (I >= 0 && J >= 0 && I < N && J < N) { a += src[J * N + I]; n++; } } h[k] += (a / n - h[k]) * Math.min(1, f * 1.4); }
        else { const w = Math.min(1, sm(1, 0.62, d) * 0.85); for (let c = 0; c < 4; c++) paint[k * 4 + c] *= 1 - w; if (p >= 0) paint[k * 4 + p] += w; }
      }
    },
    /** Вода растекается от налитого места по всем соседним низинам. */
    settle() {
      wet.fill(0); const q = []; for (let k = 0; k < h.length; k++) if (seed[k] && h[k] < LEVEL) { wet[k] = 1; q.push(k); }
      while (q.length) { const k = q.pop(), i = k % N; for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (n >= 0 && n < h.length && !wet[n] && h[n] < LEVEL) { wet[n] = 1; q.push(n); } }
      near.fill(0); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (wet[j * N + i]) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const I = i + u, J = j + v; if (I >= 0 && J >= 0 && I < N && J < N) near[J * N + I] = 1; }
    },
    replay(strokes) { land.reset(); for (const s of strokes) for (const [x, z] of s.points) land.dab(s.tool, s.size, x, z); land.settle(); return land; },
    at(x, z) { const u = (x + HALF) / cell - 0.5, v = (z + HALF) / cell - 0.5; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return 0; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + N] * (1 - a) + h[k + N + 1] * a) * b; },
    isWet(x, z) { const i = Math.floor((x + HALF) / cell), j = Math.floor((z + HALF) / cell); return i >= 0 && j >= 0 && i < N && j < N && !!wet[j * N + i]; },
  };
  return land;
}
