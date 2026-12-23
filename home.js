/* The home page's little demos. Every one starts as written in the page, so
   nothing is missing without this. */
(() => {
  const $ = (id) => document.getElementById(id);
  const icon = (name) => `<svg class="i" aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`;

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
