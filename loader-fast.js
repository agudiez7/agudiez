/* AGUDIEZ · loader-fast.js — se carga ANTES de site.js.
   1) Acelera el vídeo de entrada (logoloader) para que dure 1,5 s menos.
   2) Si el vídeo de una página no existe o no carga (p. ej. logoloader1.mp4 en Portfolio), usa el otro,
      para que la animación de entrada aparezca siempre en Inicio, Portfolio y Sobre mí.
   El código y los vídeos originales no se tocan. */
(() => {
  const lv = document.querySelector('#loader video');
  if (!lv) return;
  const fast = () => {
    const d = lv.duration;
    if (isFinite(d) && d > 1.2) lv.defaultPlaybackRate = lv.playbackRate = Math.min(d / (d - Math.min(1.5, d * .45)), 4);
  };
  lv.addEventListener('loadedmetadata', fast);
  if (lv.readyState >= 1) fast();

  const cur = lv.getAttribute('src') || '';
  const alt = /logoloader1\.mp4/i.test(cur) ? cur.replace(/logoloader1\.mp4/i, 'logoloader.mp4') : cur.replace(/logoloader\.mp4/i, 'logoloader1.mp4');
  const resolve = window.__agzResolve || (p => p);
  let tried = false;
  const orig = lv.play.bind(lv);
  lv.play = () => orig().catch(err => {
    if (!tried && alt !== cur) { tried = true; lv.src = resolve(alt); lv.load(); return orig(); }
    throw err;
  });
})();
