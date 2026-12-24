// Салют: WebGL2 без библиотек. Каждая искра — функция времени, поэтому любой кадр можно нарисовать сразу: для картинки, видео и перемотки.
import { PLACES, paint } from './places.js?v=1';
/** Цвета залпов (по кругу) и имени. */
const PAL = {
  gold: { name: ['#ffcf73', '#fff0c4'], set: [['#ffb648', '#ffe7a8'], ['#fff1cf', '#ffc566'], ['#ff9c3a', '#ffd98a'], ['#ffe9b8', '#ff8f4a']] },
  rose: { name: ['#ff9fc0', '#ffe3ea'], set: [['#ff4f8b', '#ffb3cb'], ['#ffd1dc', '#ff6d9d'], ['#e0367e', '#ffc38a'], ['#ffe6d8', '#ff7aa8']] },
  ice: { name: ['#b9dcff', '#ffffff'], set: [['#6fb4ff', '#e6f3ff'], ['#ffffff', '#8fc4ff'], ['#9a8cff', '#dcd6ff'], ['#7fe3f0', '#ffffff']] },
  garden: { name: ['#ffd98f', '#fff4d8'], set: [['#ff5f86', '#ffd0a0'], ['#9b7bff', '#ffd4f2'], ['#58d6a4', '#f6ffd0'], ['#ffb14d', '#fff0b8'], ['#5fa8ff', '#e2f1ff']] },
  tulip: { name: ['#ffc27a', '#fff0d2'], set: [['#ff3f3a', '#ffc06a'], ['#ffcb3d', '#ff6a3c'], ['#ff6f4f', '#ffe1a0'], ['#ff2f5e', '#ffb0a0']] },
};
const KIND = { peony: 0, chrys: 1, willow: 2, palm: 3, ring: 4, heart: 5, flower: 6, rise: 9, name: 10, dust: 11 }, LIFE = { peony: 2.3, chrys: 2.9, willow: 3.9, palm: 2.9, ring: 2.5, heart: 2.9, flower: 3.0 };
const N = 460, SEG = 9, hex = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2), rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- шейдеры ---------- */
const MOVE = `precision highp float;
layout(location=0) in vec2 a_v; layout(location=1) in vec3 a_dir; layout(location=2) in vec4 a_r;
uniform vec2 u_at; uniform float u_R,u_t,u_kind,u_life,u_up,u_gain,u_px; uniform vec3 u_c1,u_c2; uniform vec4 u_view; uniform vec4 u_rot;
out vec4 v_c; out float v_x;
vec3 turn(vec3 p){ vec3 q=u_rot.xyz; return p+2.*cross(q,cross(q,p)+u_rot.w*p); }
vec2 figure(float a){ if(u_kind<5.5){ float s=sin(a); return vec2(16.*s*s*s,13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.4)/15.5; } float r=.36+.64*abs(cos(a*2.5)); return vec2(cos(a+1.5708),sin(a+1.5708))*r; }
vec2 fly(float t){
  if(u_kind>9.5){ if(u_kind>10.5){ float p=.9+a_r.y*1.5,f=fract(t/p+a_r.x); return a_dir.xy*u_R+vec2((a_r.z-.5)*.24*f,-.95*f*f-.06*f); } float q=1.-exp(-(2.2+a_r.z*1.5)*max(t,0.)); return a_dir.xy*u_R*q+vec2(0.,.55*sin(3.1416*min(q,1.))*(a_r.w-.3)); }
  if(u_kind>8.5){ float b=a_r.x*u_up,h=min(b,u_up)/u_up,e=1.-pow(1.-h,1.8); vec2 p=vec2(sin(h*9.+u_rot.x*6.)*.02,-u_R*(1.-e)); float s=max(0.,t-b); return p+vec2((a_r.y-.5)*.35,-.1-a_r.z*.35)*s+vec2(0.,-.5*s*s); }
  float K=u_kind>1.5&&u_kind<2.5?1.5:u_kind>2.5&&u_kind<3.5?1.7:2.5, G=u_kind>1.5&&u_kind<2.5?1.05:u_kind>2.5&&u_kind<3.5?.9:.62, q=1.-exp(-K*t); vec3 d;
  if(u_kind>4.5){ float a=a_r.x*6.2832; d=vec3(figure(a),(a_r.y-.5)*.05); if(u_kind>5.5&&a_r.z>.76) d=vec3(vec2(cos(a),sin(a))*.2*sqrt(a_r.y),0.); d=turn(d)*(1.+(a_r.w-.5)*.05); }
  else if(u_kind>3.5&&a_r.z>.62){ float a=a_r.x*6.2832; d=turn(vec3(cos(a),0.,sin(a)))*(1.3+a_r.w*.04); }
  else { float v=u_kind<.5?.9+.12*a_r.w:u_kind<1.5?.84+.2*a_r.w:u_kind>3.5?.62+.06*a_r.w:.72+.34*a_r.w; if(u_kind>2.5&&u_kind<3.5){ float id=floor(a_r.x*17.); d=normalize(vec3(cos(id*2.4),.25+.6*fract(id*.618),sin(id*2.4)))+(a_dir*.05); } else d=a_dir; d=turn(d)*v; }
  vec2 p=d.xy*(1.+d.z*.12)*u_R*q; float f=G*u_R*(t-q/K)/K*1.15; return p-vec2(0.,f);
}
vec3 tint(float k,out float a){
  vec3 c=mix(u_c1,u_c2,smoothstep(.28,.62,k+(a_r.y-.5)*.12)); if(u_kind>5.5&&u_kind<6.5) c=a_r.z>.76?u_c2:u_c1; if(u_kind>3.5&&u_kind<4.5) c=a_r.z>.62?u_c2:u_c1; if(u_kind>1.5&&u_kind<2.5) c=mix(u_c2,vec3(1.,.5,.14),smoothstep(.1,.7,k));
  c=mix(c,vec3(1.),exp(-k*16.)*.75); a=(1.-smoothstep(.62,1.,k))*(1.+1.2*exp(-k*14.))*mix(.16,1.,smoothstep(0.,.4,u_t)); float tw=.5+.5*sin(u_t*(26.+a_r.y*30.)+a_r.x*50.);
  if(u_kind>1.5&&u_kind<2.5) a*=mix(1.,.35+1.1*tw*tw,smoothstep(.2,.5,k)); else a*=mix(1.,.2+1.5*tw*tw,smoothstep(.6,.85,k)*step(.45,a_r.w)); return c; }
vec4 clip(vec2 p){ return vec4((u_at+p-u_view.xy)/u_view.zw,0.,1.); }
float age(){ return u_kind>9.5?0.:u_life*(.72+.28*a_r.w); }`;
const V_TRAIL = `#version 300 es
${MOVE}
void main(){ float s=a_v.x,L=age(),TL=u_kind<.5?.42:u_kind<1.5?.85:u_kind<2.5?1.15:u_kind<3.5?.7:u_kind<4.5?.2:u_kind<8.?.16:.12; if(u_kind>9.5) TL=.34; if(u_kind>8.5&&u_kind<9.5) TL=.1;
  float t=u_t-s*TL,b=u_kind>8.5&&u_kind<9.5?a_r.x*u_up:0.; t=max(t,b); vec2 p=fly(t),q=fly(max(b,t-.02)),d=p-q; float l=length(d); d=l>1e-5?d/l:vec2(0.,1.); float a; float k=u_kind<8.?t/L:0.; vec3 c=tint(clamp(u_t/L,0.,1.),a); float w=u_px*(u_kind>2.5&&u_kind<3.5?2.6:1.45)*pow(1.-s,.55)+u_px*.35;
  if(u_kind>8.5&&u_kind<9.5){ float z=(u_t-b)/(.25+.4*a_r.w); c=vec3(1.,.62,.26); a=u_t<b?0.:max(0.,1.-z)*.9; }
  if(u_kind>9.5){ c=mix(u_c1,u_c2,a_r.y); a=(1.-smoothstep(.5,1.7,u_t))*1.1*mix(.1,1.,smoothstep(0.,.8,u_t)); }
  if(u_t<=b||a<=.002) { gl_Position=vec4(2.); return; } a*=pow(1.-s,1.7); v_c=vec4(c*a*u_gain,1.); v_x=a_v.y; gl_Position=clip(p+vec2(-d.y,d.x)*a_v.y*w); }`;
