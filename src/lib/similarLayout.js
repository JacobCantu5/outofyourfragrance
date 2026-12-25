import { BOTTLE } from "../config.js";

const TAU = Math.PI * 2, GAP = 1.13, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const around = (r, size) => Math.floor(TAU / (2 * Math.asin(Math.min(1, (size * GAP) / (2 * r)))) + 1e-6); // bottles on a whole circle

/** The chosen perfume in the middle and the others on rings around it, most alike inside. Same shape as computeLayout, so the simulation can run it. */
export function similarLayout(matches, stage) {
  const w = stage.x1 - stage.x0, h = stage.y1 - stage.y0, cx = (stage.x0 + stage.x1) / 2, cy = (stage.y0 + stage.y1) / 2, R = Math.min(w, h) / 2, small = stage.compact;
  const sun = { x: cx, y: cy, r: clamp(R * 0.25, 34, 96) }, least = small ? BOTTLE.phoneMin : BOTTLE.min;
  for (let size = Math.min(BOTTLE.max, small ? Math.min(h * 0.15, w * 0.19) : h * BOTTLE.share); size >= least; size -= 1) {
    const radii = [], counts = []; let left = matches.length, r = sun.r + (small ? 12 : 24) + size / 2;
    for (; left > 0 && r + size / 2 <= R; r += size * GAP) { const n = Math.min(left, around(r, size)); radii.push(r); counts.push(n); left -= n; }
    if (left && size > least) continue;
    const slack = radii.length ? Math.min(size * 0.55, (R - size / 2 - radii.at(-1)) / radii.length) : 0, nodes = [], rings = []; let k = 0;
    radii.forEach((r0, j) => {
      const r = r0 + slack * (j + 1), start = j * 0.9 - Math.PI / 2;
      rings.push({ cx, cy, r, sun: 0, strength: radii.length < 2 ? 1 : 1 - j / (radii.length - 1), label: radii.length > 1 && (j === 0 ? "Closest" : j === radii.length - 1 ? "Furthest" : null) });
      for (let i = 0; i < counts[j]; i++, k++) { const angle = start + (i * TAU) / counts[j]; nodes.push({ id: matches[k].id, size, ring: j, x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), orbit: { cx, cy, r, angle } }); }
    });
    return { mode: 1, stage, size, suns: [sun], rings, nodes };
  }
  return { mode: 1, stage, size: 0, suns: [sun], rings: [], nodes: [] };
}
