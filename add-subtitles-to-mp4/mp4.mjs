/* Puts subtitles into an MP4 without touching its picture or sound. No browser needed: a Blob or File in, a Blob out.
   An MP4 is a row of boxes. One of them, moov, is the table of contents. Everything else stays where it is, byte for byte:
   the new lines and a new moov go at the end, and the old moov, if something comes after it, turns into empty space.
   Made from ISO 14496-12 (the boxes) and 3GPP TS 26.245 (tx3g, the kind of subtitle that Apple, Plex and VLC read in an MP4). */

/* ── bytes ── */
const u8 = (...n) => Uint8Array.from(n), ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const u16 = (n) => u8((n >> 8) & 255, n & 255), u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };
const u64 = (n) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n)); return b; };
const join = (...parts) => { const out = new Uint8Array(parts.reduce((t, p) => t + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const box = (type, ...parts) => { const body = join(...parts); return join(u32(body.length + 8), ascii(type), body); };
const full = (type, version, flags, ...parts) => box(type, u32((version << 24) | flags), ...parts);
const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength), name4 = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
export class Cannot extends Error { constructor(why) { super(why); this.why = why; } }

/* ── reading ── */
/* The boxes at the top of a file: only their first bytes are read, so a 40 GB movie takes no longer than a short one. */
export async function top(file) {
  const list = []; let at = 0;
  while (at + 8 <= file.size) {
    const b = new Uint8Array(await file.slice(at, at + 16).arrayBuffer()), v = view(b), type = name4(b, 4);
    let size = v.getUint32(0), head = 8, open = false;
    if (size === 1) { if (b.length < 16) break; size = Number(v.getBigUint64(8)); head = 16; } else if (size === 0) { size = file.size - at; open = true; }
    if (!list.length && !["ftyp", "moov", "mdat", "free", "skip", "wide", "pnot", "styp"].includes(type)) throw new Cannot("kind");
    if (size < head || !/^[\x20-\x7e\xa9]{4}$/.test(type)) { if (!list.length) throw new Cannot("kind"); break; }
    if (at + size > file.size) { if (["moov", "mdat"].includes(type) || !list.some((x) => x.type === "moov")) throw new Cannot("short"); break; } // (Half a movie. Or a bit of junk at the end: that's left behind.)
    list.push({ type, at, size, head, open }); at += size;
    if (list.length > 20000) throw new Cannot("pieces");
  }
  return list;
}
/* The boxes inside a piece of bytes. */
function inside(b, from = 0, to = b.length) {
  const list = [], v = view(b);
  while (from + 8 <= to) {
    let size = v.getUint32(from), head = 8;
    if (size === 1 && from + 16 <= to) { size = Number(v.getBigUint64(from + 8)); head = 16; } else if (size === 0) size = to - from;
    if (size < head || from + size > to) break;
    list.push({ type: name4(b, from + 4), at: from, body: from + head, end: from + size }); from += size;
  }
  return list;
}
const find = (b, at, ...path) => { let here = at; for (const p of path) { here = here && inside(b, here.body, here.end).find((x) => x.type === p); } return here; };
const language = (n) => (n >= 0x400 ? String.fromCharCode(...[10, 5, 0].map((s) => ((n >> s) & 31) + 0x60)) : "und");
const TEXT = new Set(["sbtl", "text", "subt", "clcp"]);
/* What's in the table of contents. */
export function contents(moov) {
  const v = view(moov), all = inside(moov, headOf(moov)), head = all.find((x) => x.type === "mvhd"); if (!head) throw new Cannot("kind");
  const long = moov[head.body] === 1, scale = v.getUint32(head.body + (long ? 20 : 12)), length = long ? Number(v.getBigUint64(head.body + 24)) : v.getUint32(head.body + 16);
  const tracks = all.filter((x) => x.type === "trak").map((t) => {
    const tk = find(moov, t, "tkhd"), h = find(moov, t, "mdia", "hdlr"), md = find(moov, t, "mdia", "mdhd"); if (!tk || !h || !md) return null;
    const o = tk.body + (moov[tk.body] === 1 ? 32 : 20), l = md.body + (moov[md.body] === 1 ? 32 : 20), m = (i) => v.getInt32(o + 20 + 4 * i);
    let w = v.getUint32(o + 56) / 65536, hi = v.getUint32(o + 60) / 65536; if (m(0) === 0 && m(1) !== 0) [w, hi] = [hi, w]; // (filmed upright with a phone)
    return { at: tk.body, id: v.getUint32(tk.body + (moov[tk.body] === 1 ? 20 : 12)), on: !!(moov[tk.body + 3] & 1), group: v.getUint16(o + 14), kind: name4(moov, h.body + 8), lang: language(v.getUint16(l)), w, h: hi };
  }).filter(Boolean);
  return { scale, seconds: scale ? length / scale : 0, next: head.end - 4, tracks, pieces: all.some((x) => x.type === "mvex") };
}
export async function look(file) {
  const boxes = await top(file), m = boxes.find((x) => x.type === "moov");
  if (!m) throw new Cannot(boxes.some((x) => x.type === "ftyp" || x.type === "mdat") ? "short" : "kind");
  if (m.size > 3e8) throw new Cannot("kind");
  const moov = new Uint8Array(await file.slice(m.at, m.at + m.size).arrayBuffer());
  if (find(moov, { body: headOf(moov), end: moov.length }, "cmov")) throw new Cannot("kind");
  const c = contents(moov); if (c.pieces || boxes.some((x) => x.type === "moof")) throw new Cannot("pieces");
  return { boxes, moov, ...c };
}

/* ── the lines ── */
const MARK = /<\/?(b|i|u|s|font|span|c|v|rt|ruby|lang|em|strong)(?:[\s.=][^>]*)?>/gi, FACE = { b: 1, i: 2, u: 4 };
/* "<i>Wait</i> for me" → the words, and which of them are slanted. Places are counted in letters, not bytes.
   (LESS stands for a "<" that was written out as one, as in "&lt;door slams&gt;".) */
export const LESS = "\ue000";
export function plain(text) {
  const spans = [], open = {}; let out = "", last = 0;
  const count = () => [...out].length, add = (s) => { out += s; };
  for (const m of text.matchAll(MARK)) {
    add(text.slice(last, m.index)); last = m.index + m[0].length; const tag = m[1].toLowerCase(); if (!FACE[tag]) continue;
    if (m[0][1] !== "/") open[tag] ??= count(); else if (open[tag] !== undefined) { if (count() > open[tag]) spans.push({ from: open[tag], to: count(), face: FACE[tag] }); delete open[tag]; }
  }
  add(text.slice(last)); for (const [tag, from] of Object.entries(open)) if (count() > from) spans.push({ from, to: count(), face: FACE[tag] });
  return { text: out.replaceAll(LESS, "<"), spans };
}
/* One after the other, with nothing in between left out: an MP4 wants every moment covered, also the quiet ones. */
export function timeline(cues, seconds) {
  const end = Math.round((seconds || Infinity) * 1000), list = cues.map((c) => ({ a: Math.round(c.from * 1000), z: Math.min(end, Math.round(c.to * 1000)), text: c.text })).filter((c) => c.text && c.z > c.a && c.a >= 0).sort((x, y) => x.a - y.a || x.z - y.z);
  const cuts = [...new Set([0, ...list.flatMap((c) => [c.a, c.z])])].sort((x, y) => x - y), out = []; let first = 0;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], z = cuts[i + 1]; while (first < list.length && list[first].z <= a) first++;
    const up = []; for (let k = first; k < list.length && list[k].a <= a; k++) if (list[k].z > a) up.push(list[k].text);
    const text = up.join("\n"), before = out[out.length - 1];
    if (before && before.text === text && (!text || up.length > 1)) before.ms += z - a; else out.push({ ms: z - a, text });
  }
  return out;
}
const utf8 = new TextEncoder();
function sample(text, size) {
  const { text: words, spans } = plain(text); let bytes = utf8.encode(words); if (bytes.length > 65000) bytes = bytes.slice(0, 0);
  if (!spans.length || !bytes.length) return join(u16(bytes.length), bytes);
  // Slanted and bold can overlap, the records for it can't.
  const cuts = [...new Set(spans.flatMap((s) => [s.from, s.to]))].sort((a, b) => a - b), runs = [];
  for (let i = 0; i + 1 < cuts.length; i++) { const face = spans.filter((s) => s.from <= cuts[i] && s.to >= cuts[i + 1]).reduce((f, s) => f | s.face, 0); if (face) runs.push(join(u16(cuts[i]), u16(cuts[i + 1]), u16(1), u8(face, size, 255, 255, 255, 255))); }
  return join(u16(bytes.length), bytes, box("styl", u16(runs.length), ...runs));
}

