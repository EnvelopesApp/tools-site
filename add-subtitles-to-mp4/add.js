/* Puts an .srt into an MP4, so the two travel as one file. Everything happens in the browser; mp4.mjs does the work. */
import { look, addSubtitles, guess, LANGS, LESS, plain } from "./mp4.mjs"; import { decode, ALPHABETS } from "./letters.mjs";
const $ = (id) => document.getElementById(id);
const el = (tag, set = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
  e.append(...kids.filter((x) => x !== null && x !== undefined));
  return e;
};

// ── the subtitle file ──
const TIME = /(?:(\d{1,3}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/g, secs = (m) => (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(m[4].length === 2 ? 2 : 3, "0") / (m[4].length === 2 ? 100 : 1000);
const SIGNS = { amp: "&", gt: ">", nbsp: " ", lrm: "", rlm: "", "#39": "'", quot: "\"" };
const HEAD = /^\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s*-->\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}/; // (“Take A --> B” is something somebody says.)
const entity = (t) => t.replace(/&(\w+|#39);/g, (all, s) => SIGNS[s] ?? all);
export function parse(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/), cues = [], web = /^WEBVTT/.test(lines[0]);
  for (let i = 0; i < lines.length; i++) {
    const ass = /^Dialogue:/.test(lines[i]); if (!ass && !HEAD.test(lines[i])) continue;
    const t = [...lines[i].matchAll(TIME)].slice(0, 2); if (t.length < 2) continue;
    let say = [];
    // (In an .ass: {\p1}m 0 0 l 10 0{\p0} is a drawing, and what else is in braces isn't said either.)
    if (ass) say = lines[i].split(",").slice(9).join(",").replace(/\{[^}]*\\p[1-9][^}]*\}.*?(?=\{[^}]*\\p0[^}]*\}|$)/g, "").replace(/\{[^}]*\}/g, "").split(/\\N|\\n/);
    else for (let k = i + 1; k < lines.length && (lines[k].trim() || (!web && lines[k + 1]?.trim() && !/^\s*\d+\s*$/.test(lines[k + 1]) && !HEAD.test(lines[k + 1]))); k++) { if (HEAD.test(lines[k])) break; if (lines[k].trim()) say.push(lines[k]); }
    // ({\an8} puts a line at the top, <font> gives it a color. An MP4 has neither.)
    let words = say.map((l) => l.replace(/\{\\[^}]*\}/g, "").replace(/\\h/g, " ").trim()).filter(Boolean).join("\n");
    if (web) words = entity(words.replace(/<(?!\/?[biu]>)[^>]*>/g, "").replace(/&lt;/g, LESS));
    cues.push({ from: secs(t[0]), to: secs(t[1]), text: words });
  }
  return cues.filter((c) => c.to > c.from && plain(c.text).text.trim());
}

