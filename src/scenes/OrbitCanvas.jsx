import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../hooks/useViewport.js";

const TAU = Math.PI * 2, glows = new Map();
/** Soft round glow in one color, painted once and reused. */
function glow(color) {
  if (!glows.has(color)) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, color); r.addColorStop(0.35, color + "88"); r.addColorStop(1, color + "00"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glows.set(color, c); }
  return glows.get(color);
}

/**
 * Discs and performance rings. The far half of each ring is drawn behind the bottles and the near half in front.
 * Ring width = how long it lasts. Ring brightness = how far it projects. A gold ring marks bottles you own.
 * children sit between the two layers.
 */
export default function OrbitCanvas({ width, height, cam, positions, info, links, children }) {
  const back = useRef(null), front = useRef(null), data = useRef({}); data.current = { info, links };
  useEffect(() => {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1), layers = [back.current, front.current].map((c) => { c.width = width * dpr; c.height = height * dpr; return c.getContext("2d"); }), [B, F] = layers;
    const still = prefersReducedMotion(), shown = new Map(); let frame, last = 0;
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      const { info, links } = data.current, c = cam.current, t = still ? 0 : now / 1000, ease = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 8); last = now;
      for (const g of layers) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, width, height); g.setTransform(dpr * c.k, 0, 0, dpr * c.k, dpr * c.x, dpr * c.y); g.lineCap = "round"; }
      const at = (id) => positions.current.get(id);
      for (const l of links) {
        const a = l.a.x != null ? l.a : at(l.a.id), b = l.b.x != null ? l.b : at(l.b.id); if (!a || !b) continue;
        const g = B.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, l.from); g.addColorStop(1, l.to);
        B.strokeStyle = g; B.globalAlpha = l.alpha ?? 0.7; B.lineWidth = l.width ?? 1.5; B.setLineDash(l.dash ? [7, 8] : []); B.lineDashOffset = -t * 16;
        B.beginPath(); B.moveTo(a.x, a.y);
        if (l.bend) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(b.x - a.x, b.y - a.y) || 1; B.quadraticCurveTo(mx + ((a.y - b.y) / d) * l.bend, my + ((b.x - a.x) / d) * l.bend, b.x, b.y); } else B.lineTo(b.x, b.y);
        B.stroke();
      }
      B.setLineDash([]);
      let i = 0;
      for (const [id, m] of info) {
        const p = at(id); i++; if (!p) continue;
        const s = shown.get(id) ?? { a: 0, big: 1 }; shown.set(id, s);
        s.a += ((m.dim ? 0.12 : m.full || m.active ? 1 : 0.62) - s.a) * ease; s.big += ((m.active ? 1.4 : 1) - s.big) * ease;
        const z = p.size * s.big, x = p.x, base = p.y + z * 0.455, rx = z * 0.4;
        // the disc it stands on
        B.globalCompositeOperation = "lighter"; B.globalAlpha = 0.5 * s.a; B.drawImage(glow(m.color), x - rx * 1.7, base - rx * 0.62, rx * 3.4, rx * 1.24);
        if (m.full) { B.globalAlpha = 0.34 * s.a; B.drawImage(glow(m.color), x - z * 0.85, p.y - z * 0.85, z * 1.7, z * 1.7); }
        B.globalCompositeOperation = "source-over"; B.strokeStyle = m.color; B.lineWidth = 1.3; B.globalAlpha = 0.85 * s.a; B.beginPath(); B.ellipse(x, base, rx, rx * 0.27, 0, 0, TAU); B.stroke();
        B.globalAlpha = 0.35 * s.a; B.lineWidth = 1; B.beginPath(); B.ellipse(x, base, rx * 0.7, rx * 0.19, 0, 0, TAU); B.stroke();
        // the performance ring, tilted like Saturn's
        const w = z * (0.4 + 0.27 * m.lasts), h = w * 0.25, y = p.y + z * 0.16, tilt = -0.13, bright = (0.16 + 0.84 * m.projects) * s.a;
        for (const [g, from] of [[B, Math.PI], [F, 0]]) {
          g.strokeStyle = m.color; g.lineWidth = 0.9 + 1.5 * m.projects; g.globalAlpha = bright * (g === F ? 0.95 : 0.6); g.beginPath(); g.ellipse(x, y, w, h, tilt, from, from + Math.PI); g.stroke();
          if (m.owned) { g.strokeStyle = "#ffd27a"; g.lineWidth = 2; g.globalAlpha = s.a; g.beginPath(); g.ellipse(x, base, rx * 1.16, rx * 0.34, 0, from, from + Math.PI); g.stroke(); }
        }
        // a spark travelling along it
        const a = t * (0.5 + 0.5 * m.projects) + i * 1.9, ex = Math.cos(a) * w, ey = Math.sin(a) * h, g = Math.sin(a) > 0 ? F : B, sx = x + ex * Math.cos(tilt) - ey * Math.sin(tilt), sy = y + ex * Math.sin(tilt) + ey * Math.cos(tilt), sr = 2.2 + 3.2 * m.projects;
        g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, bright * 1.2); g.drawImage(glow("#ffffff"), sx - sr, sy - sr, sr * 2, sr * 2); g.globalCompositeOperation = "source-over";
      }
      if (shown.size > info.size) for (const id of shown.keys()) if (!info.has(id)) shown.delete(id);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [width, height, cam, positions]);
  const css = "pointer-events-none absolute inset-0";
  return (<><canvas ref={back} className={css} style={{ width, height }} aria-hidden="true" />{children}<canvas ref={front} className={css} style={{ width, height }} aria-hidden="true" /></>);
}
