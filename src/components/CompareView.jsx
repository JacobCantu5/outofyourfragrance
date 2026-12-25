import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { lastingWord, projectionWord, SEASONS } from "../lib/fit.js";
import { noteScores } from "../lib/matching.js";
import { ShelfButtons } from "./HoverCard.jsx";
import Icon from "./Icon.jsx";

/** Two bars growing out from the middle, one per bottle. */
const Mirror = ({ label, a, b, ta, tb }) => (
  <div className="grid grid-cols-[1fr_92px_1fr] items-center text-[14px] max-sm:grid-cols-[1fr_64px_1fr] max-sm:text-[13px]">
    {[[a, ta, true], [b, tb, false]].map(([v, t, left], i) => (
      <span key={i} className={`flex items-center gap-2.5 ${left ? "flex-row-reverse" : "order-3"}`}>
        <span className={`h-[7px] flex-1 overflow-hidden rounded-full bg-white/10 ${left ? "flex justify-end" : ""}`}><motion.span className="block h-full rounded-full" style={{ background: left ? "#7fd4ff" : "#ffbd80" }} initial={{ width: 0 }} animate={{ width: `${Math.max(3, v * 100)}%` }} transition={{ duration: 0.5, delay: 0.1 }} /></span>
        <span className={`w-[122px] whitespace-nowrap max-sm:w-[58px] max-sm:whitespace-normal max-sm:leading-tight ${left ? "text-left" : "text-right"}`}>{t}</span>
      </span>
    ))}
    <span className="order-2 text-center text-[var(--muted)]">{label}</span>
  </div>
);
const Pills = ({ list, notes }) => <span className="flex flex-wrap justify-center gap-1">{list.map((n) => <span key={n} className="rounded-full px-2 py-[2px] text-[13px]" style={notes[n] ? { background: `color-mix(in srgb, ${notes[n].color} 78%, white)`, color: "#000", fontWeight: 600 } : { background: "rgb(255 255 255 / .09)" }}>{n}</span>)}{!list.length && <span className="text-[13px] text-[var(--muted)]">None</span>}</span>;

export default function CompareView({ a, b, pa, pb, notes, onClose }) {
  const root = useRef(null);
  useEffect(() => { root.current?.focus(); }, []);
  const wa = noteScores(a, pa.accords), wb = noteScores(b, pb.accords), both = Object.keys(wa).filter((n) => wb[n]).sort((x, y) => wa[y] + wb[y] - wa[x] - wb[x]);
  const top = Math.max(a.price, b.price), pct = (v) => `${Math.round(v * 100)}%`, side = (f) => (
    <div className="flex min-w-0 flex-col items-center text-center">
      <div className="relative h-[clamp(100px,calc(100vh-650px),210px)] w-full"><span className="lock-ring" /><img src={f.imageUrl} alt="" className="absolute inset-0 h-full w-full object-contain" /></div>
      <h3 className="m-0 mt-2 text-[20px] font-semibold leading-tight">{f.name}</h3><p className="m-0 mb-2.5 text-[14px] text-[var(--muted)]">{f.brand}</p>
      <div className="w-full max-w-[300px]"><ShelfButtons id={f.id} icons={window.innerWidth < 640} /></div>
    </div>
  );
  return (
    <motion.div data-ui className="absolute inset-0 z-[45] grid place-items-center bg-[rgb(4_6_18/0.66)] p-4 backdrop-blur-[3px]" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section ref={root} tabIndex={-1} data-compare={`${a.id}+${b.id}`} role="dialog" aria-modal="true" aria-label={`${a.name} compared with ${b.name}`} className="panel scroll-thin relative max-h-full w-[min(900px,100%)] overflow-y-auto px-7 py-4 outline-none max-sm:px-4" initial={{ scale: 0.94, y: 14 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
        <button type="button" onClick={onClose} aria-label="Close comparison" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10"><Icon name="close" /></button>
        <div className="grid grid-cols-2 gap-8 max-sm:gap-3">{side(a)}{side(b)}</div>
        <div className="mt-4 grid grid-cols-[1fr_1.1fr_1fr] gap-3 max-sm:grid-cols-1 max-sm:gap-1.5">
          {[["Only here", Object.keys(wa).filter((n) => !wb[n])], [both.length === 1 ? "1 shared note" : `${both.length} shared notes`, both], ["Only here", Object.keys(wb).filter((n) => !wa[n])]].map(([t, l], i) => <div key={i} className={`rounded-xl px-3 py-2.5 text-center ${i === 1 ? "bg-white/9" : "bg-white/4"}`}><p className="m-0 mb-2 text-[14px] font-semibold">{t}</p><Pills list={l} notes={notes} /></div>)}
        </div>
        <div className="mt-3 grid gap-[clamp(3px,0.7vh,7px)]">
          <Mirror label="Price" a={a.price / top} b={b.price / top} ta={`Est. $${a.price}`} tb={`Est. $${b.price}`} />
          <Mirror label="Rating" a={(pa.rating - 1) / 4} b={(pb.rating - 1) / 4} ta={`${pa.rating.toFixed(1)} of 5`} tb={`${pb.rating.toFixed(1)} of 5`} />
          <Mirror label="Lasts" a={(pa.longevity - 1) / 4} b={(pb.longevity - 1) / 4} ta={lastingWord(pa.longevity)} tb={lastingWord(pb.longevity)} />
          <Mirror label="Projects" a={(pa.sillage - 1) / 3} b={(pb.sillage - 1) / 3} ta={projectionWord(pa.sillage)} tb={projectionWord(pb.sillage)} />
          {SEASONS.map((s) => <Mirror key={s} label={s[0].toUpperCase() + s.slice(1)} a={pa.seasons[s]} b={pb.seasons[s]} ta={pct(pa.seasons[s])} tb={pct(pb.seasons[s])} />)}
          <Mirror label="Day" a={pa.day} b={pb.day} ta={pct(pa.day)} tb={pct(pb.day)} />
          <Mirror label="Night" a={pa.night} b={pb.night} ta={pct(pa.night)} tb={pct(pb.night)} />
        </div>
        <p className="m-0 mt-3 text-center text-[13px] text-[var(--muted)]">Seasons and times are community votes, measured against each bottle's own favorite.</p>
      </motion.section>
    </motion.div>
  );
}
