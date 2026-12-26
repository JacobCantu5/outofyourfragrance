import { useMemo } from "react";
import { REALMS } from "../config.js";
import { waysOut } from "../lib/wayOut.js";
import { useDiscovery } from "../state/discovery.jsx";

// [what the button shows, what a screen reader says]
const some = (n) => `${n} fragrance${n === 1 ? "" : "s"}`;
const LABEL = {
  realm: (s) => { const t = `See ${s.count} in the ${REALMS[s.realm].label}`; return [t, t]; },
  layer: (s) => [`${s.note} anywhere: ${s.count}`, `Look for ${s.note} anywhere: ${some(s.count)}`], allow: (s) => [`Allow ${s.note}: ${s.count}`, `Allow ${s.note}: ${some(s.count)}`],
  layers: (s) => [`Every note anywhere: ${s.count}`, `Look for every note anywhere: ${some(s.count)}`], allowed: (s) => [`Allow all notes: ${s.count}`, `Allow all notes: ${some(s.count)}`], both: (s) => [`Keep only the notes: ${s.count}`, `Keep only the notes: ${some(s.count)}`],
};

/** Buttons under "Nothing here fits all your choices." Nothing changes until one is pressed. */
export default function WayOut({ pool, realm, onSwitch }) {
  const { selected, layers, excluded, setLayer, exclude } = useDiscovery(), steps = useMemo(() => waysOut({ pool, realm, selected, layers, excluded }), [pool, realm, selected, layers, excluded]);
  const anywhere = () => selected.forEach((n) => setLayer(n, null)), allowAll = () => excluded.forEach((n) => exclude(n)); // exclude() switches an excluded note back on
  const go = { realm: (s) => onSwitch(s.realm), layer: (s) => setLayer(s.note, null), allow: (s) => exclude(s.note), layers: anywhere, allowed: allowAll, both: () => { anywhere(); allowAll(); } };
  if (!steps.length) return null;
  return <div className="mt-1 flex max-w-[560px] flex-wrap justify-center gap-2">{steps.map((s) => <button key={s.kind + (s.realm ?? s.note ?? "")} type="button" data-way-out={s.kind} data-count={s.count} className="chip pointer-coarse:!h-11" aria-label={LABEL[s.kind](s)[1]} onClick={(e) => { e.stopPropagation(); go[s.kind](s); }}>{LABEL[s.kind](s)[0]}</button>)}</div>;
}

/** Where the message goes so that it stays clear of the note globes: inside the triangle for three notes, and right above the globes on a phone. */
export function emptySpot(layout, stage) {
  const [a, b] = layout.suns, left = (stage.x0 + stage.x1) / 2, maxWidth = stage.x1 - stage.x0 - 16;
  if (layout.mode === 3) return { left, maxWidth, top: (a.y + b.y) / 2, transform: "translate(-50%, -50%)", background: "radial-gradient(closest-side, var(--bg0) 45%, transparent)" };
  if (stage.compact && a) return { left, maxWidth, top: a.y - a.r - 10, transform: "translate(-50%, -100%)" };
  return { left, maxWidth, top: stage.y0 + (stage.y1 - stage.y0) * 0.24, transform: "translate(-50%, -50%)" };
}
