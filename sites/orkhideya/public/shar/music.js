// Музыкальная шкатулка в подставке. Мелодии народные или давно в общем доступе. Запись: нота:длительность, «-» — пауза.
const T = {
  elise: [0.2, 'E5:1 D#5:1 E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 A4:3 C4:1 E4:1 A4:1 B4:3 E4:1 G#4:1 B4:1 C5:3 E4:1 E5:1 D#5:1 E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 A4:3 C4:1 E4:1 A4:1 B4:3 E4:1 C5:1 B4:1 A4:6 -:2'],
  silent: [0.3, 'G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:2 G4:2 E4:2 G4:3 F4:1 D4:2 C4:9 -:3'],
  jingle: [0.17, 'E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 E5:2 D5:2 D5:2 E5:2 D5:4 G5:4 E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 G5:2 G5:2 F5:2 D5:2 C5:8 -:4'],
  birthday: [0.24, 'G4:1.5 G4:.5 A4:2 G4:2 C5:2 B4:4 G4:1.5 G4:.5 A4:2 G4:2 D5:2 C5:4 G4:1.5 G4:.5 G5:2 E5:2 C5:2 B4:2 A4:4 F5:1.5 F5:.5 E5:2 C5:2 D5:2 C5:5 -:3'],
  spring: [0.21, 'C5:2 E5:2 E5:2 E5:2 D5:1 C5:1 G5:5 -:1 G5:1 F5:1 E5:2 E5:2 E5:2 D5:1 C5:1 G5:5 -:1 G5:1 F5:1 E5:2 F5:1 G5:1 F5:2 E5:2 D5:4 -:2 C5:2 E5:2 E5:2 E5:2 D5:1 C5:1 G5:5 -:1 G5:1 F5:1 E5:2 F5:1 G5:1 F5:2 E5:2 D5:4 C5:4 -:4'],
  canon: [0.46, 'E5:2 D5:2 C5:2 B4:2 A4:2 G4:2 A4:2 B4:2 C5:1 E5:1 G5:1 F5:1 E5:1 C5:1 E5:1 D5:1 C5:1 A4:1 C5:1 G5:1 F5:1 A5:1 G5:1 F5:1 E5:2 D5:2 C5:2 B4:2 C5:4 -:2'],
};
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const notes = (id) => (T[id]?.[1] || '').split(' ').filter(Boolean).map((x) => { const [n, d] = x.split(':'), m = n.match(/^([A-G])(#?)(\d)$/); return [m ? STEP[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 : null, +d * T[id][0]]; });

export function box() {
  let ac = null, bus = null, on = true, id = 'none', i = 0, at = 0, timer = 0, playing = false;
  const wake = () => {
    if (!on) return false; if (ac) { ac.resume?.(); return true; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); bus = ac.createGain(); bus.gain.value = 0.26; const d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = 0.23; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 2800;
    bus.connect(ac.destination); bus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(ac.destination); return true;
  };
  const strike = (semi, t, vol = 1) => { const f = 523.25 * 2 ** (semi / 12); for (const [m, v, len] of [[1, 0.42, 1.7], [2, 0.12, 0.9], [3.98, 0.07, 0.35], [6.3, 0.03, 0.12]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0003, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.05); } };
  const pump = () => { const list = notes(id); if (!playing || !on || !ac || !list.length) return; while (at < ac.currentTime + 0.5) { const [n, d] = list[i % list.length]; if (n !== null) strike(n, Math.max(at, ac.currentTime + 0.01), 0.85); at += d; i++; } };
  const stop = () => { playing = false; clearInterval(timer); };
  return {
    play(tune) { stop(); if (!wake()) return; id = tune; i = 0; at = ac.currentTime + 0.35; playing = true; timer = setInterval(pump, 180); pump(); }, stop,
    /** Звон стекла, когда шар встряхнули. */
    chime() { if (!wake()) return; const t = ac.currentTime; [12, 19, 16, 24].forEach((n, k) => strike(n, t + 0.02 + k * 0.055, 0.35)); },
    /** Шорох плотной бумаги, когда открытку раскрывают. */
    rustle(len = 0.9) { if (!wake()) return; const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); let e = 0; for (let k = 0; k < d.length; k++) { if (Math.random() < 0.004) e = Math.random(); e *= 0.9992; d[k] = (Math.random() * 2 - 1) * (0.25 + e) * Math.sin(Math.PI * k / d.length) ** 0.7; } const o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); o.buffer = b; f.type = 'bandpass'; f.Q.value = 0.5; f.frequency.setValueAtTime(2100, t); f.frequency.linearRampToValueAtTime(3600, t + len); g.gain.value = 0.16; o.connect(f).connect(g).connect(ac.destination); g.connect(bus); o.start(t); },
    /** Дуновение: короткий мягкий шум. */
    puff() { if (!wake()) return; const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; const o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); o.buffer = b; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(420, t + 0.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + 0.95); o.connect(f).connect(g).connect(ac.destination); o.start(t); },
    hush(h) { if (ac) { if (h) ac.suspend(); else if (on) { at = Math.max(at, ac.currentTime + 0.1); ac.resume(); } } },
    /** Звук шкатулки дорожкой для видео. */
    track() { if (!wake()) return null; const d = ac.createMediaStreamDestination(); bus.connect(d); return d.stream.getAudioTracks()[0]; },
    set on(v) { on = v; if (!v) { stop(); ac?.suspend(); } }, get playing() { return playing; },
  };
}
