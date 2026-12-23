/* The one place for the facts every page shows. Change a value here and every
   page follows. The same values are written into the pages as a fallback for
   visitors without JavaScript: after a change, run

     python3 scripts/check_site.py

   and it lists each page whose written-in value no longer matches. */
window.CLEANCUT = {
  price: "$19.99",
  version: "2.0.0",
  minMac: "macOS 14",
  size: "1.7 GB",

  download: "https://github.com/EnvelopesApp/cleancut-updates/releases/latest/download/CleanCut.dmg",
  checkout: "https://buy.polar.sh/polar_cl_ecQVRK65Frv7xlwUFgsDpXMhYEspQDliIrXDZ1W9nYR",

  /* For people who bought before the Apple silicon release. These name their
     release on purpose: "latest" moves on to a release without them. */
  olderIntel: "https://github.com/EnvelopesApp/cleancut-updates/releases/download/v1.0.43/CleanCut-Intel.dmg",
  olderWindows: "https://github.com/EnvelopesApp/cleancut-updates/releases/download/windows-v1.0.44/CleanCut-Windows-Setup-1.0.44.exe",

  email: "Envelopes.app.com@gmail.com",
  site: "https://builtuseful.com/",

  /* The visit counter: which page, from which site, phone or computer.
     No cookie and no ID. It only counts on these addresses, so previews and
     local copies never do. */
  counter: "https://toolshelf-analytics.envelopes-app-com.workers.dev/track",
  countOn: ["builtuseful.com", "www.builtuseful.com"]
};
