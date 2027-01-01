/* How many movies fit on a drive. Nothing but arithmetic, and a shelf to look at. */
(() => {
  const $ = (id) => document.getElementById(id), num = (n) => n.toLocaleString("en-US");
  const round = (n) => (n < 30 ? Math.floor(n) : n < 300 ? Math.floor(n / 5) * 5 : n < 3000 ? Math.floor(n / 10) * 10 : Math.floor(n / 100) * 100);
  const size = (gb) => (gb >= 1000 ? `${+(gb / 1000).toFixed(gb < 9950 ? 1 : 0)} TB` : gb >= 10 ? `${Math.round(gb)} GB` : `${+gb.toFixed(1)} GB`), DRIVES = [32, 64, 128, 256, 512, 1000, 2000, 4000, 5000, 8000, 10000, 12000, 16000, 20000, 24000];
  const picked = (name) => document.querySelector(`input[name="${name}"]:checked`);
  function each() { const k = picked("kind"), v = +$("own").value.replace(",", "."); return k.value !== "own" ? +k.value : v > 0 ? Math.min(500, Math.max(0.05, v)) : 0; }
  function friday(n) {
    if (n < 1) return "Not even one. This needs a bigger drive, or a smaller movie.";
    if (n < 4) return "One good weekend.";
    if (n <= 52) return `One every Friday, and you’re done in ${n < 9 ? `${n} weeks` : `${Math.round(n / 4.345)} months`}.`;
    const y = n / 52.18, whole = Math.floor(y), m = Math.round((y - whole) * 12), years = y >= 10 ? `${Math.round(y)} years` : m === 12 ? `${whole + 1} years` : `${whole} ${whole === 1 ? "year" : "years"}${m ? ` and ${m} ${m === 1 ? "month" : "months"}` : ""}`;
    return `One every Friday, and you’re done in ${years}.${y > 60 ? " Better start tonight." : ""}`;
  }
  /* A shelf with that many movies on it: the more there are, the thinner they get. */
  let seen = 0;
  function shelf(n) {
    const c = $("shelf"), r = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return; c.width = W * r; c.height = H * r;
    const g = c.getContext("2d"), css = getComputedStyle(document.documentElement), col = (v) => css.getPropertyValue(v).trim(); g.scale(r, r);
    const many = Math.min(n, 6000), rows = many <= 40 ? 1 : many <= 160 ? 2 : many <= 500 ? 3 : many <= 1600 ? 5 : 8, per = Math.max(Math.ceil(many / rows), rows === 1 ? 26 : 1), w = W / per, h = H / rows, inks = [col("--accent"), col("--control"), col("--muted"), col("--secondary"), col("--stroke")];
    for (let i = 0; i < many; i++) { const row = Math.floor(i / per), x = (i % per) * w, a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(i * 78.233) * 24634.6345) % 1, tall = (h - 7) * (0.72 + 0.26 * a); g.fillStyle = inks[b < 0.2 ? 0 : 1 + (Math.floor(b * 40) % 4)]; g.fillRect(x + w * 0.08, (row + 1) * h - 4 - tall, Math.max(0.6, w * 0.84), tall); }
    g.fillStyle = col("--control"); for (let i = 0; i < rows; i++) g.fillRect(0, (i + 1) * h - 4, W, 2);
    seen = n;
  }
  function draw() {
    const own = picked("kind").value === "own"; $("own").disabled = !own;
    const gb = +picked("drive").value, one = each(), n = one ? round(gb / one) : 0, tv = one ? round(gb / (one * 0.375)) : 0;
    $("many").textContent = one ? `${n < 1 ? "No" : num(n)} ${n === 1 ? "movie" : "movies"}` : "How big is one?";
    $("friday").textContent = one ? friday(n) : "Type how many GB your movies have."; $("tv").textContent = one && tv ? `Or ${num(tv)} ${tv === 1 ? "episode" : "episodes"} of 45 minutes, in the same quality.` : "";
    shelf(n);
    const have = Math.floor(+$("have").value), all = have * one, fits = DRIVES.find((d) => d * 0.9 >= all);
    $("need").textContent = !(have > 0) || !one ? "" : fits ? `They take about ${size(all)}. ${fits >= 1000 ? `A ${size(fits)} drive` : `${size(fits)}`} holds them, with room to spare. Get two, and the second is your backup.` : `They take about ${size(all)}. That’s more than one drive: time for a box that holds several.`;
  }
  document.querySelectorAll('input[name="drive"], input[name="kind"]').forEach((i) => i.addEventListener("change", () => { draw(); if (i.value === "own") $("own").focus(); }));
  $("own").addEventListener("input", draw); $("have").addEventListener("input", draw);
  document.querySelector(".f-own").addEventListener("click", () => { if (picked("kind").value !== "own") { document.querySelector('input[name="kind"][value="own"]').checked = true; draw(); $("own").focus(); } });
  addEventListener("resize", () => shelf(seen)); new MutationObserver(() => shelf(seen)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => shelf(seen));
  window.fit = { round, friday }; draw();
})();
