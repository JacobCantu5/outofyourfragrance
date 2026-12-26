import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BOTTLE, COPIED_MS } from "../config.js";
import { buyLink } from "../lib/buy.js";
import { useDiscovery } from "../state/discovery.jsx";
import Icon from "./Icon.jsx";
import Performance from "./Performance.jsx";

const CARD_W = 352, REACH = 30;
const EXTRA = "flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] py-1.5 text-[14px] text-[var(--ink)] no-underline hover:bg-white/8 pointer-coarse:min-h-11";
export const GENDER = { male: "Men's", female: "Women's", unisex: "Unisex" };
export const LAYERS = [["top", "Top"], ["heart", "Heart"], ["base", "Base"]];
const KINDS = [["owned", "bottle", "Owned", "#ffd27a"], ["favorite", "heart", "Favorite", "#ff8fa8"], ["wish", "star", "Wishlist", "#a5c8ff"]];

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through to the older method */ }
  const t = document.createElement("textarea");
  t.value = text; t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { t.remove(); }
}

export function ShelfButtons({ id, icons }) {
  const { shelf, toggleOnShelf } = useDiscovery();
  return (
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="My shelf">
      {KINDS.map(([kind, icon, label, color]) => { const on = shelf[kind].includes(id); return <button key={kind} type="button" aria-pressed={on} aria-label={label} onClick={() => toggleOnShelf(kind, id)} className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[13px] pointer-coarse:min-h-11 ${on ? "font-semibold text-white" : "border-[var(--line)] text-[var(--ink)] hover:bg-white/8"}`} style={on ? { borderColor: color, background: `color-mix(in srgb, ${color} 22%, transparent)` } : undefined}><span style={{ color: on ? color : undefined }}><Icon name={icon} size={15} fill={on} /></span>{!icons && label}</button>; })}
    </div>
  );
}

/** Card beside a bottle. The wrapper reaches back over the bottle's edge, so the mouse never crosses a gap. at is in screen pixels. */
export default function HoverCard({ fragrance: f, perf: p, at, view, selected, notes, pinned, onEnter, onLeave, onCompare, onClose, onShare, onSimilar, reason }) {
  const [copied, setCopied] = useState(null);
  const timer = useRef(null), box = useRef(null);
  const [height, setHeight] = useState(470);
  useLayoutEffect(() => { setHeight(box.current.offsetHeight); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const buy = buyLink(f);
  const half = (at.size * BOTTLE.hoverScale) / 2;
  const right = at.x + half + REACH + CARD_W < view.width - 12;
  const top = Math.max(64, Math.min(view.height - height - 12, at.y - height / 2));
  const reach = REACH + half * 0.45; // overlaps the bottle
  const left = Math.max(12 - (right ? 0 : 0), right ? at.x + half * 0.55 : at.x - half * 0.55 - reach - CARD_W);
  const copy = async () => {
    const ok = await copyText(`${f.brand} ${f.name}`);
    setCopied(ok ? "Copied!" : "Copy failed");
    clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };
  return (
    <motion.div
      data-card={f.id} className="absolute z-40" style={view.compact ? { left: 8, right: 8, bottom: 8, maxWidth: 560, margin: "0 auto" } : { left, top, width: CARD_W + reach, [right ? "paddingLeft" : "paddingRight"]: reach }}
      initial={{ opacity: 0, y: view.compact ? 40 : 0 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: view.compact ? 40 : 0 }} transition={{ duration: view.compact ? 0.2 : 0.14 }}
      onMouseEnter={onEnter} onMouseLeave={onLeave} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`${f.name} by ${f.brand}`}
    >
      <div ref={box} className={`scroll-thin relative flex max-h-[calc(100dvh-24px)] flex-col overflow-y-auto rounded-2xl border bg-[var(--panel)] p-4 shadow-[0_24px_60px_rgb(0_0_0/0.55)] backdrop-blur-md ${pinned ? "border-[var(--accent)]" : "border-[var(--line)]"}`}>
        <div className="flex items-center gap-3">
          {view.compact && <img src={f.imageUrl} alt="" className="h-[58px] w-[46px] shrink-0 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
          <div className="min-w-0 flex-1"><h2 className="m-0 text-[21px] font-semibold leading-[1.15] text-white">{f.name}</h2><p className="m-0 mt-0.5 text-[15px] text-[var(--muted)]">{f.brand}</p></div>
          {!view.compact && <button type="button" onClick={onShare} aria-label="Share this fragrance" title="Share this fragrance" className="-mr-2 -mt-1.5 grid h-9 w-9 shrink-0 place-items-center self-start rounded-xl hover:bg-white/10"><Icon name="share" size={17} /></button>}
          {view.compact && <button type="button" onClick={onClose} aria-label="Close card" className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center self-start rounded-xl"><Icon name="close" size={19} /></button>}
        </div>
        <div className="mt-2.5 flex items-center gap-3 text-[15px]">
          <span className="font-semibold">Est. ${f.price}</span>
          <span className="rounded-full border border-[var(--line)] px-2.5 py-0.5 text-[13px]">{GENDER[f.gender]}</span>
          <span className="ml-auto flex items-center gap-1 text-[13px]" title={`${p.votes.toLocaleString("en-US")} votes`}><span className="text-[#ffd27a]"><Icon name="star" size={14} fill /></span><b className="font-semibold">{p.rating.toFixed(1)}</b><span className="text-[var(--muted)]">of 5</span></span>
        </div>
        {reason && <p data-reason className="m-0 mt-2.5 text-[14px] font-medium text-[var(--accent)]">{reason}</p>}
        <dl className="m-0 mt-3 grid grid-cols-[62px_1fr] gap-x-2 gap-y-2">
          {LAYERS.map(([key, label]) => (
            <div key={key} className="contents">
              <dt className="pt-[2px] text-[13px] text-[var(--muted)]">{label}</dt>
              <dd className="m-0 flex flex-wrap gap-1">
                {f.notes[key].map((n) => {
                  const hit = selected.includes(n);
                  return <span key={n} data-hit={hit || undefined} className={`rounded-full px-2 py-[2px] text-[13px] ${hit ? "font-semibold text-black" : "bg-white/8 text-[var(--ink)]"}`} style={hit ? { background: `color-mix(in srgb, ${notes[n].color} 78%, white)` } : undefined}>{n}</span>;
                })}
              </dd>
            </div>
          ))}
        </dl>
        <Performance p={p} />
        <div className="mt-3.5"><ShelfButtons id={f.id} /></div>
        <div className={`mt-1.5 grid gap-1.5 ${view.compact ? "grid-cols-[1fr_auto_auto]" : "grid-cols-[1fr_auto]"}`}>
          <button type="button" data-copy onClick={copy} className={`rounded-lg py-2 text-[15px] font-semibold transition-colors ${copied ? "bg-white text-black" : "bg-[var(--accent)] text-[var(--bg0)] hover:brightness-110"}`} aria-live="polite">{copied ?? "Copy Name"}</button>
          <button type="button" onClick={() => onCompare(f.id)} className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-[14px] hover:bg-white/8"><Icon name="compare" size={17} />Compare</button>
          {view.compact && <button type="button" onClick={onShare} aria-label="Share this fragrance" className="grid w-11 place-items-center rounded-lg border border-[var(--line)]"><Icon name="share" size={18} /></button>}
        </div>
        <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-1.5">
          <button type="button" data-find-similar onClick={() => onSimilar(f.id)} className={EXTRA}><Icon name="orbit" size={17} />Find similar</button>
          {buy && <a data-buy href={buy} target="_blank" rel="noopener noreferrer" className={EXTRA}>Where to buy<span className="sr-only"> (opens in a new tab)</span></a>}
        </div>
      </div>
    </motion.div>
  );
}
