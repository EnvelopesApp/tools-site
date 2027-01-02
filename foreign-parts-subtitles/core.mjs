/* Which lines of a subtitle file are the foreign ones, and a short file with only those. No page in here, so node can test it. */
const LANGS = "spanish|french|german|italian|russian|ukrainian|polish|czech|slovak|hungarian|romanian|bulgarian|serbian|croatian|bosnian|albanian|greek|turkish|arabic|hebrew|yiddish|farsi|persian|pashto|dari|kurdish|urdu|hindi|punjabi|bengali|tamil|telugu|thai|vietnamese|khmer|burmese|indonesian|malay|tagalog|filipino|japanese|korean|mandarin|cantonese|chinese|mongolian|portuguese|dutch|flemish|danish|norwegian|swedish|finnish|icelandic|estonian|latvian|lithuanian|irish|gaelic|welsh|basque|catalan|latin|swahili|zulu|xhosa|afrikaans|somali|amharic|hawaiian|maori|navajo|cherokee|lakota|comanche|quechua|nahuatl|mayan|aramaic|armenian|georgian|chechen|romani|creole|elvish|dwarvish|orcish|klingon|romulan|vulcan|na['’]vi|dothraki|valyrian|huttese|kryptonian|parseltongue|sign language|asl|foreign language|native language|alien language|other language|another language";
// A note in brackets that says somebody speaks it. “[Spanish guitar playing]” and “[in a French accent]” don’t.
const NOTE = /[[(]([^\])]{1,70})[\])]/g, LANG = new RegExp(`\\b(${LANGS})\\b`, "i"), NOT = /music|song|sing|guitar|play|radio|tv|television|accent|anthem|food|restaurant|flag|horn|chant|opera|melod|tune|band\b/i;
const HOME = /^\s*(?:in|speaks?|speaking|switch(?:es|ing)? to|back to|resumes?|continues? in)\s+(?:normal\s+)?english\b|^\s*english\s*$/i;
const plain = (s) => s.replace(/<[^>]*>/g, "").replace(/\{[^}]*\}/g, "");
function notes(text) {
  let foreign = null, home = false;
  for (const m of plain(text).matchAll(NOTE)) { if (HOME.test(m[1])) home = true; else if (LANG.test(m[1]) && !NOT.test(m[1])) foreign ??= m[1].match(LANG)[1]; }
  return { foreign, home };
}
/* What’s left to read once the notes and the speaker’s name are gone. */
const rest = (text) => plain(text).replace(NOTE, " ").replace(/^[\s\-–—]*[A-Z][A-Z .'’0-9]{1,24}:/gm, " ").replace(/[\s\-–—♪:.…"“”]+/g, " ").trim();
const SECS = /(?:(\d{1,3}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/g;
export function parse(text) {
  const lines = text.replace(/^\ufeff/, "").split(/\r\n|\r|\n/), cues = [];
  for (let i = 0; i < lines.length; i++) {
    const ass = /^Dialogue:/.test(lines[i]); if (!ass && !lines[i].includes("-->")) continue;
    const t = [...lines[i].matchAll(SECS)].slice(0, 2).map((m) => (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, "0") / 1000); if (t.length < 2) continue;
    let say;
    if (ass) say = lines[i].split(",").slice(9).join(",").replace(/\{[^}]*\\i1[^}]*\}/g, "<i>").replace(/\{[^}]*\\i0?[^}]*\}/g, "</i>").replace(/\{[^}]*\}/g, "").replace(/\\[Nn]/g, "\n").replace(/^(<i>)([^<]*)$/, "$1$2</i>");
    else { const all = []; while (i + 1 < lines.length && lines[i + 1].trim() && !lines[i + 1].includes("-->")) all.push(lines[++i]); say = all.join("\n"); }
    if (say.trim()) cues.push({ from: t[0], to: t[1], text: say.trim() });
  }
  return cues.sort((a, b) => a.from - b.from);
}
/* marked: a note says so, and the English is there. only: there’s just the note, without what was said. italic: the whole line leans.
   Some files say where it starts and, with “[in English]”, where it ends. Then the lines between belong to it too, but only if it does end,
   in the same scene: one note too few, and half the movie would be ticked. (Seen in real files.) */
