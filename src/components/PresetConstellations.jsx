import { PRESETS } from "../lib/presets.js";

/** Each mood is a three-star constellation. Picking one lights its stars in the colors of its notes. */
export default function PresetConstellations({ notes, active, onPick, solid }) {
  return (
    <nav data-ui className={`absolute left-1/2 top-[64px] z-20 flex -translate-x-1/2 gap-1 rounded-full transition-colors ${solid ? "bg-[rgb(6_9_28/0.82)]" : ""}`} aria-label="Moods">
      {PRESETS.map((p) => {
        const on = active === p.id;
        return (
          <button key={p.id} type="button" aria-pressed={on} onClick={() => onPick(p)} title={p.notes.join(", ")} className={`mood ${on ? "is-on" : ""}`}>
            <svg viewBox="0 0 100 60" width="50" height="30" aria-hidden="true">
              <path d={`M${p.stars.map((s) => s.join(" ")).join("L")}`} fill="none" stroke="currentColor" strokeWidth="2" className="mood-line" pathLength="1" />
              {p.stars.map(([x, y], i) => <path key={i} d={`M${x} ${y - 11}L${x + 2.6} ${y - 2.6}L${x + 11} ${y}L${x + 2.6} ${y + 2.6}L${x} ${y + 11}L${x - 2.6} ${y + 2.6}L${x - 11} ${y}L${x - 2.6} ${y - 2.6}Z`} fill={on ? notes[p.notes[i]].color : "currentColor"} className="mood-star" style={{ transitionDelay: `${i * 90}ms` }} />)}
            </svg>
            {p.label}
          </button>
        );
      })}
    </nav>
  );
}
