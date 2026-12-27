import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import fragrances from "../data/fragrances.json";
import notes from "../data/notes.json";
import perf from "../data/performance.json";
import { SHOWN_SIMILAR, SHOWN_SIMILAR_PHONE, SIMILAR } from "../config.js";
import { inBudget, ringOf } from "../lib/fit.js";
import { dominantNote } from "../lib/matching.js";
import { noteWeights, sharesText, similarTo } from "../lib/similar.js";
import { similarLayout } from "../lib/similarLayout.js";
import { shareOrCopy, withBottle, writeLike } from "../lib/shareLink.js";
import { RAIL, similarStage } from "../lib/stage.js";
import { useDiscovery } from "../state/discovery.jsx";
import { useCamera } from "../hooks/useCamera.js";
import { useGravitySim } from "../hooks/useGravitySim.js";
import { prefersReducedMotion, useViewport } from "../hooks/useViewport.js";
import Bottle from "../components/Bottle.jsx";
import { BudgetButton, BudgetSheet } from "../components/Budget.jsx";
import CompareView from "../components/CompareView.jsx";
import HoverCard from "../components/HoverCard.jsx";
import Icon from "../components/Icon.jsx";
import OrbitRings, { RingLabels } from "../components/OrbitRings.jsx";
import PerfumeSearch from "../components/PerfumeSearch.jsx";
import { PhoneTop, Sheet } from "../components/Phone.jsx";
import SimilarList from "../components/SimilarList.jsx";
import TopBar from "../components/TopBar.jsx";
import OrbitCanvas from "./OrbitCanvas.jsx";
import SpaceCanvas from "./SpaceCanvas.jsx";

const byId = Object.fromEntries(fragrances.map((f) => [f.id, f])), weights = noteWeights(fragrances), NONE = [], PLAIN = "#c9d3ff";
const tint = Object.fromEntries(fragrances.map((f) => [f.id, notes[dominantNote(f, notes)]?.color ?? PLAIN]));
const noteColors = Object.fromEntries([...weights.keys()].map((n) => [n, notes[n] ?? { color: PLAIN }])); // notes without a sun of their own get a plain tint
const CLOSE_DELAY = 140, LOCK_MS = 1150;

/** The chosen perfume, in a globe like the note suns. The glow around it is drawn by the 3D backdrop. from: the bottle it was a moment ago, so it glides to the middle from there. */
function PerfumeSun({ fragrance: f, sun, color, named, from }) {
  return (
    <motion.div className="absolute left-0 top-0 z-[5]" data-seed={f.id} style={{ "--sun": color, width: sun.r * 2, height: sun.r * 2 }}
      initial={from ? { x: from.x - sun.r, y: from.y - sun.r, scale: from.size / (sun.r * 2), opacity: 1 } : { x: sun.x - sun.r, y: sun.y - sun.r, scale: 0, opacity: 0 }} animate={{ x: sun.x - sun.r, y: sun.y - sun.r, scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 130, damping: 20 }}>
      <div className="corona" />
      <div className="perfume-globe"><img src={f.imageUrl} alt="" draggable="false" /></div>
      {named && <div className="pointer-events-none absolute inset-x-0 bottom-[3%] grid place-items-center"><span className="max-w-[190px] truncate rounded-full bg-black/75 px-2.5 py-0.5 text-[13px] font-semibold text-white">{f.name}</span></div>}
    </motion.div>
  );
}

