/* Bleep a word out of a video: hold the button while it's said. The picture is copied as it is, only the sound is written anew.
   Everything happens in the browser. Reading and writing files: Mediabunny (MPL-2.0), https://github.com/Vanilagy/mediabunny */
const $ = (id) => document.getElementById(id);
const el = (tag, set = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
  e.append(...kids.filter((x) => x !== null && x !== undefined));
  return e;
};
const video = $("video"), tape = $("tape"), whole = $("whole"), hold = $("hold"), list = $("bleeps"), note = $("note"), saveButton = $("save"), playButton = $("play");
const MAX = 1.5e9, LATE = 0.18; // (People press a moment after they hear it.)
const SONG = $("work").dataset.for === "song"; // (The same page for songs, /clean-song/: three more tricks, other words.)
let core = null, tune = null;
const FROM_IT = { music: 1, back: 1 }; // (These two are made from the song itself.)
let bunny = null, file = null, input = null, peaks = null, length = 0, bleeps = [], kind = SONG ? "music" : "bleep", holding = null, busy = false, next = 1, picked = null;

// ── the sounds, made here from nothing ──
const hump = (x, at, wide) => Math.exp(-(((x - at) / wide) ** 2)), hiss = (i) => { let x = Math.imul(i + 1, 374761393); x = Math.imul(x ^ x >>> 13, 1274126177); x ^= x >>> 16; return (x >>> 0) / 2147483648 - 1; };
const QUACK = Array.from({ length: 42 }, (_, n) => { const k = n + 1, f = 210 * k; return [k, hump(f, 1700, 650) + 1.28 * hump(f, 1700, 304) + 0.58 * hump(f, 3710, 876) + 0.055 / Math.sqrt(k)]; }).filter(([, a]) => a > 0.012);
const DUCK = 0.477;
function voice(what, t) {
  if (what === "mute" || FROM_IT[what]) return 0;
  if (what === "horn") { let s = 0; for (const f of [392, 494]) for (let k = 1; k < 9; k++) s += Math.sin(2 * Math.PI * f * k * t) / k; return 0.11 * s * Math.min(1, t / 0.02); }
  if (what === "duck") { // (the same duck as on /censor-beep/, see beep_voices.mjs)
    const q = t % 0.477, n = Math.floor(t / 0.477); if (q > 0.281) return 0;
    const phase = 2 * Math.PI * (1 + 0.05 * Math.sin(n * 2.1)) * (210 * q - 60 * 0.0738 * (1 - Math.exp(-q / 0.0738))); let s = 0;
    for (const [k, a] of QUACK) s += a * Math.sin(phase * k);
    return 0.072 * (s + 0.59 * hiss(Math.round(t * 48000))) * (0.87 - 0.13 * Math.sin(2 * Math.PI * 36 * q)) * Math.min(1, q / 0.015, (0.281 - q) / 0.015) * hump(q / 0.281, 0.5, 0.7);
  }
  return 0.24 * Math.sin(2 * Math.PI * 1000 * t);
}
function wav(samples, rate) {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2)), w = (i, s) => [...s].forEach((c, k) => out.setUint8(i + k, c.charCodeAt(0)));
  w(0, "RIFF"); out.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Blob([out.buffer], { type: "audio/wav" });
}
const sounds = (what, seconds, rate) => Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => { const t = i / rate; return voice(what, t) * Math.min(1, t / 0.004, (seconds - t) / 0.004); });

