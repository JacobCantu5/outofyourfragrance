import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import fragrances from "../data/fragrances.json";
import notes from "../data/notes.json";
import perf from "../data/performance.json";
import { REALMS, SHOWN, SHOWN_PHONE } from "../config.js";
import { matchFragrances, topMatches, dominantNote } from "../lib/matching.js";
import { computeLayout, pullToMix } from "../lib/layout.js";
import { stageFor } from "../lib/stage.js";
import { filterOn, fitsSky, passesFilter, ringOf, skyScore } from "../lib/fit.js";
import { mixFit, setShare } from "../lib/mix.js";
import { layeringPairs, pairReason } from "../lib/layering.js";
import { surprise } from "../lib/surprise.js";
import { PRESETS } from "../lib/presets.js";
import { onShelf } from "../lib/shelf.js";
import { withBottle } from "../lib/shareLink.js";
import { useDiscovery } from "../state/discovery.jsx";
import { useGravitySim } from "../hooks/useGravitySim.js";
import { useShareView } from "../hooks/useShareView.js";
import { useCamera } from "../hooks/useCamera.js";
import { prefersReducedMotion, useViewport } from "../hooks/useViewport.js";
import SpaceCanvas from "./SpaceCanvas.jsx";
import OrbitCanvas from "./OrbitCanvas.jsx";
import TopBar from "../components/TopBar.jsx";
import NoteSelector from "../components/NoteSelector.jsx";
import PresetConstellations from "../components/PresetConstellations.jsx";
import StarDial from "../components/StarDial.jsx";
import NoteSun, { MixSlider } from "../components/NoteSun.jsx";
import OrbitRings, { BalanceTicks, RingLabels } from "../components/OrbitRings.jsx";
import Bottle from "../components/Bottle.jsx";
import HoverCard from "../components/HoverCard.jsx";
import ResultsPanel from "../components/ResultsPanel.jsx";
import LayeringPanel from "../components/LayeringPanel.jsx";
import { BudgetButton, BudgetSheet } from "../components/Budget.jsx";
import CompareView from "../components/CompareView.jsx";
import Icon from "../components/Icon.jsx";
import TryExample from "../components/TryExample.jsx";
import WayOut, { emptySpot } from "../components/WayOut.jsx";
import { MixSheet, NotesSheet, PhoneBar, PhoneTop, SkySheet } from "../components/Phone.jsx";