const V_HEAD = `#version 300 es
${MOVE}
uniform float u_scale;
void main(){ float a,L=age(); vec3 c; float z=1.7; vec2 p=fly(u_t); v_x=0.;
  if(u_kind>10.5){ float f=fract(u_t/(.9+a_r.y*1.5)+a_r.x); c=mix(u_c1,vec3(1.,.55,.2),f); a=(1.-f)*smoothstep(1.4,3.,u_t)*(.25+1.3*step(.5,fract(sin(floor(u_t*20.+a_r.x*90.))*43.7)))*.8; z=1.5; }
  else if(u_kind>9.5){ float tw=.5+.5*sin(u_t*(5.+a_r.y*9.)+a_r.x*40.); c=mix(u_c1,u_c2,tw*tw*.8+a_dir.z*.2); a=(.42+1.1*tw*tw*tw)*(.35+.65*a_dir.z)*(1.+2.*exp(-u_t*2.))*mix(.08,1.,smoothstep(0.,.9,u_t)); z=mix(1.5,2.3,a_dir.z)*(.8+.4*tw); }
  else if(u_kind>8.5){ if(u_t>u_up){ gl_Position=vec4(2.); return; } c=vec3(1.,.8,.5); a=gl_InstanceID<2?2.2:0.; float h=u_t/u_up,e=1.-pow(1.-h,1.8); p=vec2(sin(h*9.+u_rot.x*6.)*.02,-u_R*(1.-e)); z=2.4; }
  else { c=tint(clamp(u_t/L,0.,1.),a); a*=.9; if(u_kind>2.5&&u_kind<3.5) a*=.35; if(u_kind>4.5) z=2.3; if(u_t>L) a=0.; }
  if(a<=.002||u_t<=0.){ gl_Position=vec4(2.); return; } v_c=vec4(c*a*u_gain,1.); gl_Position=clip(p); gl_PointSize=max(2.,z*2.2*u_px*u_scale); }`;