// ── hearing it ──
let ctx = null, movieGain = null, bandGain = null, over = null;
function audio() {
  if (ctx) { if (ctx.state !== "running") ctx.resume(); return ctx; }
  ctx = new AudioContext();
  const source = ctx.createMediaElementSource(video);
  movieGain = ctx.createGain();
  source.connect(movieGain).connect(ctx.destination);
  if (SONG) {
    // While the button is down nobody knows yet where the word ends. So: a quick way to take the middle out. The saved song gets the good one.
    const split = ctx.createChannelSplitter(2), out = ctx.createChannelMerger(2), minus = ctx.createGain(), low = ctx.createBiquadFilter(), deep = ctx.createGain();
    bandGain = ctx.createGain(); bandGain.gain.value = 0; minus.gain.value = -1; low.type = "lowpass"; low.frequency.value = 130; deep.gain.value = 0.7;
    const side = ctx.createGain(); side.gain.value = 0.8;
    source.connect(split); split.connect(side, 0); split.connect(minus, 1); minus.connect(side); source.connect(low).connect(deep);
    for (const c of [0, 1]) { side.connect(out, 0, c); deep.connect(out, 0, c); }
    out.connect(bandGain).connect(ctx.destination);
  }
  return ctx;
}
const made = {};
function soundOn(what, at = 0, ready = null) {
  const c = audio();
  if (what === "mute" || (FROM_IT[what] && !ready)) return { stop() {} };
  if (ready) {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = ready; s.playbackRate.value = video.playbackRate; s.connect(g).connect(c.destination);
    s.start(0, Math.min(ready.duration, at));
    return { stop() { g.gain.setValueAtTime(1, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.006); s.stop(c.currentTime + 0.02); } };
  }
  const buffer = (made[what] ??= (() => { const d = sounds(what, what === "duck" ? DUCK * 30 : 8, 48000), b = c.createBuffer(1, d.length, 48000); b.copyToChannel(d, 0); return b; })());
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = buffer; s.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(1, c.currentTime + 0.008);
  s.connect(g).connect(c.destination);
  s.start(0, at % buffer.duration);
  return { stop() { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.008); s.stop(c.currentTime + 0.03); } };
}
function cover(now) {
  // What is heard at this moment: a bleep that's there already, or the button.
  const hit = holding ? { id: "now", kind, from: holding.from } : video.paused ? null : bleeps.find((b) => now >= b.from && now < b.to);
  const ready = hit && hit.to !== undefined && hit.piece && FROM_IT[hit.kind] && !(hit.kind === "music" && video.playbackRate !== 1) && hit.piece.key === pieceKey(hit) ? hit.piece.buffer : null; // (Played slower, a made piece would sound lower. Then the quick way does it.)
  const key = hit ? `${hit.id}:${hit.kind}:${!!ready}` : "";
  if ((over?.key || "") === key) return;
  over?.sound.stop();
  over = hit ? { key, sound: soundOn(hit.kind, Math.max(0, now - hit.from), ready) } : null;
  if (movieGain) movieGain.gain.setTargetAtTime(hit ? 0 : 1, ctx.currentTime, 0.004);
  if (bandGain) bandGain.gain.setTargetAtTime(hit?.kind === "music" && !ready ? 1 : 0, ctx.currentTime, 0.004);
}

// ── a piece of the song without the singer, or backwards ──
const pieceKey = (b) => `${b.kind} ${b.from.toFixed(4)} ${b.to.toFixed(4)}`;
async function piece(b) {
  const key = pieceKey(b), { kind: what, from, to } = b;
  if (b.piece?.key === key) return b.piece;
  const edge = 0.3, start = Math.max(0, from - edge), end = to + edge, sink = new bunny.AudioBufferSink(file.sound);
  let rate = 0, zero = 0, parts = null, total = 0, goesOn = null;
  for await (const { buffer, timestamp } of sink.buffers(start, end)) {
    const ch = buffer.numberOfChannels, d = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
    if (!parts) { rate = buffer.sampleRate; zero = Math.round(start * rate); total = Math.ceil((end - start) * rate) + 1; parts = Array.from({ length: Math.min(2, ch) }, () => new Float32Array(total)); }
    let at = Math.round(timestamp * rate) - zero; if (goesOn !== null && Math.abs(at - goesOn) < rate * 0.003) at = goesOn; goesOn = at + buffer.length; // (MKV and WebM round their times to a thousandth: no gaps from that)
    // (Surround sound comes out as stereo: each front side, and some of the middle and the back.)
    parts.forEach((p, c) => { for (let i = Math.max(0, -at); i < buffer.length && at + i < total; i++) p[at + i] = ch > 2 ? d[c][i] + 0.7071 * (d[2][i] + (ch > 4 ? d[ch > 5 ? 4 + c : 3 + c][i] : 0)) : d[Math.min(c, ch - 1)][i]; });
  }
  if (!parts) return null;
  const first = Math.round(from * rate), a = first - zero, n = Math.max(1, Math.round((to - from) * rate));
  const made = what === "back" ? parts.map((p) => p.slice(a, a + n).reverse()) : parts.length < 2 ? parts.map(() => new Float32Array(n)) : core.withoutSinger(parts[0], parts[1], rate).map((p) => p.slice(a, a + n));
  // The ends melt into the song, so nothing clicks.
  const melt = Math.round(0.008 * rate);
  made.forEach((m, c) => { for (let i = 0; i < Math.min(melt, n / 2); i++) { const k = i / melt; m[i] = m[i] * k + parts[c][a + i] * (1 - k); const j = n - 1 - i; m[j] = m[j] * k + (parts[c][a + j] || 0) * (1 - k); } });
  const buffer = new AudioBuffer({ numberOfChannels: made.length, length: n, sampleRate: rate }); made.forEach((m, c) => buffer.copyToChannel(m, c));
  b.piece = { key, rate, first, data: made, buffer };
  return b.piece;
}
let soon = 0;
function prepare() { if (!SONG) return; clearTimeout(soon); soon = setTimeout(async () => { for (const b of bleeps) if (FROM_IT[b.kind]) { try { await piece(b); } catch (e) { console.error(e); } } }, 60); }