export function find(cues) {
  const seen = cues.map((c) => notes(c.text)), words = cues.map((c) => !!rest(c.text)), marked = new Set(), only = new Set(), italic = new Set();
  cues.forEach((c, i) => {
    if (seen[i].foreign) {
      (words[i] ? marked : only).add(i);
      let k = i + 1; while (k < cues.length && k - i <= 60 && !seen[k].home && cues[k].from - cues[k - 1].to < 20) k++;
      if (!seen[i].home && k < cues.length && seen[k].home && k - i <= 60 && cues[k].from - cues[k - 1].to < 20) for (let m = i + 1; m < k; m++) if (words[m]) marked.add(m);
    }
    if (words[i] && /<i>/i.test(c.text) && !rest(c.text.replace(/<i>[\s\S]*?(?:<\/i>|$)/gi, " ")) && !/♪|♫|^\s*#/.test(c.text)) italic.add(i);
  });
  return { marked, only, italic };
}
const stamp = (t) => { const ms = Math.round(t * 1000), two = (v) => String(v).padStart(2, "0"); return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, "0")}`; };
/* The line as it goes into the short file: without “[in Spanish]”, everything else as it was. */
export const clean = (text) => text.replace(NOTE, (all, inside) => (HOME.test(inside) || (LANG.test(inside) && !NOT.test(inside)) ? "" : all)).split("\n").map((l) => l.replace(/[ \t]+/g, " ").replace(/^((?:<[^>]*>)*-?) +/, (m, a) => (a.endsWith("-") ? a + " " : a)).trim()).filter((l) => plain(l).replace(/^[\s\-–—]+/, "")).join("\n");
export function srt(cues) { const out = cues.map((c) => ({ ...c, text: clean(c.text) })).filter((c) => c.text); return out.map((c, i) => `${i + 1}\r\n${stamp(c.from)} --> ${stamp(c.to)}\r\n${c.text.replace(/\n/g, "\r\n")}\r\n`).join("\r\n"); }
/* Movie.en.sdh.srt → Movie.en.forced.srt */
export function named(name) {
  const base = name.replace(/\.(srt|vtt|ass|ssa|txt)$/i, "").replace(/\.(sdh|cc|hi|full|default|forced)(?=\.|$)/gi, ""), m = base.match(/^(.*)[._ -](en|eng|english|es|spa|fr|fre|fra|de|ger|deu|it|ita|pt|por|nl|dut|nld|sv|swe|da|dan|no|nor|fi|fin|pl|pol)$/i);
  return m && m[1] ? `${m[1]}.${/^(eng|english)$/i.test(m[2]) ? "en" : m[2].toLowerCase()}.forced.srt` : `${base}.en.forced.srt`;
}
/* Scenes: lines with less than `gap` seconds of quiet between them. */
export function scenes(cues, gap = 8) { const out = []; cues.forEach((c, i) => { const s = out[out.length - 1]; if (s && c.from - cues[i - 1].to < gap && s.length < 40) s.push(i); else out.push([i]); }); return out; }
export const SAMPLE = [
  ["0:00:41,200", "0:00:43,900", "The ferry leaves at six.\nIt always leaves at six."], ["0:00:44,300", "0:00:46,100", "And what if we miss it?"], ["0:00:46,600", "0:00:48,000", "[seagulls calling]"],
  ["0:01:12,000", "0:01:14,400", "[in Spanish] Good morning.\nTwo coffees, please."], ["0:01:14,900", "0:01:17,300", "[in Spanish] Milk? Sugar?\nOr a little courage?"], ["0:01:17,800", "0:01:19,500", "[in Spanish] Is it that easy to see?"], ["0:01:20,100", "0:01:22,000", "What did she say?"], ["0:01:22,300", "0:01:23,800", "She said good luck."],
  ["0:02:05,000", "0:02:07,200", "[Spanish guitar playing]"], ["0:02:09,000", "0:02:11,700", "<i>Dear Rosa, the island is smaller\nthan in your photographs.</i>"], ["0:02:12,100", "0:02:14,000", "<i>The sea isn’t.</i>"],
  ["0:03:30,500", "0:03:32,600", "CAPTAIN: [in Spanish] Nobody goes out today.\nLook at that sky."], ["0:03:33,000", "0:03:34,800", "He likes you."], ["0:03:35,200", "0:03:36,900", "[in Spanish] I can hear you, you know."], ["0:03:37,500", "0:03:39,000", "[speaking Spanish]"], ["0:03:39,600", "0:03:41,300", "So, is that a yes?"],
].map(([a, b, t], i) => `${i + 1}\n0${a} --> 0${b}\n${t}\n`).join("\n");
