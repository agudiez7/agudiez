/* AGUDIEZ · brain.js
   Cerebros digitales de partículas (Three.js r128), propios: geometría procedural + shaders.
   Tres cerebros con paleta y comportamiento distintos, guiados por el progreso de scroll y el cursor. */
(() => {
'use strict';
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width:860px)').matches;
const page = document.body.dataset.page || 'index';
const fail = () => root.classList.add('nogl');
if (typeof THREE === 'undefined') return fail();

let renderer;
const cv = document.createElement('canvas');
cv.id = 'gl'; cv.setAttribute('aria-hidden', 'true');
try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { return fail(); }
document.body.prepend(cv);
renderer.setClearColor(0x000000, 0);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cv.remove(); fail(); });
const PR = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
renderer.setPixelRatio(PR);

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(45, 1, .1, 50); cam.position.z = 4.2;
const HALF_H = Math.tan(22.5 * Math.PI / 180) * 4.2;
let W = 1, H = 1, halfW = 1, uPx = 1000, fit = 1;

/* ---------- utilidades ---------- */
const rnd = Math.random;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.28318 * v); };
const unit = () => { let x = gauss(), y = gauss(), z = gauss(); const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

/* ---------- geometría: cerebro (hemisferios, cerebelo, tronco y médula) ---------- */
function gen(N) {
  const pos = new Float32Array(N * 3), dir = new Float32Array(N * 3);
  const hue = new Float32Array(N), ord = new Float32Array(N), size = new Float32Array(N), stem = new Float32Array(N);
  const cn = (N * .82) | 0, cb = cn + ((N * .1) | 0);
  for (let i = 0; i < N; i++) {
    let x, y, z, h, st = 0;
    const [dx, dy, dz] = unit();
    if (i < cn) {
      const s = i & 1 ? 1 : -1, ax = Math.abs(dx);
      // perfil real: lóbulo frontal lleno, occipital más fino, hemisferios pegados por la cara medial
      const ry = .56 * (1 + .1 * clamp(dz * 1.2) - .18 * clamp(-dz - .3));
      const rx = .62 * (1 - .12 * clamp(-dz - .4));
      const sul = Math.pow(1 - Math.abs(Math.sin(11 * dx + 5 * dy + 3 * dz) * Math.cos(9 * dy - 4 * dz + 3 * dx)), 3);   // surcos
      const sul2 = Math.pow(1 - Math.abs(Math.sin(17 * dz + 6 * dy) * Math.cos(13 * dx + 5 * dz)), 4);
      let k = 1 - .07 * sul - .04 * sul2 + .012 * rnd();
      const g = Math.exp(-Math.pow(dy - .12 + .2 * dz, 2) / .012) * clamp((ax - .4) * 3) * clamp(dz + .3) * clamp(1 - Math.max(dz - .6, 0) * 4);
      k *= 1 - .1 * g;                                                                                                    // cisura de Silvio
      if (i % 16 === 0) {                                                                                                 // cara medial
        const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .92;
        x = s * (.012 + rnd() * .012); y = .1 + ry * r * Math.sin(a) * .9; z = r * Math.cos(a) * .95; h = .45 + rnd() * .05;
      } else {
        x = s * (ax * rx * k + .015); y = .1 + dy * ry * k; z = dz * k;
        if (y < -.2) y = -.2 + (y + .2) * .3;                                                                             // base plana
        if (dy < 0) y -= .16 * clamp((ax - .35) * 2.5) * clamp(1 - Math.abs(dz - .15) / .6) * -dy;                         // lóbulo temporal
        h = .5 * z + .25 * y + .35 * Math.abs(x) + .1 * sul + rnd() * .05;
      }
    } else if (i < cb) {
      x = dx * .4; y = -.4 + dy * .18 + Math.sin(34 * dy) * .012; z = -.72 + dz * .3;
      h = .85 + rnd() * .1 + .1 * dx;
    } else {
      const t = rnd(), a = rnd() * 6.283, r = .085 * (1 - .55 * t) * (.6 + .4 * rnd());
      x = Math.cos(a) * r; y = -.28 - t * .72; z = -.28 - t * .22 + Math.sin(a) * r;
      h = .05; st = 1;
    }
    pos.set([x, y, z], i * 3);
    const m = .7 + rnd() * .8; dir.set([dx * m, dy * m, dz * m], i * 3);
    hue[i] = h; stem[i] = st;
    ord[i] = clamp((y + 1.9) / 2.6) * .9 + rnd() * .1;                                // el tronco se forma primero
    size[i] = .55 + rnd() * rnd() * 1.6;
  }
  return { pos, dir, hue, ord, size, stem, cn };
}

function genSpine(N) {
  const pos = new Float32Array(N * 3), dir = new Float32Array(N * 3);
  const hue = new Float32Array(N), ord = new Float32Array(N), size = new Float32Array(N), stem = new Float32Array(N);
  const L = 2.5, nv = 16;
  for (let i = 0; i < N; i++) {
    const tt = rnd(), r = rnd(), [dx, dy, dz] = unit();
    const zc = -.5 - .1 * Math.sin(tt * 3.2) + .05 * tt;                                 // curvatura suave
    const v = Math.min(Math.floor(tt * nv), nv - 1), vy = -.98 - (v + .5) / nv * L;
    let x, y = -.98 - tt * L, z, h, st = 0;
    if (r < .4) { const a = rnd() * 6.283, rr = .035 * Math.sqrt(rnd()); x = Math.cos(a) * rr; z = zc + Math.sin(a) * rr; h = .05; st = 1; }          // médula espinal
    else if (r < .66) { const a = rnd() * 6.283, rr = .1 + .03 * rnd(); x = Math.cos(a) * rr * 1.25; z = zc + .14 + Math.sin(a) * rr; y = vy + (rnd() - .5) * .07; h = tt + .2; }   // cuerpo vertebral
    else if (r < .74) { y = vy + (rnd() - .5) * .04; x = (rnd() - .5) * .03; z = zc - .03 - rnd() * .24; h = tt + .35; }                              // apófisis espinosa
    else if (r < .84) { const s = rnd() < .5 ? -1 : 1; y = vy + (rnd() - .5) * .03; x = s * (.08 + rnd() * .16); z = zc + .02; h = tt + .35; }       // apófisis transversas
    else { const u = rnd(), s = rnd() < .5 ? -1 : 1; x = s * (.04 + u * .5); y = vy - .02 - u * u * .14; z = zc + Math.sin(u * 3) * .04; h = .55 + .25 * rnd(); }   // nervios
    pos.set([x, y, z], i * 3);
    const m = .7 + rnd() * .8; dir.set([dx * m, dy * m, dz * m], i * 3);
    hue[i] = h; stem[i] = st; ord[i] = clamp(tt) * .92 + rnd() * .06;                    // se forma de arriba abajo
    size[i] = (st ? .9 : .5) + rnd() * rnd() * 1.4;
  }
  return { pos, dir, hue, ord, size, stem };
}

/* ---------- shaders ---------- */
const COMMON = `
uniform float uTime,uForm,uHue,uOp;uniform vec2 uMouse;
uniform vec3 uPa,uPb,uPc,uPd;
attribute vec3 aDir;attribute float aHue,aOrd;
vec3 pal(float t){return uPa+uPb*cos(6.28318*(uPc*t+uPd));}
float formF(){float f=smoothstep(aOrd*.75,aOrd*.75+.25,uForm);return f*f*(3.-2.*f);}
vec4 place(float f){
  vec3 p=mix(aDir*3.2,position,f);
  float w=sin(uTime*.6+position.y*4.+position.x*3.)*.012+sin(uTime*.9+position.z*5.)*.01;
  p+=normalize(position+vec3(1e-4))*w;
  vec4 wp=modelMatrix*vec4(p,1.);
  vec2 dm=wp.xy-uMouse;
  wp.xy+=normalize(dm+vec2(1e-4))*(1.-smoothstep(0.,1.1,length(dm)))*.28;
  return viewMatrix*wp;
}`;
const PVS = COMMON + `
attribute float aSize,aStem;uniform float uPx,uSize,uWave;
varying vec3 vCol;varying float vA;
void main(){
  float f=formF();vec4 mv=place(f);gl_Position=projectionMatrix*mv;
  float tw=.75+.25*sin(uTime*2.+aHue*40.);
  float wv=exp(-pow((aOrd-fract(uTime*.16))*12.,2.))*uWave;
  gl_PointSize=max(1.,uSize*aSize*tw*(1.+wv*1.6)*uPx/-mv.z*(.35+.65*f));
  vec3 c=pal(aHue+uHue+sin(uTime*.2+aOrd*3.)*.05);
  vCol=mix(c,vec3(.92),aStem*.7)+vec3(wv*.5);
  vA=uOp*(.25+.75*f)*(.6+.4*tw)*(1.+wv);
}`;
const PFS = `varying vec3 vCol;varying float vA;
void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float a=1.-smoothstep(0.,.5,r);gl_FragColor=vec4(vCol*(.8+.6*a),a*a*vA);}`;
const LVS = COMMON + `attribute float aT,aSeed;varying vec3 vCol;varying float vA,vT,vS;
void main(){float f=formF();gl_Position=projectionMatrix*place(f);vCol=pal(aHue+uHue);vT=aT;vS=aSeed;vA=uOp*f;}`;
const LFS = `uniform float uTime;varying vec3 vCol;varying float vA,vT,vS;
void main(){float ph=fract(uTime*.22+vS);float g=exp(-abs(vT-ph)*9.);gl_FragColor=vec4(vCol*(.7+g),(.05+g*.85)*vA);}`;

/* ---------- cerebros ---------- */
function makeBrain(N, M, pal, keys, o) {
  const g = gen(N);
  const pg = new THREE.BufferGeometry();
  const set = (geo, n, a, c) => geo.setAttribute(n, new THREE.BufferAttribute(a, c));
  set(pg, 'position', g.pos, 3); set(pg, 'aDir', g.dir, 3); set(pg, 'aHue', g.hue, 1);
  set(pg, 'aOrd', g.ord, 1); set(pg, 'aSize', g.size, 1); set(pg, 'aStem', g.stem, 1);

  // conexiones neuronales: pares de puntos cercanos de la corteza
  const ln = [];
  for (let k = 0, tr = 0; k < M && tr < M * 4; tr++) {
    const i = (rnd() * g.cn) | 0; let best = -1, bd = 9;
    for (let c = 0; c < 400; c++) {
      const j = (rnd() * g.cn) | 0; if (j === i) continue;
      const d = Math.hypot(g.pos[3 * i] - g.pos[3 * j], g.pos[3 * i + 1] - g.pos[3 * j + 1], g.pos[3 * i + 2] - g.pos[3 * j + 2]);
      if (d > .06 && d < bd && d < .32) { bd = d; best = j; }
    }
    if (best >= 0) { ln.push(i, best); k++; }
  }
  const L = ln.length, lp = new Float32Array(L * 3), ld = new Float32Array(L * 3);
  const lh = new Float32Array(L), lo = new Float32Array(L), lt = new Float32Array(L), ls = new Float32Array(L);
  ln.forEach((idx, v) => {
    lp.set(g.pos.subarray(idx * 3, idx * 3 + 3), v * 3); ld.set(g.dir.subarray(idx * 3, idx * 3 + 3), v * 3);
    lh[v] = g.hue[idx]; lo[v] = g.ord[idx]; lt[v] = v & 1; ls[v] = Math.floor(v / 2) % 97 / 97;
  });
  const lg = new THREE.BufferGeometry();
  set(lg, 'position', lp, 3); set(lg, 'aDir', ld, 3); set(lg, 'aHue', lh, 1);
  set(lg, 'aOrd', lo, 1); set(lg, 'aT', lt, 1); set(lg, 'aSeed', ls, 1);

  const V3 = a => ({ value: new THREE.Vector3(...a) });
  const u = {
    uTime: { value: 0 }, uForm: { value: 0 }, uHue: { value: 0 }, uOp: { value: 0 },
    uMouse: { value: new THREE.Vector2(99, 99) }, uPx: { value: uPx }, uSize: { value: small ? .017 : .012 }, uWave: { value: .35 },
    uPa: V3(pal[0]), uPb: V3(pal[1]), uPc: V3(pal[2]), uPd: V3(pal[3])
  };
  const mk = (vs, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const grp = new THREE.Group();
  grp.add(new THREE.Points(pg, mk(PVS, PFS)), new THREE.LineSegments(lg, mk(LVS, LFS)));
  let su = null;
  if (o.spine) {
    const sg = genSpine(small ? 2400 : 5600), geo = new THREE.BufferGeometry();
    set(geo, 'position', sg.pos, 3); set(geo, 'aDir', sg.dir, 3); set(geo, 'aHue', sg.hue, 1);
    set(geo, 'aOrd', sg.ord, 1); set(geo, 'aSize', sg.size, 1); set(geo, 'aStem', sg.stem, 1);
    su = Object.assign({}, u, { uForm: { value: 0 }, uOp: { value: 0 }, uWave: { value: 1 } });   // comparte tiempo, color y cursor con el cerebro
    grp.add(new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: su, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
  grp.visible = false; scene.add(grp);
  return Object.assign({ g: grp, u, su, keys }, o);
}

const nA = small ? 10000 : 34000;
const brains = [
  // keys: [progreso de scroll, x (fracción del ancho), y, escala, opacidad]
  makeBrain(nA, small ? 160 : 520, [[.62, .62, .62], [.38, .38, .38], [1, 1, 1], [0, .33, .67]],
    [[0, 0, 0, 1.05, .9], [.22, 0, 0, 1.1, .55], [.45, 0, 0, 1.15, .45], [.65, 0, 0, 1, .75], [1, 0, 0, 1, .5]], { dir: 1, spd: 1, h: 0, spine: true }),
  makeBrain(nA * .7 | 0, small ? 120 : 380, [[.25, .55, .45], [.35, .4, .35], [1, .9, .7], [.35, .15, .05]],
    [[0, .7, 0, .9, 0], [.12, .62, -.05, .9, 0], [.22, .55, -.1, 1, .6], [.36, .5, 0, 1, .6], [.45, .55, .1, .9, 0], [1, .55, .1, .9, 0]], { dir: -1, spd: 1.4, h: .05 })
];

function sample(keys, p) {
  if (p <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i]; let t = (p - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t);
    return a.slice(1).map((v, j) => v + (b[j + 1] - v) * t);
  }
  return keys[keys.length - 1].slice(1);
}

/* ---------- tamaño, cursor, bucle ---------- */
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  cam.aspect = W / H; cam.updateProjectionMatrix();
  halfW = HALF_H * cam.aspect; fit = Math.min(1.45, halfW * .9);
  uPx = H * PR / (2 * Math.tan(22.5 * Math.PI / 180));
  brains.forEach(b => b.u.uPx.value = uPx);
}
resize(); addEventListener('resize', () => { resize(); if (reduce) requestAnimationFrame(frame); });

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = -(e.clientY / H * 2 - 1); }, { passive: true });