// ── the tape: twelve seconds of sound that run through under the line in the middle ──
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const SPAN = 9, PER = 100;
function size(canvas) { const s = Math.min(3, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.round(w * s)) { canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); } const x = canvas.getContext("2d"); x.setTransform(s, 0, 0, s, 0, 0); return { x, w, h }; }
function paint() {
  const now = video.currentTime;
  {
    const { x, w, h } = size(tape), from = now - SPAN / 2, px = w / SPAN;
    x.clearRect(0, 0, w, h);
    const all = holding ? [...bleeps, { from: holding.from, to: Math.max(holding.from, now), id: 0 }] : bleeps;
    for (const b of all) { const a = (b.from - from) * px, z = (b.to - from) * px; if (z < 0 || a > w) continue; x.fillStyle = css("--tint-accent"); x.fillRect(a, 0, z - a, h); x.fillStyle = css("--accent"); x.fillRect(a - 1.5, 0, 3, h); x.fillRect(z - 1.5, 0, 3, h); if (b.id) for (const e of [a, z]) { x.beginPath(); x.roundRect(e - 6, h / 2 - 15, 12, 30, 5); x.fill(); } }
    if (peaks) {
      const step = 4; x.fillStyle = css("--control");
      for (let i = 0; i < w; i += step) {
        const t = from + i / px; if (t < 0 || t > length) continue;
        let v = 0; for (let k = Math.floor(t * PER); k <= Math.floor((t + step / px) * PER); k++) v = Math.max(v, peaks[k] || 0);
        const inside = all.some((b) => t >= b.from && t < b.to), y = Math.max(2, Math.min(1, v * 1.15) * h * 0.86);
        x.fillStyle = inside ? css("--accent") : css("--control"); x.fillRect(i, (h - y) / 2, step - 1.5, y);
      }
    }
    x.fillStyle = css("--text"); x.fillRect(w / 2 - 1, 0, 2, h);
  }
  const { x, w, h } = size(whole);
  x.clearRect(0, 0, w, h); x.fillStyle = css("--stroke"); x.beginPath(); x.roundRect(0, h / 2 - 3, w, 6, 3); x.fill();
  if (length) {
    x.fillStyle = css("--accent"); for (const b of bleeps) x.fillRect((b.from / length) * w, h / 2 - 7, Math.max(3, ((b.to - b.from) / length) * w), 14);
    x.fillStyle = css("--text"); x.beginPath(); x.arc(Math.max(7, Math.min(w - 7, (now / length) * w)), h / 2, 7, 0, 7); x.fill();
  }
}
const clock = (t, fine) => { const m = Math.floor(t / 60), s = t % 60; return `${m}:${fine ? s.toFixed(1).padStart(4, "0") : String(Math.floor(s)).padStart(2, "0")}`; };
let looping = false;
function loop() {
  cover(video.currentTime); paint(); $("clock").textContent = `${clock(video.currentTime)} / ${clock(length)}`;
  if (only && video.currentTime >= only) { only = null; video.pause(); }
  if (!video.paused || holding) requestAnimationFrame(loop); else { looping = false; cover(-1); }
}
const run = () => { if (!looping) { looping = true; requestAnimationFrame(loop); } };
let only = null;

