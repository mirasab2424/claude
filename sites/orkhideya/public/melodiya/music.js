// Мелодия и три инструмента. Всё считается в браузере, звуковых файлов нет.
import { notesOf } from './codec.js?v=1';
export const SCALE = [60, 62, 64, 67, 69, 72, 74, 76], UNIT = { slow: 0.5, calm: 0.39, light: 0.29 }; // до, ре, ми, соль, ля и выше
const BASS = [[48, 55], [45, 52], [43, 50], [48, 55]];
/** Имя звучит дважды: сначала одно, потом со вторым голосом, в конце — до-мажорный аккорд. i — номер буквы на листе. */
export function tune(name, tempo) {
  const u = UNIT[tempo], ns = notesOf(name), out = []; let t = 0, len = 0; for (const n of ns) len += n?.long ? 2 : 1; const bars = Math.ceil(len / 4);
  for (let r = 0; r < 2; r++) {
    let p = t; ns.forEach((n, i) => { const d = (n?.long ? 2 : 1) * u; if (n) { out.push({ t: p, d, m: SCALE[n.step], v: n.long ? 0.95 : 0.8, i, r }); if (r) out.push({ t: p, d, m: n.step > 1 ? SCALE[n.step - 2] : SCALE[n.step] - 12, v: 0.36 }); } p += d; });
    for (let b = 0; b < bars; b++) BASS[(b === bars - 1 && r ? 3 : b) % 4].forEach((m, j) => out.push({ t: t + (b * 4 + j * 2) * u, d: 2 * u, m, v: 0.42 })); t += bars * 4 * u;
  }
  [48, 60, 64, 67, 72].forEach((m, j) => out.push({ t: t + j * 0.06, d: 4 * u, m, v: 0.55 })); return { notes: out.sort((a, b) => a.t - b.t), end: t + 0.9, tail: 2.6 };
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12), kept = new WeakMap();
function pluck(ctx, m) { // струна арфы: задержка с затуханием
  let c = kept.get(ctx); if (!c) kept.set(ctx, (c = new Map())); if (c.has(m)) return c.get(m);
  const sr = ctx.sampleRate, f = hz(m), L = sr / f, N = Math.floor(L - 0.5), b = ctx.createBuffer(1, Math.ceil(sr * 2.6), sr), d = b.getChannelData(0), line = new Float32Array(N + 1); let s = m * 7919 + 1, lp = 0;
  for (let i = 0; i <= N; i++) { s = (s * 16807) % 2147483647; lp += (s / 1073741823.5 - 1 - lp) * 0.34; line[i] = lp; } let mean = 0; for (const q of line) mean += q / line.length; for (let i = 0; i <= N; i++) line[i] -= mean;
  const loss = 0.5 ** (1 / (f * 0.62)); let k = 0, peak = 0; for (let i = 0; i < d.length; i++) { const a = line[k], q = line[(k + 1) % (N + 1)]; d[i] = a; line[k] = loss * (a * (1 - 0.5) + q * 0.5); k = (k + 1) % (N + 1); peak = Math.max(peak, Math.abs(a)); }
  for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / (sr * 0.3)) / (peak || 1); c.set(m, b); return b;
}
const PART = { piano: [[1, 1, 1.9], [2.001, 0.42, 1.2], [3.004, 0.2, 0.8], [4.01, 0.1, 0.5], [5.02, 0.05, 0.32]], box: [[1, 1, 1.7], [2.74, 0.22, 0.5], [5.38, 0.1, 0.2]] };
/** Один звук, затухает сам. */
export function hit(ctx, to, voice, m, t, v = 0.8, d = 0.5) {
  if (voice === 'harp') { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluck(ctx, m); s.playbackRate.value = (Math.floor(ctx.sampleRate / hz(m) - 0.5) + 0.5) * hz(m) / ctx.sampleRate; g.gain.value = v * 0.3; s.connect(g).connect(to); s.start(t); return; }
  if (voice === 'box') m += 12; const f = hz(m), low = Math.min(1.7, Math.max(0.6, (84 - m) / 20)), hold = voice === 'piano' ? low + d * 0.5 : low;
  for (const [k, a, z] of PART[voice]) { if (f * k > 11000) continue; const o = ctx.createOscillator(), g = ctx.createGain(), T = z * hold, A = v * a * (voice === 'piano' ? 0.17 : 0.15); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(A, t + (voice === 'piano' ? 0.006 : 0.002)); g.gain.setTargetAtTime(0, t + 0.01, T / 3.2); o.connect(g).connect(to); o.start(t); o.stop(t + T * 2 + 0.1); }
}
/** Выход с мягким залом и ограничителем. */
export function room(ctx) {
  const inp = ctx.createGain(), wet = ctx.createGain(), con = ctx.createConvolver(), lim = ctx.createDynamicsCompressor(), out = ctx.createGain(), n = Math.floor(ctx.sampleRate * 1.5), b = ctx.createBuffer(2, n, ctx.sampleRate); let s = 7;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; lp += (s / 1073741823.5 - 1 - lp) * 0.4; d[i] = lp * (1 - i / n) ** 2.6; } }
  con.buffer = b; wet.gain.value = 0.3; lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.003; out.gain.value = 0.86; inp.connect(lim); inp.connect(con).connect(wet).connect(lim); lim.connect(out).connect(ctx.destination); return { inp, out };
}
