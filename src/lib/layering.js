import { LAYER_PAIRS } from "../config.js";
import { hasNote } from "./matching.js";
import { SEASONS } from "./fit.js";

// Pairs are ranked on covering the chosen notes, a shared base note to anchor them, and matching seasons.
// Scent chemistry was tried and left out: it agreed too weakly with people's ratings to base a claim on.
const seasonMatch = (a, b) => 1 - SEASONS.reduce((s, k) => s + Math.abs(a.seasons[k] - b.seasons[k]), 0) / SEASONS.length;

/** Best pairs of partial matches that together hold all three chosen notes. No bottle appears more than twice. */
export function layeringPairs(matches, selected, perf, coreNotes, limit = LAYER_PAIRS) {
  if (selected.length !== 3) return [];
  const parts = matches.filter((m) => !m.full), out = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j], best = selected.map((_, k) => Math.max(a.weights[k], b.weights[k]));
    if (best.some((w) => !w)) continue;
    const pa = perf[a.id], pb = perf[b.id], seasons = seasonMatch(pa, pb);
    const shared = a.fragrance.notes.base.filter((n) => coreNotes[n] && b.fragrance.notes.base.includes(n));
    const loud = Math.max(0, pa.sillage + pb.sillage - 5.2);
    out.push({ key: `${a.id}+${b.id}`, a: a.id, b: b.id, shared, seasons, covers: selected.map((n, k) => ({ note: n, from: a.weights[k] >= b.weights[k] ? a.id : b.id })), brings: selected.filter((n) => !hasNote(a.fragrance, n)), score: best.reduce((s, w) => s + w, 0) / 3 + Math.min(shared.length, 2) * 0.12 + seasons * 0.35 - loud * 0.2 });
  }
  out.sort((x, y) => y.score - x.score || x.key.localeCompare(y.key));
  const used = {}, picked = [];
  for (const p of out) {
    if ((used[p.a] ?? 0) >= 2 || (used[p.b] ?? 0) >= 2) continue;
    used[p.a] = (used[p.a] ?? 0) + 1; used[p.b] = (used[p.b] ?? 0) + 1; picked.push(p);
    if (picked.length === limit) break;
  }
  return picked;
}

const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
/** One plain sentence on why a pair was suggested. */
export function pairReason(pair, nameOf) {
  const from = (id) => pair.covers.filter((c) => c.from === id).map((c) => c.note);
  const a = from(pair.a), b = from(pair.b);
  const lead = `${nameOf(pair.a)} brings ${list(a)}, ${nameOf(pair.b)} brings ${list(b)}.`;
  return pair.shared.length ? `${lead} Both rest on ${list(pair.shared.slice(0, 2))}.` : pair.seasons > 0.8 ? `${lead} They suit the same seasons.` : lead;
}