const CLOSE_DELAY = 140, LOCK_MS = 1150, NONE = [];
const byId = Object.fromEntries(fragrances.map((f) => [f.id, f])), noteNames = Object.keys(notes);
const tint = Object.fromEntries(fragrances.map((f) => [f.id, notes[dominantNote(f, notes)]?.color ?? "#c9d3dc"]));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export default function Realm({ realm, link, onSwitch, onHangar, onShelf: openShelf, onSimilar, onFindSimilar }) {
  const d = useDiscovery(), { selected, layers, excluded, mix, sky, filter, layering, shelf } = d;
  const view = useViewport(), { compact, short } = view, caps = compact ? SHOWN_PHONE : SHOWN, stage = useMemo(() => stageFor(view), [view]);
  const root = useRef(null), world = useRef(null);

  // ---- what matches, and where it goes ----
  const shelfForFilter = filter.shelf ? shelf : null; // saving a bottle must not rebuild the map unless the shelf filter is on
  const pool = useMemo(() => fragrances.filter((f) => passesFilter(f, perf[f.id], filter, (id) => onShelf(shelfForFilter, id))), [filter, shelfForFilter]);
  const all = useMemo(() => matchFragrances(pool, realm, selected, { layers, excluded, perf }), [pool, realm, selected, layers, excluded]);
  // only the best matches go on the map; "Show more" raises the limit until the notes or realm change
  const choice = `${compact}|${realm}|${selected.join("+")}`, [more, setMore] = useState({ choice, limit: caps.first }), limit = more.choice === choice ? more.limit : caps.first;
  const last = useRef([]), shared = link?.realm === realm && link.selected === selected ? link.open : null; // the bottle a shared link points at is always on the map
  const matches = useMemo(() => {
    const next = withBottle(topMatches(all, limit, (id) => fitsSky(perf[id], sky)), all, shared), was = last.current;
    return (last.current = was.length === next.length && next.every((m, i) => m === was[i]) ? was : next); // same bottles: the map stays as it is
  }, [all, limit, sky, shared]);
  const most = Math.min(all.length, caps.most), showMore = () => setMore({ choice, limit: limit >= most ? caps.first : Math.min(caps.most, limit + caps.more) });
  const plain = useMemo(() => computeLayout(matches, selected.length, stage), [matches, selected.length, stage]);
  const layout = useMemo(() => { const w = new Map(matches.map((m) => [m.id, m.weights])); return pullToMix(plain, matches, mix, (id) => mixFit(w.get(id), mix)); }, [plain, matches, mix]);
  const sizes = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n.size])), [layout]);
  const dims = useMemo(() => new Set(matches.filter((m) => !fitsSky(perf[m.id], sky)).map((m) => m.id)), [matches, sky]);
  const best = useMemo(() => {
    const score = (m) => (mix ? mixFit(m.weights, mix) * 4 : 0) + m.quality + (sky.season || sky.time ? skyScore(perf[m.id], sky) * 0.15 : 0);
    return selected.length < 2 ? null : matches.filter((m) => m.full && !dims.has(m.id)).sort((a, b) => score(b) - score(a))[0]?.id ?? null;
  }, [matches, dims, mix, sky, selected.length]);
  const pairs = useMemo(() => (layering ? layeringPairs(matches.filter((m) => !dims.has(m.id)), selected, perf, notes) : NONE), [layering, matches, dims, selected]);

  const [panel, setPanel] = useState(null), [sort, setSort] = useState("match"); // panel: "results", "layers", and on phones "notes", "sky", "mix"

  // ---- the open card ----
  const [open, setOpen] = useState(null); // { id, x, y, size } in screen pixels, frozen where the bottle was
  const [pinned, setPinned] = useState(false), [lit, setLit] = useState(NONE);
  const pinnedRef = useRef(false), timer = useRef(null);
  const sim = useGravitySim(layout, open?.id ?? null), { register, getPosition } = sim;
  const cancel = useCallback(() => clearTimeout(timer.current), []);
  const close = useCallback(() => { cancel(); pinnedRef.current = false; setPinned(false); setOpen(null); }, [cancel]);
  const again = useRef(false); // a card closed by the map moving comes back once the pointer moves over a bottle that stands still
  const camera = useCamera(root, world, view, useCallback(() => { again.current = true; close(); }, [close])), { cam, settled, toScreen, toWorld, flyTo, reset } = camera;
  const show = useCallback((id) => { cancel(); const p = getPosition(id); if (p) setOpen((o) => (o?.id === id ? o : { id, ...toScreen(p), size: p.size * cam.current.k })); }, [cancel, getPosition, toScreen, cam]);
  const pin = useCallback((id) => { if (compact) setPanel(null); show(id); pinnedRef.current = true; setPinned(true); }, [show, compact]);
  useEffect(() => { close(); setLit(NONE); }, [layout, close]);

  // ---- gravity lock: compare two bottles ----
  const [from, setFrom] = useState(null), [pair, setPair] = useState(null), [drag, setDrag] = useState(null); // drag: { id, target }
  const compare = useCallback((a, b) => { close(); setFrom(null); setLit(NONE); sim.lock(a, b); setPair({ a, b, open: false }); setTimeout(() => setPair((p) => (p?.a === a && p.b === b ? { ...p, open: true } : p)), prefersReducedMotion() ? 0 : LOCK_MS); }, [close, sim.lock]);
  const endCompare = useCallback(() => { sim.unlock(); setPair(null); }, [sim.unlock]);
  const handlersRef = useRef(null), live = useRef({}); live.current = { from, drag, pair, compare };
  const handlers = useMemo(() => ({
    onEnter: (id) => { if (pinnedRef.current || live.current.drag || live.current.pair) return; if (settled()) { again.current = false; show(id); } else again.current = true; },
    onOver: (id) => { if (again.current) handlersRef.current.onEnter(id); },
    onLeave: () => { if (!pinnedRef.current) { cancel(); timer.current = setTimeout(() => setOpen(null), CLOSE_DELAY); } },
    onPick: (id) => { const { from, pair, compare } = live.current; if (pair || camera.dragged.current) return; if (from && from !== id) compare(from, id); else pin(id); },
    onDragStart: (id) => { if (camera.dragged.current) return false; /* the fingers are already moving the map */ camera.busy.current = true; close(); setDrag({ id, target: null }); },
    onDrag: (id, x, y) => { sim.drag(id, toWorld({ x, y })); const target = sim.under(id); setDrag((s) => (s && s.target !== target ? { ...s, target } : s)); },
    onDrop: (id, cancelled) => { camera.busy.current = false; const target = cancelled ? null : sim.under(id); setDrag(null); if (target) live.current.compare(id, target); else sim.release(id); },
  }), [show, cancel, pin, close, settled, toWorld, camera.dragged, camera.busy, sim.drag, sim.under, sim.release]);

  handlersRef.current = handlers;

  // ---- excluding a note opens a black hole beside it ----
  const [hole, setHole] = useState(null), holeRef = useRef(null);
  const exclude = useCallback((name, row) => {
    if (!excluded.includes(name) && row) {
      const r = row.getBoundingClientRect(), h = { key: performance.now(), ...toWorld({ x: compact ? view.width / 2 : stage.x0 + 74, y: compact ? stage.y0 + 80 : Math.max(stage.y0 + 60, Math.min(stage.y1 - 70, r.top + 15)) }) };
      holeRef.current = h; setHole(h); setTimeout(() => { if (holeRef.current === h) { holeRef.current = null; setHole(null); } }, 1150);
    }
    d.exclude(name);
  }, [excluded, d.exclude, stage, toWorld, compact, view.width]);
  const holeFor = useCallback((id) => { const h = holeRef.current, p = sim.seen.current.get(id); return h && p ? { dx: h.x - p.x, dy: h.y - p.y } : null; }, [sim.seen]);

  // ---- Surprise me ----
  const [say, setSay] = useState(null), [jump, setJump] = useState(null);
  const tell = useCallback((text) => { const t = { text }; setSay(t); setTimeout(() => setSay((s) => (s === t ? null : s)), 3600); }, []);
  const surpriseMe = () => {
    const set = surprise(pool, realm, noteNames, d.explored, { excluded });
    if (!set) { if (d.explored.length) { d.forgetExplored(); tell("You have explored every set here. Starting over."); } else tell("No three-note set fits these filters."); return; }
    setPanel(null); reset(); d.load(set); setJump(set.join("+"));
  };
  const target = best ?? matches.find((m) => m.full)?.id;
  useEffect(() => {
    if (!jump || selected.join("+") !== jump || !target) return;
    const quick = prefersReducedMotion(), a = setTimeout(() => { const p = getPosition(target); if (p) flyTo(p); }, quick ? 60 : 1300), b = setTimeout(() => { pin(target); setJump(null); }, quick ? 160 : 2700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [jump, target, selected, getPosition, flyTo, pin]);

  // ---- moods, panels and keys ----
  const mood = PRESETS.find((p) => p.id === d.preset && p.season === sky.season && p.time === sky.time)?.id;
  const pickMood = (p) => { reset(); if (mood === p.id) { d.clear(); d.setSky({ season: null, time: null }); } else { d.load(p.notes, p.id); d.setSky({ season: p.season, time: p.time }); } };
  const shareView = useMemo(() => ({ realm, selected, layers, excluded, mix, mood, sky }), [realm, selected, layers, excluded, mix, mood, sky]);
  const share = useShareView({ view: shareView, link, open: pinned ? open?.id : null, tell, showCard: (id) => { const p = getPosition(id); if (!p) return; if (!compact) return pin(id); flyTo(p); setTimeout(() => pin(id), prefersReducedMotion() ? 40 : 1250); } });
  const shareButton = (className, label) => <button type="button" data-share aria-label="Share this view" title="Share this view" className={className} onClick={(e) => { e.stopPropagation(); share(); }}><Icon name="share" size={label ? 16 : 19} />{label}</button>;
  const toggleLayers = () => { const on = !layering; d.setLayering(on); setPanel(on ? "layers" : null); };
  useEffect(() => { if (selected.length < 3 && layering) d.setLayering(false); setPanel((p) => ((p === "results" || p === "mix") && !selected.length) || (p === "layers" && selected.length < 3) || (p === "mix" && selected.length < 2) ? null : p); }, [selected.length, layering, d.setLayering]);
  useEffect(() => {
    const key = (e) => { if (e.key !== "Escape") return; if (live.current.pair) endCompare(); else if (live.current.from) setFrom(null); else if (pinnedRef.current) close(); else setPanel(null); };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); clearTimeout(timer.current); };
  }, [close, endCompare]);

  // the map slides over to make room for a side panel
  const roomy = useRef(false);
  useEffect(() => { if (compact) return; if (panel) { roomy.current = true; camera.makeRoom(350); } else if (roomy.current) { roomy.current = false; reset(9); } }, [panel, compact, camera.makeRoom, reset]);

  // ---- what the canvases draw ----
  const active = open && matches.find((m) => m.id === open.id), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } reset(9); }, [selected, realm, reset]);
  const suns = useMemo(() => selected.map((n, i) => ({ name: n, color: notes[n].color, power: mix ? 0.55 + (mix[i] / 100) * 1.35 : 1, ...layout.suns[i] })).filter((s) => s.x != null), [selected, layout, mix]);
  const colorOf = useCallback((m) => { const i = m.weights.indexOf(Math.max(...m.weights)); return notes[selected[i]]?.color ?? "#ffffff"; }, [selected]);
  const info = useMemo(() => new Map(matches.map((m) => [m.id, { ...ringOf(perf[m.id]), color: colorOf(m), full: m.full && selected.length > 1, owned: shelf.owned.includes(m.id), dim: dims.has(m.id) || (lit.length > 0 && !lit.includes(m.id)), active: open?.id === m.id || lit.includes(m.id) || drag?.target === m.id }])), [matches, colorOf, selected.length, shelf.owned, dims, lit, open?.id, drag?.target]);
  const links = useMemo(() => {
    const rays = (id, alpha, width) => { const m = matches.find((x) => x.id === id); return m ? m.weights.map((w, i) => w && layout.suns[i] && { a: layout.suns[i], b: { id }, from: notes[selected[i]].color, to: "#ffffff", alpha: alpha * (0.5 + w / 2), width: width * (0.6 + w * 0.6) }).filter(Boolean) : []; };
    const out = [];
    if (best && !pair && !layering && selected.length === 3) out.push(...rays(best, 0.55, 1.5));
    if (open && open.id !== best && selected.length > 1) out.push(...rays(open.id, 0.7, 1.4));
    for (const p of pairs) { const on = !lit.length || (lit.includes(p.a) && lit.includes(p.b)); out.push({ a: { id: p.a }, b: { id: p.b }, from: "#8df0c4", to: "#ffd27a", dash: true, bend: 46, alpha: on ? 0.95 : 0.15, width: 2.2 }); }
    if (pair) out.push({ a: { id: pair.a }, b: { id: pair.b }, from: "#7fd4ff", to: "#ffbd80", alpha: 0.9, width: 2 });
    return out;
  }, [matches, layout, selected, best, open, pairs, lit, pair, layering]);

  const saved = new Set(Object.values(shelf).flat()).size, canFold = limit > caps.first && all.length > caps.first;
  const fullCount = matches.filter((m) => m.full).length;
  const status = !selected.length ? "" : selected.length === 1 ? plural(matches.length, "fragrance", "fragrances") : `${fullCount} full, ${matches.length - fullCount} partial`;
  const banner = from ? `Pick a bottle to compare with ${byId[from].name}` : drag ? (drag.target ? `Let go to compare with ${byId[drag.target].name}` : "Drop it on another bottle to compare") : say?.text;

  return (
    <main ref={root} className="realm" data-realm={realm} onClick={() => { if (camera.dragged.current) camera.dragged.current = false; else close(); }}>
      <h1 className="sr-only">outofyourfragrance, {REALMS[realm].label}</h1>
      <SpaceCanvas width={view.width} height={view.height} realm={realm} suns={suns} cam={cam} />
      <OrbitCanvas width={view.width} height={view.height} cam={cam} positions={sim.positions} info={info} links={links}>
        <div ref={world} data-world className="absolute left-0 top-0 origin-top-left" style={{ width: 0, height: 0 }}>
          {selected.length > 0 && layout.mode === selected.length && <OrbitRings layout={layout} notes={selected.map((n) => notes[n])} width={view.width} height={view.height} />}
          <AnimatePresence>
            {selected.map((n, i) => layout.suns[i] && <NoteSun key={n} name={n} note={notes[n]} sun={layout.suns[i]} layer={layers[n]} />)}
          </AnimatePresence>
          {mix && !compact && selected.map((n, i) => layout.suns[i] && <MixSlider key={n} name={n} note={notes[n]} sun={layout.suns[i]} share={mix[i]} onShare={(v) => d.setMix(setShare(mix, i, v))} />)}
          {layout.marker && <div className="blend" style={{ left: layout.marker.x, top: layout.marker.y }}><span>Your blend</span></div>}
          {hole && <div key={hole.key} className="black-hole" style={{ left: hole.x, top: hole.y }} />}
          <AnimatePresence>
            {matches.map((m) => (
              sizes.has(m.id) && <Bottle key={m.id} match={m} size={sizes.get(m.id)} color={tint[m.id]} active={open?.id === m.id} dim={info.get(m.id).dim} top={m.id === best} held={drag?.id === m.id} target={drag?.target === m.id || lit.includes(m.id)} register={register} holeFor={holeFor} handlers={handlers} />
            ))}
          </AnimatePresence>
          {layout.mode === 1 && <RingLabels rings={layout.rings} />}
          {layout.mode === 2 && <BalanceTicks suns={layout.suns} />}
        </div>
      </OrbitCanvas>
      {!selected.length && (
        <motion.div className="pointer-events-none absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: (stage.x0 + stage.x1) / 2, top: (stage.y0 + stage.y1) / 2 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          {(compact ? [340, 260] : [620, 440, 280]).map((s) => <span key={s} className="absolute rounded-full border border-[var(--line)]" style={{ width: s, height: s }} />)}
          <p className="m-0 w-[240px] text-center text-[20px] font-medium leading-snug">Pick a note to light your first sun</p>
          {compact ? !short && <p className="absolute top-[88px] m-0 w-[270px] text-center text-[14px] leading-relaxed text-[var(--muted)]">Pinch to zoom, tap a bottle for details. Hold one and drag it onto another to compare them.</p>
            : <p className="absolute top-[250px] m-0 w-[430px] text-center text-[14px] leading-relaxed text-[var(--muted)]">{window.matchMedia("(pointer: coarse)").matches ? "Double-tap a note to exclude it. Hold a bottle and drag it onto another to compare them. Pinch to zoom." : "Right-click a note to exclude it. Drag one bottle onto another to compare them. Scroll to zoom."}</p>}
          <div className="absolute flex w-max gap-2" style={{ top: short ? 72 : compact ? 176 : 96 }}>
            <TryExample excluded={excluded} onTry={(pair) => d.load(pair)} />
            {compact && <button type="button" data-ui data-similar onClick={onSimilar} className="chip pointer-events-auto !h-11"><Icon name="orbit" size={18} />Start from a perfume</button>}
          </div>
        </motion.div>
      )}
      {selected.length > 0 && !matches.length && (
        <div data-ui data-nothing className="absolute z-20 grid w-max justify-items-center gap-2 text-center" style={emptySpot(layout, stage)}>
          <p className="m-0 text-[16px]">Nothing here fits all your choices.</p>
          {filterOn(filter) ? <button type="button" className="chip" onClick={d.clearFilter}>Reset filters</button> : <p className="m-0 text-[14px] text-[var(--muted)] [text-wrap:balance] short:hidden">Try "Any" for where a note sits, or allow an excluded note.</p>}
          <WayOut pool={pool} realm={realm} onSwitch={onSwitch} />
        </div>
      )}
      <AnimatePresence>
        {active && !pair && !drag && <HoverCard key={open.id} fragrance={active.fragrance} perf={perf[open.id]} at={open} view={view} selected={selected} notes={notes} pinned={pinned} onEnter={cancel} onLeave={handlers.onLeave} onCompare={(id) => { close(); setFrom(id); }} onClose={close} onShare={() => share(open.id)} onSimilar={(id) => { close(); onFindSimilar(id); }} />}
      </AnimatePresence>

      {compact ? (
        <>
          <PhoneTop short={short} realm={realm} onSwitch={onSwitch} onHangar={onHangar} onShelf={openShelf} shelfCount={saved} status={status} filtered={filterOn(filter)} onResults={() => { close(); setPanel("results"); }} hidden={Math.max(0, most - limit)} step={caps.more} canFold={canFold} onMore={showMore} count={selected.length}
            mixOn={!!mix} onMix={() => { close(); if (!mix) d.setMix(true); setPanel("mix"); }} layersOn={layering} onLayers={() => { close(); toggleLayers(); }} />
          {shareButton(`chip absolute left-2 z-20 !h-11 !w-11 justify-center !p-0 ${short ? "bottom-2" : "bottom-[80px]"}`)}
          {selected.length > 0 && <button type="button" data-ui data-similar aria-label="Start from a perfume I love" onClick={onSimilar} className={`chip absolute z-20 !h-11 !w-11 justify-center !p-0 ${short ? "bottom-2 left-[60px]" : "bottom-[80px] right-2"}`}><Icon name="orbit" size={19} /></button>}
          {selected.length > 0 && <BudgetButton className={short ? "bottom-2 left-[112px]" : "bottom-[80px] left-[60px]"} onOpen={() => { close(); setPanel("budget"); }} />}
          <PhoneBar short={short} notes={notes} onNotes={() => { close(); setPanel("notes"); }} onSky={() => { close(); setPanel("sky"); }} skyOn={!!(sky.season || sky.time)} onSurprise={() => { close(); surpriseMe(); }} />
          <AnimatePresence>
            {panel === "notes" && <NotesSheet key="notes" notes={notes} onExclude={(n) => exclude(n, root.current)} onClose={() => setPanel(null)} />}
            {panel === "budget" && <BudgetSheet key="budget" onClose={() => setPanel(null)} />}
            {panel === "sky" && <SkySheet key="sky" mood={mood} onMood={(p) => { pickMood(p); setPanel(null); }} onSurprise={surpriseMe} onClose={() => setPanel(null)} />}
            {panel === "mix" && mix && <MixSheet key="mix" notes={notes} mix={mix} onShare={(i, v) => d.setMix(setShare(mix, i, v))} onStop={() => { d.setMix(null); setPanel(null); }} onClose={() => setPanel(null)} />}
          </AnimatePresence>
        </>
      ) : (<>
      <NoteSelector notes={notes} onExclude={exclude} />
      <PresetConstellations notes={notes} active={mood} onPick={pickMood} solid={camera.moved} />
      <div data-ui className="absolute right-4 top-[65px] z-20 flex gap-2">
        {shareButton("chip", "Share")}
        {selected.length > 1 && <button type="button" className="chip" aria-pressed={!!mix} onClick={() => d.setMix(mix ? null : true)}><Icon name="mix" size={16} />Mix</button>}
        {selected.length === 3 && <button type="button" className="chip" aria-pressed={layering} onClick={toggleLayers}><Icon name="links" size={16} />Layering</button>}
      </div>
      <button type="button" data-ui data-similar onClick={onSimilar} className="chip absolute bottom-4 left-[206px] z-20"><Icon name="orbit" size={17} />Start from a perfume</button>
      </>)}
      {camera.moved && <button type="button" data-ui className={compact ? `chip absolute z-20 !h-11 ${short ? `bottom-2 ${filter.budget ? "left-[230px]" : "left-[164px]"}` : "bottom-[80px] right-[60px]"}` : "chip absolute left-[206px] top-[65px] z-20"} onClick={(e) => { e.stopPropagation(); close(); reset(); }}><Icon name="target" size={16} />Full view</button>}
      {!compact && <StarDial onSurprise={surpriseMe} />}
      {!compact && <TopBar realm={realm} onSwitch={onSwitch} onHangar={onHangar} onShelf={openShelf} shelfCount={saved} status={status} hidden={Math.max(0, most - limit)} canFold={canFold} onMore={showMore} open={panel === "results"} filtered={filterOn(filter)} onResults={() => setPanel((p) => (p === "results" ? null : "results"))} />}
      <AnimatePresence>
        {panel === "results" && selected.length > 0 && <ResultsPanel key="results" matches={matches} hidden={Math.max(0, most - limit)} step={caps.more} compact={compact} onMore={showMore} perf={perf} sort={sort} setSort={setSort} dims={dims} onPoint={(id) => setLit(id ? [id] : NONE)} onPick={(id) => { setLit(NONE); const p = getPosition(id); if (compact) setPanel(null); if (from && from !== id) return compare(from, id); if (p) { flyTo(p, compact ? undefined : 1.7); setTimeout(() => pin(id), prefersReducedMotion() ? 40 : 1250); } }} onClose={() => { setLit(NONE); setPanel(null); }} />}
        {panel === "layers" && layering && <LayeringPanel key="layers" compact={compact} pairs={pairs} byId={byId} reason={(p) => pairReason(p, (id) => byId[id].name)} onPoint={(p) => setLit(p ? [p.a, p.b] : NONE)} onCompare={(p) => compare(p.a, p.b)} onClose={toggleLayers} />}
      </AnimatePresence>
      <AnimatePresence>
        {banner && <motion.p key="banner" role="status" className="panel pointer-events-none absolute bottom-7 left-1/2 z-40 m-0 px-4 py-2 text-[15px] max-lg:bottom-[84px] max-lg:w-max max-lg:max-w-[92vw] max-lg:text-center" style={{ x: "-50%" }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>{banner}</motion.p>}
      </AnimatePresence>
      <AnimatePresence>{pair?.open && <CompareView key="compare" a={byId[pair.a]} b={byId[pair.b]} pa={perf[pair.a]} pb={perf[pair.b]} notes={notes} onClose={endCompare} />}</AnimatePresence>
    </main>
  );
}