/* ── writing ── */
const pack = (code) => { const c = /^[a-z]{3}$/.test(code) ? code : "und"; return [...c].reduce((n, x) => (n << 5) | (x.charCodeAt(0) - 0x60), 0); };
const runs = (values) => { const out = []; for (const v of values) { const l = out[out.length - 1]; l && l[1] === v ? l[0]++ : out.push([1, v]); } return out; };
function trak({ id, scale, samples, sizes, at, lang, name, on, group, w, h, quick }) {
  const ms = samples.reduce((t, s) => t + s.ms, 0), long = Math.round((ms / 1000) * scale), big = long > 0xffffffff, W = Math.round(w), H = Math.round(h), tall = Math.round(H * 0.24), size = Math.max(12, Math.min(200, Math.round(H / 18)));
  const matrix = [0x10000, 0, 0, 0, 0x10000, 0, 0, (H - tall) * 65536, 0x40000000].map((n) => u32(n >>> 0)), many = runs(samples.map((s) => s.ms));
  const look = box("tx3g", new Uint8Array(6), u16(1), u32(0), u8(1, 255), u8(0, 0, 0, 0), u16(0), u16(0), u16(tall), u16(W), u16(0), u16(0), u16(1), u8(0, size), u8(255, 255, 255, 255), box("ftab", u16(1), u16(1), u8(9), ascii("Helvetica")));
  return box("trak",
    full("tkhd", big ? 1 : 0, on ? 3 : 2, ...(big ? [u64(0), u64(0), u32(id), u32(0), u64(long)] : [u32(0), u32(0), u32(id), u32(0), u32(long)]), new Uint8Array(8), u16(0), u16(group), u16(0), u16(0), ...matrix, u32(W * 65536), u32(tall * 65536)),
    box("mdia",
      full("mdhd", 0, 0, u32(0), u32(0), u32(1000), u32(ms), u16(pack(lang)), u16(0)),
      full("hdlr", 0, 0, quick ? ascii("mhlr") : u32(0), ascii("sbtl"), new Uint8Array(12), ...(quick ? [u8(0)] : [utf8.encode(name || "Subtitles"), u8(0)])),
      box("minf", quick ? box("gmhd", full("gmin", 0, 0, u16(0x40), u16(0x8000), u16(0x8000), u16(0x8000), u16(0), u16(0))) : full("nmhd", 0, 0), box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))),
        box("stbl", full("stsd", 0, 0, u32(1), look), full("stts", 0, 0, u32(many.length), ...many.flatMap(([n, d]) => [u32(n), u32(d)])), full("stsc", 0, 0, u32(1), u32(1), u32(sizes.length), u32(1)),
          full("stsz", 0, 0, u32(0), u32(sizes.length), ...sizes.map(u32)), at > 0xffffffff ? full("co64", 0, 0, u32(1), u64(at)) : full("stco", 0, 0, u32(1), u32(at))))),
    ...(name ? [box("udta", box("name", utf8.encode(name)))] : []));
}
/* Players show one track of each group at a time. So the subtitles share one, and nothing but subtitles is in it. */
const groupFor = (tracks) => { const others = new Set(tracks.filter((t) => !TEXT.has(t.kind)).map((t) => t.group)), old = tracks.find((t) => TEXT.has(t.kind) && t.group && !others.has(t.group)); let g = old?.group || 2; while (!old && others.has(g)) g++; return g; };
/* file: the movie. subs: [{ cues: [{ from, to, text }], lang: "eng", name: "" }]. show: the first one is on from the start. */
export async function addSubtitles(file, subs, { show = false, known = null } = {}) {
  const { boxes, moov, scale, seconds, next, tracks } = known || (await look(file)), picture = tracks.find((t) => t.kind === "vide"), m = boxes.find((x) => x.type === "moov");
  const w = picture?.w || 1280, h = picture?.h || 720, group = groupFor(tracks), quick = name4(new Uint8Array(await file.slice(8, 12).arrayBuffer()), 0) === "qt  ";
  const after = boxes.some((x) => x.at > m.at && !["free", "skip", "wide"].includes(x.type)), parts = []; let at = 0;
  for (const b of boxes) {
    if (!after && b.at >= m.at) break; // (Nothing but the table of contents comes here: the new one takes its place.)
    if (b === m) parts.push(join(u32(b.size), ascii("free")), new Uint8Array(b.size - 8));
    else if (b.open) { // (“As long as the file”: it has to say how long, now that something comes after it.)
      if (b.size > 0xffffffff) throw new Cannot("open");
      parts.push(u32(b.size), file.slice(b.at + 4, b.at + b.size));
    } else parts.push(file.slice(b.at, b.at + b.size));
    at = b.at + b.size;
  }
  let id = Math.max(view(moov).getUint32(next), ...tracks.map((t) => t.id + 1)); if (id > 0xfffffff0) id = Math.max(...tracks.map((t) => t.id)) + 1;
  const made = subs.map((s) => { const samples = timeline(s.cues, seconds); const size = Math.max(12, Math.min(200, Math.round(h / 18))); return { ...s, samples, bytes: samples.map((x) => sample(x.text, size)) }; }).filter((s) => s.samples.some((x) => x.text));
  if (!made.length) throw new Cannot("empty");
  const data = join(...made.flatMap((s) => s.bytes)), text = join(u32(data.length + 8), ascii("mdat"), data), fresh = moov.slice(); let place = at + 8;
  if (show) for (const t of tracks) if (TEXT.has(t.kind)) fresh[t.at + 3] &= 254; // (Two at once would sit on top of each other.)
  const added = made.map((s, i) => { const sizes = s.bytes.map((b) => b.length), t = trak({ id: id++, scale, samples: s.samples, sizes, at: place, lang: s.lang, name: s.name, on: show && i === 0, group, w, h, quick }); place += sizes.reduce((a, b) => a + b, 0); return t; });
  new DataView(fresh.buffer).setUint32(next, id);
  const body = join(fresh.subarray(headOf(moov)), ...added), newer = join(u32(body.length + 8), ascii("moov"), body);
  return new Blob([...parts, text, newer], { type: file.type || "video/mp4" });
}
const headOf = (b) => (view(b).getUint32(0) === 1 ? 16 : 8);

