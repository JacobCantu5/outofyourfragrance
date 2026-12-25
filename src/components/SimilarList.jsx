import { motion } from "framer-motion";
import { sharesText } from "../lib/similar.js";
import Icon from "./Icon.jsx";

/** Everything on the map around one perfume, as a list with the reason for each. Pointing at a row lights up its bottle. */
export default function SimilarList({ name, matches, hidden, step, onMore, onPoint, onPick, onClose, compact }) {
  return (
    <motion.section data-ui data-results aria-label={`Similar to ${name}`} className={compact ? "panel absolute inset-x-2 bottom-2 z-40 mx-auto flex h-[min(66dvh,560px)] max-w-[560px] flex-col p-3 short:top-2 short:h-auto short:max-h-[calc(100dvh-16px)]" : "panel absolute bottom-4 right-4 top-[70px] z-30 flex w-[318px] flex-col p-3"}
      initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.2 }} onMouseLeave={() => onPoint(null)}>
      <div className="flex items-center justify-between gap-2 pl-1.5"><h2 className="m-0 min-w-0 truncate text-[16px] font-semibold">Similar to {name}</h2><button type="button" onClick={onClose} aria-label="Close list" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg hover:bg-white/10 pointer-coarse:h-11 pointer-coarse:w-11"><Icon name="close" size={16} /></button></div>
      <ol className="scroll-thin m-0 mt-1 min-h-0 flex-1 list-none overflow-y-auto overscroll-contain p-0">
        {matches.map((m) => (
          <li key={m.id}>
            <button type="button" data-row={m.id} onMouseEnter={() => onPoint(m.id)} onFocus={() => onPoint(m.id)} onClick={() => onPick(m.id)} className="grid w-full grid-cols-[34px_1fr] items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/10">
              <img src={m.fragrance.imageUrl} alt="" className="h-[42px] w-[34px] object-contain" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
              <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{m.fragrance.name}<span className="font-normal text-[var(--muted)]"> {m.fragrance.brand}</span></span><span className="block text-[13px] leading-snug text-[var(--accent2)]">{sharesText(m.shared)}</span></span>
            </button>
          </li>
        ))}
        {hidden > 0 && <li><button type="button" onClick={onMore} className="w-full rounded-lg py-2.5 text-center text-[14px] text-[var(--accent)] hover:bg-white/10">Show {Math.min(hidden, step)} more</button></li>}
      </ol>
    </motion.section>
  );
}
