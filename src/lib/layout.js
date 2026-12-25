import { forceCollide, forceSimulation, forceX, forceY } from "d3-force";
import { BOTTLE } from "../config.js";
import { hash } from "./matching.js";

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const GAP = 1.13; // spacing between neighbours, as a multiple of bottle size
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Weighted barycentric point: heavier notes pull toward their sun. */
export function weightedPoint(weights, points) {
  const total = weights.reduce((a, b) => a + b, 0);
  return { x: weights.reduce((s, w, i) => s + w * points[i].x, 0) / total, y: weights.reduce((s, w, i) => s + w * points[i].y, 0) / total };
}

/** Inside the stage, and clear of anything solid sitting on it (the star dial). */
const within = (x, y, size, b) => !(b.solids ?? []).some((o) => Math.hypot(x - o.x, y - o.y) < o.r + size / 2 + 2) && x - size / 2 >= b.x0 && x + size / 2 <= b.x1 && y - size / 2 >= b.y0 && y + size / 2 <= b.y1;

/** Keeps track of what is already placed. Every bottle asks before it takes a spot, so layouts start without overlaps. */
function board(stage, suns) {
  const taken = suns.map((s) => ({ x: s.x, y: s.y, size: s.r * 2 + 14 }));
  return { add: (n) => taken.push(n), free: (x, y, size) => within(x, y, size, stage) && taken.every((o) => Math.hypot(x - o.x, y - o.y) >= ((size + o.size) / 2) * 1.05 + 2) };
}

/**
 * The usable part of one arc, walked from `from` over `span` radians (negative = the other way round).
 * cap: how many bottles fit. spots(k): k evenly spread angles, in walking order.
 */
function arc({ cx, cy, r, from, span, size, free }) {
  const n = Math.max(8, Math.ceil((Math.abs(span) * r) / 3)), step = span / n, open = [];
  for (let i = 0; i <= n; i++) { const a = from + i * step; if (free(cx + r * Math.cos(a), cy + r * Math.sin(a), size)) open.push(a); }
  const need = 2 * Math.asin(Math.min(1, (size * GAP) / (2 * r))), length = open.length * Math.abs(step), loose = Math.floor(length / need);
  return {
    cap: open.length ? Math.max(1, Math.floor((length - Math.abs(step)) / need) + 1) : 0,
    spots: (k) => Array.from({ length: k }, (_, i) => open[k <= loose || k === 1 ? Math.floor(((i + 0.5) * open.length) / k) : Math.round((i * (open.length - 1)) / (k - 1))]),
  };
}

const around = (r, size) => Math.floor(TAU / (2 * Math.asin(Math.min(1, (size * GAP) / (2 * r)))) + 1e-6); // bottles on a whole circle
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); // distance between two angles
const on = (c, r, a) => ({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });

const least = (stage) => (stage.compact ? BOTTLE.phoneMin : BOTTLE.min);

/** stage: { x0, y0, x1, y1 }. matches come best first. Returns suns, guide rings and one anchor per bottle. */
export function computeLayout(matches, noteCount, stage) {
  const w = stage.x1 - stage.x0, h = stage.y1 - stage.y0, cx = (stage.x0 + stage.x1) / 2, cy = (stage.y0 + stage.y1) / 2;
  if (!noteCount) return { mode: 0, suns: [], rings: [], nodes: [], stage, size: 0 };
  const build = [null, oneSun, twoSuns, threeSuns][noteCount];
  // on a phone the round buttons get their own space, but only while every bottle still fits
  const stages = stage.compact && stage.solids?.length ? [stage, { ...stage, solids: [] }] : [stage];
  // the largest bottles that fit; in a hopeless crowd the weakest matches give up their place
  for (let list = matches; ; list = list.slice(0, Math.floor(list.length * 0.85))) for (const area of stages) for (let size = Math.min(BOTTLE.max, stage.compact ? Math.min(h * 0.15, w * 0.2) : h * BOTTLE.share); size >= least(stage); size -= stage.compact ? 1 : 2) {
    const out = build(list, size, { stage: area, w, h, cx, cy });
    if (out) return { mode: noteCount, stage: area, size, ...out };
  }
}