// ── holding the button ──
function press() {
  if (holding || busy || !length) return;
  audio(); only = null;
  const late = video.paused ? 0 : LATE * video.playbackRate;
  holding = { from: Math.max(0, video.currentTime - late), late };
  hold.classList.add("on"); if (video.paused) start(); run();
}
function release() {
  if (!holding) return;
  const to = Math.max(holding.from + 0.12, Math.min(length, video.currentTime)); // (All that was covered while the button was down stays covered.)
  add({ id: next++, from: holding.from, to, kind });
  holding = null; hold.classList.remove("on"); run(); draw();
}
function add(b) {
  // One that touches another becomes one with it.
  for (const o of bleeps.filter((o) => o.from < b.to && o.to > b.from)) { b.from = Math.min(b.from, o.from); b.to = Math.max(b.to, o.to); bleeps = bleeps.filter((x) => x !== o); }
  bleeps.push(b); bleeps.sort((a, z) => a.from - z.from); picked = b.id;
}
hold.addEventListener("pointerdown", (e) => { e.preventDefault(); hold.setPointerCapture?.(e.pointerId); press(); });
for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) hold.addEventListener(n, release);
hold.addEventListener("contextmenu", (e) => e.preventDefault());
const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "range";
document.addEventListener("keydown", (e) => {
  if (!length || typing(e) || e.metaKey || e.ctrlKey) return;
  if (e.key === "b" || e.key === "B" || ((e.key === " " || e.key === "Enter") && e.target === hold)) { e.preventDefault(); if (!e.repeat) press(); }
  else if (e.key === " " && !/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) { e.preventDefault(); toggle(); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { if (e.target.tagName !== "INPUT") { e.preventDefault(); seek(video.currentTime + (e.key === "ArrowLeft" ? -0.5 : 0.5)); } }
});
document.addEventListener("keyup", (e) => { if (e.key === "b" || e.key === "B" || e.target === hold) release(); });
addEventListener("blur", release);

function toggle() { audio(); only = null; video.paused ? start() : video.pause(); }
function start() { video.play().catch(() => {}); }
function seek(t) { video.currentTime = Math.max(0, Math.min(length, t)); }
playButton.addEventListener("click", toggle);
for (const n of ["play", "pause", "ended"]) video.addEventListener(n, () => { playButton.textContent = video.paused ? "Play" : "Pause"; run(); });
for (const n of ["seeked", "seeking", "timeupdate"]) video.addEventListener(n, run);
for (const n of ["seeking", "ratechange"]) video.addEventListener(n, () => { if (over && !holding) { over.sound.stop(); over = null; } });
$("slow").addEventListener("click", (e) => { const on = video.playbackRate === 1; video.playbackRate = on ? 0.6 : 1; e.target.setAttribute("aria-pressed", String(on)); });
let forced = false; // (true: a mono song made it Backwards, not the person)
function choose(k) { kind = k; for (const o of $("kinds").children) o.setAttribute("aria-pressed", String(o.dataset.kind === k)); for (const x of bleeps) x.kind = k; }
function mono(is) {
  $("mono").hidden = !is; $("kinds").querySelector("[data-kind=music]").disabled = is;
  if (is && kind === "music") { choose("back"); forced = true; draw(); } else if (!is && forced) { choose("music"); forced = false; draw(); }
}
$("kinds").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  choose(b.dataset.kind); forced = false;
  if (FROM_IT[kind]) { draw(); const b = bleeps.find((x) => x.id === picked) || bleeps[0]; if (b && video.paused) hear(b); return; }
  const s = soundOn(kind); setTimeout(() => s.stop(), kind === "duck" ? DUCK * 2000 - 30 : 350); draw();
});

