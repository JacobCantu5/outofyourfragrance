import fs from "node:fs";
export const fragrances = JSON.parse(fs.readFileSync("src/data/fragrances.json"));
export const notes = Object.keys(JSON.parse(fs.readFileSync("src/data/notes.json")));
import { stageFor } from "../src/lib/stage.js";
export const stages = { wide: stageFor({ width: 1920, height: 1200 }), laptop: stageFor({ width: 1366, height: 768 }) };
/** Largest overlap between any two bottles (or a bottle and a sun), as a share of the smaller one. */
export function worstOverlap(bottles, suns) {
  let worst = 0;
  const all = [...bottles, ...suns.map((s) => ({ x: s.x, y: s.y, size: s.r * 2 }))];
  for (let i = 0; i < bottles.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], d = Math.hypot(a.x - b.x, a.y - b.y), need = (a.size + b.size) / 2;
    worst = Math.max(worst, (need - d) / Math.min(a.size, b.size));
  }
  return worst;
}
export const outside = (bottles, s) => bottles.filter((n) => n.x - n.size / 2 < s.x0 - 1 || n.x + n.size / 2 > s.x1 + 1 || n.y - n.size / 2 < s.y0 - 1 || n.y + n.size / 2 > s.y1 + 1).length;