/** One note: rings around the sun. The best matches fill the inner ring, and each ring turns at its own pace. */
function oneSun(matches, size, { stage, w, h, cx, cy }) {
  const R = Math.min(w, h) / 2, sun = { x: cx, y: cy, r: clamp(R * 0.17, stage.compact ? 28 : 46, 78) }, room = stage.compact ? 14 : 26, counts = [], radii = [];
  for (let left = matches.length, r = sun.r + room + size / 2; left > 0; r += size * GAP) { if (r + size / 2 > R) return null; const n = Math.min(left, around(r, size)); radii.push(r); counts.push(n); left -= n; }
  // open the rings up when there is room to spare
  const slack = Math.min(size * 0.55, (R - size / 2 - (radii.at(-1) ?? 0)) / (radii.length || 1)), nodes = [], rings = [];
  let k = 0;
  radii.forEach((r0, j) => {
    const r = r0 + slack * (j + 1), start = j * 0.9 - HALF;
    rings.push({ cx, cy, r, sun: 0, strength: radii.length < 2 ? 1 : 1 - j / (radii.length - 1), label: radii.length > 1 && (j === 0 ? "Strongest" : j === radii.length - 1 ? "Lightest" : null) });
    for (let i = 0; i < counts[j]; i++, k++) { const angle = start + (i * TAU) / counts[j]; nodes.push({ id: matches[k].id, size, ...on(sun, r, angle), orbit: { cx, cy, r, angle } }); }
  });
  return { suns: [sun], rings, nodes };
}

/** Spread a sorted row to at least `gap` apart while moving each item as little as possible, inside lo..hi. */
function spread(want, gap, lo, hi) {
  const groups = [];
  want.forEach((v, i) => { groups.push({ sum: v - i * gap, n: 1 }); while (groups.length > 1 && groups.at(-2).sum / groups.at(-2).n > groups.at(-1).sum / groups.at(-1).n) { const g = groups.pop(); groups.at(-1).sum += g.sum; groups.at(-1).n += g.n; } });
  const last = hi - (want.length - 1) * gap; let i = 0;
  return groups.flatMap((g) => Array.from({ length: g.n }, () => clamp(g.sum / g.n, lo, last) + i++ * gap));
}

/** 0 = all first note, 1 = all second note. */
export const balance = ([a, b]) => b / (a + b);
const TAG = 32; // space kept free for the Top match badge; LINE below does the same for the balance line

/**
 * Two notes. Full matches form the bridge: rows from best (top) to lightest (bottom), each bottle at its own balance of the two notes, kept between the 75/25 and 25/75 marks.
 * Partial matches fan out behind their own sun on two arcs, stronger ones inside, and stronger ones higher on each arc.
 */
