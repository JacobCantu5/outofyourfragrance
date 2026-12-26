import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import fragrances from "../data/fragrances.json";
import { MAX_NOTES } from "../config.js";
import { evenMix } from "../lib/mix.js";
import { cleanShelf, toggleShelf } from "../lib/shelf.js";
import { comboKey } from "../lib/surprise.js";

const KEY = "outofyourfragrance";
const known = new Set(fragrances.map((f) => f.id));
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const NO_FILTER = { maxPrice: null, lasting: false, shelf: false };

const Context = createContext(null);
export const useDiscovery = () => useContext(Context);

/** Everything the visitor has chosen. The shelf, explored sets and excluded notes are remembered in this browser. */
export function DiscoveryProvider({ link, atHangar, children }) {
  const [saved] = useState(read);
  // mine: the visitor's own excluded notes. Only these are saved, so opening someone's link never replaces them.
  const [query, setQuery] = useState(() => { const mine = Array.isArray(saved.excluded) ? saved.excluded.filter((x) => typeof x === "string") : []; return { selected: link?.selected ?? [], layers: link?.layers ?? {}, excluded: link?.excluded ?? mine, mine, preset: link?.mood ?? null, mix: link?.mix ?? null }; });
  const [sky, setSky] = useState(link?.sky ?? { season: null, time: null });
  const [filter, setFilter] = useState(NO_FILTER);
  const [layering, setLayering] = useState(false);
  const [shelf, setShelf] = useState(() => cleanShelf(saved.shelf, known));
  const [explored, setExplored] = useState(() => (Array.isArray(saved.explored) ? saved.explored : []));

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ shelf, explored, excluded: query.mine })); } catch { /* private window: nothing is remembered */ } }, [shelf, explored, query.mine]);
  // any three-note set that has been on screen counts as explored
  useEffect(() => { if (query.selected.length === MAX_NOTES) { const k = comboKey(query.selected); setExplored((e) => (e.includes(k) ? e : [...e, k])); } }, [query.selected]);

  const toggle = useCallback((n) => setQuery((q) => {
    if (q.selected.includes(n)) { const { [n]: _, ...layers } = q.layers; return { ...q, selected: q.selected.filter((x) => x !== n), layers, mix: null, preset: null }; }
    if (q.selected.length >= MAX_NOTES || q.excluded.includes(n)) return q;
    return { ...q, selected: [...q.selected, n], mix: null, preset: null };
  }), []);
  const exclude = useCallback((n) => setQuery((q) => {
    if (q.excluded.includes(n)) return { ...q, excluded: q.excluded.filter((x) => x !== n), mine: q.mine.filter((x) => x !== n) };
    const { [n]: _, ...layers } = q.layers, was = q.selected.includes(n);
    return { ...q, excluded: [...q.excluded, n], mine: [...q.mine.filter((x) => x !== n), n], selected: q.selected.filter((x) => x !== n), layers, mix: was ? null : q.mix, preset: was ? null : q.preset };
  }), []);
  const setLayer = useCallback((n, layer) => setQuery((q) => { const { [n]: _, ...rest } = q.layers; return { ...q, layers: layer ? { ...rest, [n]: layer } : rest }; }), []);
  const load = useCallback((notes, preset = null) => setQuery((q) => ({ ...q, selected: notes, layers: {}, mix: null, preset, excluded: q.excluded.filter((n) => !notes.includes(n)), mine: q.mine.filter((n) => !notes.includes(n)) })), []);
  // back in the hangar, a visitor who came in through a link gets their own excluded notes back
  const borrowed = useRef(!!link);
  useEffect(() => { if (!borrowed.current || !atHangar) return; borrowed.current = false; setQuery((q) => ({ ...q, excluded: q.mine.filter((n) => !q.selected.includes(n)) })); }, [atHangar]);
  const clear = useCallback(() => setQuery((q) => ({ ...q, selected: [], layers: {}, mix: null, preset: null })), []);
  const setMix = useCallback((mix) => setQuery((q) => ({ ...q, mix: mix === true ? evenMix(q.selected.length) : mix })), []);
  const toggleOnShelf = useCallback((kind, id) => setShelf((s) => toggleShelf(s, kind, id)), []);
  const forgetExplored = useCallback(() => setExplored([]), []);

  const value = useMemo(() => ({ ...query, sky, setSky, filter, setFilter, clearFilter: () => setFilter(NO_FILTER), layering, setLayering, shelf, explored, toggle, exclude, setLayer, load, clear, setMix, toggleOnShelf, setShelf, forgetExplored }), [query, sky, filter, layering, shelf, explored, toggle, exclude, setLayer, load, clear, setMix, toggleOnShelf, forgetExplored]);
  return <Context value={value}>{children}</Context>;
}
