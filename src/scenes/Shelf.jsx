import { lazy, Suspense, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import fragrances from "../data/fragrances.json";
import { SHELVES } from "../lib/shelf.js";
import { useDiscovery } from "../state/discovery.jsx";
import { ShelfButtons } from "../components/HoverCard.jsx";
import Icon from "../components/Icon.jsx";
import { useViewport } from "../hooks/useViewport.js";

const loadExtras = () => import("../components/ShelfExtras.jsx"), ShelfExtras = lazy(loadExtras); // loads when its button is about to be pressed
const byId = Object.fromEntries(fragrances.map((f) => [f.id, f]));
const SLOTS = 8, X0 = 0.2287, X1 = 0.7713, LABEL = 0.075; // a narrow column on the left names each shelf
const ROWS = [[0.3509, 0.2179], [0.5359, 0.4029], [0.721, 0.588]]; // surface and head room of each shelf, printed by render/shelf.py
const HINT = { owned: "Mark a bottle as Owned on its card and it will stand here.", favorite: "Favorites from any bottle's card stand here.", wish: "Bottles you want to try stand here." };

export default function Shelf({ onBack, backLabel }) {
  const { shelf } = useDiscovery(), [page, setPage] = useState({ owned: 0, favorite: 0, wish: 0 }), [open, setOpen] = useState(null); // { id, kind }
  const { width, height } = useViewport(), narrow = width / height < 1.3 || height < 560;
  const [extras, setExtras] = useState(false), flows = narrow && height < 660; // on a small screen the button follows the shelves instead of covering them
  const f = open && shelf[open.kind].includes(open.id) ? byId[open.id] : null;
  const more = <button type="button" data-extras-button onPointerEnter={loadExtras} onFocus={loadExtras} onClick={(e) => { e.stopPropagation(); setOpen(null); setExtras(true); }} className={`chip pointer-coarse:!h-11 ${flows ? "justify-self-center" : "absolute bottom-4 left-1/2 -translate-x-1/2"}`}><Icon name="star" size={16} />Today's pick and scent profile</button>;
  return (
    <motion.main data-realm="shared" data-shelf className="absolute inset-0 overflow-hidden bg-[#0a0814] text-[var(--ink)]" onClick={() => setOpen(null)} initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.3, 1] }}>
      <h1 className="sr-only">My shelf</h1>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: "max(100vw, 177.78vh)", aspectRatio: "16 / 9" }}>
        <img src="/media/shelf-1920.webp" srcSet="/media/shelf-1920.webp 1920w, /media/shelf-2560.webp 2560w, /media/shelf-3840.webp 3840w" sizes="max(100vw, 178vh)" alt="A bay with three lit shelves in front of a window on space" draggable="false" className="absolute inset-0 h-full w-full" />
        {!narrow && SHELVES.map(({ id: kind, label }, r) => {
          const all = shelf[kind], pages = Math.max(1, Math.ceil(all.length / SLOTS)), at = Math.min(page[kind], pages - 1), [floor, head] = ROWS[r];
          const turn = (n) => (e) => { e.stopPropagation(); setPage((p) => ({ ...p, [kind]: at + n })); };
          return (
            <section key={kind} aria-label={label} data-row-shelf={kind}>
              <div className="absolute flex" style={{ left: `${(X0 + LABEL) * 100}%`, width: `${(X1 - X0 - LABEL) * 100}%`, top: `${head * 100}%`, height: `${(floor - head) * 100}%` }}>
                {all.slice(at * SLOTS, at * SLOTS + SLOTS).map((id) => (
                  <button key={id} type="button" data-shelf-bottle={id} aria-label={`${byId[id].name} by ${byId[id].brand}`} onClick={(e) => { e.stopPropagation(); setOpen({ id, kind }); }} className="shelf-bottle" style={{ width: `${100 / SLOTS}%` }}><img src={byId[id].imageUrl} alt="" draggable="false" /></button>
                ))}
                {!all.length && <p className="m-auto max-w-[80%] text-center text-[15px] text-white/85" style={{ textShadow: "0 1px 8px #000" }}>{HINT[kind]}</p>}
              </div>
              <div className="absolute flex flex-col justify-end pb-[0.6%] font-semibold text-white" style={{ left: `${(X0 - 0.018) * 100}%`, width: `${LABEL * 100}%`, top: `${head * 100}%`, height: `${(floor - head) * 100}%`, fontSize: "clamp(14px, 1vw, 19px)", textShadow: "0 1px 7px #000, 0 0 3px #000" }}>
                {label}<span className="text-[14px] font-normal text-white/85">{all.length === 1 ? "1 bottle" : `${all.length} bottles`}</span>
                {pages > 1 && <span className="-ml-1 flex"><button type="button" disabled={!at} onClick={turn(-1)} aria-label={`Previous ${label}`} className="grid h-6 w-6 place-items-center disabled:opacity-30"><Icon name="back" size={16} /></button><button type="button" disabled={at >= pages - 1} onClick={turn(1)} aria-label={`More ${label}`} className="grid h-6 w-6 place-items-center disabled:opacity-30"><Icon name="next" size={16} /></button></span>}
              </div>
            </section>
          );
        })}
      </div>
      {narrow && (
        <div className="scroll-thin absolute inset-0 grid [align-content:safe_center] gap-4 overflow-y-auto bg-[rgb(8_6_20/0.62)] px-3 pb-8 pt-16">
          {SHELVES.map(({ id: kind, label }) => (
            <section key={kind} aria-label={label} data-row-shelf={kind}>
              <h2 className="m-0 mb-1 flex items-baseline gap-2 text-[17px] font-semibold text-white">{label}<span className="text-[14px] font-normal text-white/80">{shelf[kind].length === 1 ? "1 bottle" : `${shelf[kind].length} bottles`}</span></h2>
              <div className="shelf-line flex h-[128px] gap-1 overflow-x-auto overflow-y-hidden">
                {shelf[kind].map((id) => <button key={id} type="button" data-shelf-bottle={id} aria-label={`${byId[id].name} by ${byId[id].brand}`} onClick={(e) => { e.stopPropagation(); setOpen({ id, kind }); }} className="shelf-bottle w-[84px] shrink-0"><img src={byId[id].imageUrl} alt="" draggable="false" /></button>)}
                {!shelf[kind].length && <p className="m-auto max-w-[260px] text-center text-[14px] text-white/85">{HINT[kind]}</p>}
              </div>
            </section>
          ))}
          {flows && more}
        </div>
      )}
      {!flows && !f && more}
      <button type="button" onClick={onBack} className="chip absolute left-4 top-3 pointer-coarse:!h-11"><Icon name="back" size={16} />{backLabel}</button>
      {f && (
        <motion.div key={open.id} role="dialog" aria-label={f.name} onClick={(e) => e.stopPropagation()} className="panel absolute bottom-6 left-1/2 w-[min(340px,92vw)] p-4 text-center" style={{ x: "-50%" }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="m-0 text-[19px] font-semibold">{f.name}</h2><p className="m-0 mb-3 text-[14px] text-[var(--muted)]">{f.brand}, est. ${f.price}</p>
          <ShelfButtons id={f.id} />
        </motion.div>
      )}
      <Suspense fallback={null}><AnimatePresence>{extras && <ShelfExtras key="extras" onClose={() => setExtras(false)} />}</AnimatePresence></Suspense>
    </motion.main>
  );
}