function twoSuns(matches, size, { stage, w, h, cy }) {
  const small0 = stage.compact, LINE = small0 ? 30 : 40, r = clamp(Math.min(w, h) * 0.085, small0 ? 24 : 44, 70), reachOut = small0 && matches.every((m) => m.full) ? r + 8 : Math.min(w * (small0 ? 0.22 : 0.25), h * 0.5); // with nothing behind them, the suns move out to the edges of a phone
  const suns = [{ x: stage.x0 + reachOut, y: cy, r }, { x: stage.x1 - reachOut, y: cy, r }], place = board(stage, suns);
  const full = matches.filter((m) => m.full), nodes = [], rings = [], small = Math.max(least(stage), size * BOTTLE.partialOne);
  const a = suns[0].x, span = suns[1].x - a, gap = size * GAP, put = (n) => { nodes.push(n); place.add(n); };

  if (full.length) {
    const above = cy - stage.y0 - TAG - LINE / 2, below = stage.y1 - cy - LINE / 2, maxUp = Math.floor(above / gap), maxDown = Math.floor(below / gap);
    const lo = a + span * 0.25, hi = a + span * 0.75, rest = full.length - 1;
    if (maxUp < 1 || lo - size / 2 < a + r + (small0 ? 2 : 12)) return null;
    // the best match has the top row to itself; the others share as few columns as the height allows
    const columns = rest ? Math.max(1, Math.ceil(rest / Math.max(1, maxUp + maxDown - 1))) : 1, rows = 1 + Math.ceil(rest / columns);
    if (rows > maxUp + maxDown || (columns - 1) * gap > hi - lo) return null;
    const up = Math.max(rows - maxDown, Math.min(maxUp, Math.ceil(rows / 2))), down = rows - up;
    const stepUp = Math.min(gap * 1.25, above / up), stepDown = Math.min(gap * 1.25, below / Math.max(1, down));
    for (let row = 0, k = 0; row < rows; row++) {
      const list = full.slice(k, k + (row ? columns : 1)).sort((x, y) => balance(x.pulls) - balance(y.pulls)); k += list.length;
      const y = row < up ? cy - LINE / 2 - (up - row - 0.5) * stepUp : cy + LINE / 2 + (row - up + 0.5) * stepDown;
      spread(list.map((m) => a + span * balance(m.pulls)), gap, lo, hi).forEach((x, i) => put({ id: list[i].id, size, x, y }));
    }
  }

  for (const i of [0, 1]) {
    const own = matches.filter((m) => !m.full && m.weights[i]), s = suns[i]; if (!own.length) continue;
    const near = r + (small0 ? 9 : 18) + small / 2, far = small0 ? h * 0.75 : reachOut - small / 2, fan = (arcs) => {
      // on a phone there is little room behind a sun, so its arcs also run up and down the edge of the screen
      const step = small0 ? small * GAP : Math.min(small * 1.45, (far - near) / Math.max(1, arcs - 1)); if (arcs > 1 && step < small * GAP) return null;
      for (let t = 0; t <= 4; t++) { // move the arcs outward only as far as the crowd needs
        if (small0 && t) break;
        const inner = near + ((far - near - step * (arcs - 1)) * t) / 4, list = Array.from({ length: arcs }, (_, j) => ({ r: inner + step * j, ...arc({ cx: s.x, cy, r: inner + step * j, from: small0 ? (i ? -HALF - 0.6 : -HALF + 0.6) : -HALF, span: (i ? 1 : -1) * (small0 ? Math.PI + 1.2 : Math.PI), size: small, free: place.free }) }));
        if (list.reduce((n, x) => n + x.cap, 0) >= own.length) return list;
      }
      return null;
    };
    const wanted = own.length < 4 ? 1 : 2, limit = small0 ? 24 : 6;
    let arcs = fan(wanted); for (let n = 3; !arcs && (small0 || small <= BOTTLE.crowded) && n <= limit; n++) arcs = fan(n); // more arcs only once the bottles would get tiny
    if (!arcs) return null;
    let k = 0, room = arcs.reduce((n, x) => n + x.cap, 0);
    arcs.forEach((x) => {
      const n = Math.min(x.cap, Math.ceil(((own.length - k) * x.cap) / room)); room -= x.cap;
      x.spots(n).forEach((angle) => put({ id: own[k++].id, size: small, ...on(s, x.r, angle) }));
      if (n) rings.push({ cx: s.x, cy, r: x.r, sun: i, strength: 0.5 });
    });
    if (k < own.length) return null;
  }
  return { suns, rings, nodes };
}

/**
 * Three notes. Direction and distance are separate: the balance of the notes decides which way a bottle lies from the center,
 * and match quality decides how far out. The best full match sits in the sweet spot, the next ones on rings around it.
 */