const ld = document.getElementById('loader');
const loaderDone = () => !ld || !ld.isConnected || ld.classList.contains('out');
let last = performance.now(), sp = 0, intro = null;

function frame(now) {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (intro === null && (loaderDone() || now > 7000)) intro = now;
  const iT = reduce ? 1 : intro === null ? 0 : clamp((now - intro) / 4200);
  const form = 1 - Math.pow(1 - iT, 3);
  const dh = root.scrollHeight - H, p = dh > 0 ? clamp(scrollY / dh) : 0;
  sp += (p - sp) * (reduce ? 1 : 1 - Math.exp(-dt * 4));
  mouse.sx += (mouse.x - mouse.sx) * (reduce ? 0 : 1 - Math.exp(-dt * 3));
  mouse.sy += (mouse.y - mouse.sy) * (reduce ? 0 : 1 - Math.exp(-dt * 3));
  const tt = reduce ? 0 : now;

  brains.forEach((b, i) => {
    const [xf, y, s, o0] = sample(b.keys, sp), o = o0 * .62;      // el cerebro queda tenue para no tapar el texto
    b.g.visible = o > .003;
    if (!b.g.visible) return;
    let m = 0, sk = 0, py = 0;
    if (i === 0) {
      const ez = q => q * q * (3 - 2 * q);
      m = page === 'portfolio' ? 1 : ez(clamp((scrollY / H - .2) / 1.0));          // viaje al centro
      sk = ez(clamp((sp - .46) / .16));                                              // cerebro → cerebro con columna
      if (page === 'portfolio') py = -.5 * ez(clamp(sp / .45));                      // Portfolio: baja con el scroll
      py += .75 * sk + 1.6 * ez(clamp((sp - .82) / .18)) * sk;                       // sube para dejar ver la columna
    }
    const x0 = page === 'about' ? .45 : page === 'portfolio' ? 0 : -.26;             // origen horizontal (fracción del ancho)
    const cm = (page === 'index' && W >= 700) ? 76 / W * 2 * halfW : 0;              // Inicio: 2 cm extra a la izquierda
    const mob = W < 860;                                                           // móvil: cerebro siempre en el centro exacto
    b.g.position.set(mob ? 0 : (xf + x0 * (1 - m)) * halfW - cm * (1 - m), y - (mob ? 0 : .25 * m) + py, 0);
    b.g.scale.setScalar(s * fit * (1 + .25 * m) * (1 - .3 * sk));
    const spin = (page === 'portfolio' ? 0 : m * 6.283) + 1.1 + tt * .00011 * b.spd + sp * Math.PI * 2 * b.dir + mouse.sx * .5;
    const prof = 1.57 + Math.sin(tt * .0004) * .12 + mouse.sx * .25;                 // perfil para ver la columna
    const dd = ((spin - prof + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    b.g.rotation.y = prof + dd * (1 - sk);                                           // gira hasta el perfil mientras se transforma
    b.g.rotation.x = (.12 + Math.sin(tt * .0002 + i) * .05 + mouse.sy * .18 + sp * .35 * b.dir) * (1 - .6 * sk);
    const u = b.u;
    u.uTime.value = tt * .001;
    u.uForm.value = i === 0 ? form : form * clamp(o * 2.4);
    u.uOp.value = o;
    u.uHue.value = sp * .7 + b.h + sk * .25;
    u.uMouse.value.set(mouse.x * halfW, mouse.y * HALF_H);
    if (b.su) { b.su.uForm.value = sk; b.su.uOp.value = o * clamp(sk * 4); }
  });
  renderer.render(scene, cam);
  if (!reduce) requestAnimationFrame(frame);
}
if (reduce) { addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true }); requestAnimationFrame(frame); }
else requestAnimationFrame(frame);
})();
