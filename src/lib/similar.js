// "Start from a perfume I love": how alike two fragrances are, judged only by the notes they list. Separate from the note matching in matching.js.
const LAYERS = ["top", "heart", "base"];
const ELSEWHERE = 0.6; // what a shared note counts for when it sits in another layer of the other fragrance

const layersOf = (f) => { const m = new Map(); for (const l of LAYERS) for (const n of f.notes[l]) m.set(n, [...(m.get(n) ?? []), l]); return m; };

/** Rare notes weigh more: a note in 2 of 100 fragrances says far more than one in 50. */
export function noteWeights(fragrances) {
  const count = new Map(); for (const f of fragrances) for (const n of layersOf(f).keys()) count.set(n, (count.get(n) ?? 0) + 1);
  return new Map([...count].map(([n, c]) => [n, Math.log((fragrances.length + 1) / (c + 0.5))]));
}

/** 0..1, the same in both directions, and 1 only for identical notes. shared: common notes, most telling first. */
export function similarity(a, b, weights) {
  const A = layersOf(a), B = layersOf(b), w = (n) => weights.get(n) ?? 0, total = (m) => [...m.keys()].reduce((s, n) => s + w(n), 0);
  const shared = [...A.keys()].filter((n) => B.has(n)).map((note) => { const same = A.get(note).some((l) => B.get(note).includes(l)); return { note, same, value: w(note) * (same ? 1 : ELSEWHERE) }; }).sort((x, y) => y.value - x.value || x.note.localeCompare(y.note));
  const base = Math.sqrt(total(A) * total(B));
  return { score: base ? Math.min(1, shared.reduce((s, x) => s + x.value, 0) / base) : 0, shared };
}

/** Everything that shares at least one note with the given fragrance, most alike first. */
export function similarTo(id, fragrances, weights = noteWeights(fragrances)) {
  const seed = fragrances.find((f) => f.id === id); if (!seed) return [];
  return fragrances.filter((f) => f.id !== id).map((f) => ({ id: f.id, fragrance: f, ...similarity(seed, f, weights) })).filter((m) => m.shared.length).sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
}

const NAMES = new Set(["Iso E Super", "Sichuan Pepper", "Peru Balsam", "Tolu Balsam"]); // keep their capitals in a sentence
export const plain = (n) => (NAMES.has(n) ? n : n.toLowerCase());
/** "Shares oud, vanilla and amber", or "Shares oud, vanilla, amber and 2 more". */
export function sharesText(shared, most = 3) {
  const words = shared.slice(0, most).map((s) => plain(s.note)), rest = shared.length - words.length;
  if (rest > 0) words.push(`${rest} more`);
  return `Shares ${words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`}`;
}
