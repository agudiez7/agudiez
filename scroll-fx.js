/* AGUDIEZ · scroll-fx.js — se carga DESPUÉS de site.js. Lenis (scroll suave) + efectos ligados al scroll. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

/* ---- scroll suave (Lenis) ---- */
if (!reduce && typeof Lenis !== 'undefined') {
  const lenis = new Lenis({ lerp: .085, wheelMultiplier: .95 });
  document.documentElement.classList.add('lenis');
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  const det = $('#det'), vb = $('#vbox'), mn = $('#mnav');
  [det, vb, mn].forEach(e => e && e.setAttribute('data-lenis-prevent', ''));
  const sync = () => {
    const lock = (det && det.classList.contains('open')) || (mn && mn.classList.contains('open')) || document.body.style.overflow === 'hidden';
    lock ? lenis.stop() : lenis.start();
  };
  const mo = new MutationObserver(sync);
  [det, mn].forEach(e => e && mo.observe(e, { attributes: true, attributeFilter: ['class'] }));
  mo.observe(document.body, { attributes: true, attributeFilter: ['style'] });
}

/* ---- frases fijadas: el scroll "escribe" el texto palabra a palabra ---- */
const waves = [];
const stm = $$('.stmt');
stm.forEach(s => {
  s.setAttribute('data-pin', ''); s.classList.add('pin2');
  s.style.height = (100 + $$('p', s).length * 35) + 'vh';
  s._ws = $$('.w', s); s._n = -1;
  const cv = document.createElement('canvas'); cv.className = 'wave'; cv.setAttribute('aria-hidden', 'true');
  const ps = $$('.wrap p', s); ps[0] ? ps[0].after(cv) : $('.wrap', s).appendChild(cv); waves.push({ cv });   // la línea queda centrada entre los dos textos
});


