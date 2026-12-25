import { useCallback, useEffect, useRef } from "react";
import { createSimulation, reach } from "../lib/layout.js";
import { ORBIT_SPEED } from "../config.js";
import { prefersReducedMotion } from "./useViewport.js";

/**
 * Runs the d3 simulation and writes positions straight to the DOM, so React does not re-render per frame.
 * heldId: the hovered or pinned bottle. It stops dead, and orbits pause so nothing drifts into it.
 */
export function useGravitySim(layout, heldId) {
  const elements = useRef(new Map());
  const positions = useRef(new Map());
  const held = useRef(null);
  const bottlesRef = useRef([]);
  const simRef = useRef(null);
  const seen = useRef(new Map()); // where every bottle was last, even after it left
  const pair = useRef(null); // two bottles circling each other: { a, b, x, y, t }

  const register = useCallback((id, el) => {
    if (!el) return elements.current.delete(id);
    elements.current.set(id, el);
    const p = positions.current.get(id);
    if (p) el.style.translate = `${p.x}px ${p.y}px`;
  }, []);

  useEffect(() => {
    held.current = heldId;
    if (pair.current) return;
    for (const b of bottlesRef.current) {
      if (b.id === heldId) { b.fx = b.x; b.fy = b.y; b.vx = b.vy = 0; }
      else if (b.fx != null) { b.fx = b.fy = undefined; }
    }
  }, [heldId]);

  useEffect(() => {
    const { x0, x1, y0, y1 } = layout.stage, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // known bottles glide from where they are; new ones fall in from further out
    const { sim, bottles } = createSimulation(layout, (id, n) => positions.current.get(id) ?? { x: cx + (n.x - cx) * 1.5, y: cy + (n.y - cy) * 1.5 });
    bottlesRef.current = bottles; simRef.current = sim;
    const still = prefersReducedMotion();
    const next = new Map();
    const draw = () => {
      for (const b of bottles) {
        next.set(b.id, b); seen.current.set(b.id, b);
        const el = elements.current.get(b.id);
        if (el) el.style.translate = `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`;
      }
    };
    positions.current = next; pair.current = null;
    if (still) { sim.tick(320); draw(); return () => sim.stop(); }
    const inner = Math.min(...bottles.map((b) => b.orbit?.r ?? Infinity));
    sim.alphaDecay(0.012).alphaMin(0);
    let frame, last = performance.now(), clock = 0, carry = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!held.current) clock += dt;
      bottles.forEach((b, i) => {
        if (b.orbit) {
          const a = b.orbit.angle + clock * ORBIT_SPEED * (inner / b.orbit.r);
          b.tx = b.orbit.cx + b.orbit.r * Math.cos(a); b.ty = b.orbit.cy + b.orbit.r * Math.sin(a);
        } else {
          b.tx = layout.nodes[i].x + Math.sin(clock * 0.5 + i * 1.7) * 2.5; b.ty = layout.nodes[i].y + Math.cos(clock * 0.42 + i * 2.3) * 2.5;
        }
      });
      if (pair.current) {
        const p = pair.current, r = p.r * Math.max(0.55, 1 - (now - p.t) / 2600), a = p.angle + ((now - p.t) / 1000) * 3.4;
        for (const [id, turn] of [[p.a, 0], [p.b, Math.PI]]) { const b = bottles.find((x) => x.id === id); if (b) { b.fx += (p.x + Math.cos(a + turn) * r - b.fx) * 0.16; b.fy += (p.y + Math.sin(a + turn) * r * 0.62 - b.fy) * 0.16; } }
      }
      // forces read targets when set, so refresh them, then step at a fixed 60 per second
      sim.force("x").x((n) => n.tx ?? n.x); sim.force("y").y((n) => n.ty ?? n.y);
      if (sim.alpha() < 0.14) sim.alpha(0.14);
      carry = Math.min(carry + dt * 60, 3);
      while (carry >= 1) { sim.tick(); carry -= 1; }
      draw();
      frame = requestAnimationFrame(tick);
    };
    draw();
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); sim.stop(); };
  }, [layout]);

  // dragging: the bottle follows the pointer and passes through its neighbours
  const find = (id) => bottlesRef.current.find((b) => b.id === id);
  const ghost = (b, on) => { b.ghost = on; simRef.current?.force("collide").radius(reach); };
  const drag = useCallback((id, p) => { const b = find(id); if (!b) return; if (!b.ghost) ghost(b, true); b.fx = b.x = p.x; b.fy = b.y = p.y; const el = elements.current.get(id); if (el) el.style.translate = `${p.x}px ${p.y}px`; }, []);
  /** The bottle under a dragged one, or null. */
  const under = useCallback((id) => {
    const a = find(id); if (!a) return null;
    let best = null, near = Infinity;
    for (const b of bottlesRef.current) { if (b === a) continue; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < (a.size + b.size) * 0.42 && d < near) { near = d; best = b.id; } }
    return best;
  }, []);
  const release = useCallback((id) => { const b = find(id); if (b) { ghost(b, false); b.fx = b.fy = undefined; } }, []);
  /** Gravity lock: two bottles circle each other until unlock. */
  const lock = useCallback((a, b) => {
    const A = find(a), B = find(b); if (!A || !B) return;
    const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2;
    for (const n of [A, B]) { ghost(n, true); n.fx = n.x; n.fy = n.y; }
    pair.current = { a, b, x, y, r: (A.size + B.size) * 0.42, angle: Math.atan2(A.y - y, A.x - x), t: performance.now() };
  }, []);
  const unlock = useCallback(() => { const p = pair.current; pair.current = null; if (p) for (const id of [p.a, p.b]) release(id); }, [release]);

  const getPosition = useCallback((id) => { const b = positions.current.get(id); return b ? { x: b.x, y: b.y, size: b.size } : null; }, []);
  return { register, getPosition, positions, seen, drag, under, release, lock, unlock };
}
