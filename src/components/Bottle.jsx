import { memo, useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import BottleFallback from "./BottleFallback.jsx";
import { BOTTLE } from "../config.js";

// leaving because of an excluded note: spiral into the black hole. Otherwise just fade.
const variants = {
  away: { opacity: 0 },
  gone: (find) => { const hole = find?.(); return hole ? { opacity: [1, 1, 0], x: hole.dx, y: hole.dy, scale: 0, rotate: 320, transition: { duration: 0.75, ease: [0.55, 0, 0.9, 0.4] } } : { opacity: 0, transition: { duration: 0.2 } }; },
};

function Bottle({ match, size, color, active, dim, top, target, held, register, holeFor, handlers }) {
  const { fragrance: f, full, count } = match;
  const [failed, setFailed] = useState(false), press = useRef(null);
  const findHole = useCallback(() => holeFor(f.id), [holeFor, f.id]);
  const { onEnter, onLeave, onPick, onDragStart, onDrag, onDrop, onOver } = handlers;
  return (
    <motion.div
      ref={(el) => register(f.id, el)} className="absolute left-0 top-0"
      style={{ width: 0, height: 0, zIndex: held ? 31 : active ? 30 : top ? 13 : full ? 12 : 10 }}
      variants={variants} custom={findHole} initial="away" exit="gone"
      animate={{ opacity: dim && !active && !held ? 0.16 : active || held || full ? 1 : count === 2 ? 0.86 : 0.7 }}
      transition={{ duration: 0.45 }}
    >
      <motion.button
        type="button" data-bottle={f.id} data-dim={dim || undefined} aria-label={`${f.name} by ${f.brand}`}
        className="absolute touch-none border-0 bg-transparent p-0"
        style={{ width: size, height: size, left: -size / 2, top: -size / 2 }}
        animate={{ scale: active ? BOTTLE.hoverScale : target ? 1.2 : 1 }}
        transition={{ type: "spring", stiffness: 340, damping: 26 }}
        onMouseEnter={() => onEnter(f.id)} onMouseLeave={onLeave}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && onEnter(f.id)} onBlur={onLeave}
        onPointerDown={(e) => { if (e.button === 0) { const p = (press.current = { x: e.clientX, y: e.clientY, on: false }), el = e.currentTarget, finger = e.pointerId; if (e.pointerType !== "touch") el.setPointerCapture(finger); else { p.wait = true; p.timer = setTimeout(() => { if (press.current !== p) return; if (onDragStart(f.id) === false) { press.current = null; return; } p.wait = false; p.on = true; el.setPointerCapture(finger); navigator.vibrate?.(15); }, 380); } } }}
        onPointerMove={(e) => { const p = press.current; if (!p || p.done) { if (e.pointerType !== "touch") onOver(f.id); return; } if (p.wait) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) { clearTimeout(p.timer); press.current = null; } return; } if (!p.on && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) { p.on = true; onDragStart(f.id); } if (p.on) onDrag(f.id, e.clientX, e.clientY); }}
        onPointerUp={() => { const p = press.current; clearTimeout(p?.timer); if (p?.on) { onDrop(f.id); press.current = { done: true }; } else press.current = null; }}
        onPointerCancel={() => { clearTimeout(press.current?.timer); if (press.current?.on) onDrop(f.id, true); press.current = null; }}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => { e.stopPropagation(); if (press.current?.done) { press.current = null; return; } onPick(f.id); }}
      >
        <span className="absolute inset-[3%] block">
          {failed
            ? <BottleFallback brand={f.brand} color={color} />
            : <img src={f.imageUrl} alt="" draggable="false" decoding="async" onError={() => setFailed(true)} className="h-full w-full object-contain" />}
        </span>
      </motion.button>
      {top && !active && (
        <div className="pointer-events-none absolute left-0 w-max -translate-x-1/2 text-center" style={{ top: -size / 2 - 27 }}>
          <span className="top-tag">Top match</span>
        </div>
      )}
    </motion.div>
  );
}
export default memo(Bottle);
