import { motion } from "framer-motion";
import NotePhoto from "./NotePhoto.jsx";

const LAYER = { top: "Top", heart: "Heart", base: "Base" };

/** A glass globe with the note inside. The plasma around it is drawn by the 3D backdrop. */
export default function NoteSun({ name, note, sun, layer }) {
  return (
    <motion.div
      className="absolute z-[5]" data-sun={name}
      style={{ "--sun": note.color, width: sun.r * 2, height: sun.r * 2, left: 0, top: 0 }}
      initial={{ x: sun.x - sun.r, y: sun.y - sun.r, scale: 0, opacity: 0 }}
      animate={{ x: sun.x - sun.r, y: sun.y - sun.r, scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 130, damping: 20 }}
    >
      <div className="corona" />
      <div className="globe"><NotePhoto note={note} /></div>
      <div className="pointer-events-none absolute inset-x-0 bottom-[8%] grid place-items-center">
        <span className="whitespace-nowrap rounded-full bg-black/75 px-2.5 py-0.5 text-[13px] font-semibold text-white">{name}{layer && <span className="font-normal text-white/80"> in {LAYER[layer].toLowerCase()}</span>}</span>
      </div>
    </motion.div>
  );
}

/** Share of one note in the optional mix, set just under its sun. */
export function MixSlider({ name, note, sun, share, onShare }) {
  return (
    <label data-ui className="mix-slider" style={{ "--sun": note.color, left: sun.x, top: sun.y + sun.r + 6 }}>
      <input type="range" min="0" max="100" value={share} onChange={(e) => onShare(+e.target.value)} aria-label={`${name} share`} style={{ "--at": `${share}%` }} />
      <span>{share}%</span>
    </label>
  );
}
