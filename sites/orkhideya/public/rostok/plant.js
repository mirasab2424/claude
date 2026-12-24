// Растение, которое растёт: grow(0) — голая земля, grow(1) — распустившийся цветок. Стебли строятся по кривой, листья разворачиваются по дороге, бутоны открываются последними. Земля — y = 0.
import { THREE, geometry, petalMaterial, greenMaterial, living, rng } from '../assets/blooms.js?v=4';
const { sin, cos, PI, min, max, abs, sqrt } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

/** Оттенок → настоящий цвет каждого вида. */
export const HUE = {
  red: { rose: 'red', orchid: 'magenta', tulip: 'red', lily: 'orange', peony: 'crimson', sunflower: 'yellow', camomile: 'white' },
  blush: { rose: 'pink', orchid: 'blush', tulip: 'pink', lily: 'pink', peony: 'blush', sunflower: 'lemon', camomile: 'white' },
  white: { rose: 'white', orchid: 'white', tulip: 'white', lily: 'white', peony: 'white', sunflower: 'lemon', camomile: 'white' },
  lilac: { rose: 'mauve', orchid: 'magenta', tulip: 'purple', lily: 'pink', peony: 'pink', sunflower: 'yellow', camomile: 'white' },
  sunny: { rose: 'yellow', orchid: 'lemon', tulip: 'yellow', lily: 'orange', peony: 'coral', sunflower: 'yellow', camomile: 'white' },
};
/** Какие оттенки у вида действительно разные. */
export const huesOf = (plant, tones) => tones.filter((t, i) => tones.findIndex((x) => HUE[x][plant] === HUE[t][plant]) === i);

