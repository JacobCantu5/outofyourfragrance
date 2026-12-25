import fragrances from "../data/fragrances.json";
import notes from "../data/notes.json";
import { MAX_NOTES, REALMS } from "../config.js";
import { SEASONS } from "./fit.js";
import { PRESETS } from "./presets.js";

// A shared view travels in the address: /?realm=women&notes=rose.base,vanilla&not=oud&mix=60,40&mood=date-night&season=autumn&time=night&open=dior-jadore
const LAYERS = ["top", "heart", "base"], TIMES = ["day", "night"];
const slugOf = (name) => notes[name].slug, nameOf = Object.fromEntries(Object.entries(notes).map(([name, n]) => [n.slug, name])), known = new Set(fragrances.map((f) => f.id));
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const oneOf = (list, v) => (list.includes(v) ? v : null);

/** The view as a query string, starting with "?". */
export function writeLink({ realm, selected = [], layers = {}, excluded = [], mix = null, mood = null, sky = {}, open = null }) {
  const q = [["realm", realm]], add = (k, v) => v && q.push([k, v]);
  add("notes", selected.map((n) => slugOf(n) + (layers[n] ? `.${layers[n]}` : "")).join(","));
  add("not", excluded.filter((n) => notes[n]).map(slugOf).join(","));
  add("mix", mix?.join(",")); add("mood", mood); add("season", sky.season); add("time", sky.time); add("open", open);
  return `?${q.map(([k, v]) => `${k}=${v}`).join("&")}`;
}

/** Reads a shared view. Anything unknown or malformed is skipped; without a valid realm there is no view, and the hangar opens as usual. */
export function readLink(search) {
  const q = new URLSearchParams(search), realm = q.get("realm"), list = (k) => (q.get(k) ?? "").split(",").slice(0, 40);
  if (!Object.hasOwn(REALMS, realm ?? "")) return null;
  const selected = [], layers = {};
  for (const item of list("notes")) {
    const [slug, layer] = item.split("."), name = Object.hasOwn(nameOf, slug) ? nameOf[slug] : null;
    if (!name || selected.includes(name) || selected.length === MAX_NOTES) continue;
    selected.push(name); if (LAYERS.includes(layer)) layers[name] = layer;
  }
  const excluded = [...new Set(list("not").filter((s) => Object.hasOwn(nameOf, s)).map((s) => nameOf[s]))].filter((n) => !selected.includes(n));
  const shares = list("mix").map((x) => (/^\d{1,3}$/.test(x) ? +x : NaN)), mix = selected.length > 1 && shares.length === selected.length && shares.reduce((a, b) => a + b, 0) === 100 ? shares : null;
  const mood = PRESETS.find((p) => p.id === q.get("mood") && same(p.notes, selected))?.id ?? null, open = q.get("open");
  return { realm, selected, layers, excluded, mix, mood, sky: { season: oneOf(SEASONS, q.get("season")), time: oneOf(TIMES, q.get("time")) }, open: selected.length && known.has(open) ? open : null };
}

/** The other kind of view: the map around one perfume. /?like=dior-sauvage&open=chanel-bleu-de-chanel */
export const writeLike = (id, open = null) => `?like=${id}${open ? `&open=${open}` : ""}`;
export function readLike(search) {
  const q = new URLSearchParams(search), id = q.get("like"), open = q.get("open");
  return known.has(id) ? { id, open: known.has(open) && open !== id ? open : null } : null;
}

/** The bottles on the map, making sure a shared bottle is one of them even when it is past the usual limit. */
export function withBottle(shown, all, id) {
  if (!id || shown.some((m) => m.id === id)) return shown;
  const extra = all.find((m) => m.id === id); if (!extra) return shown;
  const keep = new Set([...shown.slice(0, -1), extra]); return all.filter((m) => keep.has(m));
}

/** "Rose, Vanilla and Musk" */
export const sentence = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

/** Opens the phone's own share sheet, or copies the link where there is none. Returns "shared", "cancelled", "copied" or "failed". */
export async function shareOrCopy({ url, title, text }) {
  if (navigator.share) {
    try { await navigator.share({ url, title, text }); return "shared"; } catch (e) { if (e?.name === "AbortError") return "cancelled"; /* not allowed here: copy instead */ }
  }
  try { await navigator.clipboard.writeText(url); return "copied"; } catch { return "failed"; }
}