export default function Similar({ arrived, seed, setSeed, link, onSwitch, onHangar, onShelf }) {
  const { shelf, filter } = useDiscovery(), view = useViewport(), { compact, short } = view, caps = compact ? SHOWN_SIMILAR_PHONE : SHOWN_SIMILAR, stage = useMemo(() => similarStage(view), [view]);
  const root = useRef(null), world = useRef(null), fragrance = byId[seed];

  // ---- who is alike, and where they go ----
  const all = useMemo(() => similarTo(seed, fragrances, weights).filter((m) => inBudget(m.fragrance, filter.budget)), [seed, filter.budget]), most = Math.min(all.length, caps.most);
  const choice = `${compact}|${seed}|${filter.budget}`, [more, setMore] = useState({ choice, limit: caps.first }), limit = more.choice === choice ? more.limit : caps.first;
  const shared = link?.id === seed ? link.open : null; // the bottle a shared link points at is always on the map
  const near = useMemo(() => withBottle(all.slice(0, limit), all, shared), [all, limit, shared]);
  const layout = useMemo(() => { const l = similarLayout(near, stage); return seed ? l : { ...l, suns: [], mode: 0 }; }, [near, stage, seed]);
  const ring = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n.ring])), [layout]);
  const matches = useMemo(() => near.map((m) => ({ ...m, full: ring.get(m.id) === 0, count: 2 })), [near, ring]);
  const color = tint[seed] ?? PLAIN, colorOf = useCallback((m) => notes[m.shared.find((s) => notes[s.note])?.note]?.color ?? tint[m.id], []);
  const showMore = () => setMore({ choice, limit: limit >= most ? caps.first : Math.min(caps.most, limit + caps.more) });

  // ---- the open card ----
  const [open, setOpen] = useState(null), [pinned, setPinned] = useState(false), [lit, setLit] = useState(null), [panel, setPanel] = useState(compact && !seed ? "search" : null);
  const pinnedRef = useRef(false), timer = useRef(null), again = useRef(false), still = useRef(true), from = useRef(null), title = useRef(null);
  const sim = useGravitySim(layout, open?.id ?? null), { register, getPosition } = sim;
  const cancel = useCallback(() => clearTimeout(timer.current), []);
  const close = useCallback(() => { cancel(); pinnedRef.current = false; setPinned(false); setOpen(null); }, [cancel]);
  const camera = useCamera(root, world, view, useCallback(() => { again.current = true; close(); }, [close])), { cam, settled, toScreen, toWorld, flyTo, reset } = camera;
  const show = useCallback((id) => { cancel(); const p = getPosition(id); if (p) setOpen((o) => (o?.id === id ? o : { id, ...toScreen(p), size: p.size * cam.current.k })); }, [cancel, getPosition, toScreen, cam]);
  const pin = useCallback((id) => { if (compact) setPanel(null); show(id); pinnedRef.current = true; setPinned(true); }, [show, compact]);
  const visit = useCallback((id) => { const p = getPosition(id); if (!p) return; flyTo(p, compact ? undefined : 1.7); setTimeout(() => pin(id), prefersReducedMotion() ? 40 : 1250); }, [getPosition, flyTo, compact, pin]);
  useEffect(() => { close(); setLit(null); }, [layout, close]);

  // ---- comparing: with the chosen perfume from a card, or any two bottles by dragging ----
  const [pair, setPair] = useState(null), [drag, setDrag] = useState(null);
  const compareTwo = useCallback((a, b) => { close(); sim.lock(a, b); setPair({ a, b, open: false }); setTimeout(() => setPair((p) => (p?.a === a && p.b === b ? { ...p, open: true } : p)), prefersReducedMotion() ? 0 : LOCK_MS); }, [close, sim.lock]);
  const endCompare = useCallback(() => { sim.unlock(); setPair(null); }, [sim.unlock]);
  const live = useRef({}), handlersRef = useRef(null); live.current = { drag, pair };
  const handlers = useMemo(() => ({
    onEnter: (id) => { if (still.current) { again.current = true; return; } if (pinnedRef.current || live.current.drag || live.current.pair) return; if (settled()) { again.current = false; show(id); } else again.current = true; },
    onOver: (id) => { if (again.current) handlersRef.current.onEnter(id); },
    onLeave: () => { if (!pinnedRef.current) { cancel(); timer.current = setTimeout(() => setOpen(null), CLOSE_DELAY); } },
    onPick: (id) => { if (!live.current.pair && !camera.dragged.current) pin(id); },
    onDragStart: (id) => { if (camera.dragged.current) return false; camera.busy.current = true; close(); setDrag({ id, target: null }); },
    onDrag: (id, x, y) => { sim.drag(id, toWorld({ x, y })); const target = sim.under(id); setDrag((s) => (s && s.target !== target ? { ...s, target } : s)); },
    onDrop: (id, cancelled) => { camera.busy.current = false; const target = cancelled ? null : sim.under(id); setDrag(null); if (target) compareTwo(id, target); else sim.release(id); },
  }), [show, cancel, pin, close, settled, toWorld, camera.dragged, camera.busy, sim.drag, sim.under, sim.release, compareTwo]);
  handlersRef.current = handlers;
  // a bottle that arrives under a resting mouse does not open its card: the mouse or a key has to move first
  useEffect(() => { const move = () => { still.current = false; }; for (const e of ["pointermove", "keydown"]) window.addEventListener(e, move, true); return () => { for (const e of ["pointermove", "keydown"]) window.removeEventListener(e, move, true); }; }, []);
  // arriving with a perfume already chosen: a screen reader starts at the title, not at the top of the page
  useEffect(() => { if (arrived && seed && document.activeElement === document.body) title.current.focus({ preventScroll: true }); }, [arrived, seed]);
  const noHole = useCallback(() => null, []);

  // ---- choosing, sharing, keys ----
  const pick = useCallback((id) => { reset(); setPanel(null); setSeed(id); }, [reset, setSeed]);
  const choose = useCallback((id) => { from.current = null; pick(id); }, [pick]);
  // "Find similar" on a card: that bottle becomes the middle of the map
  const recentre = useCallback((id) => { from.current = getPosition(id); still.current = true; close(); pick(id); title.current.focus({ preventScroll: true }); }, [getPosition, close, pick]);
  const [say, setSay] = useState(null), tell = (text) => { const t = { text }; setSay(t); setTimeout(() => setSay((s) => (s === t ? null : s)), 3600); };
  const share = async (id = null) => { const url = window.location.origin + window.location.pathname + writeLike(seed, id), r = await shareOrCopy({ url, title: "outofyourfragrance", text: `Fragrances like ${fragrance.name} by ${fragrance.brand}` }); if (r === "copied") tell("Link copied"); if (r === "failed") { window.history.replaceState(null, "", url); tell("Copying is blocked here. The link is in the address bar."); } };
  // the address keeps a shared link until another perfume is chosen or the visitor leaves
  const clean = useRef(!link); useEffect(() => { if (!clean.current && seed !== link.id) { clean.current = true; window.history.replaceState(null, "", window.location.pathname); } }, [seed, link]);
  useEffect(() => () => { if (new URLSearchParams(window.location.search).has("like")) window.history.replaceState(null, "", window.location.pathname); }, []);
  const [waiting, setWaiting] = useState(shared), visitRef = useRef(null); visitRef.current = compact ? visit : pin;
  useEffect(() => { if (!waiting) return; const t = setTimeout(() => { visitRef.current(waiting); setWaiting(null); }, prefersReducedMotion() ? 300 : 1500); return () => clearTimeout(t); }, [waiting]);
  useEffect(() => {
    const key = (e) => { if (e.key !== "Escape") return; if (live.current.pair) endCompare(); else if (pinnedRef.current) close(); else setPanel(null); };
    window.addEventListener("keydown", key); return () => { window.removeEventListener("keydown", key); clearTimeout(timer.current); };
  }, [close, endCompare]);
  const roomy = useRef(false);
  useEffect(() => { if (compact) return; if (panel === "results") { roomy.current = true; camera.makeRoom(350); } else if (roomy.current) { roomy.current = false; reset(9); } }, [panel, compact, camera.makeRoom, reset]);

  // ---- what the canvases draw ----
  const active = open && matches.find((m) => m.id === open.id);
  const suns = useMemo(() => layout.suns.map((s) => ({ name: seed, color, power: 1, ...s })), [layout, seed, color]);
  const info = useMemo(() => new Map(matches.map((m) => [m.id, { ...ringOf(perf[m.id]), color: colorOf(m), full: m.full, owned: shelf.owned.includes(m.id), dim: !!lit && lit !== m.id, active: open?.id === m.id || lit === m.id || drag?.target === m.id }])), [matches, colorOf, shelf.owned, lit, open?.id, drag?.target]);
  const links = useMemo(() => { const m = open && matches.find((x) => x.id === open.id); if (pair && byId[pair.b] && pair.a !== seed) return [{ a: { id: pair.a }, b: { id: pair.b }, from: "#7fd4ff", to: "#ffbd80", alpha: 0.9, width: 2 }]; return m && layout.suns[0] ? [{ a: layout.suns[0], b: { id: m.id }, from: color, to: "#ffffff", alpha: 0.8, width: 1.6 }] : NONE; }, [open, matches, pair, seed, layout, color]);
  const saved = new Set(Object.values(shelf).flat()).size, status = seed ? `${matches.length} similar` : "", canFold = limit > caps.first && all.length > caps.first, hidden = Math.max(0, most - matches.length);
  const banner = drag ? (drag.target ? `Let go to compare with ${byId[drag.target].name}` : "Drop it on another bottle to compare") : say?.text;
  const listButton = () => setPanel((p) => (p === "results" ? null : "results"));

  return (
    <main ref={root} className="realm" data-realm={SIMILAR.id} onClick={() => { if (camera.dragged.current) camera.dragged.current = false; else close(); }}>
      <h1 ref={title} tabIndex={-1} className="sr-only">{fragrance ? `Fragrances similar to ${fragrance.name} by ${fragrance.brand}` : "Start from a perfume you love"}</h1>
      <SpaceCanvas width={view.width} height={view.height} realm={SIMILAR.id} suns={suns} cam={cam} />
      <OrbitCanvas width={view.width} height={view.height} cam={cam} positions={sim.positions} info={info} links={links}>
        <div ref={world} data-world className="absolute left-0 top-0 origin-top-left" style={{ width: 0, height: 0 }}>
          {seed && <OrbitRings layout={layout} notes={[{ color }]} width={view.width} height={view.height} />}
          <AnimatePresence>{seed && <PerfumeSun key={seed} fragrance={fragrance} sun={layout.suns[0]} color={color} named={!compact} from={from.current} />}</AnimatePresence>
          <AnimatePresence>
            {matches.map((m, i) => ring.has(m.id) && <Bottle key={m.id} match={m} size={layout.size} color={tint[m.id]} active={open?.id === m.id} dim={info.get(m.id).dim} top={i === 0} held={drag?.id === m.id} target={drag?.target === m.id || lit === m.id} register={register} holeFor={noHole} handlers={handlers} />)}
          </AnimatePresence>
          {seed && <RingLabels rings={layout.rings} />}
        </div>
      </OrbitCanvas>
      {!seed && (
        <div className="pointer-events-none absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: (stage.x0 + stage.x1) / 2, top: (stage.y0 + stage.y1) / 2 }}>
          {(compact ? [340, 260] : [620, 440, 280]).map((s) => <span key={s} className="absolute rounded-full border border-[var(--line)]" style={{ width: s, height: s }} />)}
          <p className="m-0 w-[240px] text-center text-[20px] font-medium leading-snug">Pick a perfume you love to see what smells like it</p>
        </div>
      )}
      <AnimatePresence>
        {active && !pair && !drag && <HoverCard key={open.id} fragrance={active.fragrance} perf={perf[open.id]} at={open} view={view} selected={active.shared.map((s) => s.note)} notes={noteColors} reason={sharesText(active.shared)} pinned={pinned} onEnter={cancel} onLeave={handlers.onLeave} onCompare={(id) => { close(); setPair({ a: seed, b: id, open: true }); }} onClose={close} onShare={() => share(open.id)} onSimilar={recentre} />}
      </AnimatePresence>

      {compact ? (
        <>
          <PhoneTop short={short} realm={SIMILAR.id} onSwitch={onSwitch} onHangar={onHangar} onShelf={onShelf} shelfCount={saved} status={status} filtered={!!filter.budget} onResults={() => { close(); listButton(); }} hidden={hidden} step={caps.more} canFold={canFold} onMore={showMore} count={0} />
          <nav data-ui aria-label="Controls" className={`panel absolute z-20 flex items-center ${short ? "bottom-2 right-2 top-[58px] w-[64px] flex-col gap-2 !rounded-[32px] p-[6px]" : "inset-x-2 bottom-2 mx-auto h-[64px] max-w-[560px] gap-2 !rounded-full p-1.5"}`}>
            <button type="button" data-open-search onClick={() => { close(); setPanel("search"); }} aria-label={seed ? `${fragrance.name}. Change perfume` : "Pick a perfume"} className={`flex min-w-0 flex-1 items-center rounded-full font-semibold ${short ? "min-h-0 w-full flex-col justify-center gap-1.5 text-[12px]" : "h-full gap-2.5 pl-1 text-left text-[15px]"}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[var(--accent)] text-[var(--accent)]">{seed ? <img src={fragrance.imageUrl} alt="" className="h-8 w-8 object-contain" /> : <Icon name="search" size={18} />}</span>
              {short ? <span className="text-center leading-tight">{seed ? "Change" : "Pick a perfume"}</span> : <span className="min-w-0 leading-tight"><span className="block truncate">{seed ? fragrance.name : "Pick a perfume"}</span>{seed && <span className="block text-[13px] font-normal text-[var(--accent)]">Change perfume</span>}</span>}
            </button>
            {seed && <button type="button" data-share aria-label="Share this view" onClick={() => share()} className="chip !h-[50px] !w-[50px] shrink-0 justify-center !p-0"><Icon name="share" size={20} /></button>}
          </nav>
          {seed && <BudgetButton className={short ? "bottom-2 left-2" : "bottom-[80px] left-2"} onOpen={() => { close(); setPanel("budget"); }} />}
          <AnimatePresence>{panel === "budget" && <BudgetSheet key="budget" onClose={() => setPanel(null)} />}{panel === "search" && <Sheet key="search" name="search" label="Start from a perfume you love" onClose={() => setPanel(null)}><div className="flex h-[min(52dvh,430px)] flex-col short:h-[calc(100dvh-110px)]"><PerfumeSearch seed={seed} onPick={choose} /></div></Sheet>}</AnimatePresence>
        </>
      ) : (
        <>
          <aside data-ui className="panel absolute bottom-4 left-4 top-[70px] z-20 flex flex-col p-3" style={{ width: RAIL }} aria-label="Choose a perfume"><h2 className="m-0 mb-2 px-1 text-[15px] font-semibold">Start from a perfume you love</h2><PerfumeSearch seed={seed} onPick={choose} autoFocus={arrived && !seed} /></aside>
          {seed && <button type="button" data-ui data-share aria-label="Share this view" onClick={(e) => { e.stopPropagation(); share(pinned ? open?.id : null); }} className="chip absolute right-4 top-[65px] z-20"><Icon name="share" size={16} />Share</button>}
          <TopBar realm={SIMILAR.id} onSwitch={onSwitch} onHangar={onHangar} onShelf={onShelf} shelfCount={saved} status={status} hidden={hidden} canFold={canFold} onMore={showMore} open={panel === "results"} filtered={!!filter.budget} onResults={listButton} />
        </>
      )}
      {camera.moved && <button type="button" data-ui className={compact ? `chip absolute z-20 !h-11 ${short ? `bottom-2 ${filter.budget ? "left-[130px]" : "left-[60px]"}` : "bottom-[80px] right-2"}` : "chip absolute top-[65px] z-20"} style={compact ? undefined : { left: RAIL + 30 }} onClick={(e) => { e.stopPropagation(); close(); reset(); }}><Icon name="target" size={16} />Full view</button>}
      <AnimatePresence>{panel === "results" && seed && <SimilarList key="list" name={fragrance.name} matches={matches} hidden={hidden} step={caps.more} onMore={showMore} compact={compact} onPoint={setLit} onPick={(id) => { setLit(null); setPanel(null); visit(id); }} onClose={() => { setLit(null); setPanel(null); }} />}</AnimatePresence>
      <AnimatePresence>{banner && <motion.p key="banner" role="status" className="panel pointer-events-none absolute bottom-7 left-1/2 z-40 m-0 px-4 py-2 text-[15px] max-lg:bottom-[84px] max-lg:w-max max-lg:max-w-[92vw] max-lg:text-center" style={{ x: "-50%" }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>{banner}</motion.p>}</AnimatePresence>
      <AnimatePresence>{pair?.open && <CompareView key="compare" a={byId[pair.a]} b={byId[pair.b]} pa={perf[pair.a]} pb={perf[pair.b]} notes={notes} onClose={endCompare} />}</AnimatePresence>
    </main>
  );
}
