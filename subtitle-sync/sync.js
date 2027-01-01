/* Subtitles out of sync? This page listens to the movie and moves them to where people talk. Everything happens in the browser.
   Reading the files: Mediabunny (MPL-2.0), https://github.com/Vanilagy/mediabunny, with its AC-3 part (FFmpeg, LGPL-2.1). */
import { Listener, solve, move, spoken, fromLines } from "./core.mjs"; import { decode } from "./letters.mjs";
const $ = (id) => document.getElementById(id);
const el = (tag, set = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
  e.append(...kids.filter((x) => x !== null && x !== undefined));
  return e;
};

// ── the subtitle file: only its times are ever changed ──
const TIME = /(?:(\d{1,3}):)?(\d{1,2}):(\d{2})([.,])(\d{1,3})/g;
const secs = (h, m, s, f) => (+h || 0) * 3600 + +m * 60 + +s + +f.padEnd(3, "0") / 1000;
export function parse(text) {
  const lines = text.split(/\r?\n/), cues = [];
  lines.forEach((l, i) => {
    const ass = /^Dialogue:/.test(l);
    if (!ass && !l.includes("-->")) return;
    const t = [...l.matchAll(TIME)].slice(0, 2); if (t.length < 2) return;
    const [from, to] = t.map((m) => secs(m[1], m[2], m[3], m[5]));
    let say = "";
    if (ass) say = l.split(",").slice(9).join(",").replace(/\{[^}]*\}/g, "").replace(/\\[Nn]/g, " ");
    else for (let k = i + 1; k < lines.length && lines[k].trim(); k++) say += (say ? " " : "") + lines[k];
    cues.push({ line: i, from, to, text: say.replace(/<[^>]*>/g, "").trim() });
  });
  return { text, lines, cues };
}
const stamp = (t, like) => {
  const ms = Math.round(Math.max(0, t) * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, two = (v) => String(v).padStart(2, "0");
  const digits = like[5].length, f = String(Math.floor((ms % 1000) / 10 ** (3 - digits))).padStart(digits, "0");
  return (like[1] === undefined && !h ? "" : `${String(h).padStart(like[1] === undefined ? 2 : like[1].length, "0")}:`) + `${two(m)}:${two(s)}${like[4]}${f}`;
};
export function rewrite(file, fix) {
  const lines = file.lines.slice(), end = file.text.includes("\r\n") ? "\r\n" : "\n";
  for (const c of file.cues) { let n = 0; lines[c.line] = lines[c.line].replace(TIME, (all, ...g) => (n++ > 1 ? all : stamp(move(n === 1 ? c.from : c.to, fix, c.from) + (fix.nudge || 0), [all, ...g]))); }
  return lines.join(end);
}

// ── what was found ──
const clock = (t) => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };
const much = (s) => { const a = Math.abs(s); return a < 10 ? `${a.toFixed(1)} seconds` : a < 90 ? `${Math.round(a)} seconds` : `${Math.floor(Math.round(a) / 60)} min ${Math.round(a) % 60} s`; };
const NAMED = [[25 / 24, "They were made for the faster European version (25 pictures a second)"], [24 / 25, "They were made for the slower version (24 pictures a second)"]];
export function words(fix, cues) {
  const first = cues[0].from, last = cues[cues.length - 1].from, off = (t) => t - move(t, fix), a = off(first), z = off(last);
  const late = (v) => (v > 0 ? "late" : "early"), speed = NAMED.find(([r]) => Math.abs(r - fix.ratio) < 0.003);
  if (fix.parts.length > 1) return { title: "Fixed, in " + fix.parts.length + " parts", more: "These subtitles were made for another cut of the movie. " + fix.parts.map((p, i) => { const v = off(Math.max(p.from, first)); return `${i ? `From ${clock(move(p.from, fix))} on` : "At first"} they were ${Math.abs(v) < 0.15 ? "right" : `${much(v)} too ${late(v)}`}`; }).join(". ") + "." };
  if (Math.abs(a) < 0.25 && Math.abs(z) < 0.25) return { title: "These already fit", more: "The biggest difference is under a quarter of a second. If they look wrong in your player, something else is going on there, and a new file won’t change it." };
  if (fix.ratio === 1 || Math.abs(a - z) < 0.3) return { title: "Fixed", more: `They were ${much(a)} too ${late(a)}, all the way through.` };
  const drift = Math.sign(a) === Math.sign(z) || Math.abs(a) < 0.25 || Math.abs(z) < 0.25
    ? `They were ${Math.abs(a) < 0.25 ? "right" : `${much(a)} too ${late(a)}`} at the start and ${Math.abs(z) < 0.25 ? "right" : `${much(z)} too ${late(z)}`} at the end.` : `They were ${much(a)} too ${late(a)} at the start, and ${much(z)} too ${late(z)} at the end.`;
  return { title: "Fixed", more: drift + (speed ? ` ${speed[1]}, so they ran away a little more every minute.` : " They ran at a slightly different speed, so it got worse every minute.") };
}