/* ---- línea-onda continua: línea entera + pulsos de señal que la recorren sin parar ---- */
const yAt = (x, t, mid, amp, k, f, sp, w, pa, pb) => {
  const u = x / w;
  const e = Math.min(Math.exp(-Math.pow((u - pa) * 7, 2)) + .8 * Math.exp(-Math.pow((u - pb) * 9, 2)), 1);
  return mid + Math.sin(x * f + t * sp) * amp * k * (.14 + 1.3 * e) + Math.sin(x * f * 2.7 - t * sp * 1.6) * amp * .28 * k * e;
};
function drawWave(o, t) {
  const cv = o.cv, dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = o.c || (o.c = cv.getContext('2d'));
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const mid = h / 2, amp = h * .26;
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(85,99,255,0)'); g.addColorStop(.1, '#5563ff'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.9, '#5563ff'); g.addColorStop(1, 'rgba(85,99,255,0)');
  c.lineCap = c.lineJoin = 'round';
  c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(0, mid); c.lineTo(w, mid); c.stroke();                       // línea base entera
  const pa = (t * .00007) % 1, pb = (t * .00011 + .5) % 1;                              // dos pulsos que recorren la línea
  [[.9, .018, .0016, 1.6, 1], [.55, .031, -.0021, 1, .55], [.35, .047, .0027, .8, .35]].forEach(([k, f, sp, lw, al]) => {
    c.beginPath();
    for (let x = 0; x <= w; x += 3) { const y = yAt(x, t, mid, amp, k, f, sp, w, pa, pb); x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.globalAlpha = al; c.lineWidth = lw; c.strokeStyle = g; c.shadowColor = '#5563ff'; c.shadowBlur = 14; c.stroke();
  });
  c.globalAlpha = 1; c.fillStyle = '#fff'; c.shadowColor = '#5563ff'; c.shadowBlur = 22;
  [pa, pb].forEach(p => { const x = p * w; c.beginPath(); c.arc(x, yAt(x, t, mid, amp, .9, .018, .0016, w, pa, pb), 2.6, 0, 6.283); c.fill(); });   // cabezas luminosas
}

/* ---- elementos con efecto ---- */
const heroTxt = $('.hero>div:not(.blob):not(.vidcard):not(.scrollhint)');
const cards = $$('.pc'), trs = $$('.mq .tr');
let lastY = scrollY, vel = 0, anims = null;
/* ---- animaciones ligadas al scroll (scrub) ---- */
const ez = t => t * t * (3 - 2 * t);
const S = [];
const add = (sel, fn) => $$(sel).forEach((el, i) => S.push([el, i, fn]));
const prog = (r, vh, span = .65) => ez(clamp((vh - r.top) / (vh * span)));
add('.h-lg,.ph h1,.ah h1', (el, i, r, vh) => { const e = prog(r, vh, .8); el.style.translate = `${(1 - e) * -7}vw 0`; });
add('.aic,.bc,.cert,.lvr,.tl .row,.stats div', (el, i, r, vh) => { const e = prog(r, vh, .5); el.style.scale = .93 + .07 * e; el.style.translate = `0 ${(1 - e) * 44}px`; });
add('.acc', (el, i, r, vh) => { const e = prog(r, vh, .7); el.style.scale = .88 + .12 * e; });
add('.rail:not(.vid) .it', (el, i, r, vh) => { if (innerWidth <= 860) return; el.style.translate = `0 ${((r.top - vh / 2) / vh) * (i % 2 ? 36 : -36)}px`; });
add('.rail.vid .it', (el, i, r, vh) => { if (innerWidth <= 860) return; el.style.rotate = `${((r.top - vh / 2) / vh) * (i % 2 ? 5 : -5)}deg`; });
add('.ah .pic img', (el, i, r, vh) => { el.style.translate = `0 ${((r.top - vh / 2) / vh) * -8}%`; });
add('.ft .big', (el, i, r, vh) => { const e = prog(r, vh, .8); el.style.transformOrigin = 'left center'; el.style.scale = .6 + .4 * e; });
const mqs = $$('.mq');


function tick() {
  const y = scrollY, vh = innerHeight, dh = document.documentElement.scrollHeight - vh;
  const pr = dh > 0 ? clamp(y / dh) : 0;

  stm.forEach(s => {
    const r = s.getBoundingClientRect(), p = clamp(-r.top / Math.max(r.height - vh, 1));
    s.style.setProperty('--p', p.toFixed(3));
    const n = Math.round(p * s._ws.length * 1.25);
    if (n !== s._n) { s._ws.forEach((w, i) => w.classList.toggle('on', i < n)); s._n = n; }
  });

  waves.forEach(o => { const r = o.cv.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) drawWave(o, reduce ? 0 : performance.now()); });
  if (!reduce) {
    vel += ((y - lastY) - vel) * .1; lastY = y;
    const t = clamp(y / vh, 0, 1.2);
    if (heroTxt) { heroTxt.style.translate = `0 ${-t * 50}px`; }
    if (innerWidth > 860) cards.forEach((c, i) => {
      const r = c.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      const k = (r.top + r.height / 2 - vh / 2) / vh;
      c.style.translate = `0 ${k * (i % 2 ? 40 : -40)}px`;
      const im = $('.im img', c); if (im) im.style.translate = `0 ${k * -6}%`;
    });
    S.forEach(([el, i, fn]) => { const r = el.getBoundingClientRect(); if (r.top > vh * 1.3 || r.bottom < -vh * .3) return; fn(el, i, r, vh); });
    const desk = innerWidth > 860, sk = desk ? clamp(-vel * .12, -7, 7) : 0;
    if (desk) mqs.forEach(m => { m.style.transform = `skewX(${sk}deg)`; });
    if (!anims) anims = trs.map(t => t.getAnimations()[0]).filter(Boolean);
    const rate = 1 + Math.min(Math.abs(vel) * .4, 8);
    if (desk) anims.forEach(a => { a.playbackRate += (rate - a.playbackRate) * .15; });
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---- carrusel de vídeos de IA: clic = parar / seguir; los vídeos fuera de pantalla se pausan (móvil más ligero) ---- */
$$('.rail.vid').forEach(r => r.addEventListener('click', () => r.classList.toggle('paused')));
if ('IntersectionObserver' in window) {
  const vo = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { v.play && v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '200px' });
  $$('.rail.vid video').forEach(v => vo.observe(v));
}

/* ---- móvil: carrusel "Así ilustro" (.rail.man) con movimiento continuo, infinito y que se puede arrastrar ---- */
const man = $('.rail.man'), mmq = matchMedia('(max-width:860px)');
if (man && !reduce) {
  let pos = 0, hold = 0, lastT = performance.now();
  const stop = () => { hold = Infinity; };                                   // dedo encima: se queda quieto
  const go = () => { hold = performance.now() + 1600; pos = man.scrollLeft; }; // al soltar, sigue solo
  man.addEventListener('touchstart', stop, { passive: true });
  ['touchend', 'touchcancel'].forEach(e => man.addEventListener(e, go, { passive: true }));
  const loop = now => {
    const dt = Math.min((now - lastT) / 1000, .05); lastT = now;
    const r = man.getBoundingClientRect();
    if (mmq.matches && r.bottom > 0 && r.top < innerHeight) {
      const h = man.scrollWidth / 2;
      if (h > 0) {
        if (Math.abs(man.scrollLeft - pos) > 2) { pos = man.scrollLeft; if (hold !== Infinity) hold = Math.max(hold, now + 1500); }   // el usuario mueve
        if (now > hold) { pos += 55 * dt; man.scrollLeft = pos; }
        if (man.scrollLeft >= h) { man.scrollLeft -= h; pos = man.scrollLeft; }          // bucle sin cortes
        else if (man.scrollLeft < 1 && now <= hold) { man.scrollLeft = h - 1; pos = man.scrollLeft; }
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---- portada de Disociado: inclinación 3D con el cursor ---- */
if (fine && !reduce) $$('.book .cv').forEach(cv => {
  const im = $('img', cv);
  cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; im.style.transform = `rotateY(${px * 14}deg) rotateX(${-py * 14}deg)`; });
  cv.addEventListener('mouseleave', () => { im.style.transform = ''; });
});

/* ---- microinteracción: scramble en la navegación ---- */
if (fine && !reduce) {
  const G = '▓▒░<>/_-+=*#01';
  $$('.pill a').forEach(a => {
    const txt = a.textContent; let id;
    a.addEventListener('mouseenter', () => {
      clearInterval(id); a.style.minWidth = a.offsetWidth + 'px'; let n = 0;
      id = setInterval(() => {
        a.textContent = [...txt].map((c, i) => i < n ? c : G[(Math.random() * G.length) | 0]).join('');
        if (++n > txt.length) { clearInterval(id); a.textContent = txt; }
      }, 38);
    });
  });
}
})();
