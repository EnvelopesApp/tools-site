/* The TV edit machine: swaps the swear words in a sentence for clean ones, and makes up new ones. Nothing is sent anywhere.
   The words to look for are in DATA, packed only so that they don't stand here in the open. */
(() => {
  "use strict";
  const DATA = "eyJraW5kcyI6IFt7ImlkIjogImdvZCIsICJuYW1lIjogIkdvZOKAmXMgbmFtZSIsICJwbGFpbiI6IDEsICJyZSI6ICJcXGJnb2RbLSBdP2RhbVthLXpdKnxcXGIoPzpiZSk/amVzdXMoPzpbICxdKyg/OmhcXC4/ICk/Y2hyaXN0KT9cXGJ8XFxiY2hyaXNzYWtlcz9cXGJ8XFxiY2hyaXN0KD8hbWFzfGlhbnxlbnxpbnxvcGgpXFxifFxcYig/Om9oWyAsXSspP215IGdvZFxcYnxcXGJmb3IgKD86Z29kfGNocmlzdHxwZXRlKVsn4oCZXT9zIHNha2VcXGJ8XFxic3dlYXIgdG8gZ29kXFxifFxcYmdvZFstIF0/KD86YXdmdWx8Zm9yc2FrZW4pXFxifFxcYig/Omdvb2R8ZGVhcikgKD86Z29kfGxvcmQpXFxiIn0sIHsiaWQiOiAiZiIsICJuYW1lIjogIlRoZSBGLXdvcmQiLCAicmUiOiAiW2Etel17MCwxMn0tP2YoPzp1fFxcKnxAKWM/a1thLXpdezAsMjB9KD86WyfigJldKD8hc1xcYilbYS16XXswLDJ9KT98W2Etel17MCwxMn1mW3UqQCMtXVtjKkAjLV1rW2Etel17MCwyMH18XFxiZlsqX117Mix9W2Etel0qfFxcYmYtezIsfVthLXpdKnxcXGJmdVsqLV17Mn1bYS16XSoifSwgeyJpZCI6ICJzIiwgIm5hbWUiOiAiVGhlIFMtd29yZCIsICJyZSI6ICJcXGJbYS16XXswLDEyfXNoKD86aXxcXCp8ISl0KD8hb1xcYilbYS16XXswLDIwfXxcXGJzWypdezIsfVthLXpdKnxcXGJzaFsqXXsyfVthLXpdKiJ9LCB7ImlkIjogImIiLCAibmFtZSI6ICJCLXdvcmRzIiwgInJlIjogIlxcYmJpdGNoW2Etel0qfFxcYmJbKl17Mix9W2Etel0qfFxcYmJhc3RhcmRzP1xcYnxcXGJzb24gb2YgYSBiXFxiIn0sIHsiaWQiOiAiYSIsICJuYW1lIjogIkEtd29yZHMiLCAicmUiOiAiXFxiKD86W2Etel0rLSk/KD86ZHVtYnxiYWR8amFja3xzbWFydHxoYXJkfGxhcmR8ZmF0fGhhbGZ8a2lja3xjYW5keXxwdW5rfGxhbWV8d2lzZXxjcmF6eXxzb3JyeSk/LT9hc3MoPzplc3xlZHxob2xlfGhvbGVzfGhhdHxoYXRzfHdpcGV8d2lwZXMpP1xcYnxcXGJhcnNlKD86c3xob2xlfGhvbGVzKT9cXGJ8XFxiYVsqXXsyLH1bYS16XSoifSwgeyJpZCI6ICJ4IiwgIm5hbWUiOiAiQ3J1ZGUgd29yZHMgZm9yIGJvZGllcyBhbmQgcGVvcGxlIiwgInJlIjogIlxcYig/OmNvY2soPzpzfHN1Y2tlcnxzdWNrZXJzfHN1Y2tpbmcpP3xkaWNrKD86c3xoZWFkfGhlYWRzKT98cHJpY2tzP3xwdXNzKD86eXxpZXMpfGN1bnRzP3x0d2F0cz98d2Fuayg/OmVyfGVyc3xpbmcpP3x0aXRzP3x0aXR0aWVzfHNsdXRzP3x3aG9yZXM/fGRvdWNoZSg/OmJhZ3xiYWdzfHMpP3xib2xsb2NrcylcXGIifSwgeyJpZCI6ICJkIiwgIm5hbWUiOiAiRGFtbiIsICJyZSI6ICJcXGJkYW1uW2Etel0qfFxcYmRhbW1pdFxcYnxcXGJkWypdezIsfVthLXpdKiJ9LCB7ImlkIjogIm0iLCAibmFtZSI6ICJNaWxkZXIgb25lcyIsICJyZSI6ICJcXGJoZWxsXFxifFxcYmNyYXAoPzpzfHB5fHBlZCk/XFxifFxcYnBpc3MoPzplZHxlc3xpbmd8ZXIpP1xcYnxcXGJibG9vZHlcXGIoPz0gKD86aGVsbHxpZGlvdHxmb29sfHdlbGx8YXdmdWwpKXxcXGJzY3JldyAoPzp5b3V8aGltfGhlcnx0aGVtfHRoaXN8aXQpXFxiIn1dfQ==";
  const { kinds } = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0))));
  for (const k of kinds) k.find = new RegExp(k.re, "gi");
  const $ = (id) => document.getElementById(id);

  // ── the stand-ins: [thing said on its own, -ing, -ed, a person, persons] for the F-word, lists for the rest ──
  const WAYS = {
    tv: {
      f: [["flip", "flipping", "flipped", "flipper"], ["fax", "faxing", "faxed", "faxer"], ["ferret", "ferreting", "ferreted", "ferret"], ["forklift", "forklifting", "forklifted", "forklift"], ["fiddle", "fiddling", "fiddled", "fiddler"]],
      mf: [["monkey-fighter", "monkey-fighting"], ["melon farmer", "melon-farming"], ["muffin faker", "muffin-faking"], ["marmot fancier", "marmot-fancying"]],
      s: ["ship", "shrimp", "shovels", "shins", "shelves"], sy: ["shrimpy", "shabby", "shoddy"], sh: ["sheephead", "shipmate"], bs: ["bull’s socks", "bullfrogs", "bulletins"],
      b: ["biscuit", "beach", "badger"], bs2: ["biscuits", "badgers"], by: ["beachy"], sob: ["son of a biscuit", "son of a beach", "son of a badger"], bast: ["barstool", "basket", "buzzard"],
      a: ["aspirin", "elbow", "aunt"], ah: ["aardvark", "casserole", "accountant"], ba: ["bold accountant", "big aardvark"], da: ["dumpling", "doughnut"], sa: ["smart aunt"],
      x: ["pickle", "turnip", "parsnip", "noodle"], d: ["darling", "dandy", "dairy"], dt: ["dandelions", "dumplings"], gd: ["golden", "gosh-dandy"],
      g: ["oh my gourd", "oh my goose"], j: ["geez Louise", "cheese and crackers"], sake: ["for Pete’s steak", "for cake’s sake"],
      h: ["hallway", "helicopter", "hay"], cr: ["crab", "crepe"], cry: ["crabby"], p: ["pickle"], pd: ["pickled", "pinched"], pg: ["pickling"], po: ["paddle off"], bl: ["blooming"], su: ["skip"],
    },
    kids: {
      f: [["fudge", "fudging", "fudged", "fudger"], ["flip", "flipping", "flipped", "flipper"]], mf: [["muffin maker", "muffin-making"]],
      s: ["sugar", "shoot", "shucks"], sy: ["yucky", "crummy"], sh: ["silly goose"], bs: ["baloney", "horsefeathers"],
      b: ["meanie", "grump"], bs2: ["meanies", "grumps"], by: ["grumpy"], sob: ["son of a biscuit", "son of a gum tree"], bast: ["rascal", "stinker"],
      a: ["bottom", "backside", "caboose"], ah: ["meanie", "stinker", "jerk"], ba: ["superstar"], da: ["silly goose", "goofball"], sa: ["smarty-pants"],
      x: ["noodle", "meanie"], d: ["darn", "dang"], dt: ["darn it", "dang it", "drat"], gd: ["gosh-darn"],
      g: ["oh my goodness", "oh my stars"], j: ["good grief", "yikes"], sake: ["for goodness’ sake", "for Pete’s sake"],
      h: ["heck"], cr: ["crud", "yuck"], cry: ["cruddy"], p: ["tinkle"], pd: ["ticked", "teed"], pg: ["tinkling"], po: ["buzz off"], bl: ["blooming"], su: ["boo to"],
    },
    old: {
      f: [["fiddle-faddle", "flaming", "flummoxed", "flimflammer"], ["fiddlesticks", "fiddling", "foozled", "fusspot"]], mf: [["flimflammer", "flea-bitten"], ["mudsill", "mud-slinging"]],
      s: ["horsefeathers", "fiddlesticks", "sawdust"], sy: ["shabby", "dad-blamed"], sh: ["lunkhead", "sapskull"], bs: ["balderdash", "hogwash", "poppycock", "flapdoodle"],
      b: ["sourpuss", "crosspatch"], bs2: ["sourpusses", "crosspatches"], by: ["cantankerous"], sob: ["son of a gun", "son of a sea cook"], bast: ["scallywag", "scoundrel", "rapscallion"],
      a: ["hindquarters", "britches"], ah: ["nincompoop", "blatherskite", "scoundrel"], ba: ["rough customer"], da: ["dunderhead", "blockhead"], sa: ["wisenheimer"],
      x: ["blackguard", "cad", "bounder"], d: ["dadgum", "blasted", "dad-blasted"], dt: ["dagnabbit", "consarn it", "tarnation"], gd: ["goldarn", "dad-gummed"],
      g: ["great Scott", "heavens to Betsy"], j: ["jumpin’ Jehoshaphat", "great Caesar’s ghost"], sake: ["for pity’s sake", "for the love of Pete"],
      h: ["tarnation", "blazes"], cr: ["bunkum", "codswallop"], cry: ["shoddy"], p: ["vex"], pd: ["riled", "vexed"], pg: ["vexing"], po: ["skedaddle"], bl: ["blasted"], su: ["a pox on"],
    },
    space: {
      f: [["frak", "frakking", "frakked", "frakker"], ["frell", "frelling", "frelled", "frell-head"], ["fork", "forking", "forked", "forker"]], mf: [["mother-frakker", "mother-frakking"], ["mother-forker", "mother-forking"]],
      s: ["dren", "smeg", "shirt"], sy: ["smeggy"], sh: ["smeg-head"], bs: ["bullshirt"],
      b: ["bench"], bs2: ["benches"], by: ["benchy"], sob: ["son of a bench", "son of a nerf herder"], bast: ["smeg-head", "nerf herder"],
      a: ["ash"], ah: ["ash-hole", "smeg-head", "nerf herder"], ba: ["bad-ash"], da: ["dumb-ash", "gimboid"], sa: ["smart-ash"],
      x: ["gimboid", "smeg-head"], d: ["gorram", "smegging"], dt: ["Belgium", "shazbot"], gd: ["gorram"],
      g: ["great Scott", "oh my stars and moons"], j: ["sweet galaxies", "by Grabthar’s hammer"], sake: ["for frak’s sake", "for smeg’s sake"],
      h: ["hezmana", "frell"], cr: ["dren", "felgercarb"], cry: ["smeggy"], p: ["smeg"], pd: ["smegged"], pg: ["smegging"], po: ["smeg off"], bl: ["smegging"], su: ["frak"],
    },
  };
  let way = "tv", turn = 0;
  const any = (list, n) => list[(n * 7 + turn) % list.length];
  /* The clean word for [w], found as one of [kind]'s; [n] is how many came before it, so that two in a line differ. */
  function clean(w, kind, n) {
    const W = WAYS[way], low = w.toLowerCase().replace(/[’]/g, "'"), ing = /(?:ing?'?|in['’])$/.test(low);
    if (kind === "f") {
      if (/^m|mother|mutha/.test(low)) { const m = any(W.mf, n); return ing ? m[1] : m[0] + (/s$/.test(low) ? "s" : ""); }
      const f = any(W.f, n);
      const inside = /^([a-z]*?)-?f[u*@#-][c*@#-]?k(?:ing|in)([a-z]{3,})$/.exec(low);
      if (inside) return (inside[1] ? inside[1] + "-" : "") + f[1] + "-" + inside[2];
      const word = ing ? f[1] : /ed$/.test(low) ? f[2] : /ers$|heads?$|wits?$/.test(low) ? f[3] + "s" : /er$/.test(low) ? f[3] : /ity|y$/.test(low) ? f[1] : f[0] + (/s$/.test(low) ? "s" : "");
      return word;
    }
    if (kind === "s") return any(/^bull/.test(low) ? W.bs : /^horse/.test(low) ? ["horsefeathers"] : /head/.test(low) ? W.sh : /tt?y$/.test(low) ? W.sy : W.s, n);
    if (kind === "b") return any(/^bast/.test(low) ? W.bast : /y$/.test(low) ? W.by : /es$/.test(low) ? W.bs2 : W.b, n) + (/^bastards$/.test(low) ? "s" : "");
    if (kind === "a") { const s = /holes$|ses$|hats$/.test(low) ? "s" : "", list = /hole|hat|wipe/.test(low) ? W.ah : /^bad|^kick|^hard/.test(low) ? W.ba : /^dumb|^jack|^lame|^stupid|^crazy/.test(low) ? W.da : /^smart|^wise/.test(low) ? W.sa : W.a; return any(list, n) + s; }
    if (kind === "x") return any(W.x, n) + (/s$/.test(low) ? "s" : "");
    if (kind === "d") return any(/it$/.test(low) ? W.dt : W.d, n);
    if (kind === "god") return /^god[- ]?dam/.test(low) ? (/it$/.test(low) ? any(W.dt, n) : any(W.gd, n)) : /sake/.test(low) ? any(W.sake, n) : /god|lord/.test(low) ? (/^oh/.test(low) || !/^o/.test(any(W.g, n)) ? any(W.g, n) : any(W.g, n).replace(/^oh /, "")) : any(W.j, n);
    if (/^hell$/.test(low)) return any(W.h, n);
    if (/^crap/.test(low)) return any(/y$/.test(low) ? W.cry : W.cr, n);
    if (/^piss/.test(low)) return any(/ed$/.test(low) ? W.pd : /ing$/.test(low) ? W.pg : W.p, n);
    if (/^bloody/.test(low)) return any(W.bl, n);
    if (/^screw/.test(low)) return any(W.su, n) + low.slice(5);
    return any(W.x, n);
  }
  const cased = (was, now) => (was.length > 1 && was === was.toUpperCase() && /[A-Z]{2}/.test(was) ? now.toUpperCase() : /^[A-Z]/.test(was) ? now[0].toUpperCase() + now.slice(1) : now);
  /* The sentence as pieces: plain text, and { was, now } where something was swapped. */
  function edit(text) {
    const hits = [];
    const add = (from, to, kind) => { if (to > from && !hits.some((h) => from < h.to && to > h.from)) hits.push({ from, to, kind }); };
    for (const m of text.matchAll(/\bsons? of (?:a )?b(?:i|\*)tch(?:es)?\b/gi)) add(m.index, m.index + m[0].length, "sob");
    for (const m of text.matchAll(/\bpiss off\b/gi)) add(m.index, m.index + m[0].length, "po");
    for (const k of kinds) for (const m of text.matchAll(k.find)) add(m.index, m.index + m[0].length, k.id);
    hits.sort((a, b) => a.from - b.from);
    const out = []; let at = 0;
    hits.forEach((h, n) => {
      const was = text.slice(h.from, h.to);
      if (h.from > at) out.push(text.slice(at, h.from));
      const now = way === "signs" ? signs(was, n) : h.kind === "sob" ? any(WAYS[way].sob, n) : h.kind === "po" ? any(WAYS[way].po, n) : clean(was, h.kind, n);
      // “a aardvark” would be a slip: the little word before it follows.
      const before = out.length - 1;
      if (way !== "signs" && typeof out[before] === "string") out[before] = out[before].replace(/\b(a|an)(\s+)$/i, (_, a, gap) => (/^[aeiou]/i.test(now) ? (a[0] === "A" ? "An" : "an") : a[0]) + gap);
      out.push({ was, now: way === "signs" ? now : cased(was, now) }); at = h.to;
    });
    if (at < text.length) out.push(text.slice(at));
    return out;
  }
  const SIGNS = "@#$%&!*";
  const signs = (was, n) => was.replace(/[a-z0-9@$*'’-]/gi, (_, i) => SIGNS[(i * 5 + n * 3 + turn * 2 + was.length) % SIGNS.length]);

  // ── the card ──
  const say = $("say"), out = $("out"), line = $("line"), note = $("note");
  const plain = (bits) => bits.map((b) => (typeof b === "string" ? b : b.now)).join("");
  let last = "";
  function show() {
    const text = say.value.trim() || say.dataset.first, bits = edit(text), swapped = bits.filter((b) => typeof b !== "string").length;
    line.replaceChildren(...bits.map((b) => (typeof b === "string" ? b : Object.assign(document.createElement("mark"), { textContent: b.now }))));
    last = plain(bits);
    out.hidden = false;
    note.textContent = swapped ? "" : "Nothing to fix. This can go on TV as it is.";
  }
  say.addEventListener("input", () => { turn = 0; show(); });
  $("again").addEventListener("click", () => { turn++; show(); });
  for (const b of document.querySelectorAll("[data-way]")) b.addEventListener("click", () => {
    way = b.dataset.way; turn = 0;
    for (const o of document.querySelectorAll("[data-way]")) o.setAttribute("aria-pressed", String(o === b));
    show();
  });
  async function copy(text, button) {
    const was = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; } catch { button.textContent = "Couldn’t copy"; }
    setTimeout(() => { button.textContent = was; }, 1400);
  }
  $("copy").addEventListener("click", (e) => copy(last, e.currentTarget));
  // On a phone, a good one can go straight to a friend.
  for (const [id, text] of [["send", () => last], ["send-new", () => $("made").textContent]]) {
    $(id).hidden = !navigator.share;
    $(id).addEventListener("click", () => { navigator.share({ text: text(), url: "https://builtuseful.com/clean-swear-words/" }).catch(() => {}); });
  }
  // The browser's own voice reads it, if there is one. Signs are no fun to hear.
  const speak = (text) => { speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: "en-US", rate: 0.95 })); };
  const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  for (const id of ["hear", "hear-new"]) { $(id).hidden = !canSpeak; }
  $("hear").addEventListener("click", () => speak(way === "signs" ? say.value.trim() || last : last));

  // ── a new one ──
  const FIRST = ["soggy", "galloping", "wobbly", "two-faced", "half-baked", "moth-eaten", "lukewarm", "overcooked", "flat-footed", "secondhand", "unsalted", "crumbly", "gluten-free", "left-handed", "knock-kneed", "runny", "pre-owned", "lopsided", "double-parked", "buttered"];
  const THING = ["waffle", "turnip", "goose", "bagpipe", "walnut", "doorknob", "noodle", "pancake", "badger", "cabbage", "trombone", "barnacle", "casserole", "mitten", "gherkin", "spatula", "flamingo", "teapot", "meatball", "parking meter"];
  const DOER = ["whisperer", "licker", "wrangler", "juggler", "sniffer", "collector", "inspector", "polisher", "botherer", "enthusiast"];
  const CRY = ["Great", "Holy", "Sweet", "Son of a", "What in the name of", "Oh, for the love of"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function fresh() {
    const a = pick(FIRST), t = pick(THING), cry = pick(CRY);
    const many = { goose: "geese" }[t] || t + "s";
    return Math.random() < 0.5 ? `You ${a} ${t}${Math.random() < 0.6 ? " " + pick(DOER) : ""}!` : cry === "Son of a" ? `Son of a ${a} ${t}!` : `${cry} ${a} ${many}!`;
  }
  const made = $("made");
  $("new").addEventListener("click", () => { let t; do t = fresh(); while (t === made.textContent); made.textContent = t; });
  $("copy-new").addEventListener("click", (e) => copy(made.textContent, e.currentTarget));
  $("hear-new").addEventListener("click", () => speak(made.textContent));

  // ── the lists: a tap copies ──
  for (const b of document.querySelectorAll(".c-words button")) b.addEventListener("click", () => copy(b.textContent, b));

  window.tvEdit = { edit: (t, w = "tv", n = 0) => { const keep = [way, turn]; way = w; turn = n; const r = plain(edit(t)); [way, turn] = keep; return r; }, fresh };
  show();
})();
