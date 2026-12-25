import { hasNote, inRealm } from "./matching.js";

export const comboKey = (notes) => [...notes].sort().join("+");

/** Every three-note set in this realm with at least one full match and none of the excluded notes. */
export function openCombos(fragrances, realm, notes, { excluded = [] } = {}) {
  const found = new Map();
  for (const f of fragrances) {
    if (!inRealm(f, realm) || excluded.some((n) => hasNote(f, n))) continue;
    const own = notes.filter((n) => hasNote(f, n));
    for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) for (let k = j + 1; k < own.length; k++) { const c = [own[i], own[j], own[k]]; found.set(comboKey(c), c); }
  }
  return [...found.values()];
}

/** A combination not explored yet, or null when all have been seen. */
export function surprise(fragrances, realm, notes, explored, options = {}, random = Math.random) {
  const seen = new Set(explored), fresh = openCombos(fragrances, realm, notes, options).filter((c) => !seen.has(comboKey(c)));
  return fresh.length ? fresh[Math.floor(random() * fresh.length)] : null;
}
