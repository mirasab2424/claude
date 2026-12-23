// Две живые сцены: ветка на первом экране и букет в конструкторе. Рисуем, только когда сцена видна.
import { makeStage, buildBranch, buildBouquet, frameBouquet } from './flowers.js?v=4';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** tick(t, dt) → true, если нужен новый кадр. */
function loop(canvas, stage, tick) {
  let visible = false, raf = 0, last = 0, dirty = true;
  const frame = (now) => {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (tick(now / 1000, dt) || dirty) { dirty = false; stage.render(); }
    raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  return { invalidate: () => { dirty = true; kick(); } };
}

export function startHero(canvas, onReady) {
  const stage = makeStage(canvas, { fov: 28 }), g = buildBranch();
  stage.scene.add(g);
  const mouse = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  let first = true;
  const l = loop(canvas, stage, (t, dt) => {
    if (first) { first = false; onReady(); } else if (calm) return false;
    const k = 1 - Math.exp(-dt * 3); cur.x += (mouse.x - cur.x) * k; cur.y += (mouse.y - cur.y) * k;
    const wind = calm ? 0 : 1;
    g.rotation.set(cur.y * 0.12, cur.x * 0.22 + Math.sin(t * 0.5) * 0.03 * wind, Math.sin(t * 0.7) * 0.012 * wind);
    for (const b of g.userData.blooms) { const { base, k: p } = b.userData; b.rotation.set(base.x + Math.sin(t * 1.1 + p) * 0.05 * wind + cur.y * 0.2, base.y + Math.sin(t * 0.8 + p * 1.7) * 0.07 * wind + cur.x * 0.3, base.z + Math.sin(t * 0.9 + p) * 0.03 * wind); }
    return true;
  });
  const fit = () => {
    if (!stage.resize()) return;
    const a = stage.camera.aspect, wide = a > 1;
    const z = wide ? Math.max(13.8, 21.5 / a) : 8.2 / a + 3.6; // на телефоне ветка заходит за края
    stage.camera.position.set(wide ? 0 : 0.1, wide ? 0 : -1.35, z); l.invalidate();
  };
  new ResizeObserver(fit).observe(canvas); fit();
  if (!calm && matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
}

export function startBouquet(canvas) {
  const stage = makeStage(canvas, { fov: 26 });
  let g = null, rot = 0, vel = 0, drag = null, pop = 1, timer = 0, idle = 0;
  const l = loop(canvas, stage, (t, dt) => {
    if (!g) return false;
    let moving = false;
    if (!drag) { rot += vel * dt; vel *= Math.exp(-dt * 3); if (Math.abs(vel) > 0.01) moving = true; idle += dt; if (!calm && idle > 2.5) { rot += dt * 0.12; moving = true; } } else moving = true;
    if (pop < 1) { pop = Math.min(1, pop + dt * 3.2); moving = true; }
    const e = 1 - Math.pow(1 - pop, 3);
    g.rotation.y = rot; g.scale.setScalar(calm ? 1 : 0.93 + 0.07 * e);
    return moving;
  });
  const fit = () => { if (stage.resize()) { if (g) frameBouquet(stage.camera, g); l.invalidate(); } };
  new ResizeObserver(fit).observe(canvas);
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: performance.now() }; vel = 0; idle = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const now = performance.now(), dx = (e.clientX - drag.x) * 0.009; rot += dx; vel = dx / Math.max(0.008, (now - drag.t) / 1000); drag = { x: e.clientX, t: now }; });
  const end = () => { drag = null; idle = 0; vel = Math.max(-6, Math.min(6, vel)); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  const rebuild = (spec) => {
    if (g) { stage.scene.remove(g); g.userData.dispose(); }
    g = buildBouquet(spec); stage.scene.add(g); pop = 0; idle = 0; fit();
  };
  /** Маленькая картинка текущего букета (data:URL) для корзины. */
  const snapshot = () => {
    if (!g) return '';
    stage.render();
    const c = document.createElement('canvas'), w = canvas.width, h = canvas.height, k = Math.min(w, h / 1.2); c.width = 180; c.height = 216;
    const x = c.getContext('2d'); x.fillStyle = '#f4e3ee'; x.fillRect(0, 0, 180, 216); x.drawImage(canvas, (w - k) / 2, (h - k * 1.2) / 2, k, k * 1.2, 0, 0, 180, 216);
    return c.toDataURL('image/jpeg', 0.8);
  };
  return { snapshot, update(spec) { clearTimeout(timer); timer = setTimeout(() => rebuild(spec), g ? 130 : 0); } };
}
