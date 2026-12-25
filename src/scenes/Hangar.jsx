import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import About from "../components/About.jsx";
import Tagline from "../components/Tagline.jsx";
import { PADS, REALMS, SHELF_DOOR } from "../config.js";
import { prefersReducedMotion, useViewport } from "../hooks/useViewport.js";

const GLOW = { men: "64 205 245", women: "255 176 104", shared: "150 122 255", shelf: "255 205 120", similar: "120 240 190" };

export default function Hangar({ boarding, onBoard, onShelf, onSimilar, toShelf }) {
  const room = useRef(null), { width, height, short } = useViewport(), narrow = width / height < 1.3; // on an upright screen the side pads fall outside the picture
  const [about, setAbout] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const move = (e) => {
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      if (room.current) room.current.style.transform = `perspective(1400px) translate3d(${-x * 22}px, ${-y * 12}px, 0) rotateY(${x * 1.6}deg) rotateX(${-y * 1}deg) scale(1.045)`;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <motion.main
      className="absolute inset-0 overflow-hidden bg-black"
      style={{ willChange: "transform, opacity", transformOrigin: toShelf ? "65.5% 55%" : { women: "88% 52%", shared: "50% 48%", similar: "50% 48%" }[boarding] ?? "12% 52%" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1, scale: toShelf ? 5 : boarding ? 1.9 : 1 }} exit={{ opacity: 0 }}
      transition={{ opacity: { duration: 0.5 }, scale: { duration: 0.4, ease: [0.5, 0, 0.9, 0.5] } }}
    >
      <h1 className="sr-only">outofyourfragrance</h1>
      {/* the room keeps the image's 16:9 shape and covers the window, so the hotspots stay on their pads */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: "max(100vw, 177.78vh)", aspectRatio: "16 / 9" }}>
        <div ref={room} className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: "scale(1.045)" }}>
          <img src="/media/hangar-1920.webp" srcSet="/media/hangar-1920.webp 1920w, /media/hangar-2560.webp 2560w, /media/hangar-3840.webp 3840w" sizes="max(105vw, 187vh)" alt="Spaceship hangar with a dark ship on the left, a pearl ship on the right and a gateway to space between them" draggable="false" className="absolute inset-0 h-full w-full" />
          <Tagline short={short} />
          {!narrow && Object.values(REALMS).map((r) => {
            const p = PADS[r.id];
            return (
              <button key={r.id} type="button" className="pad" data-pad={r.id} disabled={!!boarding} onClick={() => onBoard(r.id)} aria-label={`Board the ship to the ${r.label}`}
                style={{ "--glow": GLOW[r.id], left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.rx * 200}%`, height: `${p.ry * 200}%` }}>
                <span className="relative z-10 block font-semibold text-white" style={{ fontSize: r.id === "shared" ? "clamp(15px,1.05vw,20px)" : "clamp(17px,1.35vw,25px)", textShadow: `0 0 18px rgb(${GLOW[r.id]}), 0 1px 3px #000` }}>{r.label}</span>
              </button>
            );
          })}
          {!narrow && <button type="button" className="door" data-door disabled={!!boarding || toShelf} onClick={onShelf} style={{ "--glow": GLOW.shelf, left: `${SHELF_DOOR.x * 100}%`, top: `${SHELF_DOOR.y * 100}%`, width: `${SHELF_DOOR.rx * 200}%`, height: `${SHELF_DOOR.ry * 200}%` }}>
            <span className="absolute bottom-full left-1/2 mb-[14%] -translate-x-1/2 whitespace-nowrap font-semibold text-white" style={{ fontSize: "clamp(14px,1vw,19px)", textShadow: "0 1px 8px #000, 0 0 3px #000" }}>My shelf</span>
          </button>}
          {!narrow && <button type="button" data-similar disabled={!!boarding} onClick={onSimilar} className="similar-button" style={{ "--glow": GLOW.similar, top: "85.5%" }}>Start from a perfume I love</button>}
        </div>
      </div>
      {narrow && (
        <nav aria-label="Where to" className="absolute inset-x-4 bottom-4 mx-auto grid max-w-[440px] gap-2.5">
          {Object.values(REALMS).map((r) => <button key={r.id} type="button" data-pad={r.id} disabled={!!boarding} onClick={() => onBoard(r.id)} className="realm-button" style={{ "--glow": GLOW[r.id] }}>{r.label}</button>)}
          <button type="button" data-door disabled={!!boarding || toShelf} onClick={onShelf} className="realm-button" style={{ "--glow": GLOW.shelf }}>My shelf</button>
          <button type="button" data-similar disabled={!!boarding} onClick={onSimilar} className="realm-button" style={{ "--glow": GLOW.similar }}>Start from a perfume I love</button>
        </nav>
      )}
      <button type="button" onClick={() => setAbout(true)} className="absolute right-2 top-2 h-11 rounded-full px-4 text-[14px] text-white/85 hover:text-white" style={{ textShadow: "0 1px 6px #000" }}>About</button>
      <AnimatePresence>{about && <About onClose={() => setAbout(false)} />}</AnimatePresence>
    </motion.main>
  );
}
