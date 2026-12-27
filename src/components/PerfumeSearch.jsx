import { useEffect, useId, useMemo, useRef, useState } from "react";
import fragrances from "../data/fragrances.json";
import perf from "../data/performance.json";
import { buildIndex, search } from "../lib/search.js";
import Icon from "./Icon.jsx";

const byId = Object.fromEntries(fragrances.map((f) => [f.id, f])), index = buildIndex(fragrances, (id) => perf[id].votes);

/** Search box with its list always open underneath. Arrow keys move, Enter picks. */
export default function PerfumeSearch({ seed, onPick, autoFocus }) {
  const [text, setText] = useState(""), [at, setAt] = useState(-1), list = useRef(null), box = useRef(null), id = useId();
  const found = useMemo(() => search(index, text), [text]), typed = text.trim().length > 0;
  useEffect(() => { if (autoFocus) box.current?.focus({ preventScroll: true }); }, [autoFocus]);
  useEffect(() => { list.current?.querySelector('[data-at="true"]')?.scrollIntoView({ block: "nearest" }); }, [at]);
  const pick = (x) => { if (!x) return; setText(""); setAt(-1); onPick(x); };
  const key = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(0, Math.min(found.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); }
    else if (e.key === "Enter") { e.preventDefault(); if (typed || at >= 0) pick(found[Math.max(0, at)]); }
    else if (e.key === "Escape" && text) { e.stopPropagation(); setText(""); setAt(-1); }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="relative shrink-0">
        <input ref={box} type="text" role="combobox" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck="false" className="search-field pr-10" placeholder="Name or brand" aria-label="Search for a perfume by name or brand"
          aria-expanded="true" aria-controls={`${id}list`} aria-autocomplete="list" aria-activedescendant={at >= 0 ? `${id}${at}` : undefined} value={text} onChange={(e) => { setText(e.target.value); setAt(-1); list.current?.scrollTo(0, 0); }} onKeyDown={key} />
        {text && <button type="button" onClick={() => { setText(""); setAt(-1); box.current?.focus(); }} aria-label="Clear search" className="absolute right-0 top-0 grid h-[42px] w-10 place-items-center"><Icon name="close" size={15} /></button>}
      </div>
      <p role="status" className="m-0 shrink-0 px-1 text-[13px] text-[var(--muted)]">{!typed ? `All ${fragrances.length}, best known first` : found.length ? `${found.length} found` : `Nothing here matches "${text.trim()}". Try part of the name, or the brand.`}</p>
      <ul ref={list} id={`${id}list`} role="listbox" aria-label="Perfumes" className="scroll-thin m-0 min-h-0 flex-1 list-none overflow-y-auto overscroll-contain p-0">
        {found.map((x, i) => (
          <li key={x} id={`${id}${i}`} role="option" aria-selected={x === seed} data-perfume={x} data-at={i === at} onClick={() => pick(x)} className={`grid cursor-pointer grid-cols-[34px_1fr] items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-white/10 pointer-coarse:py-1.5 ${i === at ? "bg-white/12 outline outline-1 outline-[var(--accent)]" : ""} ${x === seed ? "bg-[color-mix(in_srgb,var(--accent)_20%,transparent)]" : ""}`}>
            <img src={byId[x].imageUrl} alt="" loading="lazy" className="h-[38px] w-[34px] object-contain" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
            <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{byId[x].name}</span><span className="block truncate text-[13px] text-[var(--muted)]">{byId[x].brand}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
