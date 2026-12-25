/* Снег, салют и звуки. Звуки синтезируются на месте, файлов нет. */
const FX = (() => {
  const cv = document.getElementById('sky'), cx = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, flakes = [], sparks = [], rockets = [], last = 0, on = true;
  const size = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    flakes = Array.from({ length: calm ? 0 : Math.min(70, W / 14) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, v: 12 + Math.random() * 26, p: Math.random() * 6 }));
  };
  addEventListener('resize', size); size();
  const COL = ['#ff8a1f', '#ffd23f', '#e8486a', '#8fe0d8', '#ffffff', '#8fd694'];
  const boom = (x, y, n = 60) => {
    const c = COL[Math.random() * COL.length | 0];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = 40 + Math.random() * 190;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 1, c: Math.random() < .2 ? '#fff' : c });
    }
  };
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (on && !document.hidden) {
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = 'rgba(255,255,255,.55)';
      cx.beginPath();
      for (const f of flakes) {
        f.y += f.v * dt; f.x += Math.sin(now / 1400 + f.p) * 9 * dt;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        cx.moveTo(f.x + f.r, f.y); cx.arc(f.x, f.y, f.r, 0, 6.283);
      }
      cx.fill();
      rockets = rockets.filter((r) => { r.y -= r.v * dt; cx.fillStyle = '#ffe9b0'; cx.fillRect(r.x - 1.5, r.y, 3, 14); if (r.y < r.top) { boom(r.x, r.y, 80); if (r.snd) FX.play('boom'); return false; } return true; });
      sparks = sparks.filter((s) => { s.t -= dt * .75; s.vy += 70 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .985; if (s.t <= 0) return false; cx.globalAlpha = s.t; cx.fillStyle = s.c; cx.fillRect(s.x - 1.8, s.y - 1.8, 3.6, 3.6); return true; });
      cx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  let ac = null, sound = localStorage.getItem('ny.sound') !== '0';
  const wake = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === 'suspended') ac.resume(); };
  addEventListener('pointerdown', wake, { passive: true }); addEventListener('keydown', wake);
  const tone = (f, at, len, type = 'triangle', vol = .18) => {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05);
  };
  const S = {
    tick: () => tone(880, 0, .06, 'square', .05),
    ok: () => { tone(660, 0, .12); tone(990, .08, .2); },
    phase: () => { tone(523, 0, .25); tone(784, .1, .3); },
    reveal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .4)),
    bad: () => { tone(300, 0, .18, 'sawtooth', .07); tone(220, .14, .3, 'sawtooth', .07); },
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .13, .5)),
    bell: () => { [[196, .3], [392, .16], [523, .1], [784, .06]].forEach(([f, v]) => tone(f, 0, 3.4, 'sine', v)); },
    boom: () => { const b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const s = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 700; g.gain.value = .35; s.buffer = b; s.connect(l).connect(g).connect(ac.destination); s.start(); },
  };
  return {
    play(n) { if (sound && ac && ac.state === 'running') S[n](); },
    get sound() { return sound; },
    set sound(v) { sound = v; localStorage.setItem('ny.sound', v ? '1' : '0'); },
    salute(n = 8, snd = false) { if (calm) return; for (let i = 0; i < n; i++) setTimeout(() => rockets.push({ x: W * (.12 + Math.random() * .76), y: H, v: 420 + Math.random() * 260, top: H * (.1 + Math.random() * .35), snd }), i * 260); },
    buzz(ms = 30) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* не поддерживается */ } },
    calm,
  };
})();