// ── pulling the edges, pushing the tape ──
let drag = null;
tape.addEventListener("pointerdown", (e) => {
  if (!length) return;
  const r = tape.getBoundingClientRect(), px = r.width / SPAN, from = video.currentTime - SPAN / 2, t = from + (e.clientX - r.left) / px;
  tape.setPointerCapture(e.pointerId);
  const near = (e.pointerType === "touch" ? 22 : 12) / px;
  let best = null; for (const b of bleeps) for (const side of ["from", "to"]) { const d = Math.abs(b[side] - t); if (d < near && (!best || d < best.d)) best = { b, side, d }; }
  drag = best ? { ...best, left: from, px, rect: r } : { at: e.clientX, time: video.currentTime, px };
  if (best) video.pause();
});
tape.addEventListener("pointermove", (e) => {
  if (!drag) return;
  if (drag.b) {
    const t = Math.max(0, Math.min(length, drag.left + (e.clientX - drag.rect.left) / drag.px)), b = drag.b;
    b[drag.side] = drag.side === "from" ? Math.min(t, b.to - 0.06) : Math.max(t, b.from + 0.06); paint(); draw();
  } else seek(drag.time - (e.clientX - drag.at) / drag.px);
});
for (const n of ["pointerup", "pointercancel"]) tape.addEventListener(n, () => {
  const b = drag?.b; drag = null;
  if (b && bleeps.includes(b)) { bleeps = bleeps.filter((x) => x !== b); add(b); draw(); } // (pulled into its neighbour: now they are one)
});
const jump = (e) => { const r = whole.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * length); };
whole.addEventListener("pointerdown", (e) => { if (!length) return; whole.setPointerCapture(e.pointerId); jump(e); whole.onpointermove = jump; });
for (const n of ["pointerup", "pointercancel"]) whole.addEventListener(n, () => { whole.onpointermove = null; });

// ── the list ──
const ONE = SONG ? "spot" : "bleep";
function hear(b) { audio(); seek(b.from - 1.2); only = Math.min(length, b.to + 1); start(); }
function draw() {
  prepare();
  list.replaceChildren(...bleeps.map((b, i) => el("li", {},
    el("button", { type: "button", class: "b-play", "aria-label": `Play ${ONE} ${i + 1}`, onclick: () => hear(b) }, `${clock(b.from, true)} to ${clock(b.to, true)}`),
    el("small", { text: `${(b.to - b.from).toFixed(1)} s` }),
    el("button", { type: "button", class: "b-off", text: "Remove", "aria-label": `Remove ${ONE} ${i + 1}`, onclick: () => { bleeps = bleeps.filter((x) => x !== b); draw(); run(); } }))));
  $("none").hidden = !!bleeps.length; saveButton.disabled = busy || !bleeps.length; $("sound-only").hidden = !bleeps.length || file?.justSound; if (SONG) $("again").hidden = !bleeps.length; paint();
}

