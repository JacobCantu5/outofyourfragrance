// Finds a fragrance by name or brand, forgiving accents, typos and unfinished words.
const NUMBER = { 1: "one" }, FILLER = new Set(["by", "the", "de", "du", "for", "eau", "parfum", "perfume", "cologne", "fragrance"]);

/** Lower case, no accents; "J'adore" becomes "jadore" and "N°5" becomes "no 5". */
export const words = (text) => text.replace(/n[°º]\s*/gi, "no ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/['’‘`´]/g, "").split(/[^a-z0-9]+/).filter(Boolean);

/** Edits needed to turn a into b (a swap of two neighbours counts as one), or Infinity when more than max. */
export function edits(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return Infinity;
  let before = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1); }
    before = row; row = next;
  }
  return row[b.length] <= max ? row[b.length] : Infinity;
}

/** 0..1: how well one typed word fits one word of the name. */
function fit(q, w) {
  if (q === w) return 1;
  if (w.startsWith(q)) return 0.75 + 0.2 * (q.length / w.length);
  if (q.length > 2 && w.includes(q)) return 0.6;
  const allowed = q.length < 4 ? 0 : q.length < 8 ? 1 : 2; if (!allowed) return 0;
  const whole = edits(q, w, allowed); if (whole < Infinity) return 0.62 - whole * 0.08;
  // a typo inside a word that is still being typed
  for (const n of [q.length, q.length - 1, q.length + 1]) if (n > 3 && n < w.length && edits(q, w.slice(0, n), 1) < Infinity) return 0.45;
  return 0;
}

const initials = (list) => (list.length > 1 ? list.map((w) => (/^\d/.test(w) ? w : w[0])).join("") : null);
/** Prepares the collection once. votes(id) breaks ties: the better known comes first. */
export const buildIndex = (fragrances, votes = () => 0) => fragrances.map((f) => {
  const name = words(f.name), brand = words(f.brand), extra = (l) => [...l, ...l.map((w) => NUMBER[w]).filter(Boolean), l.length > 1 && l.join(""), initials(l)].filter(Boolean);
  return { id: f.id, length: name.length, name: extra(name), brand: extra(brand), votes: votes(f.id) };
});

/** Fragrance ids, best first. Every typed word has to fit somewhere, except small filler words. An empty search returns everything, best known first. */
export function search(index, text) {
  const q = words(text); if (!q.length) return text.trim() ? [] : [...index].sort((a, b) => b.votes - a.votes).map((x) => x.id);
  const joined = q.length > 1 ? q.join("") : null, out = [];
  for (const x of index) {
    const best = (w) => Math.max(...x.name.map((n) => fit(w, n) * 1.1), ...x.brand.map((b) => fit(w, b)));
    let sum = 0, ok = true;
    for (const w of q) { const s = best(w); if (s) sum += s; else if (!FILLER.has(w)) { ok = false; break; } }
    let score = ok ? sum / q.length : 0;
    if (joined) score = Math.max(score, best(joined) * 0.95); // "bleu de chanel" typed as "bleude chanel", "terre d hermes"
    if (score) out.push({ id: x.id, score: score - x.length * 0.005, votes: x.votes }); // "Spicebomb" before "Spicebomb Extreme"
  }
  return out.sort((a, b) => b.score - a.score || b.votes - a.votes).map((x) => x.id);
}
