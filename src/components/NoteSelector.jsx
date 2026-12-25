import { useRef } from "react";
import NotePhoto from "./NotePhoto.jsx";
import Icon from "./Icon.jsx";
import { MAX_NOTES } from "../config.js";
import { useDiscovery } from "../state/discovery.jsx";

const LAYERS = [[null, "Any"], ["top", "Top"], ["heart", "Heart"], ["base", "Base"]];

/** Click picks a note, right-click or double-click excludes it. A picked note gets a switch for where it must sit. */
export default function NoteSelector({ notes, onExclude }) {
  const { selected, excluded, layers, toggle, setLayer, clear } = useDiscovery(), full = selected.length >= MAX_NOTES;
  const ban = (e, n) => { e.preventDefault(); onExclude(n, e.currentTarget.closest("[data-note]")); };
  // The first click of a double-click opens the note's switch and moves the rows, so the second one is
  // recognised by place and time, and counts for the note that was clicked first.
  const last = useRef(null);
  const second = (e) => {
    if (!e.detail) return; // keyboard
    const was = last.current, row = e.target.closest("[data-note]");
    if (was && e.timeStamp - was.t < 450 && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 6) {
      e.stopPropagation(); last.current = null;
      if (!was.out) onExclude(was.name, was.row); // on an excluded note the first click already allowed it again
      return;
    }
    const name = e.target.closest("[data-pick]") && row?.dataset.note;
    last.current = name ? { name, row, out: excluded.includes(name), t: e.timeStamp, x: e.clientX, y: e.clientY } : null;
  };
  return (
    <aside data-ui className="panel absolute bottom-4 left-4 top-[70px] z-20 flex w-[176px] flex-col py-2" aria-label="Choose notes">
      <div className="flex h-7 shrink-0 items-center justify-between px-3.5 text-[14px]">
        <span className="font-semibold">{selected.length ? `${selected.length} of ${MAX_NOTES} notes` : "Pick 1 to 3"}</span>
        {selected.length > 0 && <button type="button" onClick={clear} className="rounded px-1 text-[13px] text-[var(--accent)] hover:underline">Clear</button>}
      </div>
      <div className="scroll-thin flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-1.5 pt-0.5" onClickCapture={second}>
        {Object.entries(notes).map(([name, note]) => {
          const on = selected.includes(name), out = excluded.includes(name), locked = !on && !out && full;
          return (
            <div key={name} data-note={name} className={`note-row group ${on ? "is-on" : ""}`} style={{ "--sun": note.color }} onContextMenu={(e) => ban(e, name)}>
              <div className="relative flex items-center">
                <button type="button" data-pick aria-pressed={on} aria-disabled={locked || undefined} aria-label={out ? `${name}, excluded` : name}
                  onClick={() => { if (out) return onExclude(name); if (!locked) toggle(name); }}
                  className={`flex min-h-[29px] flex-1 items-center gap-2.5 rounded-lg px-1.5 text-left text-[14px] ${out ? "text-[#ff9a9a] line-through decoration-2" : on ? "font-semibold text-white" : locked ? "cursor-not-allowed opacity-40" : "hover:bg-white/8"}`}>
                  <span className="relative h-[23px] w-[23px] shrink-0 rounded-full" style={{ boxShadow: on ? `0 0 0 2px ${note.color}, 0 0 12px ${note.color}` : "none", filter: out ? "grayscale(1) brightness(.5)" : "none" }}><NotePhoto note={note} /></span>
                  {out && <span className="absolute left-1.5 grid h-[23px] w-[23px] place-items-center text-[#ff5d5d]"><Icon name="close" size={21} /></span>}
                  {name}
                </button>
                <button type="button" onClick={(e) => ban(e, name)} title={out ? `Allow ${name} again` : `Exclude ${name}`} aria-label={out ? `Allow ${name} again` : `Exclude ${name}`} className={`absolute right-1 grid h-6 w-6 place-items-center rounded-md hover:bg-white/15 hover:text-[#ff8080] focus-visible:opacity-100 ${out ? "text-[#ff8080]" : "text-[var(--muted)] opacity-0 group-hover:opacity-100"}`}><Icon name={out ? "back" : "ban"} size={15} /></button>
              </div>
              {on && (
                <div className="mx-1 mb-1 mt-0.5 grid grid-cols-4 rounded-md bg-black/35 p-0.5 text-[12px]" role="group" aria-label={`Where ${name} must sit`}>
                  {LAYERS.map(([key, label]) => { const at = (layers[name] ?? null) === key; return <button key={label} type="button" aria-pressed={at} onClick={() => setLayer(name, key)} className={`rounded py-0.5 ${at ? "bg-[color-mix(in_srgb,var(--sun)_75%,white)] font-semibold text-black" : "text-[var(--ink)] hover:bg-white/12"}`}>{label}</button>; })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