// ── taking a file ──
const say = (text, wrong) => { note.textContent = text; note.classList.toggle("wrong", !!wrong); };
let opening = 0, finder = null;
async function take(f) {
  if (!f || busy) return;
  const turn = ++opening, late = (fresh) => { if (turn === opening && !busy) return false; fresh?.dispose?.(); if (turn === opening) $("early").textContent = ""; return true; }; // (another file was chosen meanwhile)
  if (f.size > MAX) { $("early").textContent = SONG ? "That one is over 1.5 GB. That’s no song, is it?" : "That one is over 1.5 GB, which is a lot for a browser. For a whole movie, see further down."; return; }
  $("early").textContent = "Opening…"; say("");
  try {
    bunny ??= await import("/bleep/mediabunny.min.mjs");
    if (SONG) core ??= await import("/clean-song/song-core.mjs");
    const fresh = new bunny.Input({ source: new bunny.BlobSource(f), formats: bunny.ALL_FORMATS });
    const sound = await fresh.getPrimaryAudioTrack(), picture = await fresh.getPrimaryVideoTrack();
    if (late(fresh)) return;
    if (!sound) { $("early").textContent = "There’s no sound in this file, so there’s nothing to clean."; return; }
    if (!(await sound.canDecode())) { $("early").textContent = typeof AudioDecoder === "undefined" ? "This needs a newer browser. Safari 26 works, and so does a current Chrome, Edge or Firefox." : SONG ? "Your browser can’t read this one. MP3, M4A and WAV files work. A song inside Spotify or Apple Music can’t be opened." : "Your browser can’t read the sound in this file. An MP4 with normal (AAC) sound works, and so do MP3 and WAV."; return; }
    const secs = await fresh.computeDuration(); if (late(fresh)) return;
    input?.dispose?.(); input = fresh; finder?.terminate(); finder = null; length = secs; bleeps = []; peaks = new Float32Array(Math.ceil(length * PER) + 2);
    file = { f, justSound: !picture, sound };
    if (!SONG) saveButton.lastChild.textContent = picture ? "Save the video" : "Save the sound";
    if (SONG) $("duck-says").hidden = true;
    if (video.src) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(f); video.classList.toggle("b-none", !picture);
    video.onerror = () => { $("work").hidden = true; $("drop").classList.remove("b-small"); length = 0; $("early").textContent = SONG ? "Your browser can’t play this file. MP3, M4A and WAV work." : "Your browser can’t play this video. An MP4 or MOV from a phone or camera works. For other files, try Chrome."; };
    $("name").textContent = f.name; $("early").textContent = ""; $("work").hidden = false; $("drop").classList.add("b-small"); draw(); $("work").scrollIntoView({ block: "start", behavior: "smooth" });
    const mine = input, sink = new bunny.AudioBufferSink(sound); let shown = 0, side = 0, all = 0; tune = null; said(""); if (SONG) { mono(sound.numberOfChannels === 1); $("again").disabled = false; }
    for await (const { buffer, timestamp } of sink.buffers()) {
      if (mine !== input) return;
      const d = buffer.getChannelData(0), per = buffer.sampleRate / PER;
      if (SONG) {
        const two = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : d, down = Math.max(1, Math.round(buffer.sampleRate / 5400)), rate = buffer.sampleRate / down;
        if (length <= 600) tune ??= { rate, data: new Float32Array(Math.ceil((length + 1) * rate)) };
        const first = Math.ceil(timestamp * rate);
        if (tune) for (let j = first; j < tune.data.length; j++) { const at = Math.round((j / rate - timestamp) * buffer.sampleRate); if (at < 0) continue; if (at + down > d.length) { if (at >= d.length) break; } let s = 0, n = 0; for (let k = at; k < at + down && k < d.length; k++, n++) s += d[k] + two[k]; tune.data[j] = n ? s / n / 2 : 0; }
        for (let i = 0; i < d.length; i += 9) { side += Math.abs(d[i] - two[i]); all += Math.abs(d[i] + two[i]); }
      }
      for (let i = 0; i < d.length; i += 3) { const k = Math.floor((timestamp + i / buffer.sampleRate) * PER); if (k >= 0 && Math.abs(d[i]) > (peaks[k] || 0)) peaks[k] = Math.abs(d[i]); }
      if (performance.now() - shown > 120) { shown = performance.now(); paint(); await new Promise((r) => setTimeout(r)); }
    }
    let top = 0; for (const p of peaks) top = Math.max(top, p); if (top > 0.02) for (let i = 0; i < peaks.length; i++) peaks[i] /= top;
    if (SONG) {
      if (tune) tune.done = true;
      mono(all > 0 && side / all < 0.03);
    }
    paint();
  } catch (e) { if (turn !== opening) return; console.error(e); $("early").textContent = "This doesn’t look like a video or sound file the browser can read. MP4, MOV, WebM, MKV, MP3, M4A and WAV work."; }
}

// ── the same word in the next chorus ──
const said = (text) => { if ($("found")) $("found").textContent = text; };
async function more() {
  if (length > 600) { said("That’s a long one. This works for up to 10 minutes."); return; }
  if (!tune?.done) { said("Still reading the song. Try again in a moment."); return; }
  const key = (b) => b.from.toFixed(3) + b.to.toFixed(3), words = bleeps.filter((b) => b.looked !== key(b)), here = tune;
  if (!words.length) { said("Nothing else sounds like these."); return; }
  $("again").disabled = true; said("Listening for it…");
  // In the background, or a phone would stand still for some seconds.
  const keys = words.map(key), lists = await new Promise((done) => {
    finder = new Worker("/clean-song/finder.mjs", { type: "module" });
    finder.onmessage = (e) => done(e.data); finder.onerror = (e) => { console.error(e); done(null); };
    finder.postMessage({ song: here.data, rate: here.rate, words: words.map((b) => [b.from, b.to]) });
  });
  if (tune !== here) return; // (another song was opened)
  finder?.terminate(); finder = null; $("again").disabled = false;
  if (!lists) { said("That didn’t work in this browser. Hold the button for each one instead."); return; }
  let found = 0;
  words.forEach((b, n) => {
    if (!bleeps.includes(b) || key(b) !== keys[n]) return; // (taken away or moved meanwhile)
    b.looked = key(b);
    for (const h of lists[n]) {
      const from = b.from + h.at, to = b.to + h.at;
      if (from < 0 || to > length || bleeps.some((o) => o.from < to && o.to > from)) continue;
      const more = { id: next++, from, to, kind }; more.looked = key(more); add(more); found++;
    }
  });
  draw(); run();
  said(found ? `Found ${found} ${found === 1 ? "place that sounds" : "places that sound"} the same. Tap each one and listen before you save.` : "No other place sounds just like it. Singers often sing it a little differently the next time, so listen through once.");
}
$("again")?.addEventListener("click", more);

