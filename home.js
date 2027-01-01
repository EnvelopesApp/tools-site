/* The home page's little demos. Every one starts as written in the page, so
   nothing is missing without this. */
(() => {
  const $ = (id) => document.getElementById(id);
  const icon = (name) => `<svg class="i" aria-hidden="true"><use href="/assets/icons.svg#${name}"/></svg>`;

  // Mute the swearing: fourteen seconds of a movie, cleaned by CleanCut
  // four ways (both words muted, either one, neither), and a list like the app's.
  const tour = document.querySelector("[data-tour]");
  if (tour) {
    const film = tour.parentElement.querySelector("video");
    tour.hidden = false;
    film.controls = false;
    tour.addEventListener("click", () => { film.play().catch(() => {}); });
    film.addEventListener("play", () => { tour.hidden = true; film.controls = true; });
  }

  const demo = $("demo");
  if (demo) {
    const video = $("demo-video");
    const start = $("demo-start");
    const said = $("demo-said");
    // From the subtitles CleanCut made: when, and each version's words.
    const lines = [
      { from: 0.1, to: 1.8, off: "It’s a new species!" },
      { from: 1.86, to: 4.5, word: 1, on: "What the bloody h*** are those things?", off: "What the bloody hell are those things?" },
      { from: 4.9, to: 6.1, off: "I don’t want to hurt you." },
      { from: 6.13, to: 8.3, off: "Just… just keep your distance." },
      { from: 9.3, to: 12.7, word: 2, on: "All right then, eat salt, you little green b*******!", off: "All right then, eat salt, you little green bastards!" }
    ];
    const muted = { 1: true, 2: true };
    const files = { "true,true": "muted-both", "true,false": "muted-first", "false,true": "muted-second", "false,false": "original" };
    let until = 0; // hearing one moment: where it ends, and what to go back to
    const file = () => `/assets/demo/${files[[muted[1], muted[2]]]}.mp4`;
    const caption = () => {
      const now = video.currentTime;
      const line = lines.find((l) => now >= l.from && now < l.to) || (video.currentTime < 0.1 ? lines[0] : null);
      said.textContent = !line ? "" : !until && line.word && muted[line.word] ? line.on : line.off;
    };
    const load = (src, at, play) => {
      if (video.getAttribute("src") !== src) video.src = src;
      const go = () => {
        if (at !== null) video.currentTime = at;
        if (play) video.play().catch(() => {});
        caption();
      };
      if (video.readyState > 0) go();
      else {
        video.addEventListener("loadedmetadata", go, { once: true });
        if (play || at) video.load();
      }
    };
    const show = () => {
      [1, 2].forEach((n) => {
        const sw = demo.querySelector(`[data-mute="${n}"]`);
        sw.setAttribute("aria-checked", String(muted[n]));
        sw.closest("li").classList.toggle("off", !muted[n]);
        $(`state-${n}`).textContent = muted[n] ? "Muted" : "Not muted";
      });
      $("demo-seg").querySelectorAll("button").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.v === "after" ? muted[1] && muted[2] : !muted[1] && !muted[2]));
      });
      $("demo-note").textContent =
        muted[1] && muted[2] ? "Really cleaned by CleanCut, with “hell” added to its word list. Switch a word off to hear it come back."
        : muted[1] || muted[2] ? "One word is back, and the other stays quiet. In CleanCut you press Update this video for that."
        : "This is the original sound. CleanCut always keeps it.";
    };
    // What changed is heard at once, from [at] on; before the first press of
    // Play, nothing makes a sound by itself.
    const change = (at) => {
      until = 0;
      show();
      load(file(), start.hidden ? at : null, start.hidden);
    };
    const before = (n) => Math.max(0, lines.find((l) => l.word === n).from - 0.4);
    start.hidden = false;
    video.controls = false;
    start.addEventListener("click", () => { video.play().catch(() => {}); });
    video.addEventListener("play", () => { start.hidden = true; video.controls = true; });
    video.addEventListener("timeupdate", () => {
      if (until && video.currentTime >= until) {
        video.pause();
        until = 0;
        load(file(), video.currentTime, false);
      }
      caption();
    });
    video.addEventListener("ended", caption);
    demo.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.v) {
        muted[1] = muted[2] = b.dataset.v === "after";
        change(0);
      } else if (b.dataset.mute) {
        const n = Number(b.dataset.mute);
        muted[n] = !muted[n];
        change(before(n));
      } else if (b.dataset.hear) {
        const n = Number(b.dataset.hear);
        until = lines.find((l) => l.word === n).to + 0.2;
        load("/assets/demo/original.mp4", before(n), true);
      }
    });
    show();
  }

  // Your original sound: one more word on the list, and the counts follow.
  const add = $("add-word");
  if (add) {
    let on = false;
    add.addEventListener("click", () => {
      on = !on;
      $("new-word").hidden = !on;
      add.textContent = on ? "Take “crud” off" : "Add “crud”";
      document.querySelectorAll("#recut .count").forEach((c) => {
        const { was, now } = c.dataset;
        c.querySelector("b").textContent = on ? now : was;
        c.classList.toggle("up", on && was !== now);
      });
      $("recut-says").textContent = on
        ? "Two videos muted again from the sound it kept. The third never says it."
        : "Back how they were, from the original sound.";
    });
  }

  // Plays anywhere: slide between washed out and fixed.
  const still = $("still");
  const cut = still && still.querySelector("input");
  if (cut) {
    const move = () => still.style.setProperty("--cut", `${cut.value}%`);
    cut.addEventListener("input", move);
    move();
  }

  // Subtitles: cleaned to match only while muting is on.
  const seg = $("seg");
  if (seg) {
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $("caption").textContent = `Who left the ${b.dataset.v === "on" ? "d***" : "damn"} gate open again?`;
    });
  }

  // Backup copy: say what the choices add up to.
  const backup = $("backup-card");
  if (backup) {
    const picked = (name) => backup.querySelector(`input[name="${name}"]:checked`).value;
    const top = { new: "Up to date, 20 minutes ago", night: "Up to date, 3:12 AM", week: "Up to date, Sunday 3:12 AM" };
    const often = { new: "soon after each new video", night: "every night", week: "every week" };
    const say = () => {
      $("standing-top").textContent = top[picked("when")];
      $("standing-says").textContent = `${picked("what") === "all" ? "Everything on the drive" : "Your folders"}, copied ${often[picked("when")]}. Every copy was read back and matches.`;
    };
    backup.addEventListener("change", say);
    say();
  }

  // Try a mix.
  const boxes = $("boxes");
  if (boxes) {
    const presets = {
      mute: { mute: true, mp4: false, subs: false, keep: false },
      mp4: { mute: false, mp4: true, subs: false, keep: false },
      all: { mute: true, mp4: true, subs: true, keep: true }
    };
    const inputs = [...boxes.querySelectorAll("input")];
    const buttons = [...$("presets").querySelectorAll("button")];
    const render = () => {
      const s = Object.fromEntries(inputs.map((i) => [i.name, i.checked]));
      buttons.forEach((b) => {
        const p = presets[b.dataset.p];
        b.setAttribute("aria-pressed", String(Object.keys(p).every((k) => p[k] === s[k])));
      });
      const yes = [];
      const no = [];
      if (s.mute || s.mp4 || s.subs) {
        if (s.mute) yes.push("The swearing goes quiet, and the original sound is kept.");
        else no.push("No muting. You hear every word.");
        if (s.mp4) yes.push("They play on the TV, the console, your phone and Plex.");
        else no.push("The ones that won’t play on the TV still won’t.");
        if (s.subs) yes.push(`English subtitles${s.mute ? ", cleaned to match." : "."}`);
        else no.push("No subtitles added.");
        if (s.keep) yes.push("Each new video gets the same, by itself.");
        else no.push("One time through. New videos wait for you.");
      } else {
        no.push("Nothing. CleanCut leaves the folder alone.");
      }
      $("result").innerHTML =
        yes.map((t) => `<li>${icon("check")}<span>${t}</span></li>`).join("") +
        no.map((t) => `<li class="alone">${icon("dash")}<span>${t}</span></li>`).join("");
    };
    boxes.addEventListener("change", render);
    $("presets").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      inputs.forEach((i) => { i.checked = presets[b.dataset.p][i.name]; });
      render();
    });
    render(); // a browser may bring back ticks from before a reload
  }
})();
