// Две живые сцены: логотип на первом экране и букет в конструкторе. Рисуем, только когда сцена видна.
import { makeStage, buildLogo, buildBouquet, frameBouquet } from './flowers.js?v=8';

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
  new IntersectionObserver((list) => { visible = list.at(-1).isIntersecting; /* событий может прийти несколько сразу, верно последнее */ if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  return { invalidate: () => { dirty = true; kick(); } };
}

/** Первый экран: логотип с вывески в объёме (контуры — data/logo.json, делает tools/logo.py). */
export async function startHero(canvas, onReady) {
  const data = await fetch('data/logo.json?v=3').then((r) => r.json());
  const stage = makeStage(canvas, { fov: 24, shadow: 2048 }), { root, blooms } = buildLogo(data);
  stage.scene.add(root);
  const mouse = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  let first = true, intro = calm ? 1 : 0;
  const l = loop(canvas, stage, (t, dt) => {
    if (!first && intro < 1) intro = Math.min(1, intro + dt / 1.4);
    const turn = Math.pow(1 - intro, 3) * 0.7; // при появлении логотип плавно доворачивается к зрителю
    if (first) { first = false; onReady(); } else if (calm) return false;
    const k = 1 - Math.exp(-dt * 3); cur.x += (mouse.x - cur.x) * k; cur.y += (mouse.y - cur.y) * k;
    const wind = calm ? 0 : 1;
    root.rotation.set(cur.y * 0.1, -0.1 - turn + cur.x * 0.2 + Math.sin(t * 0.45) * 0.05 * wind, 0);
    for (const b of blooms) { const { base, k: p } = b.userData; b.rotation.set(base.x + Math.sin(t * 1.1 + p) * 0.05 * wind + cur.y * 0.2, base.y + Math.sin(t * 0.8 + p * 1.7) * 0.07 * wind + cur.x * 0.3, base.z + Math.sin(t * 0.9 + p) * 0.03 * wind); }
    return true;
  });
  const fit = () => {
    if (!stage.resize()) return;
    // логотип всегда цельный, как на вывеске; на узком экране он встаёт по центру места над текстом
    const cam = stage.camera, w = canvas.clientWidth, h = canvas.clientHeight, half = Math.tan((cam.fov * Math.PI) / 360), foot = canvas.parentElement.querySelector('.hero-foot');
    const narrow = w <= 860, room = narrow && foot ? Math.max(h * 0.4, foot.offsetTop) : h;
    cam.position.set(0, -0.35, Math.max((narrow ? 11.2 : 10.9) / cam.aspect, (7.4 * h) / room) / 2 / half + 0.9);
    cam.setViewOffset(w, h, 0, (h - room) / 2, w, h); l.invalidate();
  };
  new ResizeObserver(fit).observe(canvas); fit();
  if (!calm && matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
}

const PITCH = 0.42, LOW = -0.45, HIGH = 1.5; // обычный вид, предел снизу, почти отвесно сверху
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

/** Букет крутится в любую сторону: палец/мышь, стрелки, щипок — приближение, кнопка .topview, двойной щелчок — исходный вид. */
export function startBouquet(canvas) {
  const stage = makeStage(canvas, { fov: 26 }), topBtn = canvas.parentElement.querySelector('.topview');
  let g = null, rot = 0, vel = 0, pop = 1, timer = 0, idle = 0;
  let pitch = PITCH, goal = PITCH, zoom = 1, zoomGoal = 1, pinch = 0;
  const fingers = new Map();
  const mark = () => topBtn?.setAttribute('aria-pressed', String(goal > 1.2));
  const aim = () => { if (g) frameBouquet(stage.camera, g, pitch, zoom); };
  const l = loop(canvas, stage, (t, dt) => {
    if (!g) return false;
    let moving = fingers.size > 0;
    if (!moving) { rot += vel * dt; vel *= Math.exp(-dt * 3); if (Math.abs(vel) > 0.01) moving = true; idle += dt; if (!calm && idle > 2.5) { rot += dt * 0.12; moving = true; } }
    if (Math.abs(goal - pitch) > 0.0005 || Math.abs(zoomGoal - zoom) > 0.0005) {
      const k = calm ? 1 : 1 - Math.exp(-dt * (fingers.size ? 22 : 7));
      pitch += (goal - pitch) * k; zoom += (zoomGoal - zoom) * k; aim(); moving = true;
    }
    if (pop < 1) { pop = Math.min(1, pop + dt * 3.2); moving = true; }
    const e = 1 - Math.pow(1 - pop, 3);
    g.rotation.y = rot; g.scale.setScalar(calm ? 1 : 0.93 + 0.07 * e);
    return moving;
  });
  const look = (p, z = zoomGoal) => { goal = lim(p, LOW, HIGH); zoomGoal = lim(z, 0.8, 2.6); idle = 0; mark(); l.invalidate(); };
  const fit = () => { if (stage.resize()) { aim(); l.invalidate(); } };
  new ResizeObserver(fit).observe(canvas);
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }); vel = 0; idle = 0; if (fingers.size === 2) pinch = gap() / zoomGoal; canvas.setPointerCapture(e.pointerId); l.invalidate(); });
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const now = performance.now(), dx = (e.clientX - f.x) * 0.009, dy = (e.clientY - f.y) * 0.008;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });
    if (fingers.size === 2) { if (pinch) look(goal, gap() / pinch); return; }
    if (fingers.size > 2) return;
    rot += dx; vel = dx / Math.max(0.008, (now - f.t) / 1000); look(goal + dy);
  });
  const end = (e) => { if (!fingers.delete(e.pointerId)) return; idle = 0; vel = fingers.size ? 0 : lim(vel, -6, 6); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('dblclick', () => look(PITCH, 1));
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key], tilt = { ArrowUp: 0.2, ArrowDown: -0.2 }[e.key], z = { '+': 1.15, '=': 1.15, '-': 1 / 1.15 }[e.key];
    if ((!turn && !tilt && !z) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); if (turn) rot += turn; look(goal + (tilt || 0), zoomGoal * (z || 1));
  });
  topBtn?.addEventListener('click', () => look(goal > 1.2 ? PITCH : HIGH, 1));
  const rebuild = (spec) => {
    if (g) { stage.scene.remove(g); g.userData.dispose(); }
    g = buildBouquet(spec); stage.scene.add(g); pop = 0; idle = 0; fit();
  };
  /** Маленькая картинка текущего букета (data:URL) для корзины. */
  const snapshot = () => {
    if (!g) return '';
    frameBouquet(stage.camera, g); stage.render(); // в корзину — всегда обычный вид
    const c = document.createElement('canvas'), w = canvas.width, h = canvas.height, k = Math.min(w, h / 1.2); c.width = 180; c.height = 216;
    const x = c.getContext('2d'); x.fillStyle = '#f4e3ee'; x.fillRect(0, 0, 180, 216); x.drawImage(canvas, (w - k) / 2, (h - k * 1.2) / 2, k, k * 1.2, 0, 0, 180, 216);
    aim(); l.invalidate();
    return c.toDataURL('image/jpeg', 0.8);
  };
  return { snapshot, update(spec) { clearTimeout(timer); timer = setTimeout(() => rebuild(spec), g ? 130 : 0); } };
}