function threeSuns(matches, size, { stage, w, h, cx }) {
  const r = clamp(Math.min(w, h) * 0.07, stage.compact ? 24 : 38, 60), pad = r + Math.max(stage.compact ? 14 : 34, h * 0.07), R = Math.min((h - pad * 2) / 1.5, (w * (stage.compact ? 0.8 : 0.62)) / Math.sqrt(3));
  const c = { x: cx, y: stage.y0 + pad + (h - pad * 2 - R * 1.5) / 2 + R }, suns = [-90, 150, 30].map((d) => ({ ...on(c, R, (d * Math.PI) / 180), r }));
  const two = Math.max(least(stage), size * BOTTLE.partialTwo), one = Math.max(least(stage), size * BOTTLE.partialOne), nodes = [], rings = [], place = board(stage, suns);
  const put = (n) => { nodes.push(n); place.add(n); };
  const heading = (m) => { const p = weightedPoint(m.pulls, suns), dx = p.x - c.x, dy = p.y - c.y; return Math.hypot(dx, dy) < 1 ? hash(m.id) * TAU : Math.atan2(dy, dx); };

  // full matches: one in the middle, then rings
  const full = matches.filter((m) => m.full); let k = 0, edge = 0;
  if (full.length) { put({ id: full[k++].id, size, x: c.x, y: c.y }); edge = size / 2; }
  for (let ring = 1; k < full.length; ring++) {
    const rr = ring * size * GAP + 8; if (rr + size / 2 > (stage.compact ? Math.max(w, h) / 2 : R * 0.66)) return null;
    const cap = around(rr, size), phase = ring === 1 ? 0 : heading(full[k]); // the first ring leaves room for the badge above the middle
    let slots = Array.from({ length: cap }, (_, i) => phase + (i * TAU) / cap);
    if (stage.compact) slots = slots.filter((a) => { const p = on(c, rr, a); return place.free(p.x, p.y, size); }); // small screens: rings may pass behind the suns
    const list = full.slice(k, k + slots.length).map((m) => ({ m, a: heading(m) })); k += list.length;
    for (const { m, a } of list) { let at = 0; slots.forEach((s, i) => { if (turn(s, a) < turn(slots[at], a)) at = i; }); const p = on(c, rr, slots.splice(at, 1)[0]); if (!place.free(p.x, p.y, size)) return null; put({ id: m.id, size, ...p }); }
    rings.push({ cx: c.x, cy: c.y, r: rr, sun: -1, strength: 0.3 }); edge = rr + size / 2;
  }

  // two of three: arcs across the edge between their suns, better ones closer in
  for (const skip of [0, 1, 2]) {
    const own = matches.filter((m) => m.count === 2 && !m.weights[skip]), away = Math.atan2(c.y - suns[skip].y, c.x - suns[skip].x), half = (54 * Math.PI) / 180; let i = 0;
    for (let rr = Math.max(edge + two * 0.7, R * 0.44); i < own.length; rr += two * GAP) {
      if (rr > R * 1.5) return null;
      const x = arc({ cx: c.x, cy: c.y, r: rr, from: away - half, span: half * 2, size: two, free: place.free }), list = own.slice(i, i + x.cap); if (!list.length) continue; i += list.length;
      const side = (m) => { const d = heading(m) - away; return Math.atan2(Math.sin(d), Math.cos(d)); };
      list.sort((p, q) => side(p) - side(q)); x.spots(list.length).forEach((a, j) => put({ id: list[j].id, size: two, ...on(c, rr, a) }));
    }
  }

  // one of three: arcs on the outer side of its own sun
  for (const i of [0, 1, 2]) {
    const own = matches.filter((m) => m.count === 1 && m.weights[i]), s = suns[i], out = Math.atan2(s.y - c.y, s.x - c.x), span = (Math.PI * 7) / 6; let k = 0;
    const free = (x, y, z) => place.free(x, y, z) && suns.every((o) => Math.hypot(x - s.x, y - s.y) <= Math.hypot(x - o.x, y - o.y));
    for (let rr = r + 14 + one / 2; k < own.length; rr += one * GAP) {
      if (rr > (stage.compact ? Math.max(w, h) : Math.min(w, h) * 0.6)) return null;
      const x = arc({ cx: s.x, cy: s.y, r: rr, from: out - span / 2, span, size: one, free }), n = Math.min(x.cap, own.length - k); if (!n) continue;
      x.spots(n).forEach((a) => put({ id: own[k++].id, size: one, ...on(s, rr, a) })); rings.push({ cx: s.x, cy: s.y, r: rr, sun: i, strength: 0.5 });
    }
  }
  return { suns, rings, nodes };
}

