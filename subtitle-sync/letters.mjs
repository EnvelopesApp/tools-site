/* Which alphabet is an old subtitle file written in? New ones are UTF-8 and say so by themselves. Old ones don't say anything:
   the same byte is an é in Paris, a й in Moscow and an ι in Athens. So each is tried, and the one that gives the most everyday words wins. */
const WORDS = {
  "windows-1252": "é è à não você está más qué día für ich über möchte und können schön ça très être déjà même où là après était c'était aquí también así él sí estás cómo então já só på också där så för när også får må være että mitä tämä hän perché più così può già één het nog ég þú það er jeg",
  "windows-1250": "się że już być żeby też więc proszę jestem dobrze coś że když už protože něco není být máš děkuju keď môžem čo už že és már még így én ő őt miért hogy vagyok što još više želim možeš nešto ću ćeš če še să că şi în mă îmi ţi",
  "windows-1254": "değil için çok şey ben mı şimdi bir ve ne bu mi mısın olduğunu iyi nasıl hayır hadi",
  "windows-1251": "и в не на я что он это как ты мы но да так все вы меня тебя ні що це як ти ви та не съм се да какво това си за",
  "windows-1253": "και το να δεν είναι με σου μου τι θα για από που ναι όχι εγώ του την τον είσαι",
  "windows-1255": "לא את של זה אני מה הוא היא על אתה כן יש לי לך כל אבל",
  "windows-1256": "من في لا هذا على ما أن أنا إلى هل لقد كان نعم أنت از به که اين را است من تو",
};
const SETS = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, new Set(v.split(" ").filter((w) => /[^\x00-\x7f]/.test(w)))]));
export const ALPHABETS = { "windows-1252": "Western (é, ñ, ü)", "windows-1250": "Central European (ł, č, ő)", "windows-1254": "Turkish (ğ, ş, ı)", "windows-1251": "Cyrillic (Привет)", "windows-1253": "Greek (Γεια)", "windows-1255": "Hebrew (שלום)", "windows-1256": "Arabic, Persian (سلام)", "windows-874": "Thai (สวัสดี)", "shift_jis": "Japanese (Shift JIS)", "euc-jp": "Japanese (EUC)", "gb18030": "Chinese, simplified (GB)", "big5": "Chinese, traditional (Big5)", "euc-kr": "Korean (안녕)" };
const share = (text, sign) => { const all = (text.match(/[^\x00-\x7f]/g) || []).length; return all ? (text.match(sign) || []).length / all : 0; };
function guess(bytes) {
  const part = bytes.subarray(0, 400000), read = (name) => { try { return new TextDecoder(name, { fatal: true }).decode(part, { stream: true }); } catch { return ""; } };
  // Two bytes to a letter: few files fit one of these by chance, and then it isn't these letters that come out.
  const kr = read("euc-kr"), jp = read("shift_jis"), eu = read("euc-jp"), gb = read("gb18030"), b5 = read("big5"), two = [
    ["shift_jis", share(jp, /[\u3040-\u30ff]/g) * 1.6], ["euc-jp", share(eu, /[\u3040-\u30ff]/g) * 1.6], ["euc-kr", share(kr, /[이가는을에다은도고니지그나아어]/g) * 3],
    ["gb18030", share(gb, /[的是不了我你在他们这有就么会没来说]/g) * 4], ["big5", share(b5, /[的是不了我你在他們這有就麼會沒來說]/g) * 4]].sort((a, b) => b[1] - a[1])[0];
  if (two[1] > 0.5) return two[0];
  let best = ["windows-1252", 0];
  for (const name of Object.keys(WORDS)) {
    const words = read(name).toLowerCase().match(/[\p{L}\p{M}'’]+/gu) || [], odd = words.filter((w) => /[^\x00-\x7f]/.test(w)); if (!odd.length) continue;
    const score = odd.filter((w) => SETS[name].has(w)).length / odd.length; if (score > best[1] * 1.02) best = [name, score];
  }
  // (Thai has no spaces between its words: long runs of its letters, with the small signs above and below.)
  const thai = read("windows-874"), runs = thai.match(/[^\x00-\x7f]+/g) || []; if (best[1] < 0.3 && runs.length && runs.join("").length / runs.length > 5 && share(thai, /[\u0e01-\u0e4e]/g) > 0.95 && share(thai, /[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g) > 0.12) return "windows-874";
  return best[0];
}
/* → { text, name }: name is null when the file says itself what it is (UTF-8, UTF-16). */
export function decode(bytes, name = null) {
  if (!name) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes), name: null };
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return { text: new TextDecoder("utf-16be").decode(bytes), name: null };
    try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), name: null }; } catch { name = guess(bytes); }
  }
  return { text: new TextDecoder(name).decode(bytes), name };
}