/* ── which language is it? By the name first, then by its everyday words ── */
export const LANGS = { eng: "English", spa: "Spanish", fra: "French", deu: "German", ita: "Italian", por: "Portuguese", nld: "Dutch", swe: "Swedish", nor: "Norwegian", dan: "Danish", fin: "Finnish", isl: "Icelandic", pol: "Polish", ces: "Czech", slk: "Slovak", hun: "Hungarian", ron: "Romanian", bul: "Bulgarian", hrv: "Croatian", srp: "Serbian", slv: "Slovenian", ell: "Greek", tur: "Turkish", rus: "Russian", ukr: "Ukrainian", ara: "Arabic", heb: "Hebrew", fas: "Persian", hin: "Hindi", ben: "Bengali", tam: "Tamil", tel: "Telugu", urd: "Urdu", tha: "Thai", vie: "Vietnamese", ind: "Indonesian", msa: "Malay", fil: "Filipino", zho: "Chinese", jpn: "Japanese", kor: "Korean", cat: "Catalan", lat: "Latin", und: "Another one" };
const SHORT = { en: "eng", es: "spa", fr: "fra", de: "deu", it: "ita", pt: "por", nl: "nld", sv: "swe", no: "nor", nb: "nor", da: "dan", fi: "fin", is: "isl", pl: "pol", cs: "ces", sk: "slk", hu: "hun", ro: "ron", bg: "bul", hr: "hrv", sr: "srp", sl: "slv", el: "ell", tr: "tur", ru: "rus", uk: "ukr", ar: "ara", he: "heb", fa: "fas", hi: "hin", bn: "ben", ta: "tam", te: "tel", ur: "urd", th: "tha", vi: "vie", id: "ind", ms: "msa", tl: "fil", zh: "zho", ja: "jpn", ko: "kor", ca: "cat", la: "lat",
  fre: "fra", ger: "deu", dut: "nld", cze: "ces", slo: "slk", rum: "ron", gre: "ell", per: "fas", may: "msa", chi: "zho", ice: "isl" };
