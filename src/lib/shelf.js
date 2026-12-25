// The visitor's own shelf. Kept in this browser only.
export const SHELVES = [
  { id: "owned", label: "Owned" },
  { id: "favorite", label: "Favorites" },
  { id: "wish", label: "Wishlist" },
];
export const EMPTY_SHELF = { owned: [], favorite: [], wish: [] };

/** Adds or removes a bottle. Owning something takes it off the wishlist, and the other way round. */
export function toggleShelf(shelf, kind, id) {
  const on = shelf[kind].includes(id), out = { ...shelf, [kind]: on ? shelf[kind].filter((x) => x !== id) : [...shelf[kind], id] };
  const other = { owned: "wish", wish: "owned" }[kind];
  if (!on && other) out[other] = out[other].filter((x) => x !== id);
  return out;
}
export const onShelf = (shelf, id) => SHELVES.some((s) => shelf[s.id].includes(id));

/** Reads saved data, dropping anything malformed or no longer in the collection. */
export function cleanShelf(raw, known) {
  const out = { ...EMPTY_SHELF };
  for (const { id } of SHELVES) out[id] = Array.isArray(raw?.[id]) ? [...new Set(raw[id])].filter((x) => known.has(x)) : [];
  return out;
}