// ── the page ──
const KINDS = /\.(srt|vtt|ass|ssa)$/i, clock = (t) => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };
const size = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
let movie = null, subs = [], run = 0, shown = null;
const say = (text, more = "", link = null) => { $("say").textContent = text; $("saymore").replaceChildren(more, ...(link ? [" ", el("a", { href: link[0], text: link[1] })] : [])); };
const WHY = {
  kind: ["That isn’t an MP4", "This page puts subtitles into MP4, M4V and MOV files."],
  short: ["That MP4 isn’t complete", "It stops in the middle, as if the download or the copy never finished. Get it again, then try once more."],
  pieces: ["That MP4 is saved in little pieces", "Streams and some recorders do that, and this page can’t add to one. ffmpeg puts it together without losing anything: ffmpeg -i movie.mp4 -c copy together.mp4"],
  open: ["That MP4 is an unusual one", "It doesn’t say where its picture ends, so nothing can safely go after it."],
  empty: ["Those subtitles are for after the movie", "Not one line comes before it ends. Most likely they’re from another movie."],
};
const trouble = (e, name) => { const mkv = /\.(mkv|webm)$/i.test(name), [a, b] = mkv ? ["That’s an MKV, and this page only does MP4", "An MKV can hold subtitles as well. Here’s how to turn it into an MP4 without losing quality:"] : WHY[e.why] || ["That didn’t work", "The file couldn’t be read to the end."]; say(a, b, mkv ? ["/guides/mkv-to-mp4-mac/", "MKV to MP4 on a Mac."] : null); if (!e.why) console.warn(e); };
async function take(files) {
  const mine = ++run; say("");
  for (const f of files) {
    if (KINDS.test(f.name)) {
      const bytes = new Uint8Array(await f.arrayBuffer()), { text, name } = decode(bytes), cues = parse(text); if (mine !== run) return;
      if (!cues.length) { say("There are no lines in that file", "An .srt, .vtt or .ass file with subtitles in it is what this needs."); continue; }
      subs = subs.filter((s) => s.file !== f.name); subs.push({ file: f.name, cues, lang: guess(f.name, cues), name: "", letters: name, bytes: name && bytes });
    } else if (/\.(sub|idx|sup)$/i.test(f.name)) say("Those are picture subtitles", "They can’t be read as text. Look for an .srt of the same movie.");
    else try { const known = await look(f); if (mine !== run) return; movie = { f, known }; } catch (e) { if (mine !== run) return; movie = null; draw(); trouble(e, f.name); return; }
  }
  draw();
  if (!$("say").textContent) { if (movie && !subs.length) say("Now the subtitle file", "An .srt, .vtt or .ass file. Several languages at once are fine."); else if (subs.length && !movie) say("Now the movie", "An MP4, M4V or MOV. It can be a big one: only the end of the file is new."); }
}
const oddLine = (s) => { const c = s.cues.find((c) => /[^\x00-\x7f“”‘’–—…]/.test(c.text) && plain(c.text).text.length > 12) || s.cues.find((c) => /[^\x00-\x7f]/.test(c.text)) || s.cues[0]; return plain(c.text).text.replace(/\n/g, " ").slice(0, 90); };
function draw() {
  $("slot-movie").textContent = movie ? movie.f.name : "The movie (MP4)"; $("slot-movie").classList.toggle("have", !!movie);
  $("slot-subs").textContent = subs.length > 1 ? `${subs.length} subtitle files` : subs[0]?.file || "Its subtitle file"; $("slot-subs").classList.toggle("have", !!subs.length);
  const both = movie && subs.length; $("result").hidden = !both; $("saved").textContent = ""; if (!both) { preview(null); return; }
  const { seconds, tracks } = movie.known, old = tracks.filter((t) => ["sbtl", "text", "subt", "clcp"].includes(t.kind));
  $("list").replaceChildren(...subs.map((s, i) => el("li", {},
    el("div", { class: "a-what" }, el("b", { text: s.file }), el("span", { text: `${s.cues.length.toLocaleString("en-US")} ${s.cues.length === 1 ? "line" : "lines"}, the first at ${clock(s.cues.reduce((a, c) => Math.min(a, c.from), Infinity))}` })),
    el("label", {}, el("span", { class: "sr", text: `Language of ${s.file}` }), el("select", { onchange: (e) => { s.lang = e.target.value; $("saved").textContent = ""; } }, ...Object.entries(LANGS).map(([c, n]) => el("option", { value: c, text: n, selected: c === s.lang })))),
    s.letters && el("label", { class: "a-old" }, el("span", { text: "An old kind of file. Is this line right?" }), el("q", { text: oddLine(s) }), el("select", { "aria-label": `Letters of ${s.file}`, onchange: (e) => { s.letters = e.target.value; s.cues = parse(decode(s.bytes, s.letters).text); s.lang = guess(s.file, s.cues); shown && (shown.s = null); draw(); } }, ...Object.entries(ALPHABETS).map(([c, n]) => el("option", { value: c, text: n, selected: c === s.letters })))),
    el("button", { type: "button", class: "a-off", "aria-label": `Leave out ${s.file}`, text: "Leave out", onclick: () => { subs.splice(i, 1); say(""); draw(); if (!subs.length) say("Now the subtitle file", "An .srt, .vtt or .ass file."); } }))));
  const last = (s) => s.cues.reduce((a, c) => Math.max(a, c.from), 0), far = subs.find((s) => seconds && last(s) > seconds + 20), early = subs.find((s) => seconds > 1200 && s.cues.length > 50 && last(s) < seconds * 0.6), odd = far || early;
  $("odd").hidden = !odd; if (odd) $("odd-text").textContent = far ? `The last line of ${odd.file} comes at ${clock(last(odd))}, and the movie ends at ${clock(seconds)}. Is it the right file?` : `The last line of ${odd.file} comes at ${clock(last(odd))}, long before the movie ends at ${clock(seconds)}. Is it the right file?`;
  $("old").textContent = old.length ? `The movie already has ${old.length === 1 ? "one subtitle track" : `${old.length} subtitle tracks`} (${old.map((t) => LANGS[t.lang] && t.lang !== "und" ? LANGS[t.lang] : "no language given").join(", ")}). ${old.length === 1 ? "It stays" : "They stay"}.` : "";
  $("save-size").textContent = `About ${size(movie.f.size)}, like now. Needs that much room on the drive you save to.`;
  preview(subs[0]);
}

