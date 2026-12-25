import { motion } from "framer-motion";
import { DIAL } from "../lib/stage.js";
import Icon from "./Icon.jsx";

/** Pairs that together hold all three notes. The dashed lines on the map are the same pairs. */
export default function LayeringPanel({ pairs, byId, reason, onPoint, onCompare, onClose, compact }) {
  return (
    <motion.section data-ui data-layering aria-label="Suggested pairings" className={compact ? "panel absolute inset-x-2 bottom-2 z-40 mx-auto flex short:h-auto short:max-h-[calc(100dvh-16px)] short:top-2 max-h-[min(44dvh,420px)] max-w-[560px] flex-col p-3" : "panel absolute right-4 top-[112px] z-30 flex w-[318px] flex-col p-3"} style={compact ? undefined : { maxHeight: `calc(100% - ${112 + DIAL.size + DIAL.margin * 2}px)` }}
      initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.2 }} onMouseLeave={() => onPoint(null)}>
      <div className="flex items-center justify-between"><h2 className="m-0 text-[15px] font-semibold">Suggested pairings</h2><button type="button" onClick={onClose} aria-label="Close pairings" className="grid h-7 w-7 pointer-coarse:h-11 pointer-coarse:w-11 place-items-center rounded-lg hover:bg-white/10"><Icon name="close" size={16} /></button></div>
      <p className="m-0 mt-0.5 text-[13px] leading-snug text-[var(--muted)]">Wear two together to get all three notes. Chosen by note coverage and season, so test on skin first.</p>
      <ul className="scroll-thin m-0 mt-2 min-h-0 list-none overflow-y-auto p-0">
        {pairs.map((p) => (
          <li key={p.key}>
            <button type="button" data-pair={p.key} onMouseEnter={() => onPoint(p)} onFocus={() => onPoint(p)} onClick={() => onCompare(p)} className="grid w-full grid-cols-[62px_1fr] items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/10">
              <span className="flex">{[p.a, p.b].map((id) => <img key={id} src={byId[id].imageUrl} alt="" className="h-[44px] w-[31px] object-contain" />)}</span>
              <span className="text-[13px] leading-snug">{reason(p)}</span>
            </button>
          </li>
        ))}
        {!pairs.length && <li className="py-3 text-[14px] text-[var(--muted)]">No two bottles here cover all three notes.</li>}
      </ul>
    </motion.section>
  );
}