// ── saving ──
/* The movie's own sound with every bleep laid over it, sample by sample. */
function laid(sample, todo) {
  const from = sample.timestamp, rate = sample.sampleRate, n = sample.numberOfFrames, ch = sample.numberOfChannels;
  const hits = todo.filter((b) => b.from < from + n / rate && b.to > from);
  if (!hits.length) return sample;
  const data = new Float32Array(n * ch);
  sample.copyTo(data, { planeIndex: 0, format: "f32" });
  for (const b of hits) if (FROM_IT[b.kind]) {
    const p = b.piece, step = p.rate / rate; let at = (from - p.first / p.rate) * p.rate; if (step === 1) at = Math.round(at);
    if (b.goesOn !== undefined && Math.abs(at - b.goesOn) < p.rate * 0.003) at = b.goesOn; // (see piece)
    b.goesOn = at + n * step;
    for (let i = 0; i < n; i++) { const x = at + i * step, k = Math.floor(x), f = x - k; if (k < 0) continue; if (k >= p.data[0].length) break; for (let c = 0; c < ch; c++) { const d = p.data[Math.min(c, p.data.length - 1)]; data[i * ch + c] = f ? d[k] * (1 - f) + (d[k + 1] ?? d[k]) * f : d[k]; } }
  } else for (let i = Math.max(0, Math.ceil((b.from - from) * rate)); i < n; i++) {
    const t = from + i / rate; if (t >= b.to) break;
    const soft = Math.min(1, (t - b.from) / 0.005, (b.to - t) / 0.005), v = voice(b.kind, t - b.from) * soft;
    for (let c = 0; c < ch; c++) data[i * ch + c] = data[i * ch + c] * (1 - soft) + v;
  }
  const out = new bunny.AudioSample({ data, format: "f32", numberOfChannels: ch, sampleRate: rate, timestamp: from });
  sample.close();
  return out;
}
async function save(justSound) {
  if (busy || !bleeps.length) return;
  busy = true; video.pause(); saveButton.disabled = true; $("bar").value = 0; say("Saving…");
  try { await write(justSound, bleeps.map((b) => ({ ...b }))); } // (a copy: whatever is changed meanwhile comes into the next one)
  catch (e) { console.error(e); say(SONG ? "That didn’t work with this file. MP3, M4A and WAV files should." : "That didn’t work with this file. An MP4 or MOV straight from a phone or camera should. You can still save only the sound.", true); }
  busy = false; $("bar").hidden = true; saveButton.disabled = !bleeps.length;
}
async function write(justSound, todo) {
  const wasName = file.f.name, base = wasName.replace(/\.[^.]*$/, ""), end = (/\.([^.]*)$/.exec(wasName)?.[1] || "").toLowerCase(), plain = justSound || file.justSound;
  const aac = await bunny.canEncodeAudio("aac", { numberOfChannels: Math.min(2, file.sound.numberOfChannels), sampleRate: 48000 }).catch(() => false);
  const B = bunny; let format, codec, name;
  if (plain) { if (end === "wav" || !aac) [format, codec, name] = [new B.WavOutputFormat(), "pcm-s16", `${base} (${SONG ? "clean" : "bleeped"}).wav`]; else [format, codec, name] = [new B.Mp4OutputFormat({ fastStart: "in-memory" }), "aac", `${base} (${SONG ? "clean" : "bleeped"}).m4a`]; }
  else if (end === "webm") [format, codec, name] = [new B.WebMOutputFormat(), "opus", `${base} (${SONG ? "clean" : "bleeped"}).webm`];
  else if (!aac) { say("This browser can’t write the sound for an MP4. Chrome, Edge and a current Safari can. Or save only the sound.", true); return; }
  else if (end === "mov") [format, codec, name] = [new B.MovOutputFormat({ fastStart: "in-memory" }), "aac", `${base} (${SONG ? "clean" : "bleeped"}).mov`];
  else if (end === "mkv") [format, codec, name] = [new B.MkvOutputFormat(), "aac", `${base} (${SONG ? "clean" : "bleeped"}).mkv`];
  else [format, codec, name] = [new B.Mp4OutputFormat({ fastStart: "in-memory" }), "aac", `${base} (${SONG ? "clean" : "bleeped"}).mp4`];
  $("bar").hidden = false;
  if (SONG) for (const b of todo) if (FROM_IT[b.kind]) await piece(b);
  const output = new B.Output({ format, target: new B.BufferTarget() });
  const work = await B.Conversion.init({ input: new B.Input({ source: new B.BlobSource(file.f), formats: B.ALL_FORMATS }), output,
    video: plain ? { discard: true } : {}, audio: { codec, ...(codec.startsWith("pcm") ? {} : { bitrate: 256000 }), forceTranscode: true, process: (sample) => laid(sample, todo), ...(SONG && file.sound.numberOfChannels > 2 ? { numberOfChannels: 2 } : {}) },
    trim: { start: 0 } }); // (the same clock as on the page, also when a file starts a little before or after zero)
  const lost = work.discardedTracks.filter((d) => d.reason !== "discarded_by_user");
  if (!work.isValid || lost.some((d) => d.track.type === "audio" || d.track.type === "video")) throw new Error("track " + lost.map((d) => d.reason));
  work.onProgress = (p) => { $("bar").value = p; };
  await work.execute();
  const link = el("a", { href: URL.createObjectURL(new Blob([output.target.buffer], { type: output.format.mimeType })), download: name });
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  say(`Saved as “${name}”. Look in your Downloads.`); $("after").hidden = false;
}
saveButton.addEventListener("click", () => save(false));
$("sound-only").addEventListener("click", () => save(true));

