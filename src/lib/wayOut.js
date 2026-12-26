// When nothing fits: which single step would bring matches back? Every suggestion here has been tried, so none leads to another empty map.
import { REALMS } from "../config.js";
import { matchFragrances } from "./matching.js";

/**
 * Returns up to three steps, most matches first, each with the number of fragrances it shows:
 *   { kind: "realm", realm }     the same choices in another realm
 *   { kind: "layer", note }      one note may sit anywhere again
 *   { kind: "allow", note }      one excluded note is allowed again
 *   { kind: "layers" } { kind: "allowed" } { kind: "both" }     all of them at once, when no single one is enough
 * Smaller changes come first: another realm keeps every choice, so the rest is only tried when no realm has a match.
 */
export function waysOut({ pool, realm, selected, layers, excluded }) {
  if (!selected.length) return [];
  const count = (o = {}) => matchFragrances(pool, o.realm ?? realm, selected, { layers: o.layers ?? layers, excluded: o.excluded ?? excluded }).length;
  const set = selected.filter((n) => layers[n]), any = (n) => { const { [n]: _, ...rest } = layers; return rest; };
  const tries = [
    () => Object.keys(REALMS).filter((r) => r !== realm).map((r) => ({ kind: "realm", realm: r, count: count({ realm: r }) })),
    () => [...set.map((note) => ({ kind: "layer", note, count: count({ layers: any(note) }) })), ...excluded.map((note) => ({ kind: "allow", note, count: count({ excluded: excluded.filter((x) => x !== note) }) }))],
    () => [set.length > 1 && { kind: "layers", count: count({ layers: {} }) }, excluded.length > 1 && { kind: "allowed", count: count({ excluded: [] }) }].filter(Boolean),
    () => [set.length && excluded.length && { kind: "both", count: count({ layers: {}, excluded: [] }) }].filter(Boolean),
  ];
  for (const list of tries) { const found = list().filter((x) => x.count).sort((a, b) => b.count - a.count).slice(0, 3); if (found.length) return found; }
  return [];
}
