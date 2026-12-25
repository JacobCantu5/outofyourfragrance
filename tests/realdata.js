import fs from "node:fs";
import { expect } from "vitest";
import { SHOWN } from "../src/config.js";
import { computeLayout, pullToMix, settle } from "../src/lib/layout.js";
import { matchFragrances, topMatches } from "../src/lib/matching.js";
import { mixFit } from "../src/lib/mix.js";
import { fragrances, notes, outside, stages, worstOverlap } from "./helpers.js";
const perf = JSON.parse(fs.readFileSync("src/data/performance.json"));

// every single note and pair, plus an even sample of the 816 triples
const picks = notes.map((n) => [n]);
for (let i = 0; i < 18; i++) for (let j = i + 1; j < 18; j++) { picks.push([notes[i], notes[j]]); for (let k = j + 1; k < 18; k++) if ((i * 37 + j * 11 + k * 5) % 9 === 0) picks.push([notes[i], notes[j], notes[k]]); }

export function checkRealData(realm, stageName) {
  const s = stages[stageName], bad = [];
  picks.forEach((p, i) => {
    const all = matchFragrances(fragrances, realm, p, { perf });
    for (const limit of all.length > SHOWN.first ? [SHOWN.first, SHOWN.most] : [SHOWN.first]) {
      const matches = topMatches(all, limit), l = computeLayout(matches, p.length, s), b = settle(l), say = (t) => bad.push(`${p.join("+")} (${matches.length}): ${t}`);
      if (l.nodes.length !== matches.length) say(`${l.nodes.length} placed`);
      if (worstOverlap(b, l.suns) > 0.001) say(`overlap ${worstOverlap(b, l.suns).toFixed(3)}`);
      if (outside(b, s)) say("off the stage"); if (l.size < 38) say(`size ${l.size}`);
      if (p.length === 2) {
        const [L, R] = l.suns, at = new Map(b.map((n) => [n.id, n])), full = matches.filter((m) => m.full);
        for (const m of matches) { const n = at.get(m.id); if (m.full ? n.x < L.x + (R.x - L.x) * 0.25 - 6 || n.x > L.x + (R.x - L.x) * 0.75 + 6 : m.weights[0] ? n.x > L.x + 6 : n.x < R.x - 6) say(`${m.id} on the wrong side`); }
        if (full.some((m) => at.get(m.id).y < at.get(full[0].id).y - 1)) say("the best match is not on top");
      }
      if (p.length > 1 && i % 6 === 0) { const mix = p.length === 2 ? [70, 30] : [60, 25, 15], w = new Map(matches.map((m) => [m.id, m.weights])), x = pullToMix(l, matches, mix, (id) => mixFit(w.get(id), mix)); if (worstOverlap(settle(x), l.suns) > 0.03) say(`mix overlap ${worstOverlap(settle(x), l.suns).toFixed(3)}`); }
    }
  });
  expect(bad).toEqual([]);
}