// ── only a beep ──
if ($("lone")) {
const lone = $("lone"); let began = 0, ringing = null;
const startLone = () => { if (ringing) return; began = performance.now(); ringing = soundOn(kind === "mute" ? "bleep" : kind); lone.classList.add("on"); };
const stopLone = () => {
  if (!ringing) return; ringing.stop(); ringing = null; lone.classList.remove("on");
  const s = Math.max(0.1, Math.min(10, (performance.now() - began) / 1000)), what = kind === "mute" ? "bleep" : kind, a = $("lone-save");
  if (a.href) URL.revokeObjectURL(a.href);
  a.href = URL.createObjectURL(wav(sounds(what, s, 48000), 48000)); a.download = `${what}-${s.toFixed(1)}s.wav`; a.textContent = `Save these ${s.toFixed(1)} seconds`; a.hidden = false;
};
lone.addEventListener("pointerdown", (e) => { e.preventDefault(); lone.setPointerCapture?.(e.pointerId); startLone(); });
for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) lone.addEventListener(n, stopLone);
lone.addEventListener("contextmenu", (e) => e.preventDefault());
lone.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); startLone(); } });
lone.addEventListener("keyup", stopLone); lone.addEventListener("blur", stopLone);
}

const pick = $("pick"), drop = $("drop");
pick.addEventListener("change", () => { take(pick.files[0]); pick.value = ""; });
$("duck")?.addEventListener("click", async () => { const r = await fetch("/assets/demo/duck-song.m4a"); await take(new File([await r.blob()], "The duck’s song.m4a", { type: "audio/mp4" })); $("duck-says").hidden = false; });
$("example")?.addEventListener("click", async () => { const r = await fetch("/assets/demo/original.mp4"); take(new File([await r.blob()], "Sprite Fright, 14 seconds.mp4", { type: "video/mp4" })); });
for (const n of ["dragenter", "dragover"]) document.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add("over"); });
document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
document.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files[0]); });
new ResizeObserver(() => length && paint()).observe(tape);
window.bleeper = { take, add: (from, to, k = "bleep") => { add({ id: next++, from, to, kind: k }); draw(); }, save, voice, get state() { return { length, bleeps, busy, peaks }; } };