// ── a look at it: the movie, with the first lines on it ──
// (The browser takes any "<" for the start of a tag: only slanted, bold and underlined stay tags.)
const safe = (t) => t.replace(/&/g, "&amp;").replace(/<(\/?[biu])>/gi, "\ue001$1\ue002").replace(/<\/?(?:s|font|span|c|v|rt|ruby|lang|em|strong)(?:[\s.=][^>]*)?>/gi, "").replace(/[<\ue000]/g, "&lt;").replace(/>/g, "&gt;").replace(/\ue001/g, "<").replace(/\ue002/g, ">");
function preview(s) {
  const box = $("look"), v = $("video");
  if (!s) { box.hidden = true; if (shown) { URL.revokeObjectURL(shown.url); shown = null; v.removeAttribute("src"); v.load(); } return; }
  if (shown?.f !== movie.f) { if (shown) URL.revokeObjectURL(shown.url); shown = { f: movie.f, url: URL.createObjectURL(movie.f) }; v.src = shown.url; box.hidden = false; }
  if (shown.s === s) return; shown.s = s;
  const t = shown.track || (shown.track = v.addTextTrack("subtitles", "Yours")); t.mode = "showing"; for (const c of [...(t.cues || [])]) t.removeCue(c);
  for (const c of s.cues) try { t.addCue(new VTTCue(c.from, c.to, safe(c.text))); } catch { /* an odd time */ }
  const first = s.cues.find((c) => c.from > 1) || s.cues[0], go = () => { v.currentTime = Math.min(first.from + 0.15, Math.max(0, (v.duration || 1e9) - 0.5)); }; v.readyState ? go() : v.addEventListener("loadedmetadata", go, { once: true });
}
$("video").addEventListener("error", () => { $("look").hidden = true; }); // (A kind of picture this browser can't show. The saving works all the same.)
$("video").addEventListener("loadedmetadata", () => { if (!$("video").videoWidth) $("look").hidden = true; });

$("save").addEventListener("click", async () => {
  const b = $("save"); b.disabled = true; $("saved").textContent = "";
  try {
    const made = await addSubtitles(movie.f, subs, { show: $("show").checked, known: movie.known }); window.addSubs.last = made;
    const name = movie.f.name.replace(/(\.[^.]+)?$/, (x) => ` (subtitles)${x || ".mp4"}`), a = el("a", { href: URL.createObjectURL(made), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 36e5); // (A long movie takes its time to be written: let go of it after an hour.)
    $("saved").textContent = `Saving as ${name}. Play it once before you let go of the old one.`;
  } catch (e) { trouble(e, movie.f.name); $("say").scrollIntoView({ block: "center", behavior: "smooth" }); } finally { b.disabled = false; }
});
$("show").addEventListener("change", () => { $("saved").textContent = ""; });
$("pick").addEventListener("change", (e) => { take([...e.target.files]); e.target.value = ""; });
const drop = $("drop");
for (const k of ["dragenter", "dragover"]) document.addEventListener(k, (e) => { if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); drop.classList.add("over"); } });
for (const k of ["dragleave", "drop"]) document.addEventListener(k, (e) => { if (k === "drop" || !e.relatedTarget) drop.classList.remove("over"); });
document.addEventListener("drop", (e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); take([...e.dataTransfer.files]); } });
window.addSubs = { parse, take, last: null };
