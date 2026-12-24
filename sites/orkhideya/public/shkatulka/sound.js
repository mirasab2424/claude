// Звуки шкатулки, сделанные на месте: стальные зубчики гребёнки в деревянном корпусе, щелчки завода, стук крышки.
export function sounds() {
  let ac = null, out = null, combBus = null, noise = null, on = true;
  const wake = () => {
    if (!on) return false; if (ac) { ac.resume?.(); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 1.6, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // корпус отзывается коротким деревянным эхом
    const ir = ac.createBuffer(2, ac.sampleRate * 1.5, ac.sampleRate); for (const c of [0, 1]) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / ac.sampleRate * 4.6) * (i < 300 ? i / 300 : 1); }
    combBus = ac.createGain(); combBus.gain.value = 0.27; const conv = ac.createConvolver(), wet = ac.createGain(), body = ac.createBiquadFilter(); conv.buffer = ir; wet.gain.value = 0.34; body.type = 'peaking'; body.frequency.value = 420; body.Q.value = 1.1; body.gain.value = 4; combBus.connect(body); body.connect(out); body.connect(conv).connect(wet).connect(out); return true;
  };
  const tap = (t, f, len, vol, q = 1.2) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0003, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02); };
  return {
    wake,
    /** Зубчик: основной тон, звонкие призвуки стальной пластины и лёгкий щипок. wait — через сколько секунд. */
    note(semi, wait = 0) { if (!on || !ac) return; const t = ac.currentTime + 0.01 + wait, f = 523.25 * 2 ** (semi / 12); for (const [m, v, len] of [[1, 0.44, 2.3], [2.005, 0.1, 1.1], [5.42, 0.075, 0.42], [9.1, 0.022, 0.12]]) { if (f * m > 15000) continue; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0003, t + len); o.connect(g).connect(combBus); o.start(t); o.stop(t + len + 0.05); } tap(t, 3800, 0.02, 0.02, 2); },
    click() { if (wake()) { const t = ac.currentTime + 0.005; tap(t, 2600, 0.028, 0.16, 3); tap(t + 0.012, 1100, 0.03, 0.08, 2); } },
    wood() { if (wake()) { const t = ac.currentTime; tap(t, 240, 0.12, 0.5, 1.4); tap(t + 0.05, 900, 0.05, 0.08); } },
    hush(h) { if (ac) { if (h) ac.suspend(); else if (on) ac.resume(); } },
    /** Весь звук дорожкой для видео. */
    track() { if (!wake()) return null; const d = ac.createMediaStreamDestination(); out.connect(d); return d.stream.getAudioTracks()[0]; },
    set on(v) { on = v; if (!v) ac?.suspend(); else ac?.resume(); }, get on() { return on; },
  };
}
