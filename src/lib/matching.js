import { REALMS, SCORE } from "../config.js";
import { RELATED } from "./accords.js";

const LAYERS = ["top", "heart", "base"], NONE = [];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Steady 0..1 number from a name, for ties that nothing else can break. */
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; return (h >>> 0) / 4294967295; };

/** Is this note part of the fragrance's main character? Uses its voted accords, or its other notes when it has none. */
function inAccord(fragrance, note, accords) {
  const r = RELATED[note]; if (!r) return false;
  return accords?.length ? accords.some((a) => r.accords.includes(a)) : LAYERS.some((l) => fragrance.notes[l].some((n) => r.close.includes(n)));
}

/**
 * 0..1: how dominant one note is in one fragrance. 0 when the fragrance does not list it (or not in the chosen layer).
 * tierWeight * prominence * (1 + accord bonus). Notes are listed by votes within each layer, so the place in the list is the rank.
 */
export function noteScore(fragrance, note, { accords, layer = null } = {}) {
  const found = LAYERS.filter((l) => (!layer || l === layer) && fragrance.notes[l].includes(note)).map((l) => { const rank = fragrance.notes[l].indexOf(note) + 1; return { tier: SCORE.tier[l], prominence: 1 / Math.log2(rank + 1) }; });
  if (!found.length) return 0;
  const best = found.reduce((a, b) => (b.tier * b.prominence > a.tier * a.prominence ? b : a));
  return Math.min(1, ((best.tier + SCORE.synergy * (found.length - 1)) * best.prominence * (1 + (inAccord(fragrance, note, accords) ? SCORE.accord : 0))) / SCORE.full);
}

/** A small pull toward a sun whose exact note is missing but whose neighbours are there, so near misses do not pile up on zero. */
export function closePull(fragrance, note) {
  const close = RELATED[note]?.close ?? NONE, n = LAYERS.reduce((s, l) => s + fragrance.notes[l].filter((x) => x === note || close.includes(x)).length, 0);
  return n ? Math.min(SCORE.close[1], SCORE.close[0] + (n - 1) * 0.05) : 0;
}

/** note name -> 0..1 for everything a fragrance lists. */
export const noteScores = (fragrance, accords) => Object.fromEntries([...new Set(LAYERS.flatMap((l) => fragrance.notes[l]))].map((n) => [n, noteScore(fragrance, n, { accords })]));

/** Unisex fragrances belong to every realm; the Shared realm holds only them. */
export const inRealm = (fragrance, realm) => fragrance.gender === "unisex" || fragrance.gender === REALMS[realm].gender;

export const hasNote = (fragrance, note) => LAYERS.some((l) => fragrance.notes[l].includes(note));

/** 0..1 from rating and number of votes; a steady made-up number when there are none. */
const popularity = (id, p) => (p?.rating ? 0.6 * clamp((p.rating - 3) / 1.8, 0, 1) + 0.4 * clamp((Math.log10(Math.max(1, p.votes ?? 1)) - 2) / 2.6, 0, 1) : hash(id));

/**
 * Every fragrance in the realm with at least one selected note, best first.
 * Only an exact note makes a match. Each result carries:
 *   weights  score per chosen note, 0 when missing
 *   pulls    the same, with a small pull for close notes (only used for placing the bottle)
 *   quality  0..1 from coverage, average score and popularity
 * layers: { Vanilla: "base" } makes a note count only when it sits in that layer. excluded: notes that remove a fragrance.
 */
export function matchFragrances(fragrances, realm, selected, { layers = {}, excluded = [], perf = {} } = {}) {
  if (!selected.length) return [];
  return fragrances
    .filter((f) => inRealm(f, realm) && !excluded.some((n) => hasNote(f, n)))
    .map((fragrance) => {
      const p = perf[fragrance.id], weights = selected.map((n) => noteScore(fragrance, n, { accords: p?.accords, layer: layers[n] }));
      const count = weights.filter(Boolean).length; if (!count) return null;
      const pulls = weights.map((w, i) => w || closePull(fragrance, selected[i])), n = selected.length, Q = SCORE.quality;
      return { id: fragrance.id, fragrance, weights, pulls, count, full: count === n, quality: Q.coverage * (count / n) + Q.score * (sum(pulls) / n) + Q.tie * popularity(fragrance.id, p) };
    })
    .filter(Boolean)
    .sort((a, b) => b.count - a.count || b.quality - a.quality || a.id.localeCompare(b.id));
}

/** The best `limit` matches, still in order. When some must go, partial matches go before full ones, and within each group those that do not suit the dial go first. */
export function topMatches(matches, limit, suits = () => true) {
  if (matches.length <= limit) return matches;
  const rank = (m) => (m.full ? 0 : 2) + (suits(m.id) ? 0 : 1);
  const keep = new Set([...matches].sort((a, b) => rank(a) - rank(b)).slice(0, limit)); // sort is stable, so quality order holds inside each group
  return matches.filter((m) => keep.has(m));
}

/** The note that best represents a fragrance, used to tint its disc and the fallback bottle. */
export function dominantNote(fragrance, coreNotes) {
  const w = noteScores(fragrance);
  return Object.keys(w).filter((n) => coreNotes[n]).sort((a, b) => w[b] - w[a])[0] ?? null;
}
