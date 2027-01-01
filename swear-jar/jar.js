/* The Movie Swear Jar: a game with two movies, a jar for one of them, and for your own. Everything happens in the browser. */
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, set = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
    e.append(...kids.filter((x) => x !== null && x !== undefined));
    return e;
  };
  const movies = [...document.querySelectorAll("#films tr[data-n]")].map((r) => ({ id: r.id, title: r.dataset.t, year: +r.dataset.y, n: +r.dataset.n, min: +r.dataset.m, play: r.dataset.p === "1", row: r }));
  const byId = new Map(movies.map((m) => [m.id, m]));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let price = 25;
  const money = (n) => ((n * price) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const count = (n) => n.toLocaleString("en-US");
  const every = (n, min) => {
    if (!n || !min) return "";
    const s = (min * 60) / n;
    return s < 90 ? `one every ${Math.round(s)} seconds` : `one every ${Math.round(s / 60)} minutes`;
  };
  // A US quarter is 1.75 mm thick, and the US Mint says so.
  const stack = (n) => {
    const inches = (n * 1.75) / 25.4;
    if (inches < 12) return `${inches < 1 ? "under 1 inch" : `${Math.round(inches)} ${Math.round(inches) === 1 ? "inch" : "inches"}`}`;
    const feet = Math.floor(Math.round(inches) / 12), rest = Math.round(inches) % 12;
    return `${feet} ${feet === 1 ? "foot" : "feet"}${rest ? ` ${rest} ${rest === 1 ? "inch" : "inches"}` : ""}`;
  };

  // ── the jar ──
  /* Coins in a jar, piled from the bottom; how many of them is how much the movie owes. */
  const MOST = 150;
  function jar(ctx, x, y, w, h, n, colors, seed = 7) {
    const r = w * 0.16, neck = h * 0.11, lid = h * 0.075;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.16, y + lid);
      ctx.lineTo(x + w * 0.84, y + lid);
      ctx.bezierCurveTo(x + w * 0.84, y + lid + neck * 0.5, x + w, y + lid + neck * 0.5, x + w, y + lid + neck + r * 0.6);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + lid + neck + r * 0.6);
      ctx.bezierCurveTo(x, y + lid + neck * 0.5, x + w * 0.16, y + lid + neck * 0.5, x + w * 0.16, y + lid);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = colors.glass;
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const coins = Math.round(Math.min(1, Math.sqrt(n / 600)) * MOST), cw = w * 0.2, ch = cw * 0.42, across = 6;
    const rows = Math.ceil(MOST / across), step = (h - lid - neck) / (rows + 1);
    for (let i = 0; i < coins; i++) {
      const row = Math.floor(i / across), cx = x + w * (0.09 + (0.82 * ((i * 5) % across)) / (across - 1)) + (rnd() - 0.5) * w * 0.07, cy = y + h - step * 0.9 - row * step + (rnd() - 0.5) * step * 0.6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rnd() - 0.5) * 0.7);
      ctx.beginPath(); ctx.ellipse(0, ch * 0.14, cw / 2, ch / 2, 0, 0, 7); ctx.fillStyle = colors.edge; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, cw / 2, ch / 2, 0, 0, 7); ctx.fillStyle = colors.coin; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, cw * 0.36, ch * 0.34, 0, 0, 7); ctx.strokeStyle = colors.edge; ctx.lineWidth = Math.max(1, w * 0.006); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    path();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.stroke();
    ctx.fillStyle = colors.lid;
    ctx.beginPath();
    ctx.roundRect(x + w * 0.11, y, w * 0.78, lid, lid * 0.35);
    ctx.fill();
    // The label, a strip of tape.
    const lw = w * 0.66, lh = h * 0.15, lx = x + (w - lw) / 2, ly = y + h * 0.3;
    ctx.save();
    ctx.translate(lx + lw / 2, ly + lh / 2);
    ctx.rotate(-0.035);
    ctx.fillStyle = "#FBF7E9";
    ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
    ctx.fillStyle = "#23262B";
    ctx.font = `800 ${Math.round(lh * 0.5)}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SWEAR JAR", 0, lh * 0.03, lw * 0.9);
    ctx.restore();
  }
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const colors = () => ({ glass: css("--recessed"), line: css("--control"), lid: css("--accent"), coin: "#D9DDE3", edge: "#8E96A3" });
  function paint(canvas, n) {
    const scale = Math.min(3, devicePixelRatio || 1), w = canvas.clientWidth || 120, h = canvas.clientHeight || 156;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    jar(ctx, 3, 3, w - 6, h - 6, n, colors());
  }
  /* Fills the jar and counts the money up. */
  function fill(canvas, label, n) {
    if (calm || !canvas) { canvas && paint(canvas, n); label && (label.textContent = money(n)); return; }
    const from = performance.now(), long = 900;
    const tick = (now) => {
      const t = Math.min(1, (now - from) / long), part = 1 - (1 - t) ** 3;
      if (!label.isConnected) return;
      paint(canvas, Math.round(n * part));
      label.textContent = money(Math.round(n * part));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => { if (label.isConnected) { paint(canvas, n); label.textContent = money(n); } }, long + 120);
  }

  // ── the game ──
  const game = $("game"), ROUNDS = 5;
  const pool = movies.filter((m) => m.play);
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  // January 1, 2027 was number 1.
  const number = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 31)) / 864e5); };
  const kept = () => { try { return JSON.parse(localStorage.getItem("jar")) || {}; } catch { return {}; } };
  const random = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* Five pairs, no movie twice, never too close to call and never too easy. */
  function pairs(seed) {
    const rnd = random(seed), left = [...pool].sort((a, b) => (a.id < b.id ? -1 : 1)), out = [];
    while (out.length < ROUNDS && left.length > 2) {
      const a = left.splice(Math.floor(rnd() * left.length), 1)[0];
      const fits = left.filter((b) => { const r = Math.max(a.n, b.n) / Math.max(1, Math.min(a.n, b.n)); return r >= 1.15 && r <= 3.2; });
      if (!fits.length) continue;
      const b = fits[Math.floor(rnd() * fits.length)];
      left.splice(left.indexOf(b), 1);
      out.push(rnd() < 0.5 ? [a, b] : [b, a]);
    }
    return out;
  }
  let set = [], at = 0, got = [], daily = true;
  function start(isDaily) {
    daily = isDaily;
    set = pairs(isDaily ? today() : Math.floor(Math.random() * 1e9));
    at = 0;
    got = [];
    round();
  }
  const dots = () => el("span", { class: "j-dots", role: "img", "aria-label": got.length === set.length ? `${got.filter(Boolean).length} of ${set.length} right` : `Round ${Math.min(at + 1, ROUNDS)} of ${ROUNDS}, ${got.filter(Boolean).length} right so far` },
    ...set.map((_, i) => el("i", { class: i < got.length ? (got[i] ? "yes" : "no") : i === at ? "now" : "" })));
  function round(moved) {
    const [a, b] = set[at];
    const choices = el("div", { class: "j-two" }, ...[a, b].map((m) => el("button", { class: "j-pick", type: "button", onclick: () => answer(m) }, el("b", { text: m.title }), el("small", { text: String(m.year) }))));
    game.replaceChildren(el("div", { class: "j-top" }, el("h2", { id: "ask", tabindex: "-1", text: "Which one owes the jar more?" }), dots()), choices, el("p", { class: "fine", text: "A quarter for every F-word in the movie." }));
    if (moved) $("ask").focus({ preventScroll: true });
  }
  function answer(pick) {
    const [a, b] = set[at], more = a.n > b.n ? a : b, right = pick === more;
    got.push(right);
    const cards = [a, b].map((m) => {
      const canvas = el("canvas", { class: "j-jar", "aria-hidden": "true" }), sum = el("span", { class: "j-sum", text: money(0) });
      return { m, canvas, sum, card: el("div", { class: `j-pick j-open${m === more ? " j-more" : ""}` }, canvas, el("div", {}, el("b", { text: m.title }), sum, el("small", { text: `${count(m.n)} F-words, ${every(m.n, m.min)}` }))) };
    });
    const last = at === set.length - 1;
    const next = el("button", { class: "btn btn-primary btn-lg", type: "button", text: last ? "See how you did" : "Next", onclick: () => { at++; last ? finish() : round(true); } });
    game.replaceChildren(
      el("div", { class: "j-top" }, el("h2", { text: right ? "Right!" : `No, it’s ${more.title}`, role: "status" }), dots()),
      el("div", { class: "j-two" }, ...cards.map((c) => c.card)),
      el("div", { class: "row j-row" }, next),
    );
    for (const c of cards) fill(c.canvas, c.sum, c.m.n);
    next.focus({ preventScroll: true });
  }
  const says = ["Somebody watches nice movies.", "A very clean record.", "Could go either way.", "Not bad.", "You’ve heard a few things.", "You should be paying into the jar."];
  function finish(again) {
    const good = got.filter(Boolean).length, n = number();
    if (daily && !again) {
      const was = kept();
      try { localStorage.setItem("jar", JSON.stringify({ n, got, row: was.n === n - 1 ? (was.row || 1) + 1 : 1 })); } catch {}
    }
    const row = daily ? kept().row || 1 : 1;
    const text = `Movie Swear Jar${daily ? ` #${n}` : ""}: ${good}/${set.length}\n${got.map((g) => (g ? "🪙" : "🤬")).join("")}`;
    game.replaceChildren(
      el("div", { class: "j-top" }, el("h2", { id: "ask", tabindex: "-1", text: `${good} of ${set.length} right` }), dots()),
      el("p", { class: "j-says", text: says[Math.round((good / set.length) * 5)] }),
      el("div", { class: "row j-row" }, sender("Send it to a friend", "btn-primary btn-lg", () => ({ text, url: "https://builtuseful.com/swear-jar/" })),
        el("button", { class: "btn btn-ghost btn-lg", type: "button", text: "Five more", onclick: () => start(false) })),
      el("p", { class: "fine", text: daily ? `${row > 1 ? `${row} days in a row. ` : ""}That was number ${n}, the same five for everyone. New ones tomorrow.` : "Five new ones every day for everyone, and as many more as you like." }),
    );
    if (!again) $("ask").focus({ preventScroll: true });
  }
  /* The phone's own share sheet, or the clipboard. */
  function sender(name, kind, what) {
    const b = el("button", { class: `btn ${kind}`, type: "button", text: name, onclick: async () => {
      const { text, url, file } = await what();
      try {
        const data = file && navigator.canShare?.({ files: [file] }) ? { files: [file], text: `${text}\n${url}` } : { text, url };
        if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share(data); return; }
      } catch (e) { if (e.name === "AbortError") return; }
      try { await navigator.clipboard.writeText(`${text}\n${url}`); b.textContent = "Copied, paste it anywhere"; } catch { b.textContent = url; }
      setTimeout(() => { b.textContent = name; }, 2600);
    } });
    return b;
  }

  // ── one movie's jar ──
  const show = $("show"), find = $("find"), hints = $("hints");
  const links = (m) => `https://builtuseful.com/swear-jar/#${m.id || `beat-${m.n}`}`;
  let now = null;
  function open(m, quiet) {
    now = m;
    const canvas = el("canvas", { class: "j-jar j-big", "aria-hidden": "true" }), sum = el("span", { class: "j-sum", text: money(0) });
    const word = m.own ? "swear word" : "F-word";
    const prices = el("div", { class: "j-price", role: "group", "aria-label": "Price of a word" }, ...[10, 25, 100].map((c) => el("button", { type: "button", "aria-pressed": String(c === price), text: c === 100 ? "$1" : `${c}¢`, onclick: () => { price = c; open(now, true); table(); } })));
    const facts = [`${count(m.n)} ${word}${m.n === 1 ? "" : "s"}${m.min ? ` in ${m.min} minutes` : ""}${m.n && m.min ? `, ${every(m.n, m.min)}` : ""}.`];
    if (price === 25 && m.n > 3) facts.push(`In quarters, that’s a stack ${stack(m.n)} high.`);
    show.replaceChildren(canvas, el("div", { class: "j-about" },
      el("p", { class: "named", text: m.own ? m.title : `${m.title} (${m.year})` }), sum,
      ...facts.map((f) => el("p", { class: "j-fact", text: f })), prices,
      el("div", { class: "row" }, sender("Send it to a friend", "btn-primary", async () => ({ text: m.own ? `Our movie owes the swear jar ${money(m.n)}. Can yours beat it?` : `${m.title} owes the swear jar ${money(m.n)}.`, url: links(m), file: await picture(m) })),
        el("button", { class: "btn btn-ghost", type: "button", text: "Save the picture", onclick: async () => { const f = await picture(m), a = el("a", { download: f.name, href: URL.createObjectURL(f) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } }))));
    show.hidden = false;
    fill(canvas, sum, m.n);
    if (!quiet && show.getBoundingClientRect().bottom > innerHeight) show.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }
  /* A square picture to send: the jar, the movie, what it owes. */
  async function picture(m) {
    const c = el("canvas"); c.width = 1080; c.height = 1080;
    const x = c.getContext("2d"), font = (w, s) => `${w} ${s}px -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif`;
    x.fillStyle = "#0B0C0F"; x.fillRect(0, 0, 1080, 1080);
    const glow = x.createRadialGradient(540, 620, 60, 540, 620, 620);
    glow.addColorStop(0, "rgba(198,243,94,.20)"); glow.addColorStop(1, "rgba(198,243,94,0)");
    x.fillStyle = glow; x.fillRect(0, 0, 1080, 1080);
    x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#F3F5F7";
    let size = 68; const title = m.own ? "Our movie" : m.title;
    do { x.font = font(750, size); size -= 3; } while (x.measureText(title).width > 960 && size > 30);
    x.fillText(title, 540, 130);
    x.fillStyle = "#B7BFCB"; x.font = font(500, 38); x.fillText("owes the swear jar", 540, 190);
    x.fillStyle = "#C6F35E"; x.font = font(800, 132); x.fillText(money(m.n), 540, 330);
    jar(x, 365, 385, 350, 500, m.n, { glass: "#14161B", line: "#6E7786", lid: "#C6F35E", coin: "#D9DDE3", edge: "#8E96A3" });
    x.fillStyle = "#DCE1E8"; x.font = font(600, 36);
    x.fillText(`${count(m.n)} ${m.own ? "swear words" : "F-words"}${m.min ? `, ${every(m.n, m.min)}` : ""}`, 540, 956);
    x.fillStyle = "#9AA3B1"; x.font = font(500, 32); x.fillText("builtuseful.com/swear-jar", 540, 1020);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
    return new File([blob], `swear-jar-${(m.id || "my-movie")}.png`, { type: "image/png" });
  }

  // ── finding one ──
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
  function search() {
    const q = plain(find.value), words = q.split(" ").filter(Boolean);
    const hits = !q ? [] : movies.filter((m) => { const t = plain(`${m.title} ${m.year}`); return words.every((w) => t.includes(w)); }).sort((a, b) => plain(b.title).startsWith(q) - plain(a.title).startsWith(q) || b.n - a.n).slice(0, 6);
    hints.replaceChildren(...hits.map((m) => el("button", { type: "button", onclick: () => { find.value = m.title; hints.replaceChildren(); open(m); } }, el("span", { text: `${m.title} (${m.year})` }), el("small", { text: money(m.n) }))));
    if (q.length > 2 && !hits.length) hints.replaceChildren(el("p", { class: "fine", text: "Not on the list. If you have the movie, drop its subtitle file here and it’s counted." }));
    return hits;
  }
  find.addEventListener("input", search);
  find.addEventListener("keydown", (e) => { if (e.key === "Enter") { const [m] = search(); if (m) { hints.replaceChildren(); open(m); } } });
  $("any").addEventListener("click", () => { const m = pool[Math.floor(Math.random() * pool.length)]; find.value = ""; hints.replaceChildren(); open(m); });

  // ── your own ──
  const pickOwn = $("own"), note = $("own-note"), drop = $("drop");
  async function take(list) {
    const f = [...list].find((x) => /\.(srt|vtt|ass|ssa|sbv|txt)$/i.test(x.name)) || list[0];
    if (!f) return;
    note.textContent = "";
    if (f.size > 20e6 || !window.swearCounter) { note.textContent = "That’s not a subtitle file. It should end in .srt, .vtt or .ass."; return; }
    const got = window.swearCounter.read(f.name, window.swearCounter.decode(new Uint8Array(await f.arrayBuffer())));
    if (!got.cues) { note.textContent = "No subtitles in there that can be read as text."; return; }
    open({ own: true, title: f.name, n: got.hits.length, min: Math.round(got.length / 60) });
  }
  pickOwn.addEventListener("change", () => { take(pickOwn.files); pickOwn.value = ""; });
  for (const name of ["dragenter", "dragover"]) document.addEventListener(name, (e) => { e.preventDefault(); drop.classList.add("over"); });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
  document.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files); });

  // ── the list ──
  function table() { for (const m of movies) m.row.querySelector(".owes").textContent = money(m.n); }
  for (const m of movies) m.row.querySelector("button").addEventListener("click", () => { history.replaceState(null, "", `#${m.id}`); open(m); show.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); });
  const fromLink = () => {
    // A friend's own movie: only its number is in the link.
    const beat = /^#beat-(\d{1,5})$/.exec(location.hash);
    if (beat) { $("beat").textContent = `Your friend’s movie owes ${money(+beat[1])}. Can yours beat it?`; $("beat").hidden = false; $("look").scrollIntoView({ block: "start" }); return; }
    const m = byId.get(decodeURIComponent(location.hash.slice(1))); if (m) { open(m, true); show.scrollIntoView({ block: "center" }); }
  };
  addEventListener("hashchange", fromLink);
  new MutationObserver(() => { if (now) open(now, true); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  if (pool.length > 10) {
    // Played today already: the result, not the same five again.
    const was = kept();
    if (was.n === number() && was.got?.length === ROUNDS) { daily = true; set = pairs(today()); got = was.got; at = ROUNDS; finish(true); }
    else start(true);
  }
  fromLink();
  window.swearJar = { pairs, movies, picture, stack, every };
})();