const F_TRAIL = `#version 300 es
precision highp float; in vec4 v_c; in float v_x; out vec4 o; void main(){ float k=1.-abs(v_x); o=vec4(v_c.rgb*k*k*1.5,1.); }`;
const F_HEAD = `#version 300 es
precision highp float; in vec4 v_c; in float v_x; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float k=max(0.,1.-dot(q,q)); o=vec4(v_c.rgb*k*k*k*2.,1.); }`;
const V_QUAD = `#version 300 es
out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0.,1.); }`;
const F_DOWN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture(t,uv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); c+=texture(t,uv+d*px).rgb; } o=vec4(c/8.,1.); }`;
const F_UP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture(t,uv+vec2(-2.,0.)*px).rgb+texture(t,uv+vec2(2.,0.)*px).rgb+texture(t,uv+vec2(0.,2.)*px).rgb+texture(t,uv+vec2(0.,-2.)*px).rgb; c+=2.*(texture(t,uv+vec2(-1.,1.)*px).rgb+texture(t,uv+vec2(1.,1.)*px).rgb+texture(t,uv+vec2(1.,-1.)*px).rgb+texture(t,uv+vec2(-1.,-1.)*px).rgb); o=vec4(c/12.*k,1.); }`;
const F_OUT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S,B,L,G; uniform float hz,wat,time,asp,moon; uniform vec3 s0,s1,s2,gl; uniform vec2 unit;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08; }
vec3 sky(vec2 p,vec3 lit,bool lite){ float v=clamp((p.y-hz)/(1.-hz),0.,1.); vec3 c=mix(s2,s1,smoothstep(0.,.42,v)); c=mix(c,s0,smoothstep(.3,1.,v)); c+=gl*exp(-v*7.)*.5; vec2 q=p*unit; if(lite) return c+lit*.5; float dim=1./(1.+dot(lit,vec3(6.)));
  for(int i=0;i<2;i++){ vec2 g=q*(i==0?5.:9.)+float(i)*17.,id=floor(g),f=fract(g)-.5; float r=h1(id); vec2 d=(vec2(h1(id+3.),h1(id+9.))-.5)*.8; float s=smoothstep(.055,.0,length(f-d)*(i==0?1.:1.3)); c+=vec3(.8,.87,1.)*s*step(.72,r)*(.35+.65*sin(time*(.6+r*2.)+r*60.)*.5+.3)*smoothstep(0.02,.3,v)*dim*(i==0?.85:.45); }
  float sm=fbm(q*.55+vec2(time*.02,0.)); c+=lit*(.2+1.5*sm*sm); return c; }