const COMMON = { eng: "the you and what that this is it's don't have", spa: "que los una para está pero cómo por qué muy", fra: "les des est pas vous une dans je c'est mais", deu: "ich nicht das ist und sie ein wir aber was", ita: "che non sono per una della cosa è perché ho", por: "não uma você que para isso está com eu mas", nld: "het een niet dat ik van wat maar zijn je", swe: "jag är inte det och att en som du vad", nor: "jeg ikke det er og på som deg hva å", dan: "jeg ikke det er og på af dig hvad at", pol: "nie się jest co to że na tak jak ale", tur: "bir bu ve ne için değil ben var çok evet", ind: "yang tidak aku kau dan ini itu apa kita di", hun: "nem hogy egy van ez és az meg csak mit", ron: "nu este să și un ce mai pentru am asta", ces: "ne je se to že jsem co ale tak jsi", fin: "on ei se hän mitä että olen ja en mutta", vie: "không là tôi anh có và của một đi cô", hrv: "nije sam što je da se ne smo ali kako" };
const LETTERS = [[/[\u3040-\u30ff]/g, "jpn"], [/[\uac00-\ud7af]/g, "kor"], [/[\u4e00-\u9fff]/g, "zho"], [/[\u0590-\u05ff]/g, "heb"], [/[\u0e00-\u0e7f]/g, "tha"], [/[\u0370-\u03ff]/g, "ell"], [/[\u0900-\u097f]/g, "hin"], [/[\u0980-\u09ff]/g, "ben"], [/[\u0b80-\u0bff]/g, "tam"], [/[\u0c00-\u0c7f]/g, "tel"], [/[\u0600-\u06ff]/g, "ara"], [/[\u0400-\u04ff]/g, "rus"]];
export function guess(file, cues) {
  const parts = file.toLowerCase().replace(/\.(srt|vtt|ass|ssa)$/, "").split(/[.\s_()[\]-]+/).filter((p) => p && !["sdh", "cc", "hi", "forced", "default", "full", "subs", "subtitles"].includes(p)), tail = parts.slice(-2).reverse();
  for (const p of tail) { const whole = Object.entries(LANGS).find(([c, n]) => c !== "und" && n.toLowerCase() === p); if (whole) return whole[0]; }
  const at = parts.length > 1 && (SHORT[parts[parts.length - 1]] || (LANGS[parts[parts.length - 1]] && parts[parts.length - 1] !== "und" ? parts[parts.length - 1] : null) || (parts.length > 2 && /^(br|pt|us|gb|mx|es|419|ca|cn|tw|hans|hant)$/.test(parts[parts.length - 1]) ? SHORT[parts[parts.length - 2]] : null)); // (“pt-BR”)
  const text = cues.map((c) => c.text).join(" ").replace(/<[^>]*>/g, "").slice(0, 60000).toLowerCase(), all = text.replace(/[^\p{L}]/gu, "").length || 1;
  let seen = null;
  for (const [r, code] of LETTERS) if ((text.match(r) || []).length / all > (code === "jpn" ? 0.1 : 0.3)) { seen = code === "rus" && /[іїєґ]/.test(text) ? "ukr" : code === "ara" && /[پچگژ]/.test(text) ? "fas" : code; break; }
  if (!seen) {
    const words = new Map(); for (const w of text.match(/[\p{L}']+/gu) || []) words.set(w, (words.get(w) || 0) + 1);
    const total = [...words.values()].reduce((a, b) => a + b, 0), score = Object.entries(COMMON).map(([code, list]) => [code, list.split(" ").reduce((t, w) => t + (words.get(w) || 0), 0) / (total || 1)]).sort((a, b) => b[1] - a[1]);
    if (score[0][1] > 0.06 && score[0][1] > score[1][1] * 1.15) seen = score[0][0];
  }
  if (!at || !seen || at === seen) return at || seen || "und";
  const near = [["hrv", "srp", "slv"], ["nor", "dan"], ["ind", "msa"], ["rus", "bul", "srp", "ukr"], ["ces", "slk"], ["ara", "fas", "urd"]].some((g) => g.includes(at) && g.includes(seen));
  return !near && (COMMON[at] || LETTERS.some(([, c]) => c === at)) ? seen : at; // (“Let.It.srt” isn't Italian.)
}
