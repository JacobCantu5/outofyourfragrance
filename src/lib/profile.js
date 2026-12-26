// The scent profile below the shelves: what a visitor's bottles have in common. Every number is a count of their own bottles.
import { FIT } from "../config.js";
import { SEASONS } from "./fit.js";
import { noteScores } from "./matching.js";

/** Owned and favorite bottles count. The wishlist only does when there is nothing else. Returns null for an empty shelf. */
export function scentProfile(shelf, byId, perf) {
  const loved = [...new Set([...shelf.owned, ...shelf.favorite])], from = loved.length ? "loved" : "wish", ids = (loved.length ? loved : shelf.wish).filter((id) => byId[id]); if (!ids.length) return null;
  const tally = (lists) => { const m = new Map(); for (const list of lists) for (const [name, weight] of list) { const t = m.get(name) ?? { name, count: 0, weight: 0 }; t.count++; t.weight += weight; m.set(name, t); } return [...m.values()].sort((a, b) => b.count - a.count || b.weight - a.weight || a.name.localeCompare(b.name)); };
  return {
    from, total: ids.length,
    accords: tally(ids.map((id) => perf[id].accords.map((a, i, all) => [a, all.length - i]))).slice(0, 6), // a fragrance's accords come strongest first
    notes: tally(ids.map((id) => Object.entries(noteScores(byId[id], perf[id].accords)))).slice(0, 8),
    seasons: SEASONS.map((s) => ({ name: s, count: ids.filter((id) => perf[id].seasons[s] >= FIT).length })),
  };
}
