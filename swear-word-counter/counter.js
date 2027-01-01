/* The swear word counter, and the page that takes them out: reads subtitle files in the browser. Nothing is sent anywhere.
   The words to look for are in DATA, packed only so that they don't stand here in the open. */
(() => {
  "use strict";
  const DATA = "eyJraW5kcyI6IFt7ImlkIjogImdvZCIsICJuYW1lIjogIkdvZOKAmXMgbmFtZSIsICJwbGFpbiI6IDEsICJyZSI6ICJcXGJnb2RbLSBdP2RhbVthLXpdKnxcXGIoPzpiZSk/amVzdXMoPzpbICxdKyg/OmhcXC4/ICk/Y2hyaXN0KT9cXGJ8XFxiY2hyaXNzYWtlcz9cXGJ8XFxiY2hyaXN0KD8hbWFzfGlhbnxlbnxpbnxvcGgpXFxifFxcYig/Om9oWyAsXSspP215IGdvZFxcYnxcXGJmb3IgKD86Z29kfGNocmlzdHxwZXRlKVsn4oCZXT9zIHNha2VcXGJ8XFxic3dlYXIgdG8gZ29kXFxifFxcYmdvZFstIF0/KD86YXdmdWx8Zm9yc2FrZW4pXFxifFxcYig/Omdvb2R8ZGVhcikgKD86Z29kfGxvcmQpXFxiIn0sIHsiaWQiOiAiZiIsICJuYW1lIjogIlRoZSBGLXdvcmQiLCAicmUiOiAiW2Etel17MCwxMn0tP2YoPzp1fFxcKnxAKWM/a1thLXpdezAsMjB9KD86WyfigJldKD8hc1xcYilbYS16XXswLDJ9KT98W2Etel17MCwxMn1mW3UqQCMtXVtjKkAjLV1rW2Etel17MCwyMH18XFxiZlsqX117Mix9W2Etel0qfFxcYmYtezIsfVthLXpdKnxcXGJmdVsqLV17Mn1bYS16XSoifSwgeyJpZCI6ICJzIiwgIm5hbWUiOiAiVGhlIFMtd29yZCIsICJyZSI6ICJcXGJbYS16XXswLDEyfXNoKD86aXxcXCp8ISl0KD8hb1xcYilbYS16XXswLDIwfXxcXGJzWypdezIsfVthLXpdKnxcXGJzaFsqXXsyfVthLXpdKiJ9LCB7ImlkIjogImIiLCAibmFtZSI6ICJCLXdvcmRzIiwgInJlIjogIlxcYmJpdGNoW2Etel0qfFxcYmJbKl17Mix9W2Etel0qfFxcYmJhc3RhcmRzP1xcYnxcXGJzb24gb2YgYSBiXFxiIn0sIHsiaWQiOiAiYSIsICJuYW1lIjogIkEtd29yZHMiLCAicmUiOiAiXFxiKD86W2Etel0rLSk/KD86ZHVtYnxiYWR8amFja3xzbWFydHxoYXJkfGxhcmR8ZmF0fGhhbGZ8a2lja3xjYW5keXxwdW5rfGxhbWV8d2lzZXxjcmF6eXxzb3JyeSk/LT9hc3MoPzplc3xlZHxob2xlfGhvbGVzfGhhdHxoYXRzfHdpcGV8d2lwZXMpP1xcYnxcXGJhcnNlKD86c3xob2xlfGhvbGVzKT9cXGJ8XFxiYVsqXXsyLH1bYS16XSoifSwgeyJpZCI6ICJ4IiwgIm5hbWUiOiAiQ3J1ZGUgd29yZHMgZm9yIGJvZGllcyBhbmQgcGVvcGxlIiwgInJlIjogIlxcYig/OmNvY2soPzpzfHN1Y2tlcnxzdWNrZXJzfHN1Y2tpbmcpP3xkaWNrKD86c3xoZWFkfGhlYWRzKT98cHJpY2tzP3xwdXNzKD86eXxpZXMpfGN1bnRzP3x0d2F0cz98d2Fuayg/OmVyfGVyc3xpbmcpP3x0aXRzP3x0aXR0aWVzfHNsdXRzP3x3aG9yZXM/fGRvdWNoZSg/OmJhZ3xiYWdzfHMpP3xib2xsb2NrcylcXGIifSwgeyJpZCI6ICJkIiwgIm5hbWUiOiAiRGFtbiIsICJyZSI6ICJcXGJkYW1uW2Etel0qfFxcYmRhbW1pdFxcYnxcXGJkWypdezIsfVthLXpdKiJ9LCB7ImlkIjogIm0iLCAibmFtZSI6ICJNaWxkZXIgb25lcyIsICJyZSI6ICJcXGJoZWxsXFxifFxcYmNyYXAoPzpzfHB5fHBlZCk/XFxifFxcYnBpc3MoPzplZHxlc3xpbmd8ZXIpP1xcYnxcXGJibG9vZHlcXGIoPz0gKD86aGVsbHxpZGlvdHxmb29sfHdlbGx8YXdmdWwpKXxcXGJzY3JldyAoPzp5b3V8aGltfGhlcnx0aGVtfHRoaXN8aXQpXFxiIn1dLCAiZXhhbXBsZSI6ICIxXG4wMDowMDo0MSwwMDAgLS0+IDAwOjAwOjQzLDUwMFxuV2hvIGxlZnQgdGhlIGRhbW4gZ2F0ZSBvcGVuP1xuXG4yXG4wMDowNDoxMiwyMDAgLS0+IDAwOjA0OjE0LDkwMFxuT2ggbXkgR29kLCB0aGUgZ29hdHMuXG5cbjNcbjAwOjA0OjE1LDMwMCAtLT4gMDA6MDQ6MTcsMDAwXG5XZWxsLCBzaGl0LlxuXG40XG4wMDoxMTo1MiwwMDAgLS0+IDAwOjExOjU1LDEwMFxuLSBXaGF0IHRoZSBoZWxsIGlzIHRoYXQ/XG4tIFRoYXQncyBteSBjYXIuXG5cbjVcbjAwOjE5OjAzLDQwMCAtLT4gMDA6MTk6MDYsMDAwXG5HZXQgeW91ciBhc3Mgb2ZmIHRoZSByb29mLCBXYWx0ZXIuXG5cbjZcbjAwOjE5OjA3LDEwMCAtLT4gMDA6MTk6MDksODAwXG5JJ20gc2VyaW91cy4gVGhhdCdzIGEgZ29vZCByb29mLlxuXG43XG4wMDoyNzozMCwwMDAgLS0+IDAwOjI3OjMzLDAwMFxuRGFtbiBpdCwgdGhhdCB3YXMgdGhlIGdvb2Qgcm9vZi5cblxuOFxuMDA6MzE6NDQsMDAwIC0tPiAwMDozMTo0NiwwMDBcbk5vYm9keSBzYXcgYSB0aGluZy5cbiJ9";
  const { kinds, example } = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0))));
  for (const k of kinds) k.find = new RegExp(k.re, "gi");
  const $ = (id) => document.getElementById(id);
  const drop = $("drop"), pick = $("pick"), result = $("result");
  let files = [], shown = false, left = new Set(), open = false, first = true;
  // The page that takes them out shows the same card, with its button first.
  const cleaner = drop.dataset?.for === "clean";
  // And the one that writes Kodi's list of mutes: whole lines, or only around the word; named after the movies dropped in with them.
  const kodi = drop.dataset?.for === "kodi";
  let whole = true, movies = [];

  // ── reading ──
  function decode(bytes) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder("windows-1252").decode(bytes);
    }
  }
  const seconds = (t) => {
    const m = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/.exec(t);
    return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, "0") / 1000 : null;
  };
  /* What stands between [from] and [to] of a file as one line of plain words, and where each of its letters stands in the
     file: without the marks for slanted or coloured letters, and with one space for any gap. */
  function flatten(raw, from, to) {
    const mark = /\{\\[^}]*\}|<[^>]*>|\\[Nnh]|&nbsp;|&amp;|\s+/g;
    mark.lastIndex = from;
    let text = "", last = from;
    const at = [];
    const put = (c, i) => { if (c !== " " || (text && !text.endsWith(" "))) { text += c; at.push(i); } };
    const plain = (end) => { for (let i = last; i < end; i++) put(raw[i], i); };
    for (let m; (m = mark.exec(raw)) && m.index < to; last = mark.lastIndex) {
      plain(m.index);
      if (m[0] === "&amp;") put("&", m.index);
      else if (!/^[{<]/.test(m[0])) put(" ", m.index);
    }
    if (last < to) plain(to);
    if (text.endsWith(" ")) { text = text.slice(0, -1); at.pop(); }
    return { text, at };
  }
  /* The lines of a file: when each is said, its words, and where they stand in it. */
  function cues(raw) {
    const out = [], lines = [];
    for (const m of raw.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/g)) if (m[0]) lines.push({ from: m.index, to: m.index + m[0].length, text: m[0].replace(/[\r\n]+$/, "") });
    if (lines.some((l) => /^\s*Dialogue:/.test(l.text))) {
      // .ass: the text is after the ninth comma; [start, end] are the second and third fields.
      for (const line of lines) {
        const m = /^(\s*Dialogue:\s*)((?:[^,]*,){9})/.exec(line.text);
        if (!m) continue;
        const f = m[2].split(","), [from, to] = [seconds(f[1]), seconds(f[2])];
        if (from !== null) out.push({ from, to: to ?? from, ...flatten(raw, line.from + m[0].length, line.from + line.text.length) });
      }
      return out;
    }
    const time = /^\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*(?:-->|,)\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3}).*$/;
    const starts = [];
    lines.forEach((l, i) => { const m = time.exec(l.text); if (m) starts.push({ i, from: seconds(m[1]), to: seconds(m[2]) }); });
    starts.forEach((c, n) => {
      let end = n + 1 < starts.length ? starts[n + 1].i : lines.length;
      // The number above a time is the next one's, not a line of the last one's.
      if (n + 1 < starts.length && end - 1 > c.i && /^\s*\d+\s*$/.test(lines[end - 1].text)) end--;
      out.push({ from: c.from, to: c.to, ...(end > c.i + 1 ? flatten(raw, lines[c.i + 1].from, lines[end - 1].to) : { text: "", at: [] }) });
    });
    if (out.length) return out;
    const all = flatten(raw, 0, raw.length);
    return all.text ? [{ from: null, to: null, ...all }] : [];
  }
  function find(text) {
    const hits = [];
    for (const k of kinds) {
      k.find.lastIndex = 0;
      for (let m; (m = k.find.exec(text)); ) {
        if (!m[0]) { k.find.lastIndex++; continue; }
        // A leading space or dash can come along with the word before it.
        const lead = m[0].match(/^[\s-]*/)[0].length, from = m.index + lead, to = m.index + m[0].length;
        const word = text.slice(from, to);
        // Dick, the name: a capital in the middle of a sentence.
        if (/^Dick$/.test(word) && /[a-z,’'] $/.test(text.slice(0, from))) continue;
        const met = hits.find((h) => from < h.to && to > h.from);
        // (What goes on past the one before is looked at by itself: "f***-a**".)
        if (met) { if (met.to > m.index && met.to < to) k.find.lastIndex = met.to; continue; }
        hits.push({ from, to, word, kind: k });
      }
    }
    return hits.sort((a, b) => a.from - b.from);
  }
  function read(name, text) {
    const all = cues(text);
    const hits = [];
    for (const c of all) for (const h of find(c.text)) hits.push({ ...h, at: c.from, till: c.to, text: c.text, spots: c.at.slice(h.from, h.to) });
    return { name, raw: text, hits, cues: all.length, length: all.reduce((a, c) => Math.max(a, c.to || 0), 0) };
  }

  // ── taking them out ──
  const letter = /[a-z@#$!*]/i;
  /* The letters of a word that turn into stars. Of "for God's sake" only the name does. */
  function starred(hit, first) {
    const out = [];
    for (const m of hit.word.matchAll(/[a-z@#$!*]+/gi)) {
      if (hit.kind.plain && !/god|jesus|christ|chris+ake|lord|pete|dam/i.test(m[0])) continue;
      if (hit.kind.plain ? false : m.index > 0 && /['’]/.test(hit.word[m.index - 1]) && m[0].length < 3) continue;
      for (let i = 0; i < m[0].length; i++) if (!(first && i === 0 && (hit.kind.plain || m.index === 0)) && letter.test(m[0][i])) out.push(m.index + i);
    }
    return out;
  }
  /* The file as it was, with stars for the letters of [hits]. */
  function without(file, hits, first = true) {
    const out = file.raw.split("");
    for (const h of hits) for (const i of starred(h, first)) out[h.spots[i]] = "*";
    return out.join("");
  }
  const crcs = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (bytes) => { let c = ~0; for (const b of bytes) c = crcs[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
  /* Several files in one .zip, not packed smaller. */
  function zip(list) {
    const text = new TextEncoder(), parts = [], index = [];
    let at = 0;
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const row = (sign, fields) => {
      const v = new DataView(new ArrayBuffer(4 + fields.reduce((a, [n]) => a + n, 0)));
      v.setUint32(0, sign, true);
      let i = 4;
      for (const [n, value] of fields) { n === 2 ? v.setUint16(i, value, true) : v.setUint32(i, value, true); i += n; }
      return new Uint8Array(v.buffer);
    };
    for (const { name, bytes } of list) {
      const its = text.encode(name), sum = crc(bytes);
      // (Bit 11: the name is UTF-8.)
      const both = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, sum], [4, bytes.length], [4, bytes.length], [2, its.length], [2, 0]];
      const head = row(0x04034b50, both);
      index.push(row(0x02014b50, [[2, 20], ...both, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), its);
      parts.push(head, its, bytes);
      at += head.length + its.length + bytes.length;
    }
    const size = index.reduce((a, x) => a + x.length, 0);
    return [...parts, ...index, row(0x06054b50, [[2, 0], [2, 0], [2, list.length], [2, list.length], [4, size], [4, at], [2, 0]])];
  }
  function save(name, parts, type) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(parts, { type }));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  /* Two of the same name (from two folders) both get in. */
  function saveAll(good) {
    const text = new TextEncoder(), names = new Set();
    const made = good.map((f) => {
      let name = f.name;
      for (let n = 2; names.has(name.toLowerCase()); n++) name = f.name.replace(/(\.[^.]*)?$/, (end) => ` (${n})${end}`);
      names.add(name.toLowerCase());
      return { name, bytes: text.encode(without(f, counted(f), first)) };
    });
    if (made.length === 1) save(made[0].name, [made[0].bytes], "application/x-subrip");
    else save("Clean subtitles.zip", zip(made), "application/zip");
  }

  // ── Kodi's list of mutes ──
  /* When to be quiet for [hits], in seconds: the line each one stands in, or about where in it the word is said (tried against
     4,853 heard ones, see edl_try.py). Kodi throws out a time that touches another one, so near ones are made into one. */
  function mutes(hits, whole) {
    const out = [];
    for (const h of hits) {
      if (h.at === null) continue;
      const till = h.till > h.at ? h.till : h.at + 2, n = Math.max(h.text.length, 1), said = Math.min(till - h.at, n / 13 + 0.6);
      // (A line that stands there for half a minute isn't spoken for half a minute.)
      out.push(whole && till - h.at <= 12 ? [h.at - 0.25, till + 0.25] : [Math.max(h.at - 0.3, h.at + (said * h.from) / n - 0.5), Math.min(till + 0.3, h.at + (said * h.to) / n + 0.6)]);
    }
    const all = [];
    for (const [from, to] of out.sort((a, b) => a[0] - b[0])) {
      const last = all.at(-1);
      if (last && from <= last[1] + 0.25) last[1] = Math.max(last[1], to);
      else all.push([Math.max(from, 0), to]);
    }
    return all;
  }
  const edl = (times) => "## Mutes for Kodi, from builtuseful.com/kodi-profanity-filter\n" + times.map(([a, b]) => `${a.toFixed(2)}\t${b.toFixed(2)}\t1\n`).join("");
  const VIDEO = /\.(mkv|mp4|m4v|avi|mov|ts|m2ts|webm|wmv|mpe?g|flv|divx|ogm|vob|iso|strm)$/i;
  const episode = (name) => { const m = /s(\d{1,2})[ ._-]*e(\d{1,3})|(?:^|\D)(\d{1,2})x(\d{2,3})(?!\d)/i.exec(name); return m ? `${+(m[1] ?? m[3])}x${+(m[2] ?? m[4])}` : null; };
  /* The name the list must have: the movie's own. Of a subtitle file, that's what stands before its language. */
  function named(name, films, alone) {
    const own = name.replace(/\.[^.]*$/, "");
    const base = own.replace(/(?:[. _-](?:en|eng|english|en-(?:us|gb)|sdh|cc|hi|forced|default|subtitles?|\d))+$/i, "") || own;
    const plain = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const stem = (f) => f.replace(/\.[^.]*$/, "");
    const hit = films.find((f) => plain(stem(f)) === plain(base)) ?? films.find((f) => episode(f) && episode(f) === episode(own)) ?? (alone && films.length === 1 ? films[0] : null);
    return { name: (hit ? stem(hit) : base) + ".edl", sure: !!hit };
  }
  function saveLists(good) {
    const text = new TextEncoder(), names = new Set();
    const made = good.map((f) => {
      const { name: wanted } = named(f.name, movies, good.length === 1);
      let name = wanted;
      for (let n = 2; names.has(name.toLowerCase()); n++) name = wanted.replace(/\.edl$/, ` (${n}).edl`);
      names.add(name.toLowerCase());
      return { name, bytes: text.encode(edl(mutes(counted(f), whole))) };
    });
    if (made.length === 1) save(made[0].name, [made[0].bytes], "application/octet-stream");
    else save("Mute lists for Kodi.zip", zip(made), "application/zip");
  }

  // ── showing ──
  const el = (tag, set = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
    e.append(...kids.filter((x) => x !== null && x !== undefined));
    return e;
  };
  const asSaved = (word, kind) => { const out = word.split(""); for (const i of starred({ word, kind }, first)) out[i] = "*"; return out.join(""); };
  const mask = (w, kind) => (shown ? w : cleaner ? asSaved(w, kind) : kind.plain ? w : w.replace(/[a-z]+/gi, (x, i) => (i === 0 ? x[0] + "*".repeat(Math.max(x.length - 1, 1)) : "*".repeat(x.length))));
  const clock = (s) => (s === null ? "" : [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60].map((x) => String(x).padStart(2, "0")).join(":").replace(/^00:/, ""));
  const many = (n, one) => `${n.toLocaleString("en-US")} ${one}${n === 1 ? "" : "s"}`;
  const counted = (f) => f.hits.filter((h) => !left.has(h.kind.id));
  function rate(n, length) {
    if (!n || length < 60) return "";
    const minutes = length / 60 / n;
    return minutes >= 1.5 ? `about one every ${Math.round(minutes)} minutes` : minutes >= 0.75 ? "about one a minute" : `about ${Math.round(1 / minutes)} a minute`;
  }
  /* For Kodi: how wide to mute, the button, and what comes out of it. */
  function muteChoice(good, all) {
    const choice = (id, on, title, says) => el("label", {}, el("input", { type: "radio", name: "wide", id, checked: whole === on, onchange: () => { whole = on; draw(id); } }), el("span", {}, el("b", { text: title }), el("small", { text: says })));
    const timed = all.filter((h) => h.at !== null);
    if (!timed.length) return [el("p", { class: "wrong", text: "There are no times in this file, so there’s nothing to tell Kodi." })];
    const times = good.map((f) => mutes(counted(f), whole)), quiet = times.flat().reduce((a, [from, to]) => a + to - from, 0), n = times.reduce((a, t) => a + t.length, 0);
    const names = good.map((f) => named(f.name, movies, good.length === 1)), sure = names.every((x) => x.sure);
    return [
      el("fieldset", { class: "k-wide" }, el("legend", { text: "How much to mute" }),
        choice("wide-line", true, "The whole line", "Catches the most. About two and a half seconds each time."),
        choice("wide-word", false, "Only around the word", "Half as long, but it guesses where the word is and misses more.")),
      el("div", { class: "row" }, el("button", { class: "btn btn-primary btn-lg", type: "button", id: "save", text: good.length > 1 ? "Save the mute lists" : "Save the mute list", onclick: () => saveLists(good) })),
      el("p", { class: "fine k-name" }, `${many(n, "mute")}, ${quiet < 90 ? many(Math.round(quiet), "second") : many(Math.round(quiet / 60), "minute")} of quiet. `,
        ...(good.length > 1 ? [`One file for each, in a .zip. ${sure ? "They have the names of your videos." : "Each must have its video’s own name."}`]
          : ["It’s saved as ", el("b", { text: names[0].name }), sure ? ", your movie’s own name." : ". It must have the movie’s own name, so rename it if they differ."])),
    ];
  }
  function draw(moved) {
    result.replaceChildren();
    result.hidden = !files.length;
    if (!files.length) return;
    const good = files.filter((f) => f.cues), bad = files.filter((f) => !f.cues);
    if (bad.length) result.append(el("p", { class: "wrong", text: `${bad.map((f) => f.name).join(", ")}: no subtitles in there that can be read as text.` }));
    if (!good.length) return;
    const all = good.flatMap(counted), length = good.reduce((a, f) => a + f.length, 0);
    const card = el("div", { class: "card" });
    card.append(
      el("p", { class: "named", text: good.length === 1 ? good[0].name : `${good.length} files together` }),
      el("div", { class: "sum" }, el("span", { class: "n", text: all.length.toLocaleString("en-US") }), el("span", { class: "what", text: [`swear word${all.length === 1 ? "" : "s"}`, rate(all.length, length)].filter(Boolean).join(", ") })),
    );
    if (good.length === 1 && good[0].length && all.length) {
      const bar = el("div", { class: "line", role: "img", "aria-label": `Where they come, from the start to ${clock(good[0].length)}` });
      for (const h of all) if (h.at !== null) bar.append(el("i", { style: `left:${Math.min(99.6, Math.max(0.4, (100 * h.at) / good[0].length)).toFixed(2)}%` }));
      card.append(bar, el("div", { class: "ends" }, el("span", { text: "Start" }), el("span", { text: clock(good[0].length) })));
    }
    const list = el("ul", { class: "kinds" });
    for (const k of kinds) {
      const mine = good.flatMap((f) => f.hits.filter((h) => h.kind === k));
      if (!mine.length) continue;
      const words = new Map();
      for (const h of mine) words.set(h.word.toLowerCase(), (words.get(h.word.toLowerCase()) || 0) + 1);
      const says = [...words].sort((a, b) => b[1] - a[1]).map(([w, n]) => mask(w, k) + (n > 1 ? ` ×${n}` : "")).join(", ");
      list.append(el("li", { class: left.has(k.id) ? "off" : "" }, el("label", {},
        el("input", { type: "checkbox", id: `kind-${k.id}`, checked: !left.has(k.id), onchange: (e) => { e.target.checked ? left.delete(k.id) : left.add(k.id); draw(`kind-${k.id}`); } }),
        el("span", {}, el("b", { text: k.name }), el("small", { text: says })), el("span", { class: "n", text: mine.length.toLocaleString("en-US") }))));
    }
    if (list.children.length) card.append(list);
    else card.append(el("p", { class: "fine", text: "None that this page knows. Subtitles leave words out, though, so the movie may have some." }));
    let extra = null;
    const copy = el("button", { class: "btn btn-ghost", type: "button", text: "Copy the result", onclick: async () => {
      const line = `${many(all.length, "swear word")}${rate(all.length, length) ? `, ${rate(all.length, length)}` : ""}. Counted from the subtitles at builtuseful.com/swear-word-counter`;
      try { await navigator.clipboard.writeText(line); copy.textContent = "Copied"; } catch { copy.textContent = line; }
    } });
    if (all.length) {
      const keep = el("input", { type: "checkbox", id: "first", checked: first, onchange: (e) => { first = e.target.checked; draw("first"); } });
      const button = el("button", { class: `btn ${cleaner ? "btn-primary" : "btn-ghost"}`, type: "button", id: "save", text: cleaner ? (good.length > 1 ? "Save the clean files" : "Save the clean file") : good.length > 1 ? "Save them all without these" : "Save the subtitles without these", onclick: () => saveAll(good) });
      if (kodi) card.append(...muteChoice(good, all));
      else if (cleaner) card.append(el("label", { class: "keep" }, keep, el("span", { text: "Keep the first letter, like s***" })), el("div", { class: "row" }, button));
      else extra = button;
    }
    card.append(el("div", { class: "row" },
      extra, list.children.length ? el("button", { class: "btn btn-ghost", type: "button", id: "show", "aria-pressed": String(shown), text: shown ? "Hide the words" : "Show the words", onclick: () => { shown = !shown; draw("show"); } }) : null,
      cleaner || kodi ? null : copy));
    result.append(card);

    if (good.length > 1) {
      const table = el("table", { class: "eps" });
      for (const f of good) table.append(el("tr", {}, el("td", { text: f.name }), el("td", { text: counted(f).length.toLocaleString("en-US") })));
      result.append(el("div", { class: "card" }, table));
    } else if (all.length) {
      const every = el("ul", { class: "every", tabindex: "0", "aria-label": "Every line with one, and its time" });
      const lines = new Map();
      for (const h of all) lines.has(h.text + h.at) ? lines.get(h.text + h.at).push(h) : lines.set(h.text + h.at, [h]);
      for (const hits of lines.values()) {
        const says = el("span"); let at = 0;
        // A long plain text has no lines: only what stands around the word.
        const { text } = hits[0], near = text.length > 400;
        for (const h of near ? hits.slice(0, 300) : hits) {
          says.append((near ? "… " + text.slice(Math.max(at, h.from - 40), h.from) : text.slice(at, h.from)), el("mark", { text: mask(h.word, h.kind) }));
          at = h.to;
        }
        says.append(near ? " …" : text.slice(at));
        every.append(el("li", {}, el("span", { class: "t", text: clock(hits[0].at) }), says));
      }
      const more = el("details", { open }, el("summary", { text: "Every one, with its time" }), every);
      more.addEventListener("toggle", () => (open = more.open));
      result.append(el("div", { class: "card" }, more));
    }
    if (moved) $(moved)?.focus({ preventScroll: true });
    else result.scrollIntoView({ block: "nearest" });
  }

  // ── taking files ──
  async function take(given) {
    const list = [...given];
    if (kodi) {
      // Of a video only the name is wanted; it isn't even opened.
      const films = list.filter((f) => VIDEO.test(f.name)).map((f) => f.name), texts = list.filter((f) => !VIDEO.test(f.name));
      if (films.length) movies = films;
      else movies = [];
      if (!texts.length) {
        if (films.length && files.length) draw();
        else if (films.length) { result.hidden = false; result.replaceChildren(el("p", { class: "wrong", text: "That’s the movie. Now drop its subtitle file in, the .srt." })); }
        return;
      }
      list.splice(0, list.length, ...texts);
    }
    const names = list.filter((f) => f.size < 20e6).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (!names.length) return;
    files = await Promise.all(names.map(async (f) => {
      const bytes = new Uint8Array(await f.arrayBuffer());
      // A movie, or a picture subtitle: nothing to read as text.
      const text = /\.(srt|vtt|ass|ssa|sbv|txt)$/i.test(f.name) || !bytes.slice(0, 4000).includes(0) ? decode(bytes) : "";
      return text ? read(f.name, text) : { name: f.name, raw: "", hits: [], cues: 0, length: 0 };
    }));
    draw();
  }
  // Another page (the swear jar) only borrows the counting.
  window.swearCounter = { read, without, zip, decode, mutes, edl, named };
  if (!pick) return;
  pick.addEventListener("change", () => { take(pick.files); pick.value = ""; });
  $("example").addEventListener("click", () => { movies = []; files = [read("The Good Roof (made up).srt", example)]; draw(); });
  for (const name of ["dragenter", "dragover"]) document.addEventListener(name, (e) => { e.preventDefault(); drop.classList.add("over"); });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
  document.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files); });
})();
