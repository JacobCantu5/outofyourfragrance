import { motion } from "framer-motion";
import { SORTS, filterOn, sortMatches } from "../lib/fit.js";
import { DIAL } from "../lib/stage.js";
import { useDiscovery } from "../state/discovery.jsx";
import Icon from "./Icon.jsx";

const PRICES = [[null, "Any price"], [100, "Under $100"], [150, "Under $150"], [250, "Under $250"]];

/** Every match as a list, with sorting and filters. Pointing at a row lights up its bottle on the map. */
export default function ResultsPanel({ matches, perf, sort, setSort, dims, onPoint, onPick, onClose, hidden, step, onMore, compact }) {
  const { filter, setFilter, clearFilter } = useDiscovery(), rows = sortMatches(matches, perf, sort);
  const flip = (k) => setFilter((f) => ({ ...f, [k]: !f[k] }));
  const tag = (on) => `rounded-full border px-2.5 py-1 text-[13px] pointer-coarse:min-h-10 pointer-coarse:px-4 ${on ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_24%,transparent)] text-white" : "border-[var(--line)] hover:bg-white/8"}`;
  return (
    <motion.section data-ui data-results aria-label="Matches" className={compact ? "panel absolute inset-x-2 bottom-2 z-40 mx-auto flex short:h-auto short:max-h-[calc(100dvh-16px)] short:top-2 h-[min(66dvh,560px)] max-w-[560px] flex-col p-3" : "panel absolute right-4 top-[70px] z-30 flex w-[318px] flex-col p-3"} style={compact ? undefined : { bottom: DIAL.size + DIAL.margin * 2 }}
      initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.2 }} onMouseLeave={() => onPoint(null)}>
      <div className="flex items-center gap-2">
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by" className="field flex-1">{Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
        <select value={filter.maxPrice ?? ""} onChange={(e) => setFilter((f) => ({ ...f, maxPrice: +e.target.value || null }))} aria-label="Price" className="field flex-1">{PRICES.map(([v, l]) => <option key={l} value={v ?? ""}>{l}</option>)}</select>
        <button type="button" onClick={onClose} aria-label="Close list" className="grid h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11 place-items-center rounded-lg hover:bg-white/10"><Icon name="close" size={16} /></button>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button type="button" aria-pressed={filter.lasting} onClick={() => flip("lasting")} className={tag(filter.lasting)}>Long lasting</button>
        <button type="button" aria-pressed={filter.shelf} onClick={() => flip("shelf")} className={tag(filter.shelf)}>On my shelf</button>
        {filterOn(filter) && <button type="button" onClick={clearFilter} className="ml-auto text-[13px] text-[var(--accent)] hover:underline">Reset</button>}
      </div>
      <ol className="scroll-thin m-0 mt-2 min-h-0 flex-1 list-none overflow-y-auto p-0">
        {rows.map((m) => (
          <li key={m.id}>
            <button type="button" data-row={m.id} onMouseEnter={() => onPoint(m.id)} onFocus={() => onPoint(m.id)} onClick={() => onPick(m.id)} className={`grid w-full grid-cols-[34px_1fr_auto] items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-white/10 ${dims.has(m.id) ? "opacity-45" : ""}`}>
              <img src={m.fragrance.imageUrl} alt="" className="h-[38px] w-[34px] object-contain" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
              <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{m.fragrance.name}</span><span className="block truncate text-[13px] text-[var(--muted)]">{m.fragrance.brand}</span></span>
              <span className="text-right text-[13px]"><span className="block">${m.fragrance.price}</span><span className={m.full ? "text-[var(--accent)]" : "text-[var(--muted)]"}>{m.full ? "Full match" : `${m.count} of ${m.weights.length}`}</span></span>
            </button>
          </li>
        ))}
        {hidden > 0 && rows.length > 0 && <li><button type="button" onClick={onMore} className="w-full rounded-lg py-2.5 text-center text-[14px] text-[var(--accent)] hover:bg-white/10">Show {hidden > step ? `${step} of ${hidden}` : hidden} lighter matches</button></li>}
        {!rows.length && <li className="grid gap-2 px-2 py-6 text-center text-[14px] text-[var(--muted)]">Nothing passes these filters.<button type="button" onClick={clearFilter} className="text-[var(--accent)] hover:underline">Reset filters</button></li>}
      </ol>
    </motion.section>
  );
}
