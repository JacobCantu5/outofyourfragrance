/** Guide rings in each sun's color, the energy bridge (two notes) and the triangle (three notes). */
export default function OrbitRings({ layout, notes, width, height }) {
  const { suns, rings, mode } = layout, [a, b] = suns;
  const own = (r) => notes[r.sun]?.color ?? "#c9d3ff"; // rings around the middle belong to no sun
  const edges = mode === 3 ? [[0, 1], [1, 2], [2, 0]] : [];
  return (
    <svg className="pointer-events-none absolute inset-0 overflow-visible" width={width} height={height} aria-hidden="true">
      <defs>
        {mode === 2 && <linearGradient id="bridge" gradientUnits="userSpaceOnUse" x1={a.x} x2={b.x} y1="0" y2="0"><stop offset="0" stopColor={notes[0].color} /><stop offset=".5" stopColor="#fff" /><stop offset="1" stopColor={notes[1].color} /></linearGradient>}
        {mode === 2 && <radialGradient id="lens"><stop offset="0" stopColor="var(--accent)" stopOpacity=".22" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></radialGradient>}
        {edges.map(([i, j]) => <linearGradient key={i} id={`edge${i}`} gradientUnits="userSpaceOnUse" x1={suns[i].x} y1={suns[i].y} x2={suns[j].x} y2={suns[j].y}><stop offset="0" stopColor={notes[i].color} /><stop offset=".5" stopColor="#dfe6ff" /><stop offset="1" stopColor={notes[j].color} /></linearGradient>)}
      </defs>
      {rings.map((r, i) => <circle key={i} cx={r.cx} cy={r.cy} r={r.r} fill="none" stroke={own(r)} strokeOpacity={mode === 1 ? 0.18 + r.strength * 0.22 : r.sun < 0 ? 0.13 : 0.2} strokeWidth={mode === 1 ? 1.3 : 1} />)}
      {mode === 3 && suns.map((s, i) => [2.6, 4.1].map((k) => <circle key={`${i}${k}`} cx={s.x} cy={s.y} r={s.r * k} fill="none" stroke={notes[i].color} strokeOpacity={k < 3 ? 0.26 : 0.13} strokeWidth="1" />))}
      {mode === 2 && (() => {
        const mid = (a.x + b.x) / 2, half = (b.x - a.x) / 2, R = half * 1.24;
        return (
          <g>
            <ellipse cx={mid} cy={a.y} rx={half * 0.6} ry={half * 0.86} fill="url(#lens)" />
            {[a, b].map((s, i) => [1, 0.86].map((k) => <circle key={`${i}${k}`} cx={s.x} cy={s.y} r={R * k} fill="none" stroke={notes[i].color} strokeOpacity={k === 1 ? 0.34 : 0.16} strokeWidth="1.4" />))}
            {[-6, 0, 6].map((d) => <path key={d} className="flow" d={`M${a.x + a.r} ${a.y} Q${mid} ${a.y + d * 3} ${b.x - b.r} ${b.y}`} fill="none" stroke="url(#bridge)" strokeOpacity={d ? 0.4 : 0.75} strokeWidth={d ? 1.5 : 2.5} strokeLinecap="round" />)}
          </g>
        );
      })()}
      {edges.map(([i, j]) => <g key={i} stroke={`url(#edge${i})`} fill="none"><path d={`M${suns[i].x} ${suns[i].y}L${suns[j].x} ${suns[j].y + 0.01}`} strokeOpacity=".14" strokeWidth="9" /><path d={`M${suns[i].x} ${suns[i].y}L${suns[j].x} ${suns[j].y + 0.01}`} strokeOpacity=".8" strokeWidth="1.8" /></g>)}
    </svg>
  );
}

/** Names the innermost and outermost one-note rings. They sit above the bottles so they stay readable. */
export function RingLabels({ rings }) {
  return rings.filter((r) => r.label).map((r) => (
    <span key={r.label} className="pointer-events-none absolute z-[15] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--line)] bg-[var(--bg0)] px-2.5 py-px text-[13px] font-semibold text-[var(--accent2)]" style={{ left: r.cx + r.r * Math.SQRT1_2, top: r.cy - r.r * Math.SQRT1_2 }}>
      {r.label}
    </span>
  ));
}

/** Marks on the line between two suns: how much of each note a bottle standing there has. */
export function BalanceTicks({ suns: [a, b] }) {
  return [[0.25, "75/25"], [0.5, "50/50"], [0.75, "25/75"]].map(([t, text]) => (
    <span key={text} data-tick={text} className="balance-tick" style={{ left: a.x + (b.x - a.x) * t, top: a.y }}>{text}</span>
  ));
}
