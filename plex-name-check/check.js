/* builtuseful.com/plex-name-check: reads only the names of movie files, here in the browser, and says what Plex makes
   of them. The rules come from trying 255 names on a real Plex (December 2026). Nothing is sent anywhere. */
(() => {
  "use strict";

  // ── reading a name ──
  const video = /\.(mp4|m4v|mov|qt|mkv|webm|avi|divx|ts|m2ts|mts|mpg|mpeg|vob|wmv|asf|flv|iso|3gp|ogm|rmvb)$/i;
  const tag = /(?<![\p{L}\d])(?:\d{3,4}[pi]|4k|uhd|blu[ ._-]?ray|b[dr][ ._-]?rip|bd[ ._-]?remux|remux|web[ ._-]?(?:dl|rip)|web(?=[ ._-]*(?:[xh][ ._]?26|\d{3,4}p|$))|[hp]dtv|dvd[ ._-]?(?:rip|scr)|dvd(?=[ ._-]|$)|hd[ ._-]?(?:rip|cam)|[xh][ ._]?26[45]|hevc|xvid|divx|av1|aac|e?ac3|dts|ddp?[ ._]?\d|truehd|atmos|hdr(?:10)?|(?:8|10)[ ._-]?bit|yify|yts)(?![\p{L}\d])/iu;
  const seasonFolder = /^(?:season|series|staffel|saison|s)[ ._-]?(\d{1,4})$/i, wordSeason = /^(?:season|series)[ ._-]+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i;
  const numbers = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const specials = /^specials?$/i, setFolder = /^(?:disc|disk|dvd|cd|vol(?:ume)?)[ ._-]?\d{1,2}$/i;
  const extraFolder = /^(?:behind the scenes|deleted scenes|featurettes|interviews|scenes|shorts|trailers|other|extras)$/i;
  // Folders Plex passes over, unless they're right at the top of the library. (Tried with its own scanner, January 2027.)
  const passedOver = /^(?:extras?|!?samples?|bonus|bonus disc.*|interview.?|scene.?|trailer.?|deleted.?(?:scene.?)?|behind.?the.?scenes|featurette.?|short.?|other.?|bdmv|\..+|.*_(?:unpack|failed)_.*|@eadir|#recycle)$/i;
  const top = /^(?:movies?|films?|tv|tv ?shows?|shows?|series|anime|documentar(?:y|ies)|media|plex|videos?|library)$/i;
  const extraEnd = /-(?:behindthescenes|deleted|featurette|interview|scene|short|trailer|other)$/i;
  const extraWords = /(?<![\p{L}\d])(?:making[ ._-]?of|behind[ ._-]?the[ ._-]?scenes|deleted[ ._-]?scenes?|featurettes?|interviews?|bloopers|gag[ ._-]?reel|bonus|trailers?|teaser)(?![\p{L}])/iu;
  const roots = /^(?:movies?|films?|tv|tv ?shows?|shows?|series|anime|cartoons?|documentar(?:y|ies)|media|plex|video|videos|downloads?|desktop|library|kids|action|comedy|drama|horror|collection|new folder|untitled folder|to watch|watched|unsorted|usb|backup)$/i;
  const generic = /^(?:movie|film|video|untitled|unknown|new recording|clip|main|feature|full ?movie|vts[ _]\d+[ _]\d+|video[ _]ts|title ?_?t?\d+|(?:img|mvi|dsc[nf]?|mov|gopr|gh01|dji|pxl|vid)[ _-]?\d+[\d_]*|\d{5}|tt\d{6,}|[0-9a-f]{16,})$/i;
  const site = /^\s*(?:\[ ?)?www[ ._][^\s._]+[ ._][a-z]{2,4}(?: ?\])?\s*-?\s*/i;
  const yearIn = /(?<!\d)(19[0-9]\d|20[0-4]\d)(?!\d|p\b|x\d)/g;
  const numbered = /^(?:blade runner 2049|wonder woman 1984|death race 2000|class of (?:1984|1999)|fantasia 2000|dracula 2000|godzilla 2000|cherry 2000|airport 1975|summer of 1942|space 1999|the year 2000)$/i;
  const nextYear = new Date().getFullYear() + 1;

  /* Dots stand for spaces, but not in "S.W.A.T.", and not in "Dr. No". */
  const tidy = (s) => s.replace(/(?<![\p{L}\d])(?:\p{L}\.){2,}(?:\p{L}(?![\p{L}\d]))?/gu, (m) => `${m.replace(/\./g, "\u0001")}${m.endsWith(".") ? " " : "\u0001 "}`)
    .replace(/(?<=[^\s.])\.(?= )/g, "\u0001").replace(/[._]+/g, " ").replace(/\u0001/g, ".").replace(/\s+/g, " ").replace(/^[-–,\s]+|[-–,\s]+$/g, "").trim();
  const small = new Set("a an and as at but by for from in into nor of on or the to vs with".split(" "));
  /* "the.matrix" reads better as "The Matrix"; a name with capitals of its own keeps them. */
  function capitals(s) {
    if (s !== s.toLowerCase() && s !== s.toUpperCase()) return s;
    if (s === s.toUpperCase() && (s.length <= 7 || s.includes(".")) && !s.includes(" ")) return s;
    return s.toLowerCase().split(" ").map((w, i) => (i && small.has(w) ? w : w.replace(/^\p{L}/u, (c) => c.toUpperCase()))).join(" ");
  }
  /* "Kid, The" → "The Kid" */
  const article = (s) => s.replace(/^(.+), (the|a|an)$/i, (_, t, x) => `${x} ${t}`);

  /* Where the episode's number is, and how Plex takes it. */
  function episode(name, inShow) {
    let m;
    const out = (o) => ({ season: null, first: null, last: null, counted: true, seen: true, ...o });
    if ((m = /(?<![\p{L}\d])s(\d{1,4})[ ._-]{0,3}e(?:p[ ._-]?)?(\d{1,4})(?![\d])/iu.exec(name)) || (m = /(?<![\p{L}\d.])(\d{1,2})x(\d{1,3})(?![\p{L}\d])/iu.exec(name))) {
      const start = m.index, brackets = /x/i.test(m[0]) && name[start - 1] === "[" && name[start + m[0].length] === "]";
      let end = start + m[0].length, last = +m[2], plain = false;
      for (;;) {
        const rest = name.slice(end);
        // "e01-e02", "e01e02", "e01 e02" and "1x01-1x02": Plex shows them all. (Tried.)
        const good = /^(?:[ ._]?-?[ ._]?e(\d{1,3})(?!\d)|-(?:\d{1,2}x)(\d{1,3})(?!\d))/i.exec(rest);
        // "e01-02", "e01 & e02", "e01+e02", "e01 - s01e02", "e01, e02": only the first one. (Tried.)
        const lost = /^(?:-(\d{1,3})(?![\dp])|\s*(?:[&+,]|and)\s*(?:s\d{1,2})?e?(\d{1,3})(?![\dp])|\s*-\s*s\d{1,2}e(\d{1,3})(?!\d))/i.exec(rest);
        const n = good ? +(good[1] || good[2]) : lost ? +(lost[1] || lost[2] || lost[3]) : 0;
        if (!n || n <= last || n - last > 30) break;
        if (!good) plain = true;
        last = n;
        end += (good || lost)[0].length;
      }
      if (/^\]/.test(name.slice(end)) && brackets) return out({ season: +m[1], first: +m[2], last, start: start - 1, end: end + 1, seen: false, why: "brackets" });
      return out({ season: +m[1], first: +m[2], last, start, end, lost: plain && last > +m[2] });
    }
    if ((m = /(?<![\p{L}\d])(?:(?:season|series)[ ._-]*(\d{1,2})|s(\d{1,2}))[ ._-]*(?:episode|ep)[ ._-]*(\d{1,3})(?!\d)/iu.exec(name))) {
      const n = m[3];
      return out({ season: +(m[1] || m[2]), first: +n, last: +n, start: m.index, end: m.index + m[0].length, seen: n.length > 1, why: n.length > 1 ? "" : "word" });
    }
    if ((m = /(?<!\d)((?:19|20)\d\d)[ ._-](\d\d)[ ._-](\d\d)(?!\d)/.exec(name)) && +m[2] <= 12 && +m[3] <= 31) return out({ date: `${m[1]}-${m[2]}-${m[3]}`, start: m.index, end: m.index + m[0].length });
    if (inShow && (m = /(?<!\d)(\d\d)[ ._-](\d\d)[ ._-]((?:19|20)\d\d)(?!\d)/.exec(name)) && +m[1] <= 12 && +m[2] <= 31) return out({ date: `${m[3]}-${m[1]}-${m[2]}`, start: m.index, end: m.index + m[0].length });
    if ((m = /(?<![\p{L}\d])(episode|ep|e)[ ._-]*(\d{1,3})(?!\d)/iu.exec(name)) && (inShow || m[1].length > 1)) return out({ first: +m[2], last: +m[2], start: m.index, end: m.index + m[0].length, seen: m[2].length > 1, why: m[2].length > 1 ? "" : "word", bare: true });
    if (inShow) {
      if ((m = /(?<![\d.-])(\d{1,2})[.-](\d{2})$/.exec(name)) && +m[1] === inShow.season) return out({ season: +m[1], first: +m[2], last: +m[2], start: m.index, end: m.index + m[0].length });
      if ((m = /^(\d{1,3})(?=$|[ ._-])/.exec(name)) || (m = /[ ._]-[ ._](\d{2,3})(?=[ ._]-[ ._])/.exec(name)) || (m = /[ ._-](\d{2,3})$/.exec(name))) {
        const n = +m[1], start = m.index + (m[0].length - m[1].length);
        return out({ first: n, last: n, start, end: start + m[1].length, bare: true, joined: n > 100 && Math.floor(n / 100) === inShow.season });
      }
    }
    return null;
  }

  function yearOf(name, upTo = name.length) {
    const all = [...name.matchAll(yearIn)].filter((m) => m.index < upTo);
    const framed = all.find((m) => /[([]/.test(name[m.index - 1] || "") && /[)\]]/.test(name[m.index + 4] || ""));
    if (framed) return { year: +framed[1], at: framed.index - 1, end: framed.index + 5, framed: true };
    const t = tag.exec(name)?.index ?? name.length;
    const some = all.filter((m) => m.index > 0 && m.index < t && +m[1] <= nextYear), one = some.length ? some.at(-1) : null;
    if (one && numbered.test(tidy(name.slice(0, one.index + 4)))) return null;
    if (one) return { year: +one[1], at: one.index, end: one.index + 4 };
    // "1931 - Dracula"
    const first = all[0] && all[0].index === 0 && /^\d{4}\s*[-–]\s*\S/.test(name) ? all[0] : null;
    return first ? { year: +first[1], at: 0, end: first[0].length, first: true } : null;
  }

  /* The film's or show's name out of a file's or a folder's name. */
  function titled(raw) {
    let s = raw.replace(/\{[^}]*\}/g, " ").replace(/^\s*\[[^\]]*\][\s._-]*(?=[^\s([._-])/, "");
    const address = site.test(s);
    s = s.replace(site, "");
    const y = yearOf(s);
    let cut = s.length;
    if (y && !y.first) cut = y.at;
    if (!y || y.first) { const t = tag.exec(s); if (t && t.index > 0) cut = Math.min(cut, t.index); }
    let t = y?.first ? s.slice(y.end, Math.max(cut, y.end)) : s.slice(0, cut);
    const open = t.search(/[[(](?!(?:US|UK|AU|NZ|CA)\))/);
    if (open > 0) t = t.slice(0, open);
    t = tidy(t);
    const junk = /^(?:dvd(?:[ ._-]?rip)?|bluray|brrip|hd(?:tv)?|rip|xvid|divx)\s+(?=\S)/i, led = junk.test(t);
    t = article(capitals(tidy(t.replace(junk, "")))).replace(/ (US|UK)$/, " ($1)");
    return { title: t, year: y?.year ?? null, address, led, after: y && !y.first ? s.slice(y.end) : s.slice(cut) };
  }
  const id = (s) => { const m = /[{[](?:imdb-(tt\d+)|(tmdb|tvdb)-(\d+))[}\]]/i.exec(s); return m ? `{${(m[1] ? `imdb-${m[1]}` : `${m[2]}-${m[3]}`).toLowerCase()}}` : ""; };
  const words = { "director's cut": "Director's Cut", "directors cut": "Director's Cut", extended: "Extended", "extended edition": "Extended Edition", "extended cut": "Extended Cut", "special edition": "Special Edition", "final cut": "Final Cut", theatrical: "Theatrical", "theatrical cut": "Theatrical Cut", unrated: "Unrated", uncut: "Uncut", remastered: "Remastered", "ultimate edition": "Ultimate Edition", "anniversary edition": "Anniversary Edition", imax: "IMAX" };
  const editionWords = /(?<![\p{L}\d])(director'?s[ ._]cut|extended(?:[ ._](?:edition|cut))?|special[ ._]edition|final[ ._]cut|theatrical(?:[ ._]cut)?|unrated|uncut|remastered|ultimate[ ._]edition|anniversary[ ._]edition|imax)(?![\p{L}\d])/iu;
  const oneOf = { one: 1, two: 2, three: 3, four: 4, i: 1, ii: 2, iii: 3, a: 1, b: 2, c: 3 };
  function part(name) {
    let m = /(?<![\p{L}\d])(cd|disc|disk|dvd|part|pt)[ ._-]?(\d{1,2})\)?$/iu.exec(name) || /(?<![\p{L}\d])()(\d) of \d$/iu.exec(name);
    if (m && !(/^pa?r?t/i.test(m[1]) && !yearOf(name, m.index) && /[^)\]\d]\s*$/.test(name.slice(0, m.index).replace(/[-\s._(]+$/, "")))) return { n: +m[2], joins: true, at: m.index };
    if (m) return null;
    m = /(?<![\p{L}\d])part[ ._-]?(one|two|three|four|ii|iii|i)$/iu.exec(name) || /(?<=[)\]])()?[ ._]?([abc])$/i.exec(name) || /(?<=[)\]])-()?(\d)$/.exec(name);
    if (!m || (/part/i.test(m[0]) && !yearOf(name, m.index))) return null;
    const w = (m[1] || m[2] || "").toLowerCase();
    return { n: oneOf[w] || +w, joins: false, at: m.index };
  }

  const clean = (s) => s.replace(/[:/\\]+/g, " - ").replace(/[?*"<>|]/g, "").replace(/\s+/g, " ").trim();
  const two = (n) => String(n).padStart(2, "0");
  // Shows of one name, and the year of the one Plex took without a year. (Tried.)
  const twins = { "battlestar galactica": 2003, cosmos: 2014, "doctor who": 2005, "the office": 2005, ghosts: 2021, shameless: 2011, "lost in space": 2018, "magnum pi": 2018, "magnum p i": 2018, "hawaii five-0": 2010, "the twilight zone": 1959, macgyver: 1985, "charlies angels": 1976, "charlie's angels": 1976, "house of cards": 0, utopia: 2013, "life on mars": 2006, skins: 2007 };

  /* What Plex makes of one file. path: its folders and its name. fill: a title or year typed in by hand. */
  function look(path, fill) {
    const out = read(path, fill);
    if (out.why.some((w) => w.key === "ending")) { out.pattern = (out.target || out.pattern || "").replace(/\.[^.]+$/, ".mkv"); out.target = null; }
    return out;
  }
  function read(path, fill = {}) {
    const at = path.replace(/\\/g, "/").split("/").map((x) => x.trim()).filter(Boolean), file = at.pop() || "";
    const end = video.exec(file)?.[0] ?? "", name = (end ? file.slice(0, -end.length) : file).replace(video, "").trim();
    const up = at.at(-1) || "", why = [];
    const out = { path, file, name, end, why, level: 0, kind: "movie", need: null, target: null };
    const say = (level, key, text) => { why.push({ level, key, text }); out.level = Math.max(out.level, level); };
    const place = [...at].reverse().find((f) => /^(?:movies?|films?|tv|tv ?shows?|shows|series|anime)$/i.test(f)) || "", films = /^(?:movie|film)/i.test(place), shows = place !== "" && !films;
    const over = at.findIndex((f, i) => i > 0 && passedOver.test(f) && !top.test(at[i - 1]) && !/(?<!\d)(?:19|20)\d\d(?!\d)/.test(at[i - 1]) && (i < at.length - 1 || /\((?:19|20)\d\d\)/.test(name)));
    if (over > 0) say(1, "passed-over", `Plex doesn’t look into a folder called “${at[over]}”, unless it’s right at the top of the library. ${/^shorts?$/i.test(at[over]) ? "“Short Films” is fine" : /^others?$/i.test(at[over]) ? "“Other Movies” is fine" : "Any other name is fine"}.`);
    if (over < 0 && at.some((f, i) => extraFolder.test(f) && i > 0 && !roots.test(at[i - 1])) || extraEnd.test(name)) {
      out.kind = "extra";
      say(0, "extra", "Plex takes this as an extra and puts it on the movie’s page.");
      return out;
    }
    if (/^sample$|[ ._-]sample$/i.test(name)) { out.kind = "extra"; say(0, "sample", "Plex leaves files called “sample” out."); return out; }

    if (/^\.(?:vob|iso)$/i.test(end)) say(2, "ending", `Plex leaves files ending in ${end.toLowerCase()} out, whatever they’re called. It has to become an MKV or MP4 first.`);

    // A show? Its folders or its number say so.
    let season = null, words2 = false, disc = false;
    for (const f of [...at].reverse()) {
      if (setFolder.test(f)) { disc = true; continue; }
      const s = seasonFolder.exec(f), w = wordSeason.exec(f);
      if (s) { season = +s[1]; break; }
      if (w) { season = numbers.indexOf(w[1].toLowerCase()); words2 = true; break; }
      if (specials.test(f)) { season = 0; break; }
    }
    let e = episode(name, season !== null || shows || (!at.length && /^0\d(?!\d)/.test(name)) ? { season } : null), where = name;
    if (e?.bare && films && season === null) e = null;
    // "Show - s03e01/video.mp4": then the folder says it.
    if (!e && /s\d{1,2}[ ._-]?e\d/i.test(up)) { e = episode(up, null); where = up; }
    if (e || season !== null || shows) {
      out.kind = "show";
      const own = e && titled(where.slice(0, e.start)), folders = at.filter((f) => !/s\d{1,2}[ ._-]?e\d/i.test(f) && !seasonFolder.test(f) && !wordSeason.test(f) && !specials.test(f) && !setFolder.test(f) && !roots.test(f));
      let from = null, glued = null;
      for (const f of [...folders].reverse()) {
        const m = /^(.*\S)[ ._-]+(?:(?:season|series)[ ._-]?(\d{1,2})|s(\d{1,2}))(?![\p{L}\d]).*$/iu.exec(f), x = titled(m ? m[1] : f);
        if (m && season === null) glued = +(m[2] || m[3]);
        if (x.title) { from = x; break; }
      }
      const show = own?.title && !generic.test(own.title) && !/^(?:season|series|s\d+)\b/i.test(own.title) ? own : from;
      const title = fill.title || (from && show !== from && from.title.length >= show?.title.length ? from.title : show?.title) || "", year = fill.year || show?.year || from?.year || null;
      if (!title) { say(2, "nameless", at.length ? "There’s no show’s name in it. Plex guesses, and in our test it picked a show that had nothing to do with it." : "There’s no show’s name in it. If a folder around it has the name, that’s enough for Plex: drop that folder here instead."); out.need = "title"; }
      if (!e) say(2, "unnumbered", "There’s no episode number in it, so Plex leaves it out. The name of the episode isn’t enough.");
      else if (e.why === "word") say(2, "single", `Plex skips “${where.slice(e.start, e.end)}”: after the word it wants two digits, like 0${e.first}.`);
      else if (e.why === "brackets") say(2, "brackets", "Plex skips an episode number in square brackets.");
      else if (e.joined) say(2, "joined", `Plex reads ${e.first} as episode ${e.first}, not as season ${Math.floor(e.first / 100)}, episode ${e.first % 100}.`);
      if (e?.lost) say(2, "lost", `Only episode ${e.first} shows up in Plex. For ${e.last - e.first > 1 ? "all of them" : "both"}, it wants an “e” in front of the ${e.last - e.first > 1 ? "last" : "second"} number: e${two(e.first)}-e${two(e.last)}.`);
      const at2 = e?.season ?? season ?? glued ?? 1;
      if (e?.bare && words2) say(2, "written", `Plex reads “${at.find((f) => wordSeason.test(f))}” as season 1. It wants a digit: Season ${two(season)}.`);
      if (e?.bare && glued !== null && !own?.title) say(2, "glued", "The season is in the show’s folder, and Plex takes it as part of the show’s name. Give the season a folder of its own.");
      const running = e?.bare && !e.date && glued === null && e.seen && !e.joined && e.first > (season === null ? 30 : 100);
      if (running) say(e.first > 100 ? 2 : 1, "running", `Plex takes this as season ${season ?? 1}, episode ${e.first}. If the show has seasons, it wants the number within the season.`);
      if (title && !year && e?.seen !== false) {
        const known = twins[title.toLowerCase()];
        if (known !== undefined) out.need = "year";
        if (known !== undefined) say(1, "twin", known ? `There’s more than one show with this name. Without a year, Plex took the one from ${known}.` : "There’s more than one show with this name. A year tells Plex which one.");
      }
      if (title) {
        const s = clean(title), y = year ? ` (${year})` : out.need === "year" ? " (year)" : "", tail = e ? where.slice(e.end) : "", stop = tag.exec(tail), p = part(tail);
        let said = tidy((stop ? tail.slice(0, stop.index) : p ? tail.slice(0, p.at) : tail).replace(/[[(].*$/, ""));
        if (/^\d+$/.test(said) || (e?.bare && said.toLowerCase() === s.toLowerCase())) said = "";
        const no = !e ? null : e.date ? e.date : e.joined ? `s${two(Math.floor(e.first / 100))}e${two(e.first % 100)}` : `s${two(at2)}e${two(e.first)}${e.last > e.first ? `-e${two(e.last)}` : ""}`;
        const of = e?.date ? `Season ${e.date.slice(0, 4)}` : `Season ${two(e?.joined ? Math.floor(e.first / 100) : at2)}`;
        out.target = no && !running ? `${s}${y}/${of}/${s}${y} - ${no}${said ? ` - ${clean(said)}` : ""}${p ? ` - pt${p.n}` : ""}${end}` : null;
        if (!no || running) out.pattern = `${s}${y}/${of}/${s}${y} - s${two(at2)}e01${end}`;
      }
      Object.assign(out, { title, year, season: at2, first: e?.first ?? null, last: e?.last ?? null });
      if (!why.length) say(0, "fine", `Plex reads it as ${title}${year ? ` (${year})` : ""}, ${e.date ? e.date : `season ${at2}, episode ${e.first}${e.last > e.first ? ` to ${e.last}` : ""}`}.`);
      return out;
    }

    // A movie.
    const p = part(name), bare = p ? tidy(name.slice(0, p.at)) : name, own = titled(bare), folder = up && !roots.test(up) ? titled(up) : null;
    const blank = !own.title || (!own.year && (generic.test(tidy(bare)) || generic.test(own.title))), tagged = id(name) || (folder && id(up)) || "", known = /\{/.test(name + up) ? tagged : "";
    const extra = extraWords.test(name) && !own.year && folder && folder.title;
    if (extra) {
      out.kind = "extra";
      say(2, "loose-extra", "Next to the movie, Plex takes this as a second version of the movie itself. An ending or a folder tells it what this is.");
      const kinds = [[/deleted/i, "Deleted Scenes"], [/trailer|teaser/i, "Trailers"], [/interview/i, "Interviews"], [/making|behind/i, "Behind The Scenes"]], to = (kinds.find(([x]) => x.test(name)) || [0, "Featurettes"])[1];
      out.target = `${clean(folder.title)}${folder.year ? ` (${folder.year})` : ""}/${to}/${clean(tidy(name))}${end}`;
      return out;
    }
    const use = blank && folder ? folder : own, title = fill.title || (blank && !folder ? "" : use.title), near = folder && own.title && folder.title.toLowerCase() === own.title.toLowerCase();
    const year = fill.year || use.year || (near ? folder.year : null);
    if (!title) { say(2, "nameless", at.length ? "There’s no title in it. Plex guesses, and picks something that has nothing to do with it." : "There’s no title in it, so Plex guesses. If the folder around it has the title and the year, that’s enough for Plex: drop that folder here instead."); out.need = "title"; }
    else if (!known) {
      if ((own.address || own.led) && !(blank && folder)) say(2, "led", own.address ? "The website in front becomes part of the title, and Plex finds nothing." : "The word in front becomes part of the title, and Plex finds nothing.");
      const ends = /(?<!\d)(?:19|20)\d\d$/.exec(title);
      if (!year) {
        out.need = "year";
        if (ends && !/^\d+$/.test(title)) say(2, "number", `Plex takes ${ends[0]} as the year and looks for the wrong movie. The real year behind it settles that.`);
        else if (/^20\d\d$/.test(title)) say(2, "number", `Plex takes ${title} as the year and has no title left. The real year behind it settles that.`);
        else say(1, "yearless", "There’s no year, so Plex picks one of the movies with this name. If there’s a remake, it may be the wrong one.");
      }
    }
    if (p && !p.joins) say(2, "parts", "Plex takes the halves as two versions of the movie, so after the first half it’s over. It joins them if they end in “pt1” and “pt2”.");
    const cut = editionWords.exec(own.after || ""), marked = /\{edition-([^}]+)\}/i.exec(name);
    if (cut && !marked) say(0, "edition", "Plex finds the movie, but doesn’t say which cut it is. The {edition-…} at the end does that.");
    const both = /\) ?(?:and|&|\+) .*\(\d{4}\)/i.test(name);
    if (both) say(2, "both", "Two movies in one name. Plex wants a file for each movie.");
    if (title && !both) {
      const t = clean(title), y = year ? ` (${year})` : known ? "" : " (year)", ed = marked ? ` {edition-${marked[1]}}` : cut ? ` {edition-${words[cut[1].toLowerCase().replace(/[._]/g, " ")] || cut[1]}}` : "", k = tagged ? ` ${tagged}` : "";
      out.sharp = /(?<!\d)(\d{3,4}p)(?![\p{L}\d])/iu.exec(name)?.[1] || (/(?<![\p{L}\d])(?:4k|uhd)(?![\p{L}\d])/iu.test(name) ? "2160p" : "");
      out.base = `${t}${y}${k}${ed}`;
      out.target = `${t}${y}${k}/${out.base}${p ? ` - pt${p.n}` : ""}${end}`;
    }
    Object.assign(out, { title, year, part: p?.n ?? null, id: known });
    if (!why.length) say(0, "fine", known ? "The number in the name tells Plex which movie it is." : `Plex reads it as ${title} (${year})${p ? `, part ${p.n}` : ""}.`);
    return out;
  }

  /* All of them together: two files that would get one name are two versions, or a mix-up. */
  function lookAll(paths, fills = new Map()) {
    const all = paths.map((p) => look(p, fills.get(p))), by = new Map();
    for (const x of all) if (x.target) by.set(x.target.toLowerCase(), [...(by.get(x.target.toLowerCase()) || []), x]);
    for (const same of by.values()) {
      if (same.length < 2) continue;
      const sharps = new Set(same.map((x) => x.sharp).filter(Boolean));
      for (const [i, x] of same.entries()) {
        const mark = x.kind === "movie" && sharps.size === same.length ? x.sharp : same.length < 100 && x.kind === "movie" ? `version ${i + 1}` : "";
        if (mark) x.target = x.target.replace(/(\.[^./]{2,4})?$/, (e) => ` - ${mark}${e}`);
        else x.twice = true;
      }
    }
    return all;
  }

  if (typeof window !== "undefined") window.nameCheck = { look, lookAll };

  // ── the page ──
  const $ = (x) => document.getElementById(x), drop = $("drop"), result = $("result"), pick = $("pick"), typed = $("typed");
  if (!drop) return;
  const el = (name, set = {}, ...kids) => {
    const e = document.createElement(name);
    for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
    e.append(...kids.filter((x) => x !== null && x !== undefined));
    return e;
  };
  const kinds = ["m-fine", "m-catch", "m-trouble"], short = ["Fine", "Not sure", "Trouble"], verdicts = ["Plex reads this one", "Plex may get this one wrong", "Plex gets this one wrong"];
  const many = (n) => n.toLocaleString("en-US");
  let all = [], fills = new Map(), shown = new Map(), lines = new Map(), turn = 0, copyAll = null;
  function icon(name) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    s.setAttribute("class", "i"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", `/assets/icons.svg#${name}`);
    s.append(u);
    return s;
  }

  function copying(text, says, plain = "btn btn-ghost") {
    const b = el("button", { type: "button", class: plain, text: says, onclick: async () => {
      try { await navigator.clipboard.writeText(typeof text === "function" ? text() : text); b.textContent = "Copied"; } catch { b.textContent = "Your browser didn’t allow it"; }
      setTimeout(() => { b.textContent = says; }, 2000);
    } });
    return b;
  }
  const marked = (x) => { const at = x.indexOf("(year)"); return at < 0 ? [x] : [x.slice(0, at), el("mark", { text: "(year)" }), x.slice(at + 6)]; };
  /* The new name as folders, one under the other, with the part to fill in marked. */
  function tree(target) {
    const box = el("div", { class: "n-tree" }), parts = target.split("/");
    parts.forEach((x, i) => {
      const line = el("div", { class: "n-step", style: `--in: ${i}` }, icon(i < parts.length - 1 ? "folder" : "film"), el("span", {}, ...marked(x)));
      box.append(line);
    });
    return box;
  }
  // One answer counts for the whole show, and for every copy of a movie.
  const key = (x) => `${x.kind}|${(x.title || (x.kind === "show" && x.path.split("/").slice(0, -1).join("/")) || x.path).toLowerCase()}`;
  /* A year or a title the page can't know: typed in once, it counts for every episode of the show. */
  function asks(x) {
    const mine = key(x), what = x.need, input = el("input", { type: "text", inputmode: what === "year" ? "numeric" : "text", maxlength: what === "year" ? 4 : 120, placeholder: what === "year" ? "Year" : x.kind === "show" ? "The show’s name" : "The movie’s name", "aria-label": what === "year" ? `The year of ${x.title}` : "Its name" });
    if (what === "title") input.className = "n-wide";
    const known = fills.get(x.path)?.[what];
    if (known) input.value = known;
    input.addEventListener("input", () => {
      const v = input.value.trim(), good = what === "year" ? /^(?:18|19|20)\d\d$/.test(v) : v.length > 0;
      if (!good && v) return;
      for (const y of all) if (key(y) === mine || y === x) fills.set(y.path, { ...fills.get(y.path), [what]: v ? (what === "year" ? +v : v) : undefined });
      const fresh = lookAll(all.map((y) => y.path), fills);
      all.forEach((y, i) => { const spot = shown.get(y.path); if (key(y) === mine && spot) spot.querySelector(".n-new")?.replaceChildren(...news(fresh[i])); if (key(y) === mine) brief(lines.get(y.path), fresh[i]); });
      offer();
    });
    return el("label", { class: "n-ask" }, el("span", { text: what === "year" ? (x.kind === "show" ? "When did it start?" : "When did it come out?") : "What is it?" }), input);
  }
  const news = (x) => (x.target ? [el("p", { class: "fine", text: x.kind === "extra" ? "Put it there:" : "Call it this:" }), tree(x.target), ...(/\(year\)/.test(x.target) ? [] : [el("div", { class: "row" }, copying(x.target.split("/").at(-1), "Copy the name"))])]
    : x.pattern ? [el("p", { class: "fine", text: x.why.some((w) => w.key === "ending") ? "Then call it something like this:" : "It should look like this, with the right number:" }), tree(x.pattern)] : []);
  function advice(x) {
    const list = el("ul", { class: "m-found n-why" });
    for (const w of [...x.why].sort((a, b) => b.level - a.level)) list.append(el("li", { class: kinds[w.level] }, el("p", { text: w.text })));
    const better = x.level || x.why.some((w) => w.key === "edition"), out = [list];
    if (x.need) out.push(asks(x));
    if (better) out.push(el("div", { class: "n-new" }, ...news(x)));
    else if (x.target && !x.path.endsWith(x.target)) out.push(el("details", { class: "n-tidy" }, el("summary", { text: "The neat way to name it" }), tree(x.target)));
    return out;
  }
  const spot = (x) => { const now = lookAll(all.map((y) => y.path), fills)[all.indexOf(x)], e = el("div", { class: "n-spot" }, ...advice(x)); shown.set(x.path, e); e.querySelector(".n-new")?.replaceChildren(...news(now)); return e; };
  /* Old and new names, two columns. What works stays as it is. */
  const listed = () => lookAll(all.map((x) => x.path), fills).filter((x, i) => all[i].level && x.target && !x.twice && !/\(year\)/.test(x.target) && !x.path.endsWith(x.target)).map((x) => `${x.path}\t${x.target}`).join("\n");
  function offer() { if (copyAll) copyAll.hidden = !listed(); }

  function brief(line, x) { line?.replaceChildren(...(x.target && x.target.split("/").at(-1) !== x.file ? ["→ ", ...marked(x.target.split("/").at(-1))] : [])); return line; }

  function draw() {
    result.replaceChildren();
    result.hidden = false;
    shown = new Map();
    lines = new Map();
    copyAll = null;
    if (!all.length) return result.append(el("div", { class: "card" }, el("p", { class: "named", text: "No movie files in there. It looks at names like Movie.mkv, Movie.mp4 or Movie.avi." })));
    if (all.length === 1) {
      const x = all[0];
      return result.append(el("div", { class: "card" }, el("p", { class: "named", text: x.path }), el("p", { class: "m-verdict", text: x.kind === "extra" && !x.level ? "This one is an extra" : verdicts[x.level] }), spot(x)));

    }
    const count = [0, 1, 2].map((n) => all.filter((x) => x.level === n).length), card = el("div", { class: "card" }, el("p", { class: "named", text: `${many(all.length)} files` }),
      el("p", { class: "m-tally" }, ...[2, 1, 0].filter((n) => count[n]).map((n) => el("span", { class: kinds[n] }, el("b", { text: many(count[n]) }), ` ${["fine", "Plex may get wrong", "Plex gets wrong"][n]}`))));
    const list = el("div", { class: "m-files" }), sorted = [...all].sort((a, b) => b.level - a.level || a.path.localeCompare(b.path, undefined, { numeric: true }));
    for (const x of sorted.slice(0, 1000)) {
      const top = x.why.reduce((a, b) => (b.level > a.level ? b : a)), one = el("details", {}, el("summary", {}, el("span", { class: "m-name", text: x.file }), el("span", { class: `m-is ${kinds[x.level]}`, text: x.kind === "extra" && !x.level ? "Extra" : short[x.level] }), x.level ? el("small", { text: top.text }) : null, x.level ? brief(el("small", { class: "n-to" }), x) : null));
      lines.set(x.path, one.querySelector(".n-to"));
      one.addEventListener("toggle", () => { if (one.open && one.children.length === 1) one.append(spot(all.find((y) => y.path === x.path))); });
      list.append(one);
    }
    card.append(list);
    if (all.length > 1000) card.append(el("p", { class: "fine", text: "The list stops at 1,000. The numbers above count them all." }));
    copyAll = el("div", { class: "n-all" }, el("div", { class: "row" }, copying(listed, "Copy the old and new names")), el("p", { class: "fine", text: "Two columns, ready for a spreadsheet. Names that still need a year or a number stay out." }));
    card.append(copyAll);
    offer();
    result.append(card);
  }
  function take(paths, scroll = true) {
    all = lookAll([...new Set(paths)]);
    fills = new Map();
    draw();
    if (scroll) result.scrollIntoView({ block: "nearest" });
  }

  // ── taking names ── only names: no file is ever opened
  async function inside(entry) {
    if (entry.isFile) return [entry.fullPath.slice(1)];
    const reader = entry.createReader(), out = [];
    for (;;) {
      const some = await new Promise((ok) => reader.readEntries(ok, () => ok([])));
      if (!some.length) break;
      for (const e of some) if (!e.name.startsWith(".")) out.push(...await inside(e));
    }
    return out;
  }
  const films = (names) => names.filter((n) => video.test(n) && !n.split("/").at(-1).startsWith("."));
  pick.addEventListener("change", () => { take(films([...pick.files].map((f) => f.name))); pick.value = ""; });
  let wait;
  typed.addEventListener("input", () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      const lines = typed.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 20000);
      if (!lines.length) { result.hidden = true; result.replaceChildren(); return; }
      take(lines, false);
    }, 250);
  });
  $("example").addEventListener("click", () => {
    typed.value = ["Blade Runner 2049.mp4", "Dune.mp4", "Big.Buck.Bunny.2008.1080p.BluRay.x264-GRP.mkv", "Friends/Season 1/Episode 1.mp4", "Friends/Season 1/Friends - S01E16-17.mp4", "IMG_2041.mp4"].join("\n");
    take(typed.value.split("\n"));
  });
  for (const name of ["dragenter", "dragover"]) document.addEventListener(name, (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); drop.classList.add("over"); } });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
  document.addEventListener("drop", async (e) => {
    if (![...e.dataTransfer.types].includes("Files")) return;
    e.preventDefault();
    drop.classList.remove("over");
    const mine = ++turn, entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean), plain = [...e.dataTransfer.files].map((f) => f.name);
    result.hidden = false;
    result.replaceChildren(el("div", { class: "card" }, el("p", { class: "named", text: "Reading the names…" })));
    const names = entries.length ? (await Promise.all(entries.map(inside))).flat() : plain;
    if (mine === turn) take(films(names));
  });
})();
