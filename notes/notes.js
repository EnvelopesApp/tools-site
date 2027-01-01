/* The small film at the top runs by itself, unless somebody asked their device for less motion. Out of sight it rests. */
(() => {
  const film = document.querySelector("video.loop");
  if (!film) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { film.controls = true; return; }
  new IntersectionObserver(([e]) => { e.isIntersecting ? film.play().catch(() => { film.controls = true; }) : film.pause(); }, { threshold: .25 }).observe(film);
})();
