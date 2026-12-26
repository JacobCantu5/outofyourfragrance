// Export and import of the shelf as a small file. Importing only ever adds: whatever is on the shelf already stays where it is.
import { cleanShelf, SHELVES } from "./shelf.js";

const two = (n) => String(n).padStart(2, "0"), dayOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const exportName = (date) => `outofyourfragrance-shelf-${dayOf(date)}.json`;
/** `shelf` has the same shape here as in the browser's own storage. */
export const exportShelf = (shelf, date) => JSON.stringify({ app: "outofyourfragrance", version: 1, saved: dayOf(date), shelf: Object.fromEntries(SHELVES.map(({ id }) => [id, shelf[id]])) }, null, 2);

/** Reads an exported file. Returns { shelf, unknown }, where unknown counts bottles this site does not have, or null when it is some other file. */
export function readShelfFile(text, known) {
  let raw; try { raw = JSON.parse(text)?.shelf; } catch { return null; }
  if (!raw || typeof raw !== "object" || !SHELVES.some(({ id }) => Array.isArray(raw[id]))) return null;
  const ids = new Set(SHELVES.flatMap(({ id }) => (Array.isArray(raw[id]) ? raw[id] : [])));
  return { shelf: cleanShelf(raw, known), unknown: [...ids].filter((x) => !known.has(x)).length };
}

const RIVAL = { owned: "wish", wish: "owned" }; // a bottle is never both owned and wished for
/** Adds the bottles of `theirs` to `mine`. Returns the new shelf and what was added, so it can be undone. */
export function mergeShelf(mine, theirs) {
  const shelf = Object.fromEntries(SHELVES.map(({ id }) => [id, [...mine[id]]])), added = [];
  for (const { id: kind } of SHELVES) for (const id of theirs[kind]) { if (shelf[kind].includes(id) || (RIVAL[kind] && shelf[RIVAL[kind]].includes(id))) continue; shelf[kind].push(id); added.push({ kind, id }); }
  return { shelf, added };
}
export const removeAdded = (shelf, added) => Object.fromEntries(SHELVES.map(({ id: kind }) => [kind, shelf[kind].filter((id) => !added.some((a) => a.kind === kind && a.id === id))]));
