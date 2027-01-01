/* builtuseful.com/movie-file-check: reads what a movie file is made of (only its first and last pages, never the
   whole movie), here in the browser, and says what a TV may trip over. Nothing is sent anywhere. */
(() => {
  "use strict";

  // ── reading ──
  const u16 = (b, i) => (b[i] << 8) | b[i + 1];
  const u32 = (b, i) => b[i] * 2 ** 24 + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);
  const le16 = (b, i) => b[i] | (b[i + 1] << 8);
  const le32 = (b, i) => le16(b, i) + le16(b, i + 2) * 65536;
  const letters = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
  const says = (b) => new TextDecoder().decode(b).replace(/\0+$/, "");

  class Pages {
    constructor(blob) { this.blob = blob; this.size = blob.size; this.at = 0; this.have = new Uint8Array(0); }
    async read(from, n) {
      n = Math.min(n, this.size - from);
      if (!(from >= 0) || n <= 0) return new Uint8Array(0);
      if (from < this.at || from + n > this.at + this.have.length) {
        this.have = new Uint8Array(await this.blob.slice(from, from + Math.max(n, 65536)).arrayBuffer());
        this.at = from;
      }
      return this.have.subarray(from - this.at, from - this.at + n);
    }
  }

  const videoKinds = [
    [/^(avc[1-4]|h264|x264|dva1|dvav|V_MPEG4\/ISO\/AVC)/i, "h264"], [/^(hvc1|hev1|h265|x265|hevc|dvh1|dvhe|V_MPEGH)/i, "hevc"], [/^(av01|dav1|V_AV1)/i, "av1"],
    [/^(vp09|V_VP9)/i, "vp9"], [/^(vp08|vp80|V_VP8)/i, "vp8"], [/^(mp4v|xvid|divx|dx50|div3|fmp4|3ivx|V_MPEG4\/)/i, "mpeg4"],
    [/^(mp2v|mpg2|m2v1|xdv|hdv|V_MPEG2)/i, "mpeg2"], [/^(V_MPEG1|mpg1)/i, "mpeg1"], [/^(vc-1|wvc1|wmv3)/i, "vc1"], [/^ap(ch|cn|cs|co|4h|4x)/i, "prores"],
  ];
  const soundKinds = [
    [/^(ac-3|A_AC3)/i, "ac3"], [/^(ec-3|A_EAC3)/i, "eac3"], [/^(dts|A_DTS)/i, "dts"], [/^(mlpa|A_TRUEHD|A_MLP)/i, "truehd"], [/^(fLaC|A_FLAC)/i, "flac"],
    [/^(opus|A_OPUS)/i, "opus"], [/^A_VORBIS/i, "vorbis"], [/^(alac|A_ALAC)/i, "alac"], [/^(A_AAC|mp4a)/i, "aac"], [/^(\.mp3|A_MPEG\/L3)/i, "mp3"], [/^A_MPEG\/L/i, "mp2"],
    [/^(lpcm|ipcm|fpcm|sowt|twos|in24|in32|fl32|A_PCM)/i, "pcm"],
  ];
  const kindOf = (list, code) => (list.find(([is]) => is.test(code)) || [])[1] || "other";
  const waves = { 0x55: "mp3", 0x50: "mp2", 0x2000: "ac3", 0x2001: "dts", 0xff: "aac", 1: "pcm", 0xfffe: "pcm" };
  const light = (transfer) => (transfer === 16 ? "hdr10" : transfer === 18 ? "hlg" : null);

  function avcC(v, b) { if (b.length > 4) { v.bits = b[1] === 110 ? 10 : 8; v.odd = b[1] === 122 || b[1] === 244; } }
  function hvcC(v, b) { if (b.length > 18) { v.bits = 8 + (b[17] & 7); v.odd = (b[16] & 3) > 1; } }
  function av1C(v, b) { if (b.length > 3) v.bits = b[2] & 0x40 ? 10 : 8; }
  /* Profile 5, and any other that says "nothing underneath", needs a Dolby Vision player. */
  function dvcC(v, b) { if (b.length > 4) { const profile = b[2] >> 1, under = b[4] >> 4; v.dolby = { profile, alone: profile === 5 || (profile !== 7 && under === 0) }; } }

  async function* boxes(pages, from, to) {
    for (let at = from, n = 0; at + 8 <= to && n < 50000; n++) {
      const h = await pages.read(at, 16);
      if (h.length < 8) return;
      let size = u32(h, 0), head = 8;
      if (size === 1) { if (h.length < 16) return; size = u32(h, 8) * 2 ** 32 + u32(h, 12); head = 16; } else if (size === 0) size = to - at;
      if (size < head) return;
      yield { type: letters(h, 4, 4), from: at + head, to: Math.min(at + size, to) };
      at += size;
    }
  }
  const language = (n) => String.fromCharCode(...[10, 5, 0].map((s) => ((n >> s) & 31) + 96));

  async function sampleEntry(pages, box, track) {
    for await (const e of boxes(pages, box.from + 8, box.to)) {
      track.code = e.type;
      if (track.type === "vide") {
        const b = await pages.read(e.from, 78);
        track.width = u16(b, 24); track.height = u16(b, 26); track.kind = kindOf(videoKinds, e.type);
        for await (const c of boxes(pages, e.from + 78, e.to)) {
          const d = await pages.read(c.from, Math.min(c.to - c.from, 64));
          if (c.type === "avcC") avcC(track, d);
          else if (c.type === "hvcC") hvcC(track, d);
          else if (c.type === "av1C") av1C(track, d);
          else if (c.type === "vpcC" && d.length > 8) { track.bits = d[6] >> 4; track.light = light(d[8]) || track.light; }
          else if (c.type === "colr" && /^ncl/.test(letters(d, 0, 4))) track.light = light(u16(d, 6));
          else if (/^dv[cvw]C$/.test(c.type)) dvcC(track, d);
        }
      } else if (track.type === "soun") {
        const b = await pages.read(e.from, 28), version = u16(b, 8);
        track.channels = u16(b, 16); track.kind = kindOf(soundKinds, e.type);
        const inside = async (from, to) => {
          for await (const c of boxes(pages, from, to)) {
            const d = await pages.read(c.from, Math.min(c.to - c.from, 64));
            if (c.type === "wave") await inside(c.from, c.to);
            else if (c.type === "esds") track.kind = esds(d) || track.kind;
            else if (c.type === "dac3") track.channels = [2, 1, 2, 3, 3, 4, 4, 5][(d[1] >> 3) & 7] + ((d[1] >> 2) & 1);
            else if (c.type === "dec3" && d.length > 4) track.channels = [2, 1, 2, 3, 3, 4, 4, 5][(d[3] >> 1) & 7] + (d[3] & 1) + ((d[4] >> 1) & 15 ? 2 : 0);
          }
        };
        await inside(e.from + 28 + (version === 1 ? 16 : version === 2 ? 36 : 0), e.to);
      }
      return;
    }
  }
  /* What "mp4a" really is: AAC nearly always, but MP3, AC3 or DTS can hide in it. */
  function esds(d) {
    let i = 4;
    const length = () => { let n = 0, c; do { c = d[i++]; n = n * 128 + (c & 127); } while (c & 128 && i < d.length); return n; };
    if (d[i++] !== 3) return null;
    length();
    const flags = d[i + 2]; i += 3;
    if (flags & 128) i += 2;
    if (flags & 64) i += d[i] + 1;
    if (flags & 32) i += 2;
    if (d[i++] !== 4) return null;
    length();
    return { 0x40: "aac", 0x66: "aac", 0x67: "aac", 0x68: "aac", 0x69: "mp3", 0x6b: "mp3", 0xa5: "ac3", 0xa6: "eac3", 0xa9: "dts", 0xaa: "dts", 0xab: "dts", 0xac: "dts" }[d[i]] || null;
  }

  async function mp4(pages, out) {
    const moov = [];
    for await (const b of boxes(pages, 0, pages.size)) {
      if (b.type === "ftyp") out.container = letters(await pages.read(b.from, 4), 0, 4) === "qt  " ? "mov" : "mp4";
      if (b.type === "moof") out.streamed = true;
      if (b.type === "moov") moov.push(b);
    }
    if (!moov.length) throw new Error("no list");
    let pieces = 0;
    const walk = async (box, track) => {
      for await (const b of boxes(pages, box.from, box.to)) {
        if (b.type === "trak") {
          const t = { type: "" };
          await walk(b, t);
          // Covers and chapter names are in there as tracks, too.
          if (t.type === "vide" && /^(jpeg|png |mjpa|mjpb|tmcd)$/.test(t.code || "")) out.coverFirst = out.coverFirst || !out.video.length;
          else if (t.type === "vide") out.video.push(t);
          else if (t.type === "text") out.captions = true;  // (or the chapters' names)
          else if (t.type === "soun") out.sound.push(t);
          else if (/^(sbtl|subt|subp|clcp)$/.test(t.type) || t.code === "tx3g") out.subs.push({ ...t, picture: t.type === "subp" || t.code === "mp4s" });
        } else if (/^(mdia|minf|stbl)$/.test(b.type)) await walk(b, track);
        else if (b.type === "mvhd" || (b.type === "mdhd" && track)) {
          const d = await pages.read(b.from, 36), long = d[0] === 1, i = long ? 20 : 12;
          const scale = u32(d, i), length = long ? u32(d, i + 4) * 2 ** 32 + u32(d, i + 8) : u32(d, i + 4);
          if (b.type === "mvhd") out.seconds = scale && length !== 2 ** 32 - 1 ? length / scale : 0;
          else track.language = language(u16(d, i + (long ? 12 : 8)));
        } else if (b.type === "hdlr" && track && !track.type) track.type = letters(await pages.read(b.from, 12), 8, 4);
        else if (b.type === "stsd" && track) await sampleEntry(pages, b, track);
        else if ((b.type === "stsz" || b.type === "stz2") && track) pieces += u32(await pages.read(b.from, 12), 8);
      }
    };
    for (const b of moov) await walk(b, null);
    if (!out.streamed) out.pieces = pieces;
  }

  // Matroska: every part is a name, a length and what is in it.
  function part(b, i) {
    const first = b[i];
    if (!first) return null;
    const n = Math.clz32(first) - 23;
    if (n > 4) return null;
    let id = 0;
    for (let k = 0; k < n; k++) id = id * 256 + b[i + k];
    const f = b[i + n];
    if (!f) return null;
    const m = Math.clz32(f) - 23;
    let size = f & (255 >> m), open = size === 255 >> m;
    for (let k = 1; k < m; k++) { size = size * 256 + b[i + n + k]; open = open && b[i + n + k] === 255; }
    return { id, head: n + m, size: open ? Infinity : size };
  }
  function* parts(b) {
    for (let i = 0; i < b.length; ) {
      const p = part(b, i);
      if (!p) return;
      yield [p.id, b.subarray(i + p.head, i + p.head + p.size)];
      i += p.head + p.size;
    }
  }
  const number = (b) => b.reduce((a, x) => a * 256 + x, 0);
  const real = (b) => (b.length === 4 || b.length === 8 ? new DataView(b.buffer, b.byteOffset, b.length)[b.length === 4 ? "getFloat32" : "getFloat64"](0) : 0);

  function matroskaTrack(b, out) {
    const t = { language: "eng" };
    let type = 0, own = new Uint8Array(0);
    for (const [id, d] of parts(b)) {
      if (id === 0x83) type = number(d);
      else if (id === 0x86) t.code = says(d);
      else if (id === 0x63a2) own = d;
      else if (id === 0x22b59c && !t.ietf) t.language = says(d);
      else if (id === 0x22b59d) { t.language = says(d); t.ietf = true; }
      else if (id === 0x88) t.off = number(d) === 0;
      else if (id === 0xe0) {
        for (const [i, v] of parts(d)) {
          if (i === 0xb0) t.width = number(v);
          else if (i === 0xba) t.height = number(v);
          else if (i === 0x55b0) for (const [k, w] of parts(v)) if (k === 0x55ba) t.light = light(number(w));
        }
      } else if (id === 0xe1) { for (const [i, v] of parts(d)) if (i === 0x9f) t.channels = number(v); }
      else if (id === 0x41e4) {
        let what = "", extra = null;
        for (const [i, v] of parts(d)) if (i === 0x41e7) what = letters(v, 0, v.length); else if (i === 0x41ed) extra = v;
        if (/^dv[cvw]C$/.test(what) && extra) dvcC(t, extra);
      }
    }
    if (type === 1) {
      const windows = t.code === "V_MS/VFW/FOURCC";
      t.kind = kindOf(videoKinds, windows && own.length > 20 ? letters(own, 16, 4) : t.code || "");
      if (!windows) ({ h264: avcC, hevc: hvcC, av1: av1C })[t.kind]?.(t, own);
      out.video.push(t);
    } else if (type === 2) {
      t.channels = t.channels || 1;
      t.kind = t.code === "A_MS/ACM" ? waves[le16(own, 0)] || "other" : kindOf(soundKinds, t.code || "");
      out.sound.push(t);
    } else if (type === 17) out.subs.push({ ...t, picture: /PGS|VOBSUB|DVBSUB/.test(t.code || "") });
  }

  async function matroska(pages, out) {
    let at = 0, segment = null;
    for (let n = 0; n < 8 && !segment; n++) {
      const p = part(await pages.read(at, 16), 0);
      if (!p) throw new Error("not whole");
      if (p.id === 0x1a45dfa3) { for (const [id, d] of parts(await pages.read(at + p.head, Math.min(p.size, 4096)))) if (id === 0x4282) out.container = says(d) === "webm" ? "webm" : "mkv"; }
      if (p.id === 0x18538067) segment = { from: at + p.head, to: Math.min(at + p.head + p.size, pages.size) };
      at += p.head + p.size;
    }
    if (!segment) throw new Error("not whole");
    const places = new Map(), done = new Set();
    const open = async (from) => {
      const p = part(await pages.read(from, 16), 0);
      if (!p) return null;
      if (p.id === 0x1654ae6b && !done.has(p.id)) {
        done.add(p.id);
        for (const [id, d] of parts(await pages.read(from + p.head, Math.min(p.size, 30e6)))) if (id === 0xae) matroskaTrack(d, out);
      } else if (p.id === 0x1549a966 && !done.has(p.id)) {
        done.add(p.id);
        let scale = 1e6, length = 0;
        for (const [id, d] of parts(await pages.read(from + p.head, Math.min(p.size, 1e6)))) if (id === 0x2ad7b1) scale = number(d); else if (id === 0x4489) length = real(d);
        out.seconds = (length * scale) / 1e9;
      } else if (p.id === 0x114d9b74) {
        for (const [id, d] of parts(await pages.read(from + p.head, Math.min(p.size, 1e6)))) {
          if (id !== 0x4dbb) continue;
          let what = 0, where = 0;
          for (const [i, v] of parts(d)) if (i === 0x53ab) what = number(v); else if (i === 0x53ac) where = number(v);
          places.set(what, segment.from + where);
        }
      }
      return p;
    };
    // The lists stand before the movie; if not, the front page says where.
    for (let from = segment.from, n = 0; from < segment.to && n < 200 && done.size < 2; n++) {
      const p = await open(from);
      if (!p || p.id === 0x1f43b675) break;
      from += p.head + p.size;
    }
    for (const id of [0x1654ae6b, 0x1549a966]) if (!done.has(id) && places.has(id)) await open(places.get(id));
    if (!out.video.length && !out.sound.length) throw new Error("no list");
  }

  async function avi(pages, out) {
    out.container = "avi";
    const b = await pages.read(0, Math.min(pages.size, 1e6));
    let stream = null;
    const walk = (from, to) => {
      for (let i = from; i + 8 <= to; ) {
        const id = letters(b, i, 4), size = le32(b, i + 4), d = i + 8;
        if (id === "LIST" || id === "RIFF") { if (letters(b, d, 4) === "movi") return; walk(d + 4, Math.min(d + size, to)); }
        else if (id === "avih") out.seconds = (le32(b, d) * le32(b, d + 16)) / 1e6;
        else if (id === "strh") stream = { type: letters(b, d, 4), code: letters(b, d + 4, 4) };
        else if (id === "strf" && stream?.type === "vids") out.video.push({ code: letters(b, d + 16, 4), kind: kindOf(videoKinds, letters(b, d + 16, 4)), width: le32(b, d + 4), height: le32(b, d + 8) });
        else if (id === "strf" && stream?.type === "auds") out.sound.push({ kind: waves[le16(b, d)] || "other", channels: le16(b, d + 2) });
        i = d + size + (size & 1);
      }
    };
    walk(0, b.length);
    if (!out.video.length) throw new Error("no list");
  }

  async function read(file) {
    const pages = new Pages(file), out = { name: file.name, path: file.within || file.name, size: file.size, container: "", seconds: 0, pieces: 0, video: [], sound: [], subs: [] };
    try {
      const b = await pages.read(0, 400);
      if (b.length < 12) out.problem = "empty";
      else if (/^(ftyp|moov|mdat|wide|free|skip|pnot)$/.test(letters(b, 4, 4))) await mp4(pages, out);
      else if (u32(b, 0) === 0x1a45dfa3) await matroska(pages, out);
      else if (letters(b, 0, 4) === "RIFF" && letters(b, 8, 3) === "AVI") await avi(pages, out);
      else if ((b[0] === 0x47 && b[188] === 0x47) || (b[4] === 0x47 && b[196] === 0x47)) { out.container = "ts"; out.problem = "old"; }
      else if (u32(b, 0) === 0x1ba || u32(b, 0) === 0x1b3) { out.container = "mpg"; out.problem = "old"; }
      else if (u32(b, 0) === 0x3026b275) { out.container = "wmv"; out.problem = "old"; }
      else if (letters(await pages.read(32769, 5), 0, 5) === "CD001") { out.container = "iso"; out.problem = "disc"; }
      else out.problem = "unknown";
    } catch (e) {
      out.problem = e?.name === "NotReadableError" || e?.name === "NotFoundError" ? "closed" : "broken";
    }
    return out;
  }

  // ── judging ── 0 fine, 1 a catch, 2 trouble; a note counts for nothing
  const names = {
    h264: "H.264", hevc: "HEVC (H.265)", av1: "AV1", vp9: "VP9", vp8: "VP8", mpeg4: "DivX or Xvid", mpeg2: "MPEG-2", mpeg1: "MPEG-1", vc1: "VC-1", prores: "ProRes",
    aac: "AAC", ac3: "Dolby Digital (AC3)", eac3: "Dolby Digital Plus", mp3: "MP3", mp2: "MP2", dts: "DTS", truehd: "Dolby TrueHD", flac: "FLAC", opus: "Opus", vorbis: "Vorbis", alac: "Apple Lossless", pcm: "uncompressed sound", other: "a kind this page doesn’t know",
  };
  const lines = (v) => (v.width >= 3000 || v.height >= 1700 ? "4K" : v.width >= 1800 || v.height >= 1000 ? "1080p" : v.width >= 1200 || v.height >= 700 ? "720p" : v.height ? `${v.height}p` : "");
  const speakers = (n) => ({ 1: "mono", 2: "stereo", 6: "5.1", 8: "7.1" })[n] || (n ? `${n} channels` : "");
  const tongue = (code) => { if (!code || /^(und|zxx|mul|mis|```)$/.test(code)) return ""; try { return new Intl.DisplayNames(["en"], { type: "language" }).of(code) || ""; } catch { return ""; } };
  const both = (list) => [...new Set(list.filter(Boolean))].join(", ");
  const everywhere = new Set(["aac", "ac3", "eac3", "mp3", "mp2"]);
  const hdrGuide = "/guides/hdr-movie-washed-out-mac-plex/", ps5Guide = "/guides/plex-ps5-long-movie-freezes/";

  function judge(m) {
    const list = [], add = (level, part, what, means, link) => list.push({ level, part, what, means, link });
    if (m.problem) {
      const [level, means] = {
        old: [1, "An older kind of file. This page can’t look inside it. TVs are hit and miss with these, so converting it once is the safe way."],
        disc: [2, "A whole disc in one file. TVs and Plex don’t play those. It has to become a normal movie file first."],
        closed: [2, "Your browser wasn’t allowed to read this one. If it’s in iCloud, download it to the Mac first."],
        broken: [2, "The part that lists what’s inside is missing or damaged. Was it copied or downloaded all the way?"],
        empty: [2, "There’s nothing in this file."],
        unknown: [2, "This page doesn’t know this kind of file. Is it a movie?"],
      }[m.problem];
      add(level, "File", m.container ? m.container.toUpperCase() : "", means);
      return { level, list };
    }
    const v = m.video[0];
    if (!v) add(2, "Picture", "None", "There’s no picture in this file, only sound.");
    else {
      const what = both([names[v.kind], lines(v), v.bits > 8 ? "10-bit" : ""]);
      if (v.kind === "h264" && (v.bits > 8 || v.odd)) add(2, "Picture", what, "A rare kind of H.264 that most TVs can’t play. Expect a black screen or colored blocks.");
      else if (v.kind === "h264") add(0, "Picture", what, "Nearly everything plays this.");
      else if (v.kind === "hevc") add(1, "Picture", what, "4K TVs play it. Many older HD TVs don’t.");
      else if (v.kind === "av1") add(1, "Picture", what, "Only newer TVs and boxes play this.");
      else if (v.kind === "mpeg4") add(1, "Picture", what, "An old kind. Some new TVs dropped it.");
      else if (v.kind === "prores") add(2, "Picture", what, "Made for editing, not for watching. TVs don’t play it.");
      else add(1, "Picture", what, "Some TVs play it, some don’t.");
      if (v.dolby?.alone) add(2, "Color", `Dolby Vision, profile ${v.dolby.profile}`, "Only a Dolby Vision screen shows it right. Anywhere else, faces can turn purple.", [`${hdrGuide}#purple`, "Why, and what helps"]);
      else if (v.light || v.dolby) add(1, "Color", v.dolby ? `Dolby Vision, with ${v.light === "hlg" ? "HLG" : v.light ? "HDR10" : "another picture"} underneath` : v.light === "hlg" ? "HDR (HLG)" : "HDR10", "Great on an HDR TV. On a screen without HDR it can look gray and dull.", [hdrGuide, "How to fix that"]);
      else if (v.bits > 8 && v.kind !== "h264") add("note", "Color", "Not said", "The file doesn’t say if it’s HDR. If it looks gray and dull on your TV, it is.", [hdrGuide, "How to fix that"]);
    }
    if (v && wrongLabel(m)) add(1, "Label", "hev1", "QuickTime on a Mac won’t open an MP4 with this label, though the picture in it is fine. Changing the label is mostly enough.");
    const main = m.sound.find((s) => !s.off) || m.sound[0], good = m.sound.filter((s) => everywhere.has(s.kind));
    const sound = both(m.sound.map((s) => [names[s.kind], speakers(s.channels)].filter(Boolean).join(" ")));
    const silent = { dts: "Samsung says its TVs from 2018 on don’t play DTS, and LG has left it out in many years, too. You’d see the movie and hear nothing.", truehd: "Most TVs can’t play it by themselves. It’s made for a home theater receiver." };
    if (!main) add(1, "Sound", "None", "There’s no sound in this file.");
    else if (everywhere.has(main.kind)) add(0, "Sound", sound, "Nearly everything plays this.");
    else if (good.length) add(1, "Sound", sound, `The first sound track is ${names[main.kind]}, which many TVs can’t play. If you hear nothing, pick ${names[good[0].kind]} in the player’s sound menu.`);
    else add(silent[main.kind] ? 2 : 1, "Sound", sound, silent[main.kind] || "Not every TV plays this. If you hear nothing, that’s why.", silent[main.kind] ? ["#sound", "Fix just the sound"] : ["#sound", "Fix just the sound"]);
    const text = m.subs.filter((s) => !s.picture);
    if (!m.subs.length) add("note", "Subtitles", "None inside", "That’s fine. A subtitle file with the movie’s name next to it works, too.");
    else if (text.length) add(0, "Subtitles", both(text.map((s) => tongue(s.language) || "Not named")), text.length === m.subs.length ? "Text, so nearly everything can show them." : "These are text, which nearly everything can show. There are pictures, too, as on a disc: for those Plex often has to redo the whole movie, so pick a text one.");
    else add(1, "Subtitles", both(m.subs.map((s) => tongue(s.language) || "Not named")), "They’re pictures, as on a disc. Many TVs can’t show those, and Plex often has to redo the whole movie while you watch.");
    if (m.container === "mp4") add(0, "File", "MP4", "The one that works in most places.");
    else add(m.container === "avi" ? 1 : "note", "File", m.container.toUpperCase(), { mkv: "Newer TVs and Plex open it. iPhones and QuickTime don’t.", webm: "Made for the web. Browsers open it, many TVs don’t.", mov: "Apple’s kind. Macs and iPhones love it, some TVs don’t.", avi: "An old kind. Newer TVs often don’t open it." }[m.container] || "");
    // Counted over all its tracks; only a PlayStation 5 is known to mind.
    if (m.pieces > 790000) add(1, "Pieces", m.pieces.toLocaleString("en-US"), "The movie is cut into very many small pieces. In our test, Plex on a PlayStation 5 froze on files like this.", [ps5Guide, "What we measured, and the fix"]);
    else if (m.pieces > 500000) add("note", "Pieces", m.pieces.toLocaleString("en-US"), m.pieces > 700000 ? "Close to the line. In our test, Plex on a PlayStation 5 froze from about 800,000 on, and with some files a little earlier." : "Fine. In our test, Plex on a PlayStation 5 froze from about 800,000 on.", [ps5Guide, "What we measured"]);
    if (m.size > 4294967295) add("note", "Size", gigabytes(m.size), "Too big for a USB stick in the old FAT32 format. Format the stick as exFAT.");
    return { level: Math.max(0, ...list.map((x) => (x.level === "note" ? 0 : x.level))), list };
  }
  // ── the free way out ── one line for ffmpeg that makes an MP4 of this very file, copying whatever can stay as it is
  const mp4Text = /^(S_TEXT\/(UTF8|ASS|SSA|WEBVTT|ASCII)|S_ASS|S_SSA|D_WEBVTT\/\w+|tx3g)$/, wrongLabel = (m) => /^(mp4|mov)$/.test(m.container) && /^hev1$/.test(m.video[0]?.code || "");
  /* A name as one word for zsh and bash, whatever is in it: a file's name must never do anything there. null: better not. */
  function quoted(name) {
    if (/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(name)) return null;
    const n = /^-|:/.test(name) ? `./${name}` : name;  // (ffmpeg would take these for an option, or an address)
    return n.includes("'") && !/["$`\\!]/.test(n) ? `"${n}"` : `'${n.replaceAll("'", "'\\''")}'`;
  }
  function recipe(m, many = false) {
    const v = m.video[0];
    // Dolby Vision, and HDR in a kind that has to be made new, need more than one line.
    if (m.problem || !v || v.dolby || v.kind === "other" || m.coverFirst) return null;
    const plain = v.kind === "h264" && !(v.bits > 8) && !v.odd, copy = (plain || (v.kind === "hevc" && !v.odd && !(v.bits > 10))) && m.container !== "avi";
    if (!copy && (v.light || (v.bits > 8 && v.kind !== "h264"))) return null;
    const keeps = (s) => /^(aac|ac3|eac3|mp3)$/.test(s.kind), text = m.subs.map((s, i) => (mp4Text.test(s.code || "") ? i : -1)).filter((i) => i >= 0);
    if (copy && m.container === "mp4" && !wrongLabel(m) && m.sound.every(keeps)) return null;
    const name = (many && m.path) || m.name, target = `${name.replace(/\.[^./]{2,4}$/, "")}${/\.mp4$/i.test(name) ? " (fixed)" : ""}.mp4`, from = quoted(name), to = quoted(target);
    // -n: a file that's there already stays as it is.
    const line = ["ffmpeg", "-n", ...(many ? ["-nostdin"] : []), "-i", from, "-map 0:V:0"], old = m.captions && text.length === m.subs.length;
    if (m.sound.length) line.push("-map 0:a");
    if (old) line.push("-map '0:s?'");
    else if (text.length) line.push(...(text.length === m.subs.length ? ["-map 0:s"] : text.map((i) => `-map 0:s:${i}`)));
    if (copy) line.push("-c:v copy", ...(v.kind === "hevc" ? ["-tag:v hvc1"] : []));
    else {
      const wide = v.width > 1920, odd = v.width % 2 || v.height % 2;
      const looks = [/^(mpeg2|vc1|h264)$/.test(v.kind) ? "bwdif=deint=interlaced" : "", wide ? "scale=1920:-2" : odd ? `scale=${v.width - (v.width % 2)}:${v.height - (v.height % 2)}` : ""].filter(Boolean);
      if (looks.length) line.push(`-vf "${looks.join(",")}"`);
      line.push("-c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p");
    }
    const made = m.sound.filter((s) => !keeps(s));
    if (m.sound.length) {
      if (made.length < m.sound.length) line.push("-c:a copy");
      m.sound.forEach((s, i) => {
        if (keeps(s)) return;
        const n = m.sound.length > 1 ? `:${i}` : "";
        line.push(s.channels > 2 ? `-c:a${n} ac3 -b:a${n} 640k${s.channels > 6 ? ` -ac:a${n} 6` : ""}` : `-c:a${n} aac -b:a${n} 256k`);
      });
    }
    if (text.length || old) line.push("-c:s mov_text");
    line.push("-movflags +faststart", to);
    return { line: from && to ? line.join(" ") : null, target, copy, plain, light: !!v.light, left: m.subs.length - text.length, pictures: m.subs.filter((s) => s.picture).length,
      made: [...new Set(made.map((s) => s.kind))], becomes: [made.some((s) => s.channels > 2) ? "Dolby Digital 5.1" : "", made.some((s) => !(s.channels > 2)) ? "AAC" : ""].filter(Boolean),
      size: m.size + made.reduce((n, s) => n + ((m.seconds || 0) * (s.channels > 2 ? 640e3 : 256e3)) / 8, 0) };
  }

  const problems = { old: "An older kind of file", disc: "A whole disc", closed: "Couldn’t be opened", broken: "Damaged, or not all there", empty: "Empty", unknown: "Not a kind this page knows" };
  const gigabytes = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
  const clock = (s) => (s >= 60 ? `${s >= 3600 ? `${Math.floor(s / 3600)} h ` : ""}${Math.floor(s / 60) % 60} min` : s > 0 ? `${Math.round(s)} seconds` : "");

  if (typeof window !== "undefined") window.movieCheck = { read, judge, recipe };
  const $ = (id) => document.getElementById(id), drop = $("drop"), result = $("result"), pick = $("pick");
  if (!drop) return;

  // ── showing ──
  const el = (tag, set = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
    e.append(...kids.filter((x) => x !== null && x !== undefined));
    return e;
  };
  const verdicts = ["Should play nearly anywhere", "Plays on many TVs, with a catch", "Expect trouble on many TVs"], short = ["Fine", "A catch", "Trouble"];
  const kind = (level) => (level === "note" ? "m-aside" : ["m-fine", "m-catch", "m-trouble"][level]);
  const about = (m) => [gigabytes(m.size), clock(m.seconds)].filter(Boolean).join(", ");
  function details(m, found) {
    const list = el("ul", { class: "m-found" });
    for (const x of [...found.list].sort((a, b) => (b.level === "note" ? 0 : b.level) - (a.level === "note" ? 0 : a.level))) {
      const p = el("p", { text: `${x.means} ` });
      if (x.link) p.append(el("a", { class: "link", href: x.link[0], text: x.link[1] }));
      list.append(el("li", { class: kind(x.level) }, el("b", { text: x.part }), el("div", {}, x.what ? el("span", { class: "m-is", text: x.what }) : null, p)));
    }
    return list;
  }
  const system = typeof navigator === "undefined" ? "" : navigator.userAgentData?.platform || navigator.platform || "", mac = /mac/i.test(system), windows = /win/i.test(system);
  function copyBox(text) {
    // An option stays in one piece: a browser would break it after its "-". (A long season does without.)
    const words = text.length > 60000 ? [text] : text.split(/( -[a-z][\w:]*)(?= )/).map((x, i) => (i % 2 ? el("span", { class: "m-word", text: x }) : x));
    const code = el("pre", { class: "code m-line", tabindex: "0" }, el("code", {}, ...words));
    const copy = el("button", { type: "button", text: "Copy", onclick: async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = "Copied"; } catch { getSelection().selectAllChildren(code); copy.textContent = mac ? "Press ⌘C" : "Press Ctrl+C"; }
      setTimeout(() => { copy.textContent = "Copy"; }, 2000);
    } });
    return el("div", { class: "copybox" }, copy, code);
  }
  const typed = (folder, one) => el("p", { class: "fine" }, "It needs ffmpeg, a free program you type to", mac ? ": " : " (", mac ? el("code", { text: "brew install ffmpeg" }) : el("a", { class: "link", href: "https://ffmpeg.org/download.html", text: "here’s where to get it" }),
    mac ? ", if you have Homebrew. In Terminal, type " : "). ", ...(mac ? [el("code", { text: "cd" }), ` and a space, drag ${folder} onto the window, press Return, and paste ${one}.`] : [`Open a terminal in ${folder} and paste ${one}.`]));
  function fix(m, found) {
    const it = windows ? null : recipe(m);  // (no two of its command lines read a name alike)
    if (!it) return null;
    if (!it.line) return el("div", { class: "m-fix on-mac" }, el("p", { class: "fine", text: "There’s a free way to turn this one into an MP4, but its name has invisible characters in it that don’t belong in Terminal. Rename the file and drop it again." }));
    const makes = it.copy && !it.plain ? `This makes an MP4 for iPhones, Macs and 4K TVs${it.light ? ", still in HDR" : ""}.` : "This makes an MP4 that plays nearly anywhere.";
    const takes = it.copy ? "The picture is copied, not made again, so it looks exactly the same and doesn’t take long." : "The picture has to be made again, so it takes a good while.";
    const sound = it.made.length ? ` The sound (${it.made.map((k) => names[k]).join(", ")}) turns into ${it.becomes.join(" and ")}.` : "";
    const left = !it.left ? "" : it.pictures === it.left ? " The subtitles that are pictures stay out: an MP4 can’t hold those." : " Some subtitles stay out: an MP4 can’t hold them.";
    return el("div", { class: "m-fix on-mac" }, el("h3", { text: found.level ? "Fix it, free" : "Want it as an MP4?" }),
      el("p", { text: `${makes} ${takes}${sound}${left} Your file stays as it is, and the new one lands next to it.` }), copyBox(it.line), typed("the movie’s folder", "the line"),
      mac ? el("p", { class: "fine" }, "Rather not type? ", el("a", { class: "link", href: "/cleancut/#plays", text: "CleanCut for Mac" }), ", ours, does it, for one movie or a whole folder.") : null);
  }
  /* A whole folder: a line for each one whose picture can stay, and that has no MP4 next to it yet. */
  function fixAll(found) {
    const all = [...found].sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true })), there = new Set(all.map((m) => m.path.toLowerCase()));
    if (windows || there.size < all.length) return null;  // (two of the same name: which one would the line mean?)
    const quick = [], slow = [];
    let had = 0;
    for (const m of all) {
      const it = recipe(m, true);
      if (!it?.line) continue;
      if (there.has(it.target.toLowerCase())) { had++; continue; }
      there.add(it.target.toLowerCase());
      (it.copy ? quick : slow).push(it);
    }
    if (!quick.length) return null;
    const some = (n, one, more) => ` ${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
    return el("div", { class: "m-fix on-mac" }, el("h3", { text: `Make MP4s of ${quick.length === 1 ? "one of them" : `${quick.length === all.length ? "all " : ""}${quick.length.toLocaleString("en-US")}${quick.length === all.length ? "" : " of them"}`}, free` }),
      el("p", { text: `One line for each movie whose picture can be copied as it is. They look exactly the same, and it doesn’t take long. Your files stay, and the new ones land next to them, so have ${gigabytes(quick.reduce((n, x) => n + x.size, 0) * 1.03)} free.${
        quick.some((x) => x.made.length) ? " Sound that many TVs can’t play turns into Dolby Digital 5.1 or AAC." : ""}${quick.some((x) => x.left) ? " Subtitles that are pictures stay out." : ""}${
        had ? some(had, "already has an MP4 next to it.", "already have an MP4 next to them.") : ""}${slow.length ? some(slow.length, "more needs a new picture, which takes long. Click on its name for that line.", "more need a new picture, which takes long. Click on a name for its line.") : ""}` }),
      copyBox(`${quick.map((x) => x.line).join("\n")}\n`), typed(found.dropped ? "the same folder" : "the folder they’re in", "the lines"),
      mac ? el("p", { class: "fine" }, "Rather not type? ", el("a", { class: "link", href: "/cleancut/#plays", text: "CleanCut for Mac" }), ", ours, looks after a whole folder and does each new movie, too.") : null);
  }
  const asText = (m, found) => [m.name, about(m), ...found.list.map((x) => `${x.part}: ${x.what}`)].join("\n");
  function draw(all) {
    result.replaceChildren();
    result.hidden = false;
    const judged = all.map((m) => ({ m, found: judge(m) }));
    if (judged.length === 1) {
      const { m, found } = judged[0];
      const copy = el("button", { class: "btn btn-ghost", type: "button", text: "Copy the details", onclick: async () => {
        try { await navigator.clipboard.writeText(asText(m, found)); copy.textContent = "Copied"; } catch { copy.textContent = "Your browser didn’t allow it"; }
      } });
      result.append(el("div", { class: "card" }, el("p", { class: "named", text: [m.name, about(m)].filter(Boolean).join(" · ") }), el("p", { class: "m-verdict", text: m.problem ? "Hard to say" : verdicts[found.level] }), details(m, found), m.problem ? null : el("div", { class: "row" }, copy), fix(m, found)));
    } else {
      judged.sort((a, b) => b.found.level - a.found.level || a.m.name.localeCompare(b.m.name, undefined, { numeric: true }));
      const count = [0, 1, 2].map((n) => judged.filter((x) => x.found.level === n).length);
      const card = el("div", { class: "card" }, el("p", { class: "named", text: `${all.length.toLocaleString("en-US")} movies and episodes` }),
        el("p", { class: "m-tally" }, ...[2, 1, 0].filter((n) => count[n]).map((n) => el("span", { class: kind(n) }, el("b", { text: count[n].toLocaleString("en-US") }), ` ${["fine", "with a catch", "with trouble"][n]}`))));
      const list = el("div", { class: "m-files" });
      for (const { m, found } of judged.slice(0, 1000)) {
        const why = problems[m.problem] || found.list.filter((x) => x.level === found.level && found.level).map((x) => x.what || x.part).join(", ");
        const one = el("details", {}, el("summary", {}, el("span", { class: "m-name", text: m.name }), el("span", { class: `m-is ${kind(found.level)}`, text: short[found.level] }), why ? el("small", { text: why }) : null));
        one.addEventListener("toggle", () => { if (one.open && one.children.length === 1) one.append(...[details(m, found), fix(m, found)].filter(Boolean)); });
        list.append(one);
      }
      card.append(list);
      if (judged.length > 1000) card.append(el("p", { class: "fine", text: "The list stops at 1,000. The numbers above count them all." }));
      card.append(...[fixAll(all)].filter(Boolean));
      result.append(card);
    }
    result.scrollIntoView({ block: "nearest" });
  }

  // ── taking files ──
  const movie = /\.(mp4|m4v|mov|qt|mkv|webm|avi|divx|ts|m2ts|mts|mpg|mpeg|vob|wmv|asf|flv|iso|3gp)$/i;
  let turn = 0;
  async function take(list, picked, dropped = false) {
    const mine = ++turn, files = picked && list.length === 1 ? list : list.filter((f) => movie.test(f.name) && !f.name.startsWith("."));
    result.hidden = false;
    if (!files.length) return result.replaceChildren(el("div", { class: "card" }, el("p", { class: "named", text: "No movie files in there. MP4, MKV, MOV, WebM and AVI are the ones this page can read." })));
    const out = new Array(files.length), says = el("p", { class: "named", text: "Looking inside…" });
    result.replaceChildren(el("div", { class: "card" }, says));
    let next = 0, done = 0;
    await Promise.all([0, 1, 2, 3].map(async () => {
      while (next < files.length && mine === turn) {
        const i = next++;
        out[i] = await read(files[i]);
        if (files.length > 1) says.textContent = `Looked at ${++done} of ${files.length}`;
      }
    }));
    if (mine === turn) draw(Object.assign(out, { dropped }));
  }
  async function inside(entry, top = 0) {
    if (entry.isFile) return new Promise((ok) => entry.file((f) => { f.within = entry.fullPath.slice(top + 1); ok([f]); }, () => ok([])));
    const reader = entry.createReader(), all = [];
    for (;;) {
      const some = await new Promise((ok) => reader.readEntries(ok, () => ok([])));
      if (!some.length) break;
      all.push(...some);
    }
    const files = [];
    for (const e of all) if (!e.name.startsWith(".")) files.push(...await inside(e, top));
    return files;
  }
  pick.addEventListener("change", () => { take([...pick.files], true); pick.value = ""; });
  $("example").addEventListener("click", () => draw([{ name: "Movie Night (made up).mkv", size: 21.4e9, container: "mkv", seconds: 7260, pieces: 0,
    video: [{ kind: "hevc", bits: 10, width: 3840, height: 1600, light: "hdr10" }], sound: [{ kind: "dts", channels: 6 }], subs: [{ picture: true, language: "eng" }] }]));
  for (const name of ["dragenter", "dragover"]) document.addEventListener(name, (e) => { e.preventDefault(); drop.classList.add("over"); });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
  document.addEventListener("drop", async (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean), plain = [...e.dataTransfer.files];
    const folder = entries.length === 1 && entries[0].isDirectory;  // (then the names count from inside it)
    const files = entries.length ? (await Promise.all(entries.map((e) => inside(e, folder ? e.fullPath.length : 0)))).flat() : plain;
    take(files, files.length === 1 && !folder, folder);
  });
})();
