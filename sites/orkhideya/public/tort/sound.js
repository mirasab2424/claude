// Звуки торта, сделанные на месте: спичка, «пш» погасшей свечи, звон, когда погасли все. И микрофон: сила дуновения.
export function sounds() {
  let ac = null, out = null, noise = null, on = true;
  const wake = () => { if (!on) return false; if (ac) { ac.resume?.(); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createGain(); out.gain.value = 0.7; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true; };
  const to = (pan) => { if (!ac.createStereoPanner) return out; const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); p.connect(out); return p; };
  const hiss = (len, type, f0, f1, vol, dst, rise = 0.01, q = 0.8) => { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0002, t + len); s.connect(f).connect(g).connect(dst); s.start(t, Math.random()); s.stop(t + len + 0.05); };
  return {
    wake,
    light(pan = 0) { if (wake()) hiss(0.32, 'bandpass', 1400, 4200, 0.07, to(pan), 0.05); },
    puff(pan = 0) { if (wake()) hiss(0.4, 'bandpass', 2600, 500, 0.16, to(pan), 0.02); },
    breath() { if (wake()) hiss(1.3, 'lowpass', 900, 260, 0.28, out, 0.25); },
    chime() { if (!wake()) return; [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => { const t = ac.currentTime + 0.12 + i * 0.08, f = 659.25 * 2 ** (n / 12); for (const [m, v, l] of [[1, 0.07, 2.2], [2.01, 0.022, 1.1]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0002, t + l); o.connect(g).connect(out); o.start(t); o.stop(t + l + 0.05); } }); },
    hush(h) { if (ac) { if (h) ac.suspend(); else if (on) ac.resume(); } },
    track(extra) { if (!wake()) return null; const d = ac.createMediaStreamDestination(); out.connect(d); if (extra) ac.createMediaStreamSource(new MediaStream([extra])).connect(d); return d.stream.getAudioTracks()[0]; },
    set on(v) { on = v; if (!v) ac?.suspend(); else ac?.resume(); },
  };
}

/** Микрофон есть только на защищённой странице (https). */
export const micReady = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
/** Слушает дуновение: f(сила 0…1) каждый кадр. Звук не записывается и никуда не уходит. Возвращает «выключить». */
export async function breath(f) {
  const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); await ac.resume?.(); an.fftSize = 1024; an.smoothingTimeConstant = 0.3; ac.createMediaStreamSource(s).connect(an);
  const a = new Uint8Array(an.frequencyBinCount), hz = ac.sampleRate / 1024; let quiet = 0, n = 0, id = 0, off = false;
  // дуновение — сплошной низкий шум: громко сразу во всей полосе до 500 Гц, у голоса и музыки там отдельные пики
  const tick = () => { if (off) return; id = requestAnimationFrame(tick); an.getByteFrequencyData(a); const k = Math.max(4, Math.round(500 / hz)); let sum = 0, low = 255; for (let i = 1; i <= k; i++) { sum += a[i]; low = Math.min(low, a[i]); } const v = (sum / k) * 0.5 + low * 0.5; if (n < 20) { quiet = Math.max(quiet, v); n++; return; } if (v < quiet) quiet += (v - quiet) * 0.05; const p = (v - Math.max(quiet + 28, 92)) / 80; if (p > 0) f(Math.min(1, 0.3 + p)); }; tick();
  return () => { off = true; cancelAnimationFrame(id); s.getTracks().forEach((t) => t.stop()); ac.close?.(); };
}