vec3 world(vec2 p,float ks,float kb){ vec3 lit=texture(L,p).rgb*.15; vec4 g=texture(G,vec2(p.x,1.-p.y)); vec3 land=pow(g.rgb/max(g.a,.001),vec3(2.2)),near=texture(L,vec2(p.x,min(.95,p.y+.12))).rgb*.36; vec3 c=sky(p,lit,ks<.9); c=mix(c,land*(.62+near*5.)+near*.015,g.a); return c+(texture(S,p).rgb*ks+texture(B,p).rgb*kb)*(1.-g.a*.75); }
void main(){ vec3 c; if(uv.y>=hz||wat<.5) c=world(uv,1.,.3); else { float d=(hz-uv.y)/hz,z=1./(d+.035); vec2 q=vec2((uv.x-.5)*unit.x*(.6+z*.16),z*1.7); float w1=vn(q*vec2(2.2,2.6)+vec2(time*.18,time*.55))-.5,w2=vn(q*vec2(6.,5.2)-vec2(time*.22,-time*.8))-.5,w=w1*.6+w2*.22; c=vec3(0.); float up=hz+(hz-uv.y)*2.35; for(int i=0;i<5;i++){ float j=(float(i)-2.)/2.+(h1(gl_FragCoord.xy+float(i))-.5)*.5; vec2 p=vec2(uv.x+w*.05*d/asp*1.4+j*.0015,up+(w*.16+j*.05)*d); c+=world(clamp(p,vec2(.001),vec2(.999)),.4,.42); } c/=5.; vec3 lit=texture(L,vec2(uv.x,hz+.2)).rgb*.36; c=c*mix(.74,.36,d)*vec3(.82,.92,1.05)+lit*(.03+.16*max(0.,w))+vec3(.0025,.005,.012); c*=smoothstep(0.,.018,d)*.35+.65; }
  float vg=smoothstep(1.5,.35,length((uv-vec2(.5,.55))*vec2(min(asp,1.5),1.1))); c*=mix(.72,1.,vg); c=1.-exp(-c*1.45); c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.08); c=pow(max(c,0.),vec3(1./2.2)); c+=(h1(gl_FragCoord.xy+fract(time)*61.)-.5)/200.; o=vec4(c,1.); }`;

/* ---------- точки имени ---------- */
/** Имя превращается в точки: контур букв ярче, середина тусклее. Возвращает координаты при ширине 1. */
function letters(font, name) {
  const words = name.trim().split(/\s+/), line = (t) => { let x = 0; const at = []; [...t].forEach((c, i, a) => { const G = font.glyphs[c]; if (!G) { x += 260; return; } if (i) x += font.kern[a[i - 1] + c] || 0; at.push([G[1], x]); x += G[0]; }); return { at, w: x }; };
  const make = (rows) => { const ls = rows.map(line), w = Math.max(1, ...ls.map((l) => l.w)); return { ls, w, h: 1000 + (rows.length - 1) * 860 }; }, one = make([words.join(' ')]); let two = null;
  if (words.length > 1) { let best = null; for (let i = 1; i < words.length; i++) { const m = make([words.slice(0, i).join(' '), words.slice(i).join(' ')]); if (!best || m.w < best.w) best = m; } two = best; } return { one, two };
}
function dots({ ls, w, h }, count) {
  const S = 900 / Math.max(w * 1.08, h), pad = 40, cw = Math.ceil(w * S + pad * 2 + 90 * S), ch = Math.ceil((h + 500) * S + pad * 2), c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true });
  ls.forEach((l, i) => { for (const [d, x] of l.at) { g.setTransform(S, 0, 0, -S, pad + ((w - l.w) / 2 + x + 45) * S, pad + (900 + i * 860) * S); g.fill(new Path2D(d)); } });
  const a = g.getImageData(0, 0, cw, ch).data, on = (x, y) => x >= 0 && y >= 0 && x < cw && y < ch && a[(y * cw + x) * 4 + 3] > 127, edge = [], body = []; let x0 = cw, x1 = 0, y0 = ch, y1 = 0; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (on(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); (on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1) ? body : edge).push([x, y]); }
  const R = rng(5), mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, pick = (l, r) => { const cell = new Map(), out = []; for (const [x, y] of l) { const i = Math.floor(x / r), j = Math.floor(y / r); let ok = true; for (let p = -1; p < 2 && ok; p++) for (let q = -1; q < 2 && ok; q++) for (const [a1, b1] of cell.get((i + p) * 9999 + j + q) || []) if ((a1 - x) ** 2 + (b1 - y) ** 2 < r * r) { ok = false; break; } if (ok) { const k = i * 9999 + j; if (!cell.has(k)) cell.set(k, []); cell.get(k).push([x, y]); out.push([x, y]); } } return out; };
  mix(edge); mix(body); const r = Math.max(2.2, edge.length / (count * 0.62) * 0.8), E = pick(edge, r), I = pick(body, Math.max(r * 1.32, 3)), W = Math.max(1, x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, all = [...E.map((p) => [...p, 1]), ...I.map((p) => [...p, 0.4])];
  return { list: mix(all).map(([x, y, k]) => [(x - mx) / W, (my - y) / W, k]), ratio: (y1 - y0) / W };
}

/* ---------- сцена ---------- */
export async function createScene(canvas, fonts, { calm = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('нет WebGL2');
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), coarse = matchMedia('(pointer:coarse)').matches; gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
  const trail = prog(V_TRAIL, F_TRAIL), head = prog(V_HEAD, F_HEAD), down = prog(V_QUAD, F_DOWN), up = prog(V_QUAD, F_UP), final = prog(V_QUAD, F_OUT), none = gl.createVertexArray();
  const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }, strip = buffer(new Float32Array(Array.from({ length: (SEG + 1) * 2 }, (_, i) => [Math.floor(i / 2) / SEG, i % 2 ? 1 : -1]).flat()));
  const stars = (list) => { const b = buffer(new Float32Array(list.flat())), vao = (withStrip) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); if (withStrip) { gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); } gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(2, 1); return v; }; const s = { a: vao(true), b: vao(false), n: list.length, free() { gl.deleteBuffer(b); gl.deleteVertexArray(s.a); gl.deleteVertexArray(s.b); } }; return s; };
  const R0 = rng(3), ball = stars(Array.from({ length: N }, (_, i) => { const z = 1 - 2 * (i + 0.5) / N + (R0() - 0.5) * 0.05, a = i * 2.39996 + (R0() - 0.5) * 0.3, r = Math.sqrt(Math.max(0, 1 - z * z)); return [Math.cos(a) * r, z, Math.sin(a) * r, R0(), R0(), R0(), R0()]; }));
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };

  /* кадр w×h: буферы, фон и мера мира. area — куда поставить имя (пиксели холста) */
  function stage(w, h, area, st) {
    const asp = w / h, vh = asp > 0.76 ? 10 : 7.6 / asp, vw = vh * asp, u = h / vh, hz = asp > 0.76 ? 0.25 : 0.27, hy = Math.round(h * (1 - hz)), levels = [tex(w, h)]; for (let i = 1; i < 8; i++) { const a = Math.max(2, w >> i), b = Math.max(2, h >> i); levels.push(tex(a, b)); }
    const ground = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ground); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint(document.createElement('canvas'), st.place, w, h, hy, u, area.x + area.w / 2)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const o = { w, h, u, hz, vw, vh, levels, ground, place: st.place, cx: (area.x + area.w / 2) / u, base: vh * hz, reach: Math.min(area.w / u * 0.46, 7.4), sky: vh * (1 - hz), area };
    const parts = letters(fonts[st.font], st.name), roomW = Math.min(area.w / u * 0.92, 9.6), roomH = Math.min(area.h / u * 0.62, o.sky * 0.42), size = (m) => Math.min(roomW / m.w, roomH / (m.h * 0.86)), m = parts.two && size(parts.two) > size(parts.one) * 1.25 ? parts.two : parts.one, d = dots(m, coarse ? 900 : 1150), R = rng(8); o.nameW = Math.min(roomW, roomH / d.ratio); o.ny = Math.max(o.base + o.nameW * d.ratio / 2 + 0.5, vh - (area.y + area.h * 0.46) / u); o.nameH = o.nameW * d.ratio;
    o.name = stars(d.list.map(([x, y, k]) => [x, y, k, R(), R(), R(), R()])); o.free = () => { for (const l of levels) { gl.deleteTexture(l.t); gl.deleteFramebuffer(l.f); } gl.deleteTexture(ground); o.name.free(); }; return o;
  }
  /* залпы: места в долях неба, превращаются в мир при отрисовке */
  const quat = (s) => { const R = rng(s), a = R() * 6.28, b = (R() - 0.5) * 1.1, c = (R() - 0.5) * 0.9; const q = [Math.sin(b / 2), Math.sin(a / 2) * 0.6, Math.sin(c / 2)], l = Math.hypot(...q); return [...q.map((x) => (l > 0.98 ? (x / l) * 0.98 : x)), Math.sqrt(Math.max(0, 1 - Math.min(0.96, l * l)))]; }, tilt = (s) => { const R = rng(s), b = (R() - 0.5) * 0.7, c = (R() - 0.5) * 0.36; return [Math.sin(b / 2) * 0.4, Math.sin(b / 2), Math.sin(c / 2), 0].map((x, i, a) => (i < 3 ? x : Math.sqrt(1 - a[0] ** 2 - a[1] ** 2 - a[2] ** 2))); };
  const ringed = (i) => { const a = 0.24 + (i % 3) * 0.05, z = (i % 2 ? 1 : -1) * (0.12 + (i % 4) * 0.04), s = Math.sqrt(1 - a * a - z * z); return [a, 0, z, s]; };
  let seed = 1; const shell = (kind, t, x, y, r, c, more = {}) => { const id = seed++; return { kind, t, x, y, r, c, up: 1.05, gain: 1, rot: kind === 'ring' ? ringed(id) : kind === 'heart' || kind === 'flower' ? tilt(id * 71) : quat(id * 37), ...more }; };
  const BEST = { classic: ['chrys', 'ring', 'peony'], flowers: ['flower', 'chrys', 'flower'], hearts: ['heart', 'peony', 'heart'] };
  /** Большая программа: name — секунда, когда загорается имя. */
  function program(shots, k = 1) {
    seed = 1; const [A, B, C] = BEST[shots], s = (kind, t, x, y, r, c, m) => shell(kind, t * k, x, y, r, c, m);
    return { name: 12.7 * k, list: [s('peony', 1.5, 0, 0.62, 1.05, 0), s('chrys', 2.8, -0.62, 0.45, 0.95, 1), s('chrys', 3.25, 0.62, 0.58, 0.95, 2), s(A, 4.5, -0.26, 0.74, 1, 3), s(C, 5.1, 0.42, 0.4, 0.9, 0), s('ring', 6.2, 0, 0.72, 1, 1), s('palm', 7.0, -0.78, 0.44, 1, 0), s('palm', 7.25, 0.78, 0.44, 1, 2), s(A, 8.2, 0, 0.6, 1.3, 1), s(B, 9.0, -0.6, 0.7, 0.8, 2), s('peony', 9.3, 0.62, 0.72, 0.85, 3), s('peony', 9.55, -0.3, 0.4, 0.7, 0), s('chrys', 9.8, 0.3, 0.5, 0.8, 1), s('willow', 10.4, -0.76, 0.76, 1.1, 0), s('willow', 10.6, 0.76, 0.76, 1.1, 0)] };
  }
  /** Тихие залпы вокруг имени, пока человек смотрит. */
  const AROUND = [[-0.8, 0.86], [0.82, 0.8], [0.05, 0.97], [-0.88, 0.5], [0.9, 0.46], [-0.42, 0.95], [0.5, 0.95]]; let turnOf = 0;
  const extra = (t, shots) => { const i = turnOf++, [x, y] = AROUND[(i * 3) % AROUND.length], kinds = [...BEST[shots], 'peony', 'willow', 'palm']; return shell(kinds[(i * 5 + 1) % kinds.length], t, x + (Math.random() - 0.5) * 0.12, y + (Math.random() - 0.5) * 0.06, 0.6 + Math.random() * 0.22, i, { gain: 0.72, aside: 1 }); };

  /** Залп рядом с именем отодвигается вверх или вниз, чтобы буквы читались. */
  const aside = (o, x, y, R) => { const wide = Math.abs(x - o.cx) - o.nameW / 2, gap = o.nameH / 2 + R * 0.95; if (wide > R * 0.95 || Math.abs(y - o.ny) > gap) return [y, R]; const up = o.ny + gap, down = o.ny - gap - R * 0.25, top = o.vh - R * 0.55, low = o.base + R * 0.9; if (y > o.ny || down < low) { if (up <= top) return [up, R]; const r = Math.max(0.35, (o.vh - o.ny - o.nameH / 2) / 1.5); return [o.ny + o.nameH / 2 + r * 0.95, Math.min(R, r)]; } return [down, R]; };

  /* ---------- рисование ---------- */
  const bind = (P, i, t, n) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], i); };
  function render(o, st, list, nameAt, T, target = null) {
    const pal = PAL[st.colors], L = o.levels, jobs = []; for (const s of list) { const a = T - s.t; if (a > -s.up && a < (LIFE[s.kind] || 3) + 0.4) { let R = Math.min(o.reach * 0.62, o.sky * 0.27) * s.r; const x = s.wx ?? o.cx + s.x * o.reach; let y = s.wy ?? o.base + o.sky * (0.16 + 0.72 * s.y); if (s.aside) [y, R] = aside(o, x, y, R); const c = pal.set[s.c % pal.set.length].map(hex); if (a <= 0 || a < 0.7) jobs.push({ kind: 'rise', at: [x, y], R: y - o.base, t: a + s.up, c, s, gain: s.gain }); if (a > 0) jobs.push({ kind: s.kind, at: [x, y], R, t: a, c, s, gain: s.gain }); } }
    const nt = T - nameAt; if (nt > -1.1) { const at = [o.cx, o.ny], c = pal.name.map(hex); if (nt < 0.7) jobs.push({ kind: 'rise', at, R: o.ny - o.base, t: nt + 1.1, c, s: { up: 1.1, rot: [0, 0, 0, 1] }, gain: 1.2 }); if (nt > 0) for (const kind of ['name', 'dust']) jobs.push({ kind, at, R: o.nameW, t: nt, c, s: { up: 1, rot: [0, 0, 0, 1] }, gain: 1, set: o.name }); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, L[0].f); gl.viewport(0, 0, o.w, o.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const px = Math.max(1 / o.u, 0.0112);
    for (const P of [trail, head]) { gl.useProgram(P.p); gl.uniform4f(P.u.u_view, o.vw / 2, o.vh / 2, o.vw / 2, o.vh / 2); gl.uniform1f(P.u.u_px, px); if (P === head) gl.uniform1f(P.u.u_scale, o.u);
      for (const j of jobs) { if (P === trail && (j.kind === 'dust' || (j.kind === 'name' && j.t > 1.8))) continue; const set = j.set || ball; gl.uniform2f(P.u.u_at, ...j.at); gl.uniform1f(P.u.u_R, j.R); gl.uniform1f(P.u.u_t, j.t); gl.uniform1f(P.u.u_kind, KIND[j.kind]); gl.uniform1f(P.u.u_life, LIFE[j.kind] || 1); gl.uniform1f(P.u.u_up, j.s.up); gl.uniform1f(P.u.u_gain, j.gain * (half ? 1 : 0.45)); gl.uniform3f(P.u.u_c1, ...j.c[0]); gl.uniform3f(P.u.u_c2, ...j.c[1]); gl.uniform4f(P.u.u_rot, ...j.s.rot); gl.bindVertexArray(P === trail ? set.a : set.b); const n = j.kind === 'rise' ? (P === head ? 2 : 90) : j.kind === 'palm' ? 300 : j.kind === 'willow' ? 340 : set.n; if (P === trail) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, n); else gl.drawArraysInstanced(gl.POINTS, 0, 1, n); } }
    // свечение: вниз по уменьшенным копиям и обратно
    gl.bindVertexArray(none); gl.disable(gl.BLEND); gl.useProgram(down.p); for (let i = 1; i < L.length; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, L[i].f); gl.viewport(0, 0, L[i].w, L[i].h); bind(down, 0, L[i - 1].t, 't'); gl.uniform2f(down.u.px, 1 / L[i - 1].w, 1 / L[i - 1].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.BLEND); gl.useProgram(up.p); for (let i = L.length - 2; i > 1; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, L[i - 1].f); gl.viewport(0, 0, L[i - 1].w, L[i - 1].h); bind(up, 0, L[i].t, 't'); gl.uniform2f(up.u.px, 0.5 / L[i].w, 0.5 / L[i].h); gl.uniform1f(up.u.k, 0.86); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, o.w, o.h); const P = final, S = PLACES[o.place]; gl.useProgram(P.p); bind(P, 0, L[0].t, 'S'); bind(P, 1, L[1].t, 'B'); bind(P, 2, L[5].t, 'L'); bind(P, 3, o.ground, 'G'); gl.uniform1f(P.u.hz, o.hz); gl.uniform1f(P.u.wat, S.water); gl.uniform1f(P.u.time, T % 600); gl.uniform1f(P.u.asp, o.w / o.h); gl.uniform2f(P.u.unit, o.vw, o.vh); S.sky.forEach((x, i) => gl.uniform3f(P.u[`s${i}`], ...hex(x))); gl.uniform3f(P.u.gl, ...hex(S.glow)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- живой показ ---------- */
  let st = null, o = null, key = '', rect = null, dpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2), raf = 0, T = 0, last = 0, mode = 'loop', list = [], nameAt = -9, next = 0, alive = true, done = null, heard = 0, slow = 0, count = 0, hear = () => {};
  const STILL = 30, still = (shots) => { seed = 40; const [A, B, C] = BEST[shots]; return [shell(A, STILL - 0.95, -0.74, 0.82, 0.8, 0), shell(B, STILL - 1.15, 0.76, 0.86, 0.82, 1), shell(C, STILL - 0.8, 0.04, 1.0, 0.62, 2), shell('willow', STILL - 1.7, 0.98, 0.42, 0.7, 0, { gain: 0.7 }), shell('peony', STILL - 0.8, -0.98, 0.3, 0.55, 3, { gain: 0.8 })].map((s) => ({ ...s, aside: 1 })); };
  const go = () => { if (!raf && alive && st && rect) raf = requestAnimationFrame(frame); };
  function build() { const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (w < 8 || h < 8) return false; const k = [w, h, st.place, st.font, st.name, ...['x', 'y', 'w', 'h'].map((q) => Math.round(rect[q]))].join(); if (k !== key) { o?.free(); key = k; canvas.width = w; canvas.height = h; o = stage(w, h, { x: rect.x * dpr, y: rect.y * dpr, w: rect.w * dpr, h: rect.h * dpr }, st); } return true; }
  function frame(now) {
    raf = 0; if (!alive || document.hidden || !build()) return; const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016); last = now;
    if (calm) { T = STILL; render(o, st, mode === 'dark' ? [] : [...still(st.shots)], mode === 'dark' ? 99 : STILL - 6, T); return; }
    T += dt; if (mode !== 'dark' && T > next) { list.push(extra(T + 1.05, st.shots)); next = T + 2.1 + Math.random() * 1.5; } list = list.filter((s) => T - s.t < 6);
    for (const s of list) { if (!s.lift && T > s.t - s.up) { s.lift = true; hear('lift', s); } if (!s.boom && T > s.t) { s.boom = true; hear('boom', s); } } if (mode === 'show' && !heard && T > nameAt) { heard = 1; hear('name', {}); } if (done && T > nameAt + 2.6) { done(); done = null; }
    render(o, st, list, nameAt, T); if (gap < 400) { slow += gap; if (++count === 40) { if (slow / 40 > 30 && dpr > 1) { dpr = Math.max(1, dpr - 0.3); } slow = count = 0; } } go();
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); go(); });
  const once = (w, h, area, fn) => { const own = stage(w, h, area, st), keep = [canvas.width, canvas.height]; alive = false; canvas.width = w; canvas.height = h; return [own, () => { own.free(); [canvas.width, canvas.height] = keep; alive = true; key = ''; go(); }]; };
  return {
    set(n) { const place = st?.place !== n.place || st?.colors !== n.colors || st?.shots !== n.shots; st = { ...n }; if (place && mode === 'loop' && !calm) { list = list.filter((s) => T - s.t > 0); next = Math.min(next, T + 0.1); } go(); },
    setFrame(b) { const c = canvas.getBoundingClientRect(); if (!b.width || !b.height || !c.width) return; rect = { x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }; go(); },
    /** Как в конструкторе: имя горит, вокруг тихие залпы. */
    loop() { mode = 'loop'; T = 100; list = []; nameAt = 90; next = T; done = null; go(); },
    /** Ночь до салюта. */
    dark() { mode = 'dark'; T = 100; list = []; nameAt = 1e9; done = null; go(); },
    /** Вся программа; обещание исполняется, когда имя загорелось. */
    show() { mode = 'show'; const p = program(st.shots); T = 0; list = p.list; nameAt = p.name; next = p.name + 3.4; heard = 0; if (calm) { go(); return Promise.resolve(); } go(); return new Promise((ok) => { done = ok; }); },
    /** Свой залп там, куда нажали. */
    tap(x, y) { if (calm || !o || mode === 'dark') return; const c = canvas.getBoundingClientRect(), wx = (x - c.left) * dpr / o.u, wy = o.vh - (y - c.top) * dpr / o.u; if (wy < o.base + 0.8) return; const kinds = [...BEST[st.shots], 'peony', 'chrys', 'palm', 'willow'], i = turnOf++; list.push(shell(kinds[i % kinds.length], T + 0.6, 0, 0, 0.8, i, { wx, wy, up: 0.6 })); if (list.length > 14) list.splice(0, list.length - 14); },
    onsound(f) { hear = f; },
    snapshot(w, h, area) { const [own, end] = once(w, h, area); render(own, st, still(st.shots), STILL - 6, STILL); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0); end(); return c; },
    /** Ролик: короткая программа, имя на seconds-й секунде. */
    film(w, h, area) { const [own, end] = once(w, h, area), p = program(st.shots, 0.52); let prev = -1; return { name: p.name, next(t) { for (const s of p.list) { if (prev < s.t - s.up && t >= s.t - s.up) hear('lift', s); if (prev < s.t && t >= s.t) hear('boom', s); } if (prev < p.name && t >= p.name) hear('name', {}); prev = t; render(own, st, p.list, p.name, t); return canvas; }, done: end }; },
    info: () => ({ T, dpr, half: !!half, shells: list.length, name: o?.name.n, mode }),
    /** Для проверки: кадр программы в секунду t. */
    peek(t, w, h, area) { const [own, end] = once(w, h, area), p = program(st.shots); render(own, st, p.list, p.name, t); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0); end(); return c; },
  };
}
