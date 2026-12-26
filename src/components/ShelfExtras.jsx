import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import fragrances from "../data/fragrances.json";
import notes from "../data/notes.json";
import perf from "../data/performance.json";
import { lastingWord, projectionWord, SEASONS } from "../lib/fit.js";
import { scentProfile } from "../lib/profile.js";
import { exportName, exportShelf, mergeShelf, readShelfFile, removeAdded } from "../lib/shelfFile.js";
import { sentence } from "../lib/shareLink.js";
import { rankToday, seasonOf, timeOf, wearReason } from "../lib/wear.js";
import { useDiscovery } from "../state/discovery.jsx";
import Icon from "./Icon.jsx";

const byId = Object.fromEntries(fragrances.map((f) => [f.id, f])), known = new Set(fragrances.map((f) => f.id));
const cap = (s) => s[0].toUpperCase() + s.slice(1), bottles = (n) => `${n} bottle${n === 1 ? "" : "s"}`;
const TITLE = "m-0 text-[18px] font-semibold text-white", SOFT = "m-0 text-[14px] text-[var(--muted)]", BUTTON = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[var(--line)] px-3.5 text-[14px] font-medium hover:bg-white/8 pointer-coarse:min-h-11";

const Choice = ({ label, options, value, onPick }) => (
  <div role="group" aria-label={label} className="flex rounded-full bg-black/35 p-1">
    {options.map((o) => <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} className={`min-h-8 flex-1 rounded-full px-2.5 text-[13px] font-semibold pointer-coarse:min-h-11 ${value === o ? "bg-[var(--accent)] text-[var(--bg0)]" : "text-[var(--muted)] hover:text-white"}`}>{cap(o)}</button>)}
  </div>
);

/** One bottle for right now, from the ones the visitor owns. */
function Today({ owned }) {
  const [now] = useState(() => new Date()), [sky, setSky] = useState(() => ({ season: seasonOf(now), time: timeOf(now) })), [turn, setTurn] = useState(0);
  const list = useMemo(() => rankToday(owned, perf, sky, now), [owned, sky, now]), pick = list[turn % Math.max(1, list.length)], f = pick && byId[pick.id], p = pick && perf[pick.id];
  const set = (k) => (v) => { setTurn(0); setSky((s) => ({ ...s, [k]: v })); };
  return (
    <section aria-labelledby="wear-title" data-wear>
      <h3 id="wear-title" className={TITLE}>What should I wear today?</h3>
      {!f ? <p className={`${SOFT} mt-2`}>Mark the bottles you have as Owned on their cards. Your pick for the day shows up here.</p> : (
        <>
          <div className="mt-3 grid gap-2"><Choice label="Season" options={SEASONS} value={sky.season} onPick={set("season")} /><Choice label="Time" options={["day", "night"]} value={sky.time} onPick={set("time")} /></div>
          <div aria-live="polite" className="mt-4 grid justify-items-center text-center" data-pick={f.id}>
            <motion.div key={f.id} className="wear-stand" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}><img src={f.imageUrl} alt="" /></motion.div>
            <p className="m-0 mt-3 text-[21px] font-semibold leading-tight text-white">{f.name}</p><p className="m-0 mt-0.5 text-[15px] text-[var(--muted)]">{f.brand}</p>
            <p className="m-0 mt-2.5 max-w-[34ch] text-[15px]">{wearReason(p, sky, pick.fits)}</p>
            <p className={`${SOFT} mt-1.5 flex flex-wrap justify-center gap-x-4`}>{[["Lasts", lastingWord(p.longevity)], ["Projects", projectionWord(p.sillage)]].map(([k, v]) => <span key={k}>{k} <span className="text-[var(--ink)]">{v}</span></span>)}</p>
          </div>
          {list.length > 1 && <div className="mt-3 text-center"><button type="button" className={BUTTON} onClick={() => setTurn((t) => t + 1)}>Show another</button></div>}
        </>
      )}
    </section>
  );
}

