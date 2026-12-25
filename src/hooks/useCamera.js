import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ZOOM } from "../config.js";
import { prefersReducedMotion } from "./useViewport.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Pan and zoom for the map. screen = world * k + (x, y).
 * cam.current is what is on screen right now; the canvases read it every frame. The world element gets a CSS transform.
 */
export function useCamera(root, world, view, onMove) {
  const cam = useRef({ x: 0, y: 0, k: 1 }), goal = useRef({ x: 0, y: 0, k: 1 }), frame = useRef(0), dragged = useRef(false), crisp = useRef(0);
  const [moved, setMoved] = useState(false), most = view.compact ? ZOOM.phoneMax : ZOOM.max;
  const busy = useRef(false); // true while a bottle is being dragged by touch
  const move = useRef(onMove); move.current = onMove;

  const apply = useCallback(() => { const c = cam.current; if (world.current) world.current.style.transform = `translate(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px) scale(${c.k.toFixed(4)})`; }, [world]);
  const run = useCallback((speed = 14) => {
    cancelAnimationFrame(frame.current); clearTimeout(crisp.current);
    if (world.current) world.current.style.willChange = "transform"; // move it as one picture, redraw it sharp at the end
    let last = performance.now();
    const step = (now) => {
      const f = prefersReducedMotion() ? 1 : 1 - Math.exp(-speed * Math.min(0.05, (now - last) / 1000)), c = cam.current, g = goal.current; last = now;
      c.x += (g.x - c.x) * f; c.y += (g.y - c.y) * f; c.k += (g.k - c.k) * f;
      const done = Math.abs(g.x - c.x) + Math.abs(g.y - c.y) < 0.15 && Math.abs(g.k - c.k) < 0.0006;
      if (done) Object.assign(c, g);
      apply();
      if (!done) frame.current = requestAnimationFrame(step);
      else crisp.current = setTimeout(() => { if (world.current) world.current.style.willChange = ""; }, 160);
    };
    frame.current = requestAnimationFrame(step);
  }, [apply, world]);

  const go = useCallback((x, y, k, speed) => {
    const z = clamp(k, ZOOM.min, most), mx = view.width * 0.4, my = view.height * 0.4;
    // the map can be pushed part of the way off, never lost
    goal.current = { k: z, x: clamp(x, Math.min(0, view.width - view.width * z) - mx, Math.max(0, view.width - view.width * z) + mx), y: clamp(y, Math.min(0, view.height - view.height * z) - my, Math.max(0, view.height - view.height * z) + my) };
    setMoved(Math.abs(z - 1) > 0.01 || Math.hypot(goal.current.x, goal.current.y) > 4);
    run(speed);
  }, [run, view, most]);
  const reset = useCallback((speed = 7) => go(0, 0, 1, speed), [go]);
  /** Shrinks the map to the left so a panel of this width fits beside it. */
  const makeRoom = useCallback((px) => { const k = (view.width - px) / view.width; go(20 * (1 - k), view.height * (1 - k) * 0.55, k, 9); setMoved(false); }, [go, view]);
  const flyTo = useCallback((p, k = view.compact ? ZOOM.phoneFly : ZOOM.fly) => go(view.width * (view.compact ? 0.5 : 0.46) - p.x * k, view.height * (view.compact ? 0.26 : 0.5) - p.y * k, k, 3.4), [go, view]);
  const zoomBy = useCallback((f, at) => { const g = goal.current, k = clamp(g.k * f, ZOOM.min, most), s = k / g.k, a = at ?? { x: view.width / 2, y: view.height / 2 }; go(a.x - (a.x - g.x) * s, a.y - (a.y - g.y) * s, k); }, [go, view, most]);
  /** False while the map is still gliding. */
  const settled = useCallback(() => { const c = cam.current, g = goal.current; return Math.abs(g.x - c.x) + Math.abs(g.y - c.y) < 1 && Math.abs(g.k - c.k) < 0.002; }, []);
  const toScreen = useCallback((p) => { const c = cam.current; return { x: p.x * c.k + c.x, y: p.y * c.k + c.y }; }, []);
  const toWorld = useCallback((p) => { const c = cam.current; return { x: (p.x - c.x) / c.k, y: (p.y - c.y) / c.k }; }, []);

  useEffect(() => {
    const el = root.current;
    const free = (t) => !t.closest("[data-ui],[data-bottle],[data-card]");
    const wheel = (e) => { if (e.target.closest("[data-ui],[data-card]")) return; e.preventDefault(); move.current?.(); zoomBy(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0021), { x: e.clientX, y: e.clientY }); };
    let from = null;
    // fingers: one moves the map (even when it starts on a bottle), two pinch it
    const fingers = new Map(); let pinch = null;
    const two = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    const down = (e) => {
      dragged.current = false; const touch = e.pointerType === "touch";
      if (touch && e.target.closest("[data-ui],[data-card]")) return;
      if (touch) { if (e.isPrimary) fingers.clear(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2 && !busy.current) { const t = two(), g = goal.current; pinch = { d: t.d, k: g.k, wx: (t.x - g.x) / g.k, wy: (t.y - g.y) / g.k }; from = null; dragged.current = true; move.current?.(); return; } if (fingers.size > 2) return; }
      if (e.button === 0 && (touch || free(e.target))) from = { px: e.clientX, py: e.clientY, x: goal.current.x, y: goal.current.y };
    };
    const drag = (e) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && fingers.size > 1) { const t = two(), k = clamp((pinch.k * t.d) / pinch.d, ZOOM.min, most); go(t.x - pinch.wx * k, t.y - pinch.wy * k, k, 30); return; }
      if (!from || busy.current) return;
      const dx = e.clientX - from.px, dy = e.clientY - from.py;
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      if (!dragged.current) { dragged.current = true; move.current?.(); el.style.cursor = "grabbing"; }
      go(from.x + dx, from.y + dy, goal.current.k, 30);
    };
    const up = (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; from = null; el.style.cursor = ""; };
    el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", drag); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("wheel", wheel); el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", drag); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [root, go, zoomBy, most]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return useMemo(() => ({ cam, settled, moved, reset, makeRoom, flyTo, zoomBy, toScreen, toWorld, dragged, busy }), [settled, moved, reset, makeRoom, flyTo, zoomBy, toScreen, toWorld]);
}