// ── the page ──
let bunny = null, movie = null, subs = null, good = null, run = 0, fix = null, ctx = null, playing = null;
const say = (text, more = "") => { $("say").textContent = text; $("saymore").textContent = more; };
const KINDS = /\.(srt|vtt|ass|ssa)$/i;
function slots() {
  const first = good || movie; $("slot-movie").textContent = first ? first.name : "The movie"; $("slot-movie").classList.toggle("have", !!first);
  $("slot-subs").textContent = subs ? subs.name : "Its subtitle file"; $("slot-subs").classList.toggle("have", !!subs);
}
async function take(files) {
  const texts = []; good = null; $("which").replaceChildren();
  for (const f of files) {
    if (KINDS.test(f.name)) {
      const bytes = new Uint8Array(await f.arrayBuffer()), { text, name } = decode(bytes), file = parse(text);
      // An old file, not in UTF-8: what we read is for showing. The one we save is the old bytes, with new times.
      if (name) { let raw = ""; for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192)); if (raw.split(/\r?\n/).length === file.lines.length) Object.assign(file, { text: raw, lines: raw.split(/\r?\n/), old: true }); }
      if (file.cues.length < 1) { say("There are no times in that file", "An .srt, .vtt or .ass file with subtitles in it is what this needs."); continue; }
      subs = { ...file, name: f.name }; texts.push(subs); // (Two of them: see below.)
    } else if (/\.(sub|idx|sup)$/i.test(f.name)) say("Those are picture subtitles", "They can’t be read as text. Look for an .srt of the same movie.");
    else movie = { f, name: f.name };
  }
  fix = null; slots(); hand();
  $("result").hidden = true;
  if (texts.length > 1 && !files.some((f) => movie?.f === f)) which(texts.slice(-2));
  else if (movie && subs) go();
  else if (subs) say("Now the movie", "Add the movie, and this listens for where people talk. No movie file here? Two other ways are below.");
  else if (movie) say("Now the subtitle file", "The .srt next to the movie.");
}
// ── two subtitle files: one that fits stands in for the movie ──
function which(two) {
  run++; stop(); $("bar").hidden = true; movie = null; subs = null; slots(); hand();
  say("Which one already fits the movie?", "The other one gets its times.");
  $("which").replaceChildren(...two.map((t, i) => el("button", { type: "button", class: "btn btn-ghost", text: two[0].name === two[1].name ? `${t.name} (${i ? "second" : "first"})` : t.name, onclick: () => { good = t; subs = two[1 - i]; $("which").replaceChildren(); slots(); hand(); pair(); } })));
}
async function pair() {
  const mine = ++run, there = good.cues, { cues } = subs, length = Math.max(...there.map((c) => c.to), ...cues.map((c) => c.to)) + 120;
  stop(); $("result").hidden = true; say("Lining them up…"); await new Promise((r) => setTimeout(r, 30));
  if (mine !== run) return;
  const found = spoken(there).length < 5 ? null : solve(fromLines(there, length), cues, { most: Math.min(600, length / 2), early: 0 });
  // (Twelve movies and made-up translations: right ones got 15 and more, the files of other movies 9 at most.)
  if (!found || found.sure < 10) { say("I couldn’t line them up", "Most often, one of them is from another movie or episode."); return; }
  fix = { ...found, nudge: 0 }; window.subtitleSync.last = fix;
  show(words(fix, spoken(cues).length ? spoken(cues) : cues), found.sure < 13);
}
$("pick-two").addEventListener("change", (e) => {
  const files = [...e.target.files], one = files.length === 1 && subs; e.target.value = "";
  if (!files.length) return;
  if (files.some((f) => !KINDS.test(f.name))) { say("Two subtitle files, please", "An .srt, .vtt or .ass file each. The movie goes into the box up here."); return; }
  const old = one ? new File([subs.old ? Uint8Array.from(subs.text, (c) => c.charCodeAt(0)) : subs.text], subs.name) : null; movie = null;
  take(old ? [old, ...files] : files); $("drop").scrollIntoView({ block: "center", behavior: "smooth" });
});
async function open(f) {
  bunny ??= await import("mediabunny");
  const input = new bunny.Input({ source: new bunny.BlobSource(f), formats: bunny.ALL_FORMATS });
  const track = await input.getPrimaryAudioTrack().catch(() => null);
  if (!track) { const e = new Error("none"); e.say = "This browser can’t open that movie"; e.more = "MP4, MOV and MKV files work here. Two other ways are below."; throw e; }
  if (/^e?a?c-?3$/.test(track.codec || "")) { const dolby = await import("./mediabunny-ac3.min.mjs"); if (!open.dolby) { dolby.registerAc3Decoder(); open.dolby = true; } }
  if (!(await track.canDecode().catch(() => false))) { const e = new Error("sound"); e.say = "This browser can’t hear that movie’s sound"; e.more = `${/dts|dca/i.test(String(track.codec || (await track.getInternalCodecId?.())) || "") ? "It’s DTS, and browsers don’t have that. " : ""}${typeof AudioDecoder === "undefined" ? "A newer Chrome, Edge or Safari can. " : ""}Two other ways are below.`; throw e; }
  return { input, track, length: await track.computeDuration() };
}
async function go() {
  const mine = ++run, { cues } = subs;
  stop(); $("result").hidden = true; $("bar").hidden = false; $("fill").style.width = "2%";
  say("Opening the movie…");
  try {
    movie.open ??= await open(movie.f);
    const { track, length } = movie.open, sink = new bunny.AudioSampleSink(track);
    let ear = null, heard = 0;
    const have = [];
    const listen = async (from, to, whole) => {
      let at = null, data = null;
      for await (const s of sink.samples(from, to)) {
        if (mine !== run) { s.close(); return false; }
        ear ??= new Listener(s.sampleRate, length);
        const n = s.numberOfFrames, ch = Math.min(3, s.numberOfChannels), mix = new Float32Array(n);
        if (!data || data.length < n) data = new Float32Array(n);
        // The first three are left, right and middle, in whatever order. Talk is in the middle.
        for (let c = 0; c < ch; c++) { s.copyTo(data, { planeIndex: c, format: "f32-planar" }); for (let i = 0; i < n; i++) mix[i] += data[i]; }
        if (at === null || Math.abs(s.timestamp - at) > 0.05) ear.seek(s.timestamp);
        at = s.timestamp + n / s.sampleRate; ear.add(mix);
        heard += n / s.sampleRate; s.close();
        $("fill").style.width = `${Math.min(96, (heard / whole) * 96)}%`;
      }
      have.push([from, to]); return true;
    };
    // A long movie: a minute and a half in twelve places is mostly enough. All of it if not.
    const PLACES = 12, WIN = 90, some = length > PLACES * WIN * 1.6;
    say("Listening…", some ? "In twelve places through the movie." : "To all of it, it’s short.");
    if (some) { for (let i = 0; i < PLACES; i++) { const a = ((i + 0.5) / PLACES) * length - WIN / 2; if (!(await listen(a, a + WIN, PLACES * WIN))) return; } }
    else if (!(await listen(0, length, length))) return;
    const think = async () => { say("Lining them up…"); await new Promise((r) => setTimeout(r, 30)); return solve(ear.talk(), cues, { most: Math.min(300, length / 2) }); };
    let found = await think();
    if (some && (!found || found.sure < 9 || found.parts.length > 1)) {
      say("Listening to the rest…", found && found.sure >= 9 ? "It looks like another cut of the movie, so this needs all of it." : "Twelve places weren’t enough to be sure.");
      heard = 0; let at = 0;
      const gaps = [...have.map((h) => h.slice()), [length, length]].map(([a, b]) => { const g = [at, a]; at = b; return g; }).filter(([a, b]) => b - a > 0.5), rest = gaps.reduce((t, [a, b]) => t + b - a, 0);
      for (const [a, b] of gaps) if (!(await listen(a, b, rest))) return;
      found = await think();
    }
    if (mine !== run) return;
    $("bar").hidden = true;
    if (!found || found.sure < 6) { say("I couldn’t line them up", "Most often, it’s the subtitle file of another movie or episode. If you know it’s the right one, there are two other ways below."); return; }
    fix = { ...found, nudge: 0 }; window.subtitleSync.last = fix;
    show(words(fix, spoken(cues).length ? spoken(cues) : cues), found.sure < (length < 1800 ? 7.5 : 11)); // (Wrong files got up to 4 in short videos, up to 9 in long ones.)
  } catch (e) {
    if (mine !== run) return;
    $("bar").hidden = true; say(e.say || "That didn’t work", e.more || "The movie couldn’t be read to the end. Two other ways are below."); if (!e.say) console.warn(e);
  }
}
function show({ title, more }, unsure) {
  say(""); $("which").replaceChildren();
  $("title").textContent = title; $("more").textContent = more + (unsure ? " I’m not quite sure about this one, so please look at a few lines first." : "");
  $("result").hidden = false; $("saved").textContent = ""; nudged();
  $("checks").hidden = $("caption").hidden = !movie?.open || !!fix.hand || !!good; $("caption").textContent = ""; $("title").focus({ preventScroll: true });
}
const nudged = () => { $("nudge").textContent = fix.nudge ? `${fix.nudge > 0 ? "+" : "−"}${Math.abs(fix.nudge).toFixed(1)} s` : ""; };
for (const [id, by] of [["earlier", -0.1], ["later", 0.1]]) $(id).addEventListener("click", () => { fix.nudge = Math.round((fix.nudge + by) * 10) / 10; nudged(); $("saved").textContent = ""; });
$("save").addEventListener("click", () => {
  const a = el("a", { href: URL.createObjectURL(new Blob([subs.old ? Uint8Array.from(rewrite(subs, fix), (c) => c.charCodeAt(0)) : rewrite(subs, fix)], { type: "text/plain" })), download: subs.name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  $("saved").textContent = `Saved as ${subs.name}. Put it next to the movie, in place of the old one.`;
});

// ── hearing if it's right: the sound, and the line when it's due ──
function stop() { playing?.(); playing = null; for (const b of document.querySelectorAll("#checks button")) b.removeAttribute("aria-pressed"); }
async function check(part, button) {
  const again = button.getAttribute("aria-pressed") === "true"; stop(); if (again) { $("caption").textContent = ""; return; }
  const lines = spoken(subs.cues).filter((c) => c.to - c.from < 8 && c.text.length > 3), { track, length } = movie.open;
  // A place where a few lines come one after another.
  const want = part * length; let best = null;
  lines.forEach((c, i) => { const t = move(c.from, fix), next = lines[i + 3]; if (!next || t < 2 || t > length - 20) return; const busy = move(next.from, fix) - t, far = Math.abs(t - want) / length + Math.max(0, busy - 9) / 20; if (!best || far < best.far) best = { far, t }; });
  if (!best) return;
  const from = best.t - 1.5, to = from + 12;
  ctx ??= new AudioContext(); if (ctx.state === "suspended") await ctx.resume();
  button.setAttribute("aria-pressed", "true");
  let on = true; const nodes = []; playing = () => { on = false; for (const n of nodes) try { n.stop(); } catch { /* not started */ } };
  const mine = playing, sink = new bunny.AudioBufferSink(track); let begin = null;
  const due = lines.length ? subs.cues.map((c) => ({ text: c.text, from: move(c.from, fix), to: move(c.to, fix, c.from) })).filter((c) => c.to > from - 3 && c.from < to + 3) : [];
  const draw = () => {
    if (!on || playing !== mine) return;
    const t = from + ctx.currentTime - begin; if (t > to) { stop(); $("caption").textContent = ""; return; }
    $("caption").textContent = due.find((c) => t >= c.from + fix.nudge && t < c.to + fix.nudge)?.text || "";
    requestAnimationFrame(draw);
  };
  for await (const { buffer, timestamp } of sink.buffers(from, to)) {
    if (!on) return;
    if (begin === null) { begin = ctx.currentTime + 0.15; requestAnimationFrame(draw); }
    const n = ctx.createBufferSource(); n.buffer = buffer; n.connect(ctx.destination);
    const at = begin + timestamp - from; n.start(Math.max(at, ctx.currentTime), Math.max(0, ctx.currentTime - at)); nodes.push(n);
  }
}
for (const b of document.querySelectorAll("#checks button[data-at]")) b.addEventListener("click", () => check(+b.dataset.at, b));

// ── by hand: two lines, and when they're really said ──
function hand() {
  for (const id of ["line-a", "line-z"]) {
    const box = $(id), list = subs ? spoken(subs.cues) : [], some = id === "line-a" ? list.slice(0, 60) : list.slice(-60);
    box.replaceChildren(...(some.length ? some.map((c) => el("option", { value: String(c.from), text: `${clock(c.from)}  ${c.text.slice(0, 60)}` })) : [el("option", { text: "Add the subtitle file first" })]));
    box.disabled = !some.length; if (id === "line-z" && some.length) box.selectedIndex = some.length - 1;
  }
}
const typed = (v) => { const m = /^\s*(?:(\d+):)?(\d+)(?::(\d+(?:[.,]\d+)?))\s*$/.exec(v); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3].replace(",", ".") : null; };
$("by-hand").addEventListener("submit", (e) => {
  e.preventDefault();
  const note = $("hand-note"); if (!subs) { note.textContent = "Add the subtitle file first."; return; }
  const a = typed($("time-a").value), z = typed($("time-z").value), la = +$("line-a").value, lz = +$("line-z").value;
  if (a === null) { note.textContent = "Type the time like 1:23, or 1:02:03 for an hour and two minutes."; return; }
  if ($("time-z").value.trim() && z === null) { note.textContent = "The second time needs to look like 1:52:10."; return; }
  let ratio = 1, shift = a - la;
  if (z !== null && lz - la > 60) { ratio = (z - a) / (lz - la); shift = a - la * ratio; }
  if (!(ratio > 0.8 && ratio < 1.25)) { note.textContent = "Those two times don’t go together. Is it the right line?"; return; }
  note.textContent = ""; run++; $("bar").hidden = true;
  fix = { ratio, parts: [{ from: 0, shift }], nudge: 0, hand: true };
  const list = spoken(subs.cues); show(words(fix, list.length ? list : subs.cues), false);
  $("result").scrollIntoView({ block: "center", behavior: "smooth" });
});

$("pick").addEventListener("change", (e) => { take([...e.target.files]); e.target.value = ""; });
const drop = $("drop");
for (const k of ["dragenter", "dragover"]) document.addEventListener(k, (e) => { if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); drop.classList.add("over"); } });
for (const k of ["dragleave", "drop"]) document.addEventListener(k, (e) => { if (k === "drop" || !e.relatedTarget) drop.classList.remove("over"); });
document.addEventListener("drop", (e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); take([...e.dataTransfer.files]); } });
window.subtitleSync = { parse, rewrite, take, words, last: null };
slots(); hand();
