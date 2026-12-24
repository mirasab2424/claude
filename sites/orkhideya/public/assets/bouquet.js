// Букет в конструкторе второго сайта: те же жесты, что в scenes.js, но цветы из blooms.js. Рисуем, только когда сцена видна.
import { makeStage, buildBouquet, frameBouquet } from './blooms.js?v=5';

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
  /** Букет на прозрачном фоне, обрезанный по краям, для примерки на фото. turn — поворот вокруг оси. */
  const cutout = ({ turn = 0 } = {}) => {
    if (!g) return document.createElement('canvas');
    const r = stage.renderer, was = r.getPixelRatio(), W = 1000, H = 1250, r0 = g.rotation.y, sc = g.scale.x; g.rotation.y = turn; g.scale.setScalar(1); r.setPixelRatio(1); r.setSize(W, H, false); stage.camera.aspect = W / H; stage.camera.updateProjectionMatrix(); frameBouquet(stage.camera, g, 0.2); r.setClearColor(0, 0); stage.render();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0); const d = x.getImageData(0, 0, W, H).data; let L = W, t = H, R = 0, b = 0; for (let y = 0; y < H; y += 2) for (let i = 0; i < W; i += 2) if (d[(y * W + i) * 4 + 3] > 40) { L = Math.min(L, i); R = Math.max(R, i); t = Math.min(t, y); b = Math.max(b, y); }
    r.setPixelRatio(was); stage.resize(); g.rotation.y = r0; g.scale.setScalar(sc); aim(); l.invalidate(); if (R <= L) return c; const o = document.createElement('canvas'); o.width = R - L + 4; o.height = b - t + 4; o.getContext('2d').drawImage(c, -L + 2, -t + 2); return o;
  };
  return { snapshot, cutout, update(spec) { clearTimeout(timer); timer = setTimeout(() => rebuild(spec), g ? 130 : 0); } };
}
