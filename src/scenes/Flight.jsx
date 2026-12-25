import { useEffect, useRef, useState } from "react";
import { FLIGHT, REALMS, SIMILAR } from "../config.js";
import { getWarp } from "../gl/space.js";
import { launchFrames } from "../lib/launchFrames.js";
import { prefersReducedMotion } from "../hooks/useViewport.js";
import CockpitHud from "./CockpitHud.jsx";
import WarpField from "./WarpField.jsx";

const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** The trip between places. onArrive swaps the scene underneath while hyperspace hides it; onDone removes the flight. */
export default function Flight({ to, launch, onArrive, onDone }) {
  const root = useRef(null), film = useRef(null), hud = useRef(null), haze = useRef(null), warp = useRef(null);
  const drive = useRef({ speed: 0, stretch: 0, strength: 0, roll: 0, pitch: 0 });
  const [simple] = useState(() => prefersReducedMotion() || !getWarp());
  const calls = useRef({}); calls.current = { onArrive, onDone };
  const realm = REALMS[to] ?? SIMILAR;

  useEffect(() => {
    let arrived = false, frame;
    const arrive = () => { if (!arrived) { arrived = true; calls.current.onArrive(); } };
    if (simple) {
      const el = root.current, a = el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 520, fill: "both" });
      const t1 = setTimeout(arrive, 250), t2 = setTimeout(() => calls.current.onDone(), 520);
      return () => { a.cancel(); clearTimeout(t1); clearTimeout(t2); };
    }
    const L = launch ? FLIGHT.launch : 0, W = launch ? FLIGHT.warp : FLIGHT.switchWarp, A = FLIGHT.arrive, total = L + W + A;
    const frames = launch ? launchFrames(REALMS[to] ? to : "shared") : [], g = film.current.getContext("2d"), bank = { left: 1, right: -1, center: 0.7 }[realm.side];
    let shown = -1;
    const start = performance.now();
    const tick = (now) => {
      const t = now - start, d = drive.current;
      if (t >= total) { arrive(); return calls.current.onDone(); }
      const inWarp = ease((t - L * 0.8) / 420), out = ease((t - L - W) / (A * 0.85));
      // launch clip: whole room rushing past, then dissolving into streaks
      if (L) {
        const i = Math.min(frames.length - 1, Math.floor((t / L) * frames.length)), img = frames[i];
        if (i !== shown && img?.complete && img.naturalWidth) {
          const c = film.current, s = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
          g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h); shown = i;
        }
        film.current.style.opacity = Math.min(1, t / 160) * (1 - ease((t - L * 0.88) / 260));
      }
      d.speed = 14 + 330 * inWarp * (1 - out * 0.97); d.stretch = 46 * inWarp * (1 - out); d.strength = inWarp * (1 - out);
      d.roll = bank * 0.2 * Math.sin(Math.PI * Math.min(1, t / (L + W))); d.pitch = 0.045 * Math.sin((Math.PI * 2 * t) / total);
      hud.current.style.transform = `rotate(${(-d.roll * 9).toFixed(2)}deg) translateY(${(d.pitch * 260 + (inWarp - out) * Math.sin(now / 23) * 1.4 + out * 160).toFixed(1)}px) scale(${(1 + out * 0.22).toFixed(3)})`;
      hud.current.style.opacity = Math.min(1, t / 180) * (1 - out);
      haze.current.style.opacity = 0.8 * inWarp * (1 - out); haze.current.style.transform = `scale(${0.5 + inWarp * 0.6 + out * 1.6})`;
      warp.current.style.background = `rgb(3 5 10 / ${Math.min(1, t / 160) * (1 - out)})`;
      if (t > L + W * 0.5) arrive();
      frame = requestAnimationFrame(tick);
    };
    const c = film.current; c.width = Math.min(1600, window.innerWidth); c.height = Math.round((c.width * window.innerHeight) / window.innerWidth);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, launch, simple, realm.side]);

  useEffect(() => {
    const key = (e) => { if (e.key === "Escape") { calls.current.onArrive(); calls.current.onDone(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  return (
    <div ref={root} data-realm={to} data-flight={to} className="absolute inset-0 z-50 overflow-hidden" style={simple ? { background: "var(--bg0)" } : undefined}>
      {!simple && (
        <>
          <div ref={warp} className="absolute inset-0"><WarpField colors={realm.streaks} drive={drive} /></div>
          <div ref={haze} className="pointer-events-none absolute inset-0 opacity-0" style={{ willChange: "transform, opacity", background: "radial-gradient(52vh circle at 50% 48%, white, color-mix(in srgb, var(--accent) 50%, transparent) 9%, color-mix(in srgb, var(--accent2) 14%, transparent) 52%, transparent)", mixBlendMode: "screen" }} />
          <canvas ref={film} className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
          <CockpitHud ref={hud} label={`Approaching ${realm.label}`} />
          <button type="button" onClick={() => { onArrive(); onDone(); }} className="absolute bottom-6 right-6 z-10 max-md:bottom-auto max-md:right-4 max-md:top-4 pointer-coarse:min-h-11 rounded-full border border-white/30 bg-black/50 px-5 py-2 text-[15px] text-white/85 hover:border-white/70 hover:text-white">Skip</button>
        </>
      )}
    </div>
  );
}
