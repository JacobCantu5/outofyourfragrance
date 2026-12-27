import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { MAX_NOTES, REALMS } from "../config.js";
import { PRESETS } from "../lib/presets.js";
import { useDiscovery } from "../state/discovery.jsx";
import Icon from "./Icon.jsx";
import NotePhoto from "./NotePhoto.jsx";
import StarDial from "./StarDial.jsx";

const LAYERS = [[null, "Any"], ["top", "Top"], ["heart", "Heart"], ["base", "Base"]];
const SHORT = { men: "Men's", women: "Women's", shared: "Shared" };

/** Panel that slides up from the bottom. Swipe its handle down, or tap the cross, to close it. */
export function Sheet({ label, onClose, children, name }) {
  return (
    <motion.section data-ui data-sheet={name} aria-label={label} className="panel absolute inset-x-2 bottom-2 z-40 mx-auto flex max-h-[min(66dvh,560px)] short:max-h-[calc(100dvh-16px)] max-w-[560px] flex-col p-3 pt-1" initial={{ y: "105%" }} animate={{ y: 0 }} exit={{ y: "105%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}>
      <Handle onClose={onClose} />
      <div className="flex items-center justify-between pb-2"><h2 className="m-0 text-[17px] font-semibold">{label}</h2><button type="button" onClick={onClose} aria-label="Close" className="-mr-1 grid h-11 w-11 place-items-center rounded-xl"><Icon name="close" size={19} /></button></div>
      <div className="scroll-thin min-h-0 overflow-y-auto overscroll-contain">{children}</div>
    </motion.section>
  );
}
function Handle({ onClose }) {
  const from = useRef(null);
  return <div className="-mb-1 grid h-5 touch-none place-items-center" onPointerDown={(e) => { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerUp={(e) => { if (from.current != null && e.clientY - from.current > 40) onClose(); from.current = null; }}><span className="h-1 w-10 rounded-full bg-white/30" /></div>;
}

export function PhoneTop({ short, realm, onSwitch, onHangar, onShelf, shelfCount, status, onResults, filtered, hidden, step, canFold, onMore, mixOn, onMix, layersOn, onLayers, count }) {
  const square = "chip !h-11 !w-11 shrink-0 justify-center !p-0";
  return (
    <header data-ui className={`pointer-events-none absolute inset-x-2 top-2 z-20 [&_button]:pointer-events-auto ${short ? "flex items-center gap-1.5" : "grid gap-1.5"}`}>
      <div className={`flex items-center gap-1.5 ${short ? "w-[42%] shrink-0" : ""}`}>
        <button type="button" onClick={onHangar} className={square} aria-label="Return to hangar"><Icon name="back" size={19} /></button>
        <div className="flex h-11 flex-1 rounded-full border border-[var(--line)] bg-[var(--panel)] p-1" role="group" aria-label="Realm">
          {Object.keys(REALMS).map((id) => <button key={id} type="button" aria-pressed={realm === id} onClick={() => id !== realm && onSwitch(id)} className={`flex-1 rounded-full text-[14px] short:text-[13px] font-semibold ${realm === id ? "bg-[var(--accent)] text-[var(--bg0)]" : "text-[var(--muted)]"}`}>{SHORT[id]}</button>)}
        </div>
        <button type="button" onClick={onShelf} className={`${square} relative`} aria-label={`My shelf, ${shelfCount} saved`}><Icon name="bottle" size={19} />{shelfCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#ffd27a] px-1 text-[12px] font-semibold text-black">{shelfCount}</span>}</button>
      </div>
      {status && (
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button type="button" onClick={onResults} className="chip whitespace-nowrap !h-10 !px-3" data-results-button><span aria-live="polite">{short ? status.replace(/, 0 partial$/, "") : status}</span><span className={filtered ? "text-[#ffd27a]" : ""}><Icon name="list" size={16} /></span></button>
          {(hidden > 0 || canFold) && <button type="button" onClick={onMore} className="chip !h-10 !px-3" data-more>{hidden > 0 ? `+${Math.min(hidden, step)} more` : "Fewer"}</button>}
          <span className="flex-1" />
          {count > 1 && <button type="button" onClick={onMix} aria-pressed={mixOn} aria-label="Mix" className="chip !h-10 !w-10 shrink-0 justify-center !p-0"><Icon name="mix" size={18} /></button>}
          {count === 3 && <button type="button" onClick={onLayers} aria-pressed={layersOn} aria-label="Layering" className="chip !h-10 !w-10 shrink-0 justify-center !p-0"><Icon name="links" size={18} /></button>}
        </div>
      )}
    </header>
  );
}

/** The bar at the bottom: chosen notes, moods and seasons, and Surprise me. */
export function PhoneBar({ short, notes, onNotes, onSky, skyOn, onSurprise }) {
  const { selected } = useDiscovery();
  return (
    <nav data-ui aria-label="Controls" className={`panel absolute z-20 flex items-center ${short ? "bottom-2 right-2 top-[58px] w-[64px] flex-col gap-1.5 !rounded-[32px] p-[6px]" : "inset-x-2 bottom-2 mx-auto h-[64px] max-w-[560px] gap-2 !rounded-full p-1.5"}`}>
      <button type="button" onClick={onNotes} data-open-notes aria-label={selected.length ? `Notes: ${selected.join(", ")}` : "Pick notes"} className={`flex min-w-0 flex-1 items-center rounded-full text-[15px] font-semibold ${short ? "min-h-0 w-full flex-col justify-center gap-1" : "h-full gap-2.5 pl-1 text-left"}`}>
        {selected.length ? <span className={`flex shrink-0 ${short ? "flex-col -space-y-4" : "-space-x-3"}`}>{Array.from({ length: MAX_NOTES }, (_, i) => selected[i] ? <span key={i} className="h-10 w-10 rounded-full" style={{ boxShadow: `0 0 0 2px ${notes[selected[i]].color}` }}><NotePhoto note={notes[selected[i]]} /></span> : !short && <span key={i} className="h-10 w-10 rounded-full border-2 border-dashed border-[var(--line)] bg-[var(--bg0)] max-[359px]:hidden" />)}</span>
          : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-dashed border-[var(--accent)] text-[22px] font-normal text-[var(--accent)]" aria-hidden="true">+</span>}
        <span className={short ? "text-[13px]" : "truncate"}>{selected.length || short ? "Notes" : "Pick notes"}</span>
      </button>
      <button type="button" onClick={onSky} aria-pressed={skyOn} aria-label="Moods and seasons" className={`chip shrink-0 justify-center !p-0 ${short ? "!h-11 !w-11" : "!h-[50px] !w-[50px]"}`}><Icon name="star" size={21} fill={skyOn} /></button>
      <button type="button" onClick={onSurprise} aria-label="Surprise me" className={`shrink-0 bg-[var(--accent)] font-semibold text-[var(--bg0)] ${short ? "h-12 w-full rounded-[26px] text-[12px] leading-tight" : "h-[50px] rounded-full px-3.5 text-[14px]"}`}>Surprise me</button>
    </nav>
  );
}

export function NotesSheet({ notes, onExclude, onClose }) {
  const { selected, excluded, layers, toggle, setLayer, clear } = useDiscovery(), [out, setOut] = useState(false), full = selected.length >= MAX_NOTES;
  return (
    <Sheet label={selected.length ? `${selected.length} of ${MAX_NOTES} notes` : "Pick 1 to 3 notes"} onClose={onClose} name="notes">
      <div className="mb-2.5 flex items-center gap-2">
        <div className="flex flex-1 rounded-full bg-black/35 p-1" role="group" aria-label="What a tap does">{[[false, "Include"], [true, "Leave out"]].map(([v, t]) => <button key={t} type="button" aria-pressed={out === v} onClick={() => setOut(v)} className={`h-9 flex-1 rounded-full text-[14px] font-semibold ${out === v ? (v ? "bg-[#ff8f8f] text-black" : "bg-[var(--accent)] text-[var(--bg0)]") : "text-[var(--muted)]"}`}>{t}</button>)}</div>
        {selected.length > 0 && <button type="button" onClick={clear} className="h-10 px-2 text-[14px] text-[var(--accent)]">Clear</button>}
      </div>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {Object.entries(notes).map(([name, note]) => {
          const on = selected.includes(name), no = excluded.includes(name), locked = !on && !no && !out && full;
          return (
            <button key={name} type="button" data-note-tile={name} aria-pressed={on} aria-disabled={locked || undefined} aria-label={no ? `${name}, left out` : name} onClick={() => { if (out || no) onExclude(name); else if (!locked) toggle(name); }}
              className={`flex h-[68px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 text-center text-[12.5px] ${on ? "font-semibold text-white" : "border-transparent bg-white/5"} ${no ? "text-[#ff9a9a] line-through" : ""} ${locked ? "opacity-40" : ""}`} style={on ? { borderColor: note.color, background: `color-mix(in srgb, ${note.color} 24%, transparent)` } : undefined}>
              <span className="relative h-8 w-8 shrink-0 rounded-full" style={{ filter: no ? "grayscale(1) brightness(.5)" : undefined }}><NotePhoto note={note} /></span><span className="max-w-full leading-tight">{name}</span>
            </button>
          );
        })}
      </div>
      {selected.length > 0 && <div className="mt-3 grid gap-1.5"><p className="m-0 text-[13px] text-[var(--muted)]">Where each note must sit</p>
        {selected.map((n) => <div key={n} className="flex items-center gap-2 text-[14px]" style={{ "--sun": notes[n].color }}><span className="w-[92px] shrink-0 truncate font-semibold">{n}</span><div className="grid flex-1 grid-cols-4 rounded-lg bg-black/35 p-0.5" role="group" aria-label={`Where ${n} must sit`}>{LAYERS.map(([k, t]) => { const at = (layers[n] ?? null) === k; return <button key={t} type="button" aria-pressed={at} onClick={() => setLayer(n, k)} className={`h-9 rounded-md text-[13px] ${at ? "bg-[color-mix(in_srgb,var(--sun)_75%,white)] font-semibold text-black" : ""}`}>{t}</button>; })}</div></div>)}
      </div>}
    </Sheet>
  );
}

export function SkySheet({ mood, onMood, onSurprise, onClose }) {
  return (
    <Sheet label="Moods and seasons" onClose={onClose} name="sky">
      <div className="grid grid-cols-2 gap-1.5">{PRESETS.map((p) => <button key={p.id} type="button" aria-pressed={mood === p.id} onClick={() => onMood(p)} className={`rounded-xl border px-3 py-2 text-left ${mood === p.id ? "border-[var(--accent)] bg-white/12" : "border-transparent bg-white/5"}`}><span className="block text-[15px] font-semibold">{p.label}</span><span className="block text-[13px] text-[var(--muted)]">{p.notes.join(", ")}</span></button>)}</div>
      <div className="mt-3 grid justify-items-center gap-1"><StarDial inline onSurprise={onSurprise} /><p className="m-0 text-center text-[13px] text-[var(--muted)]">Tap a season, the sun or the moon. Bottles that don't suit it fade.</p></div>
    </Sheet>
  );
}

export function MixSheet({ notes, mix, onShare, onStop, onClose }) {
  const { selected } = useDiscovery();
  return (
    <Sheet label="Your mix" onClose={onClose} name="mix">
      <div className="grid gap-1">{selected.map((n, i) => <label key={n} className="grid h-12 grid-cols-[92px_1fr_44px] items-center gap-2 text-[14px] font-semibold" style={{ "--sun": notes[n].color }}><span className="truncate">{n}</span><input type="range" min="0" max="100" value={mix[i]} onChange={(e) => onShare(i, +e.target.value)} aria-label={`${n} share`} className="phone-range" style={{ "--at": `${mix[i]}%` }} /><span className="text-right tabular-nums">{mix[i]}%</span></label>)}</div>
      <button type="button" onClick={onStop} className="mt-1 h-11 w-full rounded-xl text-[14px] text-[var(--accent)]">Turn mix off</button>
    </Sheet>
  );
}