/**
 * Optional note mix: adds a marker at the blended point and draws full matches toward it, closest balance first.
 * fit(id) is 0..1. Partial matches stay put, because they lack a note to balance. With two notes only the balance axis moves.
 */
export function pullToMix(layout, matches, mix, fit) {
  if (!mix || layout.suns.length < 2) return layout;
  const marker = weightedPoint(mix, layout.suns), full = new Set(matches.filter((m) => m.full).map((m) => m.id)), up = layout.mode === 3 ? 1 : 0;
  const nodes = layout.nodes.map((n) => { if (!full.has(n.id)) return n; const k = 0.75 * clamp((fit(n.id) - 0.5) / 0.5, 0, 1) ** 1.6; return { ...n, x: n.x + (marker.x - n.x) * k, y: n.y + (marker.y - n.y) * k * up }; });
  // the sliders under each sun are solid too
  const solids = layout.stage.compact ? [] : layout.suns.flatMap((s) => [-52, -17, 17, 52].map((dx) => ({ x: s.x + dx, y: s.y + s.r + 21, r: 19 })));
  return stabilise({ ...layout, nodes, marker, solids });
}

const SPRING = 0.14; // how gently a bottle is held to its anchor; keeping apart always wins
const hold = (n) => (n.sun ? 0 : n.orbit ? 0.4 : SPRING); // a turning ring needs a firmer hand to stay on its circle

/** d3 simulation: each bottle is tethered to its anchor, bottles push apart, and suns are solid. */
export function createSimulation(layout, start = () => null) {
  const bottles = layout.nodes.map((n) => { const p = start(n.id, n); return { ...n, tx: n.x, ty: n.y, x: p?.x ?? n.x, y: p?.y ?? n.y }; });
  const suns = layout.suns.map((s, i) => ({ id: `sun-${i}`, sun: true, x: s.x, y: s.y, fx: s.x, fy: s.y, size: s.r * 2 + 8 }));
  for (const [i, o] of [...(layout.stage.solids ?? []), ...(layout.solids ?? [])].entries()) suns.push({ id: `solid-${i}`, sun: true, x: o.x, y: o.y, fx: o.x, fy: o.y, size: o.r * 2 });
  const keepInside = () => {
    const b = layout.stage;
    for (const n of bottles) { if (n.fx != null) continue; const h = n.size / 2; n.x = clamp(n.x, b.x0 + h, b.x1 - h); n.y = clamp(n.y, b.y0 + h, b.y1 - h); }
  };
  const sim = forceSimulation([...bottles, ...suns])
    .force("x", forceX((n) => n.tx ?? n.x).strength(hold))
    .force("y", forceY((n) => n.ty ?? n.y).strength(hold))
    .force("collide", forceCollide(reach).strength(0.95).iterations(4))
    .force("inside", keepInside)
    .velocityDecay(0.45)
    .alphaDecay(0.02)
    .stop();
  return { sim, bottles };
}

/** Collision radius, with padding that grows with the bottle. A bottle being dragged or compared passes through the others. */
export const reach = (n) => (n.ghost ? 0 : (n.size / 2) * (n.sun ? 1 : 1.04) + 1);

/** Run to rest without animating. */
export function settle(layout, ticks = 320) {
  const { sim, bottles } = createSimulation(layout);
  sim.tick(ticks);
  return bottles;
}

/** Works the overlaps out before anything is drawn, so bottles glide to their final places instead of jostling on screen. */
export function stabilise(layout) {
  const { sim, bottles } = createSimulation(layout);
  // up to 320 steps, but stop as soon as everything has come to rest
  for (let i = 0; i < 40; i++) { const was = bottles.map((b) => [b.x, b.y]); sim.tick(8); if (i > 5 && bottles.every((b, k) => Math.hypot(b.x - was[k][0], b.y - was[k][1]) < 0.25)) break; }
  const at = new Map(bottles.map((b) => [b.id, b]));
  return { ...layout, nodes: layout.nodes.map((n) => ({ ...n, x: at.get(n.id).x, y: at.get(n.id).y })) };
}
