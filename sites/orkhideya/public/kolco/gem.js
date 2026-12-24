// Огранённый камень: выпуклый многогранник из плоскостей. Шейдер ведёт луч внутри камня от грани к грани, поэтому блеск меняется, как у настоящего.
import { THREE } from '../assets/blooms.js?v=4';
const { sin, cos, PI, hypot, abs, min, max, atan2 } = Math, TAU = PI * 2, rad = PI / 180;
const norm = ([x, y, z]) => { const l = hypot(x, y, z); return [x / l, y / l, z / l]; };
/** Плоскость с наклоном tilt (0 — лицом вверх), азимутом a, проходящая через точку p. */
const face = (a, tilt, p) => { const n = [sin(tilt) * cos(a), cos(tilt), sin(tilt) * sin(a)]; return [...n, n[0] * p[0] + n[1] * p[1] + n[2] * p[2]]; };
const ring = (n, off, tilt, r, y) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * TAU; return face(a, tilt * rad, [cos(a) * r, y, sin(a) * r]); });
/** Огранки: рундист радиуса 1 на высоте 0, площадка сверху. */
const CUTS = {
  round: () => [[0, 1, 0, 0.32], ...ring(8, 0, 33, 1, 0.04), ...ring(8, 0.5, 21, 0.62, 0.3), ...ring(16, 0.5, 41, 1, 0.035), ...ring(16, 0.5, 90, 1, 0), ...ring(16, 0.5, 138.5, 1, -0.035), ...ring(8, 0, 139.6, 1, -0.035)],
  oval: () => CUTS.round().map(([x, y, z, d]) => { const n = [x / 1.28, y, z], l = hypot(...n); return [n[0] / l, n[1] / l, n[2] / l, d / l]; }),
  cushion: () => { const q = []; for (const [tilt, r, y] of [[90, 0.96, 0], [38, 0.96, 0.04], [24, 0.62, 0.29], [132, 0.96, -0.04], [144, 0.6, -0.42]]) q.push(...ring(4, 0, tilt, r, y)); for (const [tilt, r, y] of [[90, 1.13, 0], [33, 1.13, 0.04], [137, 1.13, -0.04]]) q.push(...ring(4, 0.5, tilt, r, y)); for (const [tilt, r, y] of [[90, 1.05, 0], [37, 1.05, 0.04], [134, 1.05, -0.04]]) q.push(...ring(8, 0.5, tilt, r, y)); return [[0, 1, 0, 0.34], ...q]; },
  emerald: () => { const q = [[0, 1, 0, 0.27]], w = [1.18, 0.84]; for (let k = 0; k < 4; k++) { const a = k * PI / 2, r = w[k % 2]; for (const [tilt, s, y] of [[90, 1, 0], [50, 1, 0.04], [36, 0.93, 0.13], [22, 0.83, 0.21], [128, 1, -0.04], [138, 0.8, -0.32], [150, 0.5, -0.58]]) q.push(face(a, tilt * rad, [cos(a) * r * s, y, sin(a) * r * s])); } for (let k = 0; k < 4; k++) { const a = atan2([1, 1, -1, -1][k], [1, -1, -1, 1][k]), r = 1.18; for (const [tilt, s, y] of [[90, 1, 0], [48, 1, 0.04], [32, 0.88, 0.16], [131, 1, -0.04], [144, 0.7, -0.4]]) q.push(face(a, tilt * rad, [cos(a) * r * s, y, sin(a) * r * s])); } return q; },
};
export const cuts = Object.keys(CUTS), planes = (cut) => CUTS[cut]();
/** Грани многогранника: вершины — тройные пересечения плоскостей. */
export function hull(P) {
  const V = P.map(() => []), n = P.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const [a, b, c, d] = P[i], [e, f, g, h] = P[j], [l, m, o, p] = P[k], D = a * (f * o - g * m) - b * (e * o - g * l) + c * (e * m - f * l); if (abs(D) < 1e-7) continue;
    const x = (d * (f * o - g * m) - b * (h * o - g * p) + c * (h * m - f * p)) / D, y = (a * (h * o - g * p) - d * (e * o - g * l) + c * (e * p - h * l)) / D, z = (a * (f * p - h * m) - b * (e * p - h * l) + d * (e * m - f * l)) / D;
    if (P.some((q) => q[0] * x + q[1] * y + q[2] * z > q[3] + 1e-5)) continue; for (const q of [i, j, k]) if (!V[q].some((v) => hypot(v[0] - x, v[1] - y, v[2] - z) < 1e-4)) V[q].push([x, y, z]);
  }
  return P.map((p, i) => { const v = V[i]; if (v.length < 3) return null; const m = [0, 1, 2].map((k) => v.reduce((s, x) => s + x[k], 0) / v.length), N = p.slice(0, 3), t = norm(v[0].map((x, k) => x - m[k])), b = [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]], ang = (x) => { const d = x.map((q, k) => q - m[k]); return atan2(d[0] * b[0] + d[1] * b[1] + d[2] * b[2], d[0] * t[0] + d[1] * t[1] + d[2] * t[2]); }; return { p, v: v.sort((x, y) => ang(x) - ang(y)) }; }).filter(Boolean);
}
const made = new Map(); export function geometry(cut) {
  if (made.has(cut)) return made.get(cut); const F = hull(planes(cut)), p = [], n = []; for (const { p: q, v } of F) for (let i = 1; i < v.length - 1; i++) for (const x of [v[0], v[i], v[i + 1]]) { p.push(...x); n.push(q[0], q[1], q[2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.userData.planes = F.map((f) => new THREE.Vector4(...f.p)); made.set(cut, g); return g;
}
/** Цвет: какая доля света остаётся на единицу пути внутри камня. */
export const STONE = { diamond: ['#ffffff', 2.42], sapphire: ['#2f62e8', 1.9], emerald: ['#1fae68', 1.85], ruby: ['#e8173f', 1.9], pink: ['#ff9fc4', 2.2] };
export function gem(cut, stone) {
  const geo = geometry(cut), P = geo.userData.planes, [tint, ior] = STONE[stone], U = { uP: { value: P }, uCam: { value: new THREE.Vector3() }, uM: { value: new THREE.Matrix3() }, uTint: { value: new THREE.Color(tint) }, uIor: { value: ior }, uLight: { value: 1 }, uT: { value: 0 }, uFire: { value: stone === 'diamond' ? 1 : 0.4 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP, vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `#define N ${P.length}
varying vec3 vP, vN; uniform vec4 uP[N]; uniform vec3 uCam, uTint; uniform mat3 uM; uniform float uIor, uLight, uT, uFire;
float lamp(vec3 d, vec3 l, float a, float b){ return smoothstep(a, b, dot(d, normalize(l))); }
/* студия вокруг камня: тёмная комната и несколько резких ламп, от них и идут вспышки */
float room(vec3 q){ vec3 d=normalize(uM*q); float s=.16+.95*smoothstep(-.15,.75,d.y)*(.62+.38*sin(d.x*5.+1.)*cos(d.z*5.))+.2*smoothstep(.1,-1.,d.y);
  s+=2.6*lamp(d,vec3(-.6,.9,.55),.93,.955)+2.2*lamp(d,vec3(.8,.75,.35),.95,.97)+1.9*lamp(d,vec3(.1,1.,-.5),.955,.975)+1.6*lamp(d,vec3(-.95,.25,.1),.975,.988)+1.7*lamp(d,vec3(.35,.45,1.),.978,.989)+1.5*lamp(d,vec3(.9,.1,-.6),.97,.985)+1.2*lamp(d,vec3(-.2,.3,-1.),.965,.985)+1.1*lamp(d,vec3(-.5,.35,1.),.985,.992);
  s*=.72+.28*sin(d.x*9.+uT*.7)*sin(d.z*8.-uT*.5); return s; }
void main(){
  vec3 I=normalize(vP-uCam), n=normalize(vN); float c=max(0.,-dot(I,n)), f0=pow((uIor-1.)/(uIor+1.),2.), fr=f0+(1.-f0)*pow(1.-c,5.); vec3 col=vec3(room(reflect(I,n))*fr);
  vec3 d=refract(I,n,1./uIor), p=vP, thr=vec3(1.-fr); float go=0.;
  for(int b=0;b<6;b++){ float t=1e4; vec3 m=vec3(0.,1.,0.); for(int i=0;i<N;i++){ float k=dot(uP[i].xyz,d); if(k>1e-4){ float q=(uP[i].w-dot(uP[i].xyz,p))/k; if(q>1e-3&&q<t){ t=q; m=uP[i].xyz; } } }
    if(t>9e3) break; p+=d*t; thr*=pow(uTint,vec3(t*.5)); float k=dot(d,m); vec3 e=vec3(0.); float w=.035*uFire;
    vec3 r=refract(d,-m,uIor-w), g=refract(d,-m,uIor), z=refract(d,-m,uIor+w*1.6); float fe=1.; if(dot(g,g)>.01){ fe=f0+(1.-f0)*pow(1.-clamp(dot(g,m),0.,1.),5.); }
    if(dot(r,r)>.01) e.r=room(r); if(dot(g,g)>.01) e.g=room(g); if(dot(z,z)>.01) e.b=room(z); if(b>0) col+=thr*e*(1.-fe); else col+=thr*e*(1.-fe)*.55; thr*=fe; d=reflect(d,m); }
  col+=thr*room(d)*.35; col*=uLight; col=1.-exp(-col*1.5); gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(geo, mat), inv = new THREE.Matrix4(); m.castShadow = true; m.onBeforeRender = (r, s, cam) => { inv.copy(m.matrixWorld).invert(); U.uCam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); U.uM.value.setFromMatrix4(m.matrixWorld); }; m.userData.u = U; return m;
}
