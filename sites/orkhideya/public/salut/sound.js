// Звуки салюта, сделанные на месте: подъём ракеты, хлопок с эхом, треск, звон имени. Файлов со звуком нет.
export function blasts() {
  let ac = null, master = null, dry = null, wet = null, noise = null, on = true;
  const wake = () => {
    if (!on) return false; if (ac) { ac.resume?.(); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A();
    master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 6; master.connect(ac.destination); dry = ac.createGain(); dry.gain.value = 0.8; dry.connect(master);
    const len = ac.sampleRate * 2.8, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.35 - 0.28 * t); d[i] = lp * (1 - t) ** 3.2 * (i < 900 ? i / 900 : 1); } }
    const room = ac.createConvolver(); room.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.9; wet.connect(room).connect(master); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; return true;
  };
  const out = (pan, k = 1) => { const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.gain.value = k; g.connect(p); p.connect(dry); p.connect(wet); return g; };
  const hiss = (t, len, type, f0, f1, vol, to, q = 0.7, rise = 0.004) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0002, t + len); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + len + 0.05); };
  const tone = (t, len, f0, f1, vol, to, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0002, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.05); };
  return {
    wake,
    lift(pan = 0, len = 1, k = 1) { if (!wake()) return; const t = ac.currentTime, to = out(pan, 0.5 * k); hiss(t, len, 'bandpass', 700, 2600, 0.09, to, 2.5, len * 0.4); tone(t, len, 620, 1500, 0.012, to); },
    /** kind: у ив и пальм хлопок мягче, а потом сыплется треск. */
    boom(size = 1, pan = 0, kind = '', k = 1) { if (!wake()) return; const t = ac.currentTime + 0.1 + Math.random() * 0.05, to = out(pan, k * (0.55 + 0.35 * size)), soft = kind === 'willow' || kind === 'palm'; hiss(t, 0.16, 'lowpass', 5200, 700, soft ? 0.3 : 0.62, to); hiss(t, 0.95 + 0.3 * size, 'lowpass', 820, 70, 0.9, to); tone(t, 0.55, 92 / size ** 0.4, 34, 0.75, to);
      if (soft || kind === 'chrys') { const c = out(pan, k * 0.5), n = kind === 'willow' ? 46 : 24; for (let i = 0; i < n; i++) hiss(t + 0.55 + Math.random() * (kind === 'willow' ? 1.9 : 1.1), 0.02 + Math.random() * 0.03, 'highpass', 2400 + Math.random() * 3000, 1800, 0.05 + Math.random() * 0.16, c, 0.8, 0.001); } },
    /** Имя загорелось: большой хлопок и тихий звон. */
    name() { if (!wake()) return; this.boom(1.4, 0, 'willow'); const t = ac.currentTime + 0.3, to = out(0, 0.5); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => { const f = 523.25 * 2 ** (n / 12); tone(t + i * 0.09, 2.4, f, f * 0.999, 0.09, to); tone(t + i * 0.09, 1.1, f * 2.01, f * 2, 0.03, to); }); },
    hush(h) { if (ac) { if (h) ac.suspend(); else if (on) ac.resume(); } },
    /** Дорожка для видео: хлопки вместе с мелодией (extra — её дорожка). */
    track(extra) { if (!wake()) return null; const d = ac.createMediaStreamDestination(); master.connect(d); if (extra) ac.createMediaStreamSource(new MediaStream([extra])).connect(d); return d.stream.getAudioTracks()[0]; },
    set on(v) { on = v; if (!v) ac?.suspend(); else ac?.resume(); },
  };
}
