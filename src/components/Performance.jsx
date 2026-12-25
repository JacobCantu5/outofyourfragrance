import { lastingWord, projectionWord, SEASONS } from "../lib/fit.js";

export const Meter = ({ label, value, max, word }) => (
  <div className="grid grid-cols-[62px_1fr] items-center gap-x-2 text-[13px]">
    <span className="text-[var(--muted)]">{label}</span>
    <span className="flex items-center gap-2"><span className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/12"><span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${((value - 1) / (max - 1)) * 100}%` }} /></span><span className="w-[112px] whitespace-nowrap">{word}</span></span>
  </div>
);
const TINT = { spring: "#9be8a4", summer: "#ffd55e", autumn: "#ff9a58", winter: "#a5d4ff" };
export default function Performance({ p }) {
  return (
    <div className="mt-3 grid gap-1.5">
      <Meter label="Lasts" value={p.longevity} max={5} word={lastingWord(p.longevity)} />
      <Meter label="Projects" value={p.sillage} max={4} word={projectionWord(p.sillage)} />
      <div className="grid grid-cols-[62px_1fr] items-center gap-x-2 text-[13px]">
        <span className="text-[var(--muted)]">Best in</span>
        <span className="flex gap-2">{SEASONS.map((s) => <span key={s} className="flex items-center gap-1 capitalize" style={{ opacity: 0.25 + 0.75 * (p.seasons[s] >= 0.6 ? 1 : p.seasons[s] * 0.7) }}><span className="h-2 w-2 rounded-full" style={{ background: TINT[s] }} />{s}</span>)}</span>
      </div>
    </div>
  );
}
