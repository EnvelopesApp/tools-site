/* The small films run by themselves, unless somebody asked their device for less motion. Out of sight they rest. */
(() => {
  const films = document.querySelectorAll("video.loop");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { films.forEach((f) => { f.controls = true; }); return; }
  const seen = new IntersectionObserver((list) => list.forEach(({ target: f, isIntersecting }) => { isIntersecting ? f.play().catch(() => { f.controls = true; }) : f.pause(); }), { threshold: .25 });
  films.forEach((f) => seen.observe(f));
})();
