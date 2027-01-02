/* The censor beep: hold the button, or take a file of the length you need. Everything is made in the browser; only the MP3s lie ready (beep_files.mjs). */
const SOUNDS = { beep: "Beep", duck: "Duck", horn: "Horn", whistle: "Slide whistle", buzzer: "Buzzer", static: "TV static" };
const TAU = 2 * Math.PI, bell = (x, at, wide) => Math.exp(-(((x - at) / wide) ** 2));
const noise = (i) => { let x = (i + 1) * 374761393 | 0; x = Math.imul(x ^ x >>> 13, 1274126177); x ^= x >>> 16; return (x >>> 0) / 2147483648 - 1; };
const QUACK = Array.from({ length: 42 }, (_, n) => { const k = n + 1, f = 210 * k; return [k, bell(f, 1700, 650) + 1.28 * bell(f, 1700, 304) + 0.58 * bell(f, 3710, 876) + 0.055 / Math.sqrt(k)]; }).filter(([, a]) => a > 0.012);
function voice(what, t, i) {
  if (what === "horn") { let s = 0; for (const f of [392, 494]) for (let k = 1; k < 9; k++) s += Math.sin(TAU * f * k * t) / k; return 0.13 * s * Math.min(1, t / 0.02); }
  if (what === "buzzer") { let s = 0; for (const f of [147, 155.5]) for (let k = 1; k < 24; k += 2) s += Math.sin(TAU * f * k * t) / k * (k < 9 ? 1 : 0.6); return 0.17 * s; }
  if (what === "static") return 0.18 * noise(i);
  if (what === "duck") { // (the numbers were found by letting macOS's sound recognizer judge a few hundred quacks: it's sure about this one)
    const q = t % 0.477, n = Math.floor(t / 0.477); if (q > 0.281) return 0;
    const phase = TAU * (1 + 0.05 * Math.sin(n * 2.1)) * (210 * q - 60 * 0.0738 * (1 - Math.exp(-q / 0.0738))); let s = 0;
    for (const [k, a] of QUACK) s += a * Math.sin(phase * k);
    return 0.072 * (s + 0.59 * noise(i)) * (0.87 - 0.13 * Math.sin(TAU * 36 * q)) * Math.min(1, q / 0.015, (0.281 - q) / 0.015) * bell(q / 0.281, 0.5, 0.7);
  }
  if (what === "whistle") { // (up and down again, a bit of wobble, a bit of breath)
    const L = 0.9, q = t % L, x = q / L, lo = 620, d = 1250, w = TAU / L; // the pitch is lo + d * (1 - cos) / 2
    const phase = TAU * (lo * q + d / 2 * (q - Math.sin(w * q) / w)) + 0.5 * Math.sin(TAU * 7 * q);
    return 0.2 * (Math.sin(phase) + 0.14 * Math.sin(2 * phase) + 0.06 * Math.sin(3 * phase) + 0.07 * noise(i)) * Math.min(1, x / 0.03, (1 - x) / 0.05);
  }
  return 0.24 * Math.sin(TAU * 1000 * t);
}
const sound = (what, seconds, rate) => Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => { const t = i / rate; return voice(what, t, i) * Math.min(1, t / 0.004, (seconds - t) / 0.004); });
function wav(samples, rate) {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2)), w = (i, s) => [...s].forEach((c, k) => out.setUint8(i + k, c.charCodeAt(0)));
  w(0, "RIFF"); out.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return out.buffer;
}
const $ = (id) => document.getElementById(id), RATE = 48000;
let what = "beep", secs = 1, ctx = null, ringing = null, began = 0, held = null, taste = 0;
const made = {};
function audio() {
  if (!ctx) { ctx = new AudioContext(); if (navigator.audioSession) navigator.audioSession.type = "playback"; } // (so an iPhone on silent plays it too)
  if (ctx.state !== "running") ctx.resume();
  return ctx;
}
function buffer(kind) {
  if (!made[kind]) { const s = sound(kind, 12, RATE), b = audio().createBuffer(1, s.length, RATE); b.copyToChannel(s, 0); made[kind] = b; }
  return made[kind];
}
function start() {
  if (ringing) return;
  const c = audio(), source = c.createBufferSource(), gain = c.createGain();
  source.buffer = buffer(what); source.loop = true; source.loopStart = 1; source.loopEnd = 11;
  gain.gain.setValueAtTime(0, c.currentTime); gain.gain.linearRampToValueAtTime(1, c.currentTime + 0.004);
  source.connect(gain).connect(c.destination); source.start();
  began = performance.now(); ringing = { source, gain }; $("hold").classList.add("on");
}
function stop(why) {
  if (!ringing) return;
  const { source, gain } = ringing, now = ctx.currentTime; ringing = null; $("hold").classList.remove("on"); clearTimeout(taste);
  gain.gain.setValueAtTime(1, now); gain.gain.linearRampToValueAtTime(0, now + 0.006); source.stop(now + 0.01);
  if (why === "taste") return; // (only a taste of the sound, nobody held it)
  held = { what, s: Math.max(0.05, Math.min(60, (performance.now() - began) / 1000)) };
  $("held").hidden = false; $("held-says").textContent = `That was ${held.s.toFixed(2)} seconds.`;
}
function keep(kind, s) {
  const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([wav(sound(kind, s, RATE), RATE)], { type: "audio/wav" }));
  link.download = `censor-${kind}-${String(+s.toFixed(2))}s.wav`; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
function draw() {
  for (const b of document.querySelectorAll("[data-sound]")) b.setAttribute("aria-pressed", b.dataset.sound === what);
  $("hold-name").textContent = SOUNDS[what]; $("which").textContent = SOUNDS[what];
  for (const a of document.querySelectorAll("[data-mp3]")) { a.href = `/censor-beep/files/censor-${what}-${a.dataset.mp3}s.mp3`; }
}
for (const b of document.querySelectorAll("[data-sound]")) b.addEventListener("click", () => { stop("taste"); what = b.dataset.sound; draw(); start(); taste = setTimeout(stop, 450, "taste"); });
for (const b of document.querySelectorAll("[data-wav]")) b.addEventListener("click", () => keep(what, +b.dataset.wav));
$("held-save").addEventListener("click", () => held && keep(held.what, held.s));
const hold = $("hold");
hold.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); hold.setPointerCapture?.(e.pointerId); stop("taste"); start(); });
for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) hold.addEventListener(n, stop);
hold.addEventListener("contextmenu", (e) => e.preventDefault());
const typing = (e) => e.target.closest?.("input, textarea, select, a, summary, button:not(#hold)");
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
  if (e.key.toLowerCase() === "b" || ((e.key === " " || e.key === "Enter") && e.target === hold)) { e.preventDefault(); if (!e.repeat) { stop("taste"); start(); } }
});
document.addEventListener("keyup", (e) => { if ([" ", "b", "B", "Enter"].includes(e.key)) stop(); });
addEventListener("blur", stop); document.addEventListener("visibilitychange", () => document.hidden && stop());
draw();
window.beeper = { sound, wav, get state() { return { what, held, on: !!ringing }; } };