/* бутон: лепестки подняты к оси и чуть закручены; uOpen 0 — закрыт, 1 — раскрыт */
const FOLD = `uniform float uOpen;
void foldAngles(vec3 p, out float len, out float a0, out float a1, out float phi, out float k){ float r=length(p.xz); len=length(p); a0=atan(p.y,r); phi=atan(p.z,p.x); k=(1.-uOpen)*smoothstep(.03,.3,len); a1=mix(a0,1.12+.26*a0,k); }
vec3 foldP(vec3 p){ float l,a,b,f,k; foldAngles(p,l,a,b,f,k); float L=l*mix(1.,.95,k), g=f+k*1.5*l; return vec3(cos(b)*cos(g),sin(b),cos(b)*sin(g))*L; }
vec3 foldN(vec3 p, vec3 n){ float l,a,b,f,k; foldAngles(p,l,a,b,f,k); float g=f+k*1.5*l, d=b-a; vec3 e=vec3(cos(f),0.,sin(f)), s=vec3(-sin(f),0.,cos(f)); float x=dot(n,e), y=n.y, z=dot(n,s); vec3 E=vec3(cos(g),0.,sin(g)), S=vec3(-sin(g),0.,cos(g)); return E*(x*cos(d)-y*sin(d))+vec3(0.,1.,0.)*(x*sin(d)+y*cos(d))+S*z; }
`;
/** Насколько сложен бутон: у чашевидных цветов лепестки и так стоят, их складывать почти не нужно. */
const SHUT = { rose: 0.3, orchid: 0.12, tulip: 0.72, sunflower: 0.05, lily: 0.1, peony: 0.42, camomile: 0.35 };
const depthBase = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
function blooming(open, depth) {
  const m = (depth ? depthBase : petalMaterial).clone(); m.onBeforeCompile = (s) => { if (!depth) living(s); s.uniforms.uOpen = open; if (!depth) s.uniforms.uGreen = open.green;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FOLD).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = foldN(position, objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = foldP(position);');
    // молодой бутон зеленоватый, цвет приходит вместе с раскрытием
    if (!depth) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGreen;').replace('#include <lights_physical_fragment>', '{ float lum=dot(diffuseColor.rgb,vec3(.35,.5,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.3,.07)*(.62+.75*lum)+diffuseColor.rgb*.07,1.-smoothstep(.12,.72,uGreen)); }\n#include <lights_physical_fragment>'); };
  m.customProgramCacheKey = () => (depth ? 'rostok-depth' : 'rostok-bloom'); return m;
}

/* листья: [глубина, тело, край] */
const GREEN = { rose: ['#17351f', '#2a5c33', '#4a7d44'], orchid: ['#163a22', '#2b6535', '#4d8a48'], tulip: ['#2a5240', '#4d8166', '#86ad8a'], lily: ['#1f4a24', '#3d7a36', '#6fa04e'], sunflower: ['#23491f', '#44792f', '#7ba14a'], peony: ['#1a3f22', '#336a35', '#5a8f4a'], camomile: ['#33602a', '#558a3c', '#8cb35e'] };
/** Лист от черешка вдоль +X: длина 1, ширина w, подъём up и изгиб bend в радианах; teeth — зубчики, fold — жёлоб, wave — волна. */
function leaf({ w, up, bend, m = 0.42, k = 1, teeth = 0, fold = 0.3, wave = 0, stalk = 0 }, pal) {
  const p = [], c = [], s = [], id = [], N = 26, M = 10, P = pal.map(C); let x = 0, y = 0;
  for (let j = 0; j <= N; j++) {
    const v = j / N, e = up - bend * v ** 1.3, q = stalk ? max(0, (v - stalk) / (1 - stalk)) : v; if (j) { x += cos(e) / N; y += sin(e) / N; }
    const edge = q <= 0 ? 0 : q < m ? sin((q / m) * PI / 2) ** 0.75 : max(0, 1 - ((q - m) / (1 - m)) ** 1.9) ** k, W = max(0.012 * (1 - v * 0.6), w * edge * (1 + (teeth ? 0.09 * (abs(((q * teeth) % 1) * 2 - 1) - 0.5) : 0)));
    for (let i = 0; i <= M; i++) { const u = (i / M) * 2 - 1, h = fold * abs(u) * W + wave * sin(v * 13 + u * 2) * u * u * W; p.push(x - sin(e) * h, y + cos(e) * h, u * W); const g = lerp(lerp(P[0], P[1], min(1, v * 2.4)), P[2], ss(0.55, 1, v) * 0.5 + ss(0.09, 0, abs(u)) * 0.55); c.push(...g); s.push(u, v, mix(0.62, 1, min(1, v * 2.5)), 0.95); }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + M + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(s, 4)); g.setIndex(id); g.computeVertexNormals(); return g;
}
/** Стебель, который удлиняется: труба по началу кривой. */
function stem(pts, r0, r1, pal) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), N = 44, M = 9, n = (N + 1) * (M + 1), p = new Float32Array(n * 3), nr = new Float32Array(n * 3), c = [], s = [], id = [], P = pal.map(C), tn = V(), a = V(), b = V(), q = V();
  for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { c.push(...lerp(P[1], P[2], 0.25 + 0.45 * (j / N))); s.push((i / M) * 2 - 1, j / N, mix(0.55, 1, min(1, (j / N) * 5)), 0); }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const x = j * (M + 1) + i, y = x + M + 1; id.push(x, y, x + 1, x + 1, y, y + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(s, 4)); g.setIndex(id); cv.arcLengthDivisions = 160;
  return { g, cv, set(f) { for (let j = 0; j <= N; j++) { const v = j / N, t = min(1, v * f); cv.getPointAt(t, q); cv.getTangentAt(t, tn); a.set(1, 0, 0).addScaledVector(tn, -tn.x).normalize(); b.crossVectors(tn, a); const r = mix(r0, r1, v) * mix(0.45, 1, f) * sqrt(max(0, 1 - v ** 16)); for (let i = 0; i <= M; i++) { const w = (i / M) * TAU, x = cos(w), y = sin(w), k = (j * (M + 1) + i) * 3; nr[k] = a.x * x + b.x * y; nr[k + 1] = a.y * x + b.y * y; nr[k + 2] = a.z * x + b.z * y; p[k] = q.x + nr[k] * r; p[k + 1] = q.y + nr[k + 1] * r; p[k + 2] = q.z + nr[k + 2] * r; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}

/** Как устроено растение. stems: кривая, толщина, когда растёт [от, до]; heads: где на стебле, размер, куда смотрит; on: листья [место на стебле, поворот, длина, вид]; base: листья от земли [поворот, длина, вид, от, до]. */
const R3 = (a, r) => [cos(a) * r, sin(a) * r];
function plan(kind) {
  const L = { rose: { w: 0.32, up: 0.45, bend: 1.0, teeth: 11, fold: 0.22, stalk: 0.1 }, orchid: { w: 0.19, up: 0.85, bend: 1.45, m: 0.55, k: 0.6, fold: 0.42 }, tulip: { w: 0.13, up: 1.42, bend: 0.75, m: 0.4, fold: 0.6, wave: 0.5 }, lily: { w: 0.11, up: 0.7, bend: 1.25, m: 0.35, fold: 0.35 }, sunflower: { w: 0.46, up: 0.5, bend: 1.15, m: 0.24, teeth: 9, fold: 0.16, stalk: 0.2, wave: 0.12 }, peony: { w: 0.17, up: 0.55, bend: 0.9, m: 0.45, fold: 0.25 }, camomile: { w: 0.05, up: 0.8, bend: 0.9, m: 0.5, fold: 0.2 } }[kind], out = { leaf: L, base: [], stems: [] };
  const S = (pts, r, span, heads, on = []) => out.stems.push({ pts, r, span, heads, on });
  if (kind === 'rose') {
    const tri = (t, a, l) => [[t, a, l], [t, a + 0.85, l * 0.72], [t, a - 0.85, l * 0.72]];
    S([[0, -0.1, 0], [0.05, 0.75, 0.03], [-0.05, 1.6, 0], [0.04, 2.42, 0.08]], [0.045, 0.03], [0, 0.84], [[1, 1.0, [0.06, 1, 0.42], 0]], [...tri(0.17, 4.2, 0.74), ...tri(0.29, 0.5, 0.86), ...tri(0.42, 2.9, 0.88), ...tri(0.55, 5.2, 0.8), ...tri(0.68, 1.3, 0.7), ...tri(0.8, 3.6, 0.52)]);
    S([[0.04, -0.1, 0.05], [0.3, 0.6, 0.12], [0.56, 1.2, 0.2], [0.66, 1.72, 0.3]], [0.032, 0.022], [0.16, 0.9], [[1, 0.74, [0.4, 1, 0.55], 0.05]], [...tri(0.36, 0.2, 0.74), ...tri(0.56, 4.6, 0.68), ...tri(0.76, 1.0, 0.54)]);
    S([[-0.04, -0.1, 0.02], [-0.26, 0.55, 0.1], [-0.56, 1.05, 0.12], [-0.72, 1.45, 0.24]], [0.03, 0.02], [0.24, 0.94], [[1, 0.6, [-0.45, 1, 0.5], 0.1]], [...tri(0.4, 3.2, 0.72), ...tri(0.6, 5.0, 0.62), ...tri(0.78, 2.2, 0.5)]);
  }
  if (kind === 'orchid') {
    out.base = [[0.35, 1.3, 0, 0.3], [2.8, 1.35, 0.06, 0.38], [5.5, 1.05, 0.14, 0.46], [3.9, 1.1, 0.2, 0.5], [1.7, 0.95, 0.24, 0.55]]; const row = (n, a, b, s0) => Array.from({ length: n }, (_, i) => [mix(a, b, i / (n - 1)), s0 * mix(1.05, 0.78, i / n), [(i % 2 ? 0.24 : -0.2), 0.1, 1], i * 0.018, i % 2 ? 0.07 : -0.07]);
    S([[0.04, 0, 0.02], [0.2, 1.0, 0.04], [0.14, 1.95, 0.08], [-0.34, 2.5, 0.18], [-1.02, 2.22, 0.34]], [0.03, 0.018], [0.28, 0.86], row(6, 0.5, 0.96, 0.6)); S([[-0.05, 0, 0.02], [-0.06, 0.7, 0.05], [0.24, 1.4, 0.14], [0.72, 1.56, 0.28], [1.12, 1.18, 0.4]], [0.028, 0.017], [0.36, 0.9], row(4, 0.56, 0.96, 0.52));
  }
  if (kind === 'tulip') { out.base = [[0.4, 1.35, 0, 0.42], [2.5, 1.5, 0.05, 0.5], [4.3, 1.3, 0.1, 0.55], [5.4, 1.15, 0.16, 0.6], [1.5, 1.05, 0.2, 0.62]]; [[0.02, 0.02, 2.15, 0, 0], [0.38, 0.14, 1.75, 0.08, 0.04], [-0.42, 0.1, 1.85, 0.12, 0.06], [0.12, 0.34, 1.4, 0.18, 0.1], [-0.1, -0.32, 1.6, 0.2, 0.12]].forEach(([x, z, h, a, d]) => S([[x * 0.35, -0.1, z * 0.35], [x * 0.7, h * 0.4, z * 0.7], [x * 1.15, h * 0.75, z * 1.1], [x * 1.4, h, z * 1.4]], [0.042, 0.034], [a, 0.86 + d * 0.4], [[1, 0.86, [x * 0.7, 1, z * 0.6 + 0.12], d]])); }
  if (kind === 'sunflower') S([[0, -0.1, 0], [0.05, 0.8, 0], [-0.03, 1.7, 0.02], [0.02, 2.42, 0.1], [0.03, 2.6, 0.28]], [0.075, 0.05], [0, 0.85], [[1, 1.12, [0.05, 0.34, 1], 0]], [[0.13, 0.3, 0.9], [0.22, 3.3, 1.05], [0.32, 5.5, 1.12], [0.42, 2.1, 1.1], [0.52, 0.2, 1.04], [0.62, 3.7, 0.94], [0.72, 5.6, 0.8], [0.82, 1.6, 0.62]]);
  if (kind === 'lily') { S([[0, -0.1, 0], [0.03, 0.8, 0], [-0.02, 1.6, 0], [0.02, 2.2, 0.06]], [0.045, 0.03], [0, 0.78], [[1, 0.78, [0.05, 0.85, 0.8], 0]], Array.from({ length: 17 }, (_, i) => [0.1 + i * 0.044, i * 2.4, mix(0.78, 0.42, i / 16)])); for (const [y, x, z, h, s, d] of [[1.72, 0.62, 0.3, 2.02, 0.68, 0.05], [1.62, -0.66, 0.32, 1.86, 0.66, 0.08], [1.85, 0.1, -0.5, 2.3, 0.56, 0.12]]) S([[0, y, 0], [x * 0.3, y + 0.2, z * 0.3], [x * 0.7, mix(y, h, 0.86), z * 0.72], [x, h, z]], [0.024, 0.02], [0.52, 0.9], [[1, s, [x * 1.2, 0.5, z + 0.5], d]]); }
  if (kind === 'peony') { const tri = (t, a, l) => [[t, a, l], [t, a + 0.7, l * 0.86], [t, a - 0.7, l * 0.86], [t, a + 1.3, l * 0.6], [t, a - 1.3, l * 0.6]];
    S([[0, -0.1, 0], [0.04, 0.7, 0], [0, 1.4, 0.02], [0.02, 1.95, 0.12]], [0.05, 0.036], [0, 0.84], [[1, 0.98, [0.05, 1, 0.55], 0]], [...tri(0.2, 4.6, 0.8), ...tri(0.34, 0.7, 0.92), ...tri(0.5, 3.0, 0.92), ...tri(0.66, 5.2, 0.82), ...tri(0.82, 1.9, 0.62)]);
    S([[0.05, -0.1, 0.04], [0.32, 0.5, 0.1], [0.6, 0.95, 0.18], [0.76, 1.32, 0.3]], [0.036, 0.028], [0.12, 0.9], [[1, 0.76, [0.5, 1, 0.6], 0.06]], [...tri(0.4, 6.0, 0.78), ...tri(0.7, 0.9, 0.66)]); S([[-0.05, -0.1, 0.02], [-0.3, 0.5, 0.08], [-0.6, 1.0, 0.1], [-0.8, 1.42, 0.2]], [0.036, 0.026], [0.18, 0.94], [[1, 0.66, [-0.5, 1, 0.55], 0.1]], [...tri(0.4, 3.0, 0.78), ...tri(0.7, 2.0, 0.66)]); }
  if (kind === 'camomile') for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.5, r = 0.09 + 0.7 * sqrt(i / 10), h = mix(1.95, 1.05, i / 10) + 0.16 * sin(i * 5.1), [x, z] = R3(a, r); S([[x * 0.3, -0.1, z * 0.3], [x * 0.45, h * 0.4, z * 0.45], [x * 0.85, h * 0.78, z * 0.85], [x, h, z]], [0.02, 0.015], [0.015 * i, 0.8 + 0.012 * i], [[1, mix(0.58, 0.44, i / 10), [x * 0.5, 0.75, z * 0.4 + 0.55], 0.01 * i]], Array.from({ length: 7 }, (_, j) => [0.12 + j * 0.115, j * 2.4 + i, 0.4 - j * 0.03])); }
  return out;
}

/** g — группа, grow(q) — вырастить до доли q, height — высота взрослого растения. */
export function buildPlant(kind, tone, light = false) {
  const g = new THREE.Group(), own = [], pal = GREEN[kind], P = plan(kind), lg = [0, 1, 2].map((i) => leaf({ ...P.leaf, up: P.leaf.up + (i - 1) * 0.1, bend: P.leaf.bend * (1 + (i - 1) * 0.16) }, pal)), R = rng(kind.length * 13 + 3), parts = []; own.push(...lg);
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; }; let li = 0, top = 0;
  /** Лист: сначала прижат вверх и мал, потом отворачивается и растёт. */
  const addLeaf = (at, a, len, from, to) => { const m = mesh(lg[li++ % 3], greenMaterial), roll = (R() - 0.5) * 0.3; m.rotation.order = 'YZX'; parts.push((q, f) => { const s = ss(from, to, q); m.visible = s > 0.01; if (!m.visible) return; if (typeof at === 'function') { const p = at(f); if (!p) { m.visible = false; return; } m.position.copy(p); } m.rotation.set(roll, a, mix(0.95, 0, ss(0, 0.8, s))); m.scale.set(len * s, len * s, len * mix(0.35, 1, s) * s); }); return m; };
  for (const [a, len, from, to] of P.base) addLeaf(() => V(cos(a) * 0.05, 0, -sin(a) * 0.05), a, len, from, to);
  for (const { pts, r, span: [from, to], heads, on } of P.stems) {
    const st = stem(pts, r[0], r[1], pal), m = mesh(st.g, greenMaterial), reach = (q) => ss(from, to, q) ** 0.9; own.push(st.g); parts.push((q) => { const f = reach(q); m.visible = f > 0.003; if (m.visible) st.set(f); });
    for (const [t, a, len] of on) { const start = from + (to - from) * mix(0.1, 0.8, t); addLeaf(() => (reach(q0) > t - 0.02 ? st.cv.getPointAt(min(t, reach(q0))) : null), a, len, start, min(0.97, start + 0.24)); }
    for (const [t, s, face, late, dx = 0] of heads) { const open = { value: 0, green: { value: 0 } }, mat = blooming(open), h = mesh(geometry(kind, HUE[tone][kind], (li + heads.indexOf(heads.find((x) => x[0] === t))) % 3, light), mat); h.customDepthMaterial = blooming(open, true); own.push(mat, h.customDepthMaterial); const dir = V(...face).normalize(), up = new THREE.Quaternion(), turn = R() * 6, tan = V(), spin = new THREE.Quaternion().setFromAxisAngle(UP, kind === 'orchid' ? (R() - 0.5) * 0.3 : turn), end = st.cv.getPointAt(t); top = max(top, end.y + s * 0.62);
      parts.push((q) => { const f = reach(q), show = ss(from + (to - from) * mix(0.42, 0.62, t), 0.88 + late * 0.5, q); h.visible = f > t - 0.03 && show > 0.01 || (t === 1 && show > 0.01); if (!h.visible) return; const o = ss(0.76 + late, 0.985 - (0.12 - late) * 0.1, q), u = min(t, f); st.cv.getPointAt(u, h.position); st.cv.getTangentAt(u, tan); if (dx) { h.position.x += dx; h.position.z += 0.1; h.position.y -= 0.03; } h.quaternion.setFromUnitVectors(UP, tan.lerp(dir, mix(0.25, 1, max(o, show * 0.4))).normalize()).multiply(spin); up.identity(); open.value = mix(SHUT[kind], 1, o); open.green.value = o; h.position.addScaledVector(dir, (kind === 'sunflower' ? 0.1 : 0.03) * s); h.scale.setScalar(s * mix(0.24, 0.7, show) * mix(1, 1.43, o)); }); }
  }
  let q0 = 0; const grow = (q) => { q0 = min(1, max(0, q)); for (const f of parts) f(q0); };
  return { g, grow, height: top, dispose() { own.forEach((x) => x.dispose()); } };
}