/** How many of the bottles share something: a star on each line, further right for more, joined up like a constellation. */
function StarLines({ rows, total }) {
  const H = 34, x = (n) => (n / total) * 100;
  return (
    <div className="grid grid-cols-[92px_1fr_auto] gap-x-3 text-[14px]">
      <ul className="m-0 list-none p-0">{rows.map((r) => <li key={r.name} className="flex items-center" style={{ height: H }}><span className="leading-tight">{cap(r.name)}</span><span className="sr-only">, {r.count} of {bottles(total)}</span></li>)}</ul>
      <div className="relative mx-2" aria-hidden="true" style={{ height: H * rows.length }}>
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 100 ${H * rows.length}`} preserveAspectRatio="none">
          {rows.map((r, i) => <line key={r.name} x1="0" x2="100" y1={(i + 0.5) * H} y2={(i + 0.5) * H} stroke="rgb(255 255 255 / .13)" vectorEffect="non-scaling-stroke" />)}
          <polyline points={rows.map((r, i) => `${x(r.count)},${(i + 0.5) * H}`).join(" ")} fill="none" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        {rows.map((r, i) => <span key={r.name} className="star-point" style={{ left: `${x(r.count)}%`, top: (i + 0.5) * H }} />)}
      </div>
      <div aria-hidden="true">{rows.map((r) => <span key={r.name} className="flex items-center justify-end tabular-nums text-[var(--muted)]" style={{ height: H }}>{r.count} of {total}</span>)}</div>
    </div>
  );
}

function Profile({ shelf }) {
  const p = useMemo(() => scentProfile(shelf, byId, perf), [shelf]);
  if (!p) return <section aria-labelledby="profile-title" data-profile><h3 id="profile-title" className={TITLE}>Your scent profile</h3><p className={`${SOFT} mt-2`}>Mark bottles as Owned or Favorite on their cards to see what they have in common.</p></section>;
  const suits = p.seasons.filter((s) => s.count), gaps = p.seasons.filter((s) => !s.count);
  return (
    <section aria-labelledby="profile-title" data-profile>
      <h3 id="profile-title" className={TITLE}>Your scent profile</h3>
      <p className={`${SOFT} mt-1`}>From {p.from === "wish" ? `the ${bottles(p.total)} on your wishlist` : `the ${bottles(p.total)} you own or marked as a favorite`}</p>
      <p className="m-0 mb-1.5 mt-3 text-[16px] font-medium text-white">Mostly {sentence(p.accords.slice(0, 3).map((a) => a.name))}</p>
      <StarLines rows={p.accords} total={p.total} />
      <h4 className="m-0 mb-2 mt-5 text-[15px] font-semibold">{p.total > 1 && p.notes[0].count > 1 ? "Notes you come back to" : "Strongest notes"}</h4>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">{p.notes.map((n) => <li key={n.name} className="flex items-center gap-1.5 rounded-full bg-white/8 py-1 pl-2.5 pr-3 text-[14px]"><span className="h-2.5 w-2.5 rounded-full" style={{ background: notes[n.name]?.color ?? "#c9d3ff" }} />{n.name}{n.count > 1 && <span className="text-[13px] text-[var(--muted)]">in {n.count}</span>}</li>)}</ul>
      <h4 className="m-0 mb-1 mt-5 text-[15px] font-semibold">Seasons you have covered</h4>
      <StarLines rows={p.seasons} total={p.total} />
      {gaps.length > 0 && suits.length > 0 && <p className={`${SOFT} mt-1.5`}>Nothing here is a natural fit for {sentence(gaps.map((s) => s.name))}.</p>}
    </section>
  );
}

/** Saving the shelf to a file, and adding one back. */
function Copies({ shelf, setShelf }) {
  const [say, setSay] = useState(null), file = useRef(null), again = useRef(null), count = new Set(Object.values(shelf).flat()).size; // say: { text, added? }
  const save = () => {
    const now = new Date(), url = URL.createObjectURL(new Blob([exportShelf(shelf, now)], { type: "application/json" })), a = document.createElement("a");
    a.href = url; a.download = exportName(now); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); setSay({ text: `Exported ${bottles(count)}.` });
  };
  const load = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    const got = f.size < 1e6 ? readShelfFile(await f.text().catch(() => ""), known) : null; if (!got) { setSay({ text: "That isn't an exported shelf. Your shelf hasn't changed." }); return; }
    const { shelf: next, added } = mergeShelf(shelf, got.shelf), n = new Set(added.map((a) => a.id)).size, same = new Set(Object.values(got.shelf).flat()).size - n, left = got.unknown ? ` ${got.unknown === 1 ? "1 isn't" : `${got.unknown} aren't`} on this site.` : "";
    if (n) setShelf(next);
    setSay({ text: (n ? `Added ${bottles(n)}.${same ? ` ${same} already here.` : ""}` : same ? "Everything in that file is already on your shelf." : "There are no bottles to add in that file.") + left, added: n ? added : null });
  };
  return (
    <section aria-labelledby="copy-title" data-copies className="border-t border-[var(--line)] pt-4">
      <h3 id="copy-title" className={TITLE}>Keep a copy</h3>
      <p className={`${SOFT} mt-1 max-w-[62ch]`}>Your shelf lives in this browser only. Export it to a file to back it up or move it to another device. Importing adds bottles and never removes any.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={`${BUTTON} disabled:opacity-45`} disabled={!count} onClick={save}>Export shelf</button>
        <button ref={again} type="button" className={BUTTON} onClick={() => file.current.click()}>Import shelf</button><input ref={file} type="file" accept=".json,application/json" onChange={load} className="hidden" aria-label="Shelf file" />
        <span role="status" className="text-[14px]">{say?.text}</span>{say?.added && <button type="button" className="min-h-10 px-1 text-[14px] font-medium text-[var(--accent)] underline underline-offset-2 pointer-coarse:min-h-11" onClick={() => { setShelf((s) => removeAdded(s, say.added)); setSay({ text: "Import undone." }); again.current.focus(); }}>Undo</button>}
      </div>
    </section>
  );
}

export default function ShelfExtras({ onClose }) {
  const { shelf, setShelf } = useDiscovery(), root = useRef(null);
  useEffect(() => {
    const back = document.activeElement; root.current.focus(); // focus returns to the button that opened this
    return () => back?.focus?.();
  }, []);
  // Escape closes, and Tab stays inside the panel, wherever the focus is
  useEffect(() => {
    const keys = (e) => {
      if (e.key === "Escape") onClose(); if (e.key !== "Tab") return;
      const all = [...root.current.querySelectorAll("button:not(:disabled)")], now = document.activeElement, lost = !root.current.contains(now), edge = e.shiftKey ? all[0] : all.at(-1);
      if (lost || now === edge || (e.shiftKey && now === root.current)) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); }
    };
    window.addEventListener("keydown", keys); return () => window.removeEventListener("keydown", keys);
  }, [onClose]);
  return (
    <motion.div data-ui className="absolute inset-0 z-[45] grid place-items-center bg-[rgb(4_6_18/0.66)] p-4 backdrop-blur-[3px] max-sm:p-2" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Today's pick and scent profile" data-extras className="panel scroll-thin relative max-h-full w-[min(900px,100%)] overflow-y-auto px-7 pb-6 pt-5 outline-none max-sm:px-4" initial={{ y: 14 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10"><Icon name="close" size={19} /></button>
        <div className="grid gap-x-12 gap-y-9 md:grid-cols-[320px_1fr]"><Today owned={shelf.owned} /><Profile shelf={shelf} /></div>
        <div className="mt-7"><Copies shelf={shelf} setShelf={setShelf} /></div>
      </motion.section>
    </motion.div>
  );
}
